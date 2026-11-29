import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import test from "node:test";
import { promisify } from "node:util";

const exec = promisify(execFile);
const app = resolve(import.meta.dirname, "..");
const immutable = "public, max-age=31536000, immutable";
const securityHeaders = {
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
};

test("public ingress preserves Next asset policies and prevents caching of static errors", async () => {
  const compose = await readFile(join(app, "compose.yaml"), "utf8");
  const image = compose.match(/^\s*image: (nginx:\S+@sha256:[a-f0-9]{64})$/m)[1];
  const fixture = await mkdtemp(join(tmpdir(), "hlog-ingress-"));
  let container;
  try {
    const files = join(fixture, "files");
    const chunks = join(files, "_next", "static", "chunks");
    await mkdir(chunks, { recursive: true });
    // Deliberately send a long lifetime even on errors to exercise the proxy boundary.
    const upstream = join(fixture, "upstream.conf");
    await writeFile(upstream, `server {
      listen 127.0.0.1:3000;
      root /fixture;
      add_header Cache-Control "${immutable}" always;
      add_header Expires "Thu, 31 Dec 2037 23:55:55 GMT" always;
      location = /_next/static/chunks/error.js { return 503; }
      location = /_next/static/unversioned.js { add_header Cache-Control "no-cache"; return 200 "ok"; }
    }`);
    const config = join(app, "deploy/nginx/conf.d/hlog.conf");
    container = (await exec("docker", ["run", "-d", "--rm", "-p", "127.0.0.1::80",
      "--add-host", "hlog-web:127.0.0.1", "-v", `${config}:/etc/nginx/conf.d/default.conf:ro`,
      "-v", `${upstream}:/etc/nginx/conf.d/upstream.conf:ro`, "-v", `${files}:/fixture:ro`, image])).stdout.trim();
    await exec("docker", ["exec", container, "nginx", "-t"]);
    const port = (await exec("docker", ["port", container, "80/tcp"])).stdout.trim();
    const url = "http://" + port;
    for (let attempt = 0; ; attempt++) {
      try {
        await (await fetch(url + "/admin", { signal: AbortSignal.timeout(1000) })).arrayBuffer();
        break;
      } catch (error) {
        if (attempt >= 30) throw error;
        await delay(100);
      }
    }
    async function check(path, status, policy, headers) {
      const response = await fetch(url + path, { headers });
      assert.equal(response.status, status, path);
      assert.equal(response.headers.get("cache-control"), policy, `${status} ${path}`);
      for (const [name, value] of Object.entries(securityHeaders)) {
        assert.equal(response.headers.get(name), value, `${status} ${name}`);
      }
      if (policy === "no-store") assert.equal(response.headers.get("expires"), null);
      await response.arrayBuffer();
      return response.headers;
    }
    const asset = "/_next/static/chunks/abcd1234.js";
    await check(asset, 404, "no-store");
    await writeFile(join(chunks, "abcd1234.js"), "/* recovered */");
    const headers = await check(asset, 200, immutable);
    assert.ok(headers.get("etag"));
    await check(asset, 206, immutable, { range: "bytes=0-2" });
    await check(asset, 304, immutable, { "if-none-match": headers.get("etag") });
    await check("/_next/static/chunks/error.js", 503, "no-store");
    await check("/_next/static/unversioned.js", 200, "no-cache");
    for (const path of ["/admin", "/api/internal"]) await check(path, 404, null);
  } finally {
    if (container) await exec("docker", ["rm", "-f", container]);
    await rm(fixture, { recursive: true, force: true });
  }
});

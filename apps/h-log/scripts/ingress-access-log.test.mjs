import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import http from "node:http";
import https from "node:https";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { promisify } from "node:util";

const exec = promisify(execFile);
const app = resolve(import.meta.dirname, "..");
const adminHost = "admin.hlog.example.org";
const markers = {
  referer: "https://referrer.example/c1-referrer",
  "user-agent": "c1-user-agent",
  "x-forwarded-for": "192.0.2.42",
  authorization: "Basic " + Buffer.from("c1-owner:c1-credential").toString("base64"),
  cookie: "session=c1-cookie",
};

function request(origin, path, tls) {
  const client = tls ? https : http;
  const headers = tls ? { ...markers, host: adminHost + ":8443" } : markers;
  return new Promise((done, reject) => {
    client.get(origin + path + "?q=c1-search", {
      ...tls, headers, signal: AbortSignal.timeout(5000),
    }, response => {
      response.resume();
      response.on("end", () => done(response.statusCode));
      response.on("error", reject);
    }).on("error", reject);
  });
}

test("ingress access logs contain only status and elapsed seconds", async t => {
  const scratch = await mkdtemp(join(tmpdir(), "hlog-log-test-"));
  const cert = join(scratch, "admin.crt");
  const env = { ...process.env, HLOG_ADMIN_TLS_DIR: scratch,
    HLOG_ADMIN_NGINX_CONFIG: join(app, "deploy/admin/admin.nginx.conf.example"),
    HLOG_GRAFANA_PASSWORD_FILE: cert, HLOG_POSTGRES_ENV_FILE: "./deploy/postgres.env.dev",
    HLOG_RUNTIME_ENV_FILE: "./deploy/env.dev", HLOG_AUTO_PUBLISH_ENV_FILE: "./deploy/env.dev",
    HLOG_MIGRATOR_ENV_FILE: "./deploy/migrator.env.dev" };
  const docker = (...args) => exec("docker", args, { cwd: app, env, timeout: 120_000 });
  const base = ["compose", "-p", "hlog-log-test-" + randomUUID(), "--env-file", "deploy/env.dev", "-f", "compose.yaml"];
  const compose = (...args) => docker(...base, "-f", "deploy/admin/compose.example.yaml", "-f", "compose.observability.yaml",
    "-f", "scripts/ingress-access-log.fixture.yaml", "--profile", "observability", ...args);
  try {
    const openssl = process.env.HLOG_TEST_OPENSSL || (process.platform === "win32" ? "C:/Program Files/Git/usr/bin/openssl.exe" : "openssl");
    await exec(openssl, ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1",
      "-subj", "/CN=" + adminHost, "-addext", "subjectAltName=DNS:" + adminHost, "-keyout", join(scratch, "admin.key"), "-out", cert]);
    const tls = { ca: await readFile(cert), servername: adminHost };
    const config = await docker(...base, "config", "--format", "json", "hlog-nginx");
    env.HLOG_LOG_TEST_IMAGE = JSON.parse(config.stdout).services["hlog-nginx"].image;
    await compose("up", "-d", "--no-deps", "log-test-upstream");
    await compose("up", "-d", "--wait", "--wait-timeout", "60", "--no-deps", "hlog-nginx", "hlog-admin-nginx", "monitoring-gateway");
    for (const [service, port] of [["hlog-nginx", 80], ["hlog-admin-nginx", 443], ["monitoring-gateway", 8080]]) {
      await t.test(service, async () => {
        const admin = port === 443;
        const gateway = port === 8080;
        const id = (await compose("ps", "-q", service)).stdout.trim();
        await docker("exec", id, "nginx", "-t");
        const address = (await compose("port", service, String(port))).stdout.trim();
        const origin = (admin ? "https://" : "http://") + address;
        const prefix = admin ? "/admin" : "";
        const cases = gateway ? [["/api/health", 200], ["/metrics", 404], ["/probe", 404]] : [
          [prefix + "/ok/c1-person", 200], [prefix + "/denied/c1-person", 401],
          [prefix + "/missing/c1-person", 404], [prefix + "/unavailable/c1-person", 502],
          ...(admin ? [["/private/c1-person", 404]] : [["/admin", 404], ["/api/internal", 404], ["/metrics", 404]]),
        ];
        const before = await docker("logs", id);
        for (const [path, status] of cases) assert.equal(await request(origin, path, admin ? tls : undefined), status, path);
        // Flush completed requests before taking the final stdout and stderr snapshots.
        await docker("stop", id);
        const after = await docker("logs", id);
        const access = after.stdout.slice(before.stdout.length).trim();
        if (gateway) {
          assert.equal(access, "");
          return;
        }
        const diagnostics = after.stderr.slice(before.stderr.length);
        assert.match(diagnostics, /upstream prematurely closed connection/);
        assert.ok(!diagnostics.includes(markers.authorization) && !diagnostics.includes("c1-cookie"));
        const context = ["client:", "upstream:", "c1-person", "c1-search", "c1-referrer"];
        t.diagnostic(service + " stderr markers: " + context.filter(marker => diagnostics.includes(marker)).join(", "));
        const inputs = { ...markers, path: "c1-person", query: "c1-search", username: "c1-owner" };
        assert.deepEqual(Object.keys(inputs).filter(key => access.includes(inputs[key])), []);
        const lines = access.split(/\r?\n/);
        assert.equal(lines.length, cases.length);
        for (const [index, line] of lines.entries()) {
          assert.ok(new RegExp("^status=" + cases[index][1] + " request_time=[0-9]+\\.[0-9]{3}$").test(line),
            "each access record must contain only the expected status and elapsed seconds");
        }
        const policy = await docker("inspect", "--format", "{{json .HostConfig.LogConfig}}", id);
        assert.deepEqual(JSON.parse(policy.stdout), { Type: "json-file", Config: { "max-size": "10m", "max-file": "3" } });
      });
    }
  } finally {
    try {
      if (env.HLOG_LOG_TEST_IMAGE) await compose("down", "--timeout", "2");
    } finally {
      await rm(scratch, { recursive: true, force: true });
    }
  }
});

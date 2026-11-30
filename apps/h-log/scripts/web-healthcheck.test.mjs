import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import test from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { promisify } from "node:util";

const exec = promisify(execFile);
const app = resolve(import.meta.dirname, "..");
const docker = (...args) => exec("docker", args, { cwd: app });

test("the web healthcheck checks HTTP without rendering Home or following redirects", async () => {
  const config = await docker("compose", "-p", "hlog-health-config", "--env-file", "deploy/env.dev",
    "-f", "compose.yaml", "config", "--no-env-resolution", "--format", "json", "hlog-web");
  const [mode, ...probe] = JSON.parse(config.stdout).services["hlog-web"].healthcheck.test;
  const command = mode === "CMD-SHELL" ? ["sh", "-c", ...probe] : probe;
  const dockerfile = await readFile(resolve(app, "Dockerfile"), "utf8");
  const image = dockerfile.match(/^FROM (\S+) AS deps$/m)[1];
  const listener = `
    const http = require('node:http');
    const statuses = [200, 302, 503];
    http.createServer((req, res) => {
      console.log(req.method, req.url);
      res.statusCode = statuses.shift() ?? 200;
      if (res.statusCode === 302) res.setHeader('Location', '/');
      res.end();
    }).listen(3000, '127.0.0.1', () => console.log('listening'));
  `;
  const id = (await docker("run", "-d", "--rm", "--network", "none", image, "node", "-e", listener)).stdout.trim();
  try {
    for (let attempt = 0; !(await docker("logs", id)).stdout.includes("listening"); attempt++) {
      assert.ok(attempt < 50, "test listener did not start");
      await delay(100);
    }
    const check = () => docker("exec", id, ...command);
    await check();
    assert.deepEqual((await docker("logs", id)).stdout.trim().split(/\r?\n/), ["listening", "HEAD /icon.svg"]);
    await assert.rejects(check(), { code: 1 });
    await assert.rejects(check(), { code: 1 });
    assert.deepEqual((await docker("logs", id)).stdout.trim().split(/\r?\n/), ["listening", ...Array(3).fill("HEAD /icon.svg")]);
  } finally {
    await docker("rm", "-f", id);
  }
  await assert.rejects(docker("run", "--rm", "--network", "none", image, ...command), { code: 1 });
});

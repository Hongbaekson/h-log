import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";
import { fileURLToPath } from "node:url";

test("Compose gives each service only its intended development DB login", () => {
  const cwd = fileURLToPath(new URL("../", import.meta.url));
  const env = { ...process.env, HLOG_RUNTIME_ENV_FILE: "./deploy/env.dev",
    HLOG_AUTO_PUBLISH_ENV_FILE: "./deploy/env.dev", HLOG_POSTGRES_ENV_FILE: "./deploy/postgres.env.dev",
    HLOG_MIGRATOR_ENV_FILE: "./deploy/migrator.env.dev" };
  const { services } = JSON.parse(execFileSync("docker", ["compose", "-p", "hlog-b1-config",
    "--env-file", "./deploy/env.dev", "-f", "compose.yaml", "--profile", "*", "config", "--format", "json"], { cwd, env }));
  const database = services["hlog-postgres"].environment;
  for (const [service, role] of Object.entries({
    "hlog-web": "hlog_runtime", "hlog-worker": "hlog_runtime", "hlog-auto-publish": "hlog_runtime",
    "hlog-migrate": "hlog_migrator", "hlog-dry-run": "hlog_migrator",
  })) {
    const settings = services[service].environment;
    const url = new URL(settings.DATABASE_URL);
    assert.equal(url.username, role, service);
    assert.equal(url.pathname, "/" + database.POSTGRES_DB);
    const runtime = role === "hlog_runtime";
    const expected = runtime ? database.HLOG_RUNTIME_DB_PASSWORD : database.HLOG_MIGRATOR_DB_PASSWORD;
    const other = runtime ? database.HLOG_MIGRATOR_DB_PASSWORD : database.HLOG_RUNTIME_DB_PASSWORD;
    assert(url.password && decodeURIComponent(url.password) === expected, service);
    for (const value of Object.values(settings)) {
      assert(!value.includes(database.POSTGRES_PASSWORD) && !value.includes(other), service);
    }
  }
  assert.equal(new Set([database.POSTGRES_PASSWORD, database.HLOG_RUNTIME_DB_PASSWORD, database.HLOG_MIGRATOR_DB_PASSWORD]).size, 3);
});

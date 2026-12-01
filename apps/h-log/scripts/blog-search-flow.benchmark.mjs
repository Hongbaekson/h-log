// Run against a disposable loopback app and empty migrated DB with pg_stat_statements.
// The app must connect as a separate read role so fixture/measurement SQL is excluded.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import pg from "pg";
import { buildSearchPage } from "../lib/blog-search.ts";
import { projectionContext } from "../lib/public-read-model.ts";
import { runLocalProjection } from "../lib/public-read-rebuild.ts";
import { projectedSearchPage } from "../lib/public-blog-search.ts";
import { withBlogReadSnapshot } from "../lib/public-blog-projection.ts";
import { savePerformanceCorpus } from "./blog-search-fixture.mjs";
import { localDatabaseUrl } from "./public-read-rebuild.mjs";
import { BUDGETS, makeBlogFixture, statistics } from "./performance-fixtures.mjs";

test("F1 corpus, eight concurrent searches, 32 samples per cache condition", {
  skip: process.env.HLOG_SEARCH_BENCHMARK !== "1",
}, async t => {
  const origin = new URL(process.env.HLOG_SEARCH_HTTP_ORIGIN);
  assert.equal(origin.href, "http://127.0.0.1:" + origin.port + "/");
  const pool = new pg.Pool({ connectionString: localDatabaseUrl(process.env.DATABASE_URL) });
  t.after(() => pool.end());
  const { rows: [db] } = await pool.query("select shobj_description(oid,'pg_database') label from pg_database where datname=current_database()");
  assert.equal(db.label, "hlog-public-read-local-v1");
  assert.equal((await pool.query("select count(*)::int n from posts")).rows[0].n, 0);
  const role = process.env.HLOG_SEARCH_APP_ROLE;
  assert(role && role !== new URL(pool.options.connectionString).username);

  const store = makeBlogFixture(1000);
  await savePerformanceCorpus(pool, store);
  await runLocalProjection(pool, { command: "rebuild", kind: "all", confirmOwnedLocal: true, maxSeconds: 600 });
  await pool.query("vacuum analyze public_read_entries");
  await pool.query("analyze");
  const expected = JSON.parse(JSON.stringify(buildSearchPage(store, { query: "Redis" }, 6, [])));
  const reference = JSON.parse(await readFile(new URL("../.codex/docs/harness/performance-baseline-2026-11-13.json", import.meta.url)));
  const baseline = reference.http.find(row => row.count === 1000 && row.concurrency === 8 && row.path === "/api/search?q=Redis");
  const limits = Object.fromEntries(["p50", "p95"].map(p => {
    const budget = BUDGETS["request_" + p + "_ms"];
    return [p, Math.max(...baseline[p]) * budget.ratio + budget.allowance];
  }));

  async function counters() {
    const { rows } = await pool.query(`select query, calls::int, rows::int from pg_stat_statements
      where dbid=(select oid from pg_database where datname=current_database()) and userid=(select oid from pg_roles where rolname=$1)`, [role]);
    const reads = rows.filter(row => /^\s*(select|with)\b/i.test(row.query));
    return { calls: reads.reduce((n,r) => n+r.calls,0), bodies: reads.filter(r => /select post_versions\.\*|select to_jsonb\(v\)/i.test(r.query)).reduce((n,r) => n+r.rows,0) };
  }
  let id = 0;
  async function request(query, cached) {
    const start = performance.now();
    const res = await fetch(new URL("/api/search?" + new URLSearchParams({q:query}), origin), {
      headers: {"x-real-ip":"search-bench-"+id++}, redirect: "error", signal: AbortSignal.timeout(20000),
    });
    const body = await res.text(), elapsed = performance.now() - start;
    assert.equal(res.status, 200);
    const actual = JSON.parse(body);
    assert.equal(actual.cached, cached, query);
    assert.deepEqual({results:actual.results,pagination:actual.pagination}, expected);
    return elapsed;
  }
  // Distinct cold keys with the same score, ranking and result cards as the F1 query.
  const words = ["Redis","PostgreSQL","성능","메시지","확인","처리"];
  const cold = words.flatMap(a => words.flatMap(b => words.map(c => [a,b,c].join(" ")))).slice(0,32);
  await request("Redis", false);
  for (const [name,queries] of [["miss",cold], ["hit",Array(32).fill("Redis")]]) {
    const before = await counters(), times = [];
    let next = 0;
    await Promise.all(Array.from({length:8},async () => {
      while (next < queries.length) times.push(await request(queries[next++],name === "hit"));
    }));
    const after = await counters(), {median,p95} = statistics(times,true);
    const reads = (after.calls-before.calls)/32, bodies = after.bodies-before.bodies;
    t.diagnostic(JSON.stringify({name,n:times.length,p50:median,p95,limits,reads,bodies}));
    assert(reads >= 1 && bodies === 0);
    assert(median <= limits.p50 && p95 <= limits.p95);
  }

  // Dedicated pg connection, same transaction and page as the HTTP reader. Count incoming
  // protocol bytes including transaction commands, excluding the connection handshake.
  const client = await pool.connect();
  try {
    let previous;
    for (const name of ["miss","hit"]) {
      const before = client.connection.stream.bytesRead;
      const page = await withBlogReadSnapshot({connect: async () => ({query: client.query.bind(client), release() {}})},
        c => projectedSearchPage(c, { query:"Redis",pageSize:6 }, projectionContext(), previous));
      previous = page.cache;
      assert.equal(page.hit,name === "hit");
      t.diagnostic(JSON.stringify({name,dbResponseBytes:client.connection.stream.bytesRead-before}));
    }
  } finally { client.release(); }
});

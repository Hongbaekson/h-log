// Opt in only with a labelled, migrated, empty loopback database and its projected app.
import assert from "node:assert/strict";
import test from "node:test";
import pg from "pg";
import { buildSearchPage } from "../lib/blog-search.ts";
import { createPostgresBlogRepository } from "../lib/blog-postgres-repository.ts";
import { runLocalProjection } from "../lib/public-read-rebuild.ts";
import { aggregate, articles, corpus, source } from "./blog-search-fixture.mjs";
import { localDatabaseUrl } from "./public-read-rebuild.mjs";

test("HTTP search preserves the frozen questions, pagination and current publication", {
  skip: process.env.HLOG_SEARCH_HTTP_TEST !== "1",
}, async t => {
  const origin = new URL(process.env.HLOG_SEARCH_HTTP_ORIGIN);
  assert.equal(origin.href, "http://127.0.0.1:" + origin.port + "/");
  const pool = new pg.Pool({ connectionString: localDatabaseUrl(process.env.DATABASE_URL) });
  t.after(() => pool.end());
  const { rows: [db] } = await pool.query("select shobj_description(oid,'pg_database') label from pg_database where datname=current_database()");
  assert.equal(db.label, "hlog-public-read-local-v1");
  assert.equal((await pool.query("select count(*)::int n from posts")).rows[0].n, 0);
  const repository = createPostgresBlogRepository(pool);
  for (const post of articles) await repository.savePost(post);
  const rebuild = () => runLocalProjection(pool, { command: "rebuild", kind: "all", confirmOwnedLocal: true });
  await rebuild();

  let request = 0;
  async function get(query, tag = "", page = 1) {
    const params = new URLSearchParams({ q: query, tag, page: String(page) });
    const response = await fetch(new URL("/api/search?" + params, origin), {
      headers: { "x-real-ip": "fixture-" + request++ }, redirect: "error", signal: AbortSignal.timeout(10000),
    });
    assert.equal(response.status, 200, query);
    assert.match(response.headers.get("cache-control"), /no-store/);
    return response.json();
  }
  for (const { q, baselineTop3 } of Object.values(corpus.questions).flat()) {
    for (const [tag, page] of [["", 1], ["postgres", 2], ["웹", 1]]) {
      const actual = await get(q, tag, page);
      const expected = buildSearchPage(source, { query: q, tag, page }, 6, []);
      assert.deepEqual(actual.results, JSON.parse(JSON.stringify(expected.results)), q);
      assert.deepEqual(actual.pagination, expected.pagination, q);
      if (!tag) assert.deepEqual(actual.results.slice(0, 3).map(r => [r.postId, r.score]), baselineTop3);
    }
  }
  // Cross the six-card boundary as well as testing out-of-range page clamping above.
  for (let i = 0; i < 8; i++) await repository.savePost(aggregate({ ...corpus.posts[0], id: "paging-" + i }));
  await rebuild();
  const second = await get("90%", "postgres", 2);
  assert.deepEqual(second.results.map(r => r.slug), ["paging-5", "paging-6", "paging-7"]);
  assert.equal(second.pagination.totalItems, 9);
  assert.equal((await get("90%", "postgres", 2)).cached, true);
  await pool.query("update posts set status='retracted' where id='paging-6'");
  const withdrawn = await get("90%", "postgres", 2);
  assert.equal(withdrawn.cached, false);
  assert.deepEqual(withdrawn.results.map(r => r.slug), ["paging-5", "paging-7"]);
  assert.equal((await get("90%", "postgres", 2)).cached, true);
  await repository.savePost(aggregate({ ...corpus.posts[0], id: "paging-7", title: "새 글", body: "교체 본문", version: 2 }));
  const changed = await get("90%", "postgres", 2);
  assert.equal(changed.cached, false);
  assert.deepEqual(changed.results.map(r => r.slug), ["paging-5"]);
  assert.deepEqual((await get("교체")).results.map(r => r.slug), ["paging-7"]);
});

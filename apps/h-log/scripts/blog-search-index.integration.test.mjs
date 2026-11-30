import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import pg from "pg";
import { createPostVersionContentFromMarkdown } from "../lib/blog-content-model.ts";
import { createPostgresBlogRepository } from "../lib/blog-postgres-repository.ts";
import { searchPublishedBlogPosts } from "../lib/blog-search.ts";
import { fingerprint, projectionContext } from "../lib/public-read-model.ts";
import { runLocalProjection } from "../lib/public-read-rebuild.ts";
import { readBlogSearchCandidates } from "../lib/public-blog-search.ts";
import { runBlogMigrations } from "./blog-migrations.mjs";
import { localDatabaseUrl } from "./public-read-rebuild.mjs";
import { makeBlogFixture, statistics } from "./performance-fixtures.mjs";

const corpus = JSON.parse(await readFile(new URL("./fixtures/blog-search-ko-v1.json", import.meta.url)));
const stamp = corpus.reviewedOn + "T00:00:00.000Z";
function aggregate({ id, version, title, body, tags }) {
  const versionId = id + "-v" + version;
  return {
    post: { id, slug: id, title, description: title, articleMode: "document_analysis", status: "published",
      currentVersionId: versionId, createdAt: stamp, updatedAt: stamp, publishedAt: stamp, unpublishedAt: null, retractedAt: null },
    version: { ...createPostVersionContentFromMarkdown(body), id: versionId, postId: id, title, description: title,
      versionNo: version, createdAt: stamp, createdBy: "admin", personaVersionId: null, researchPackId: null },
    tags: tags.map((tag, i) => ({ id: id + "-tag-" + i, postId: id, tag, createdAt: stamp })),
    sources: [], assets: [], publishJobs: [],
  };
}

const articles = corpus.posts.map(aggregate);
const source = { posts: articles.map(a => a.post), versions: articles.map(a => a.version), tags: articles.flatMap(a => a.tags), sources: [], assets: [] };
function candidates(store, q) {
  return searchPublishedBlogPosts(store, { query: q, limit: store.posts.length })
    .map(({ postId, slug, keywordScore, score, tags }) => ({ postId, slug, keywordScore, score, tags }));
}

test("frozen Korean search baseline uses literal substrings, alias tags and score/slug order", () => {
  assert.equal(fingerprint(corpus.posts), corpus.reviewedCorpusHash, "corpus changed: review answers before grading");
  const ids = q => candidates(source, q).map(r => r.postId);
  assert.deepEqual(ids("  pOstGREsQL   복원 "), ["backup", "restore"]);
  assert.deepEqual(ids("CPU"), []);
  assert.deepEqual(ids("ＣＰＵ"), ["trace"]);
  assert.deepEqual(ids("next.js"), ["cache"]);
  assert.deepEqual(ids("a_b"), ["trace"]);
  assert.deepEqual(ids("90%"), ["backup"]);
  assert.deepEqual(ids("path\\file"), ["trace"]);
  assert.deepEqual(candidates(source, "백업 복구 복구").map(r => [r.postId, r.keywordScore, r.score]),
    [["backup", 1, 0.6], ["restore", 2/3, 0.4]]);
  for (const [split, questions] of Object.entries(corpus.questions)) {
    for (const { q, baselineTop3 } of questions) {
      assert.deepEqual(candidates(source, q).slice(0, 3).map(r => [r.postId, r.score]), baselineTop3, q);
    }
    const answerable = questions.filter(q => q.answers.length);
    const hits = answerable.filter(q => ids(q.q).slice(0, 3).some(id => q.answers.includes(id))).length;
    const negatives = questions.filter(q => !q.answers.length);
    const falsePositives = negatives.filter(q => ids(q.q).length).length;
    const score = [hits, answerable.length, falsePositives, negatives.length];
    assert.deepEqual(score, split === "tuning" ? [3, 4, 1, 2] : [2, 5, 0, 1], split);
  }
});

async function searchDatabase(t) {
  const url = new URL(localDatabaseUrl(process.env.DATABASE_URL));
  const name = "hlog_projection_" + randomUUID().replaceAll("-", "");
  const admin = new pg.Client({ connectionString: new URL("/postgres", url).href });
  await admin.connect();
  try { await admin.query("create database " + name); } catch (error) { await admin.end(); throw error; }
  const pool = new pg.Pool({ connectionString: new URL("/" + name, url).href });
  t.after(async () => {
    await pool.end();
    try { await admin.query("drop database " + name); } finally { await admin.end(); }
  });
  await admin.query("comment on database " + name + " is 'hlog-public-read-local-v1'");
  await runBlogMigrations(pool.options.connectionString);
  return pool;
}

test("indexed candidates agree with the original and can be rebuilt after a version change", {
  skip: process.env.HLOG_PROJECTION_TEST !== "1",
}, async t => {
  const pool = await searchDatabase(t);
  const repository = createPostgresBlogRepository(pool);
  for (const a of articles) await repository.savePost(a);
  const published = await repository.findPublicBlogContent();
  assert.deepEqual(published.posts.map(p => p.currentVersionId).sort(), source.posts.map(p => p.currentVersionId).sort(),
    "published corpus versions changed: review answers before grading");
  const rebuild = context => runLocalProjection(pool, { command: "rebuild", kind: "all", confirmOwnedLocal: true }, context);
  await rebuild();
  const index = await pool.query("select to_regclass('public.public_blog_search_trgm') idx");
  assert.equal(index.rows[0].idx, "public_blog_search_trgm");
  const context = projectionContext();
  const read = (query, tag, ctx = context) => readBlogSearchCandidates(pool, { query, tag }, ctx);
  for (const key of ["search", "searchNormalization", "tags"]) {
    const changed = projectionContext({}, { [key]: context.manifest[key] + 1 });
    assert.notEqual(changed.manifestHash, context.manifestHash);
    assert.equal(await read("복구", null, changed), null);
  }
  for (const q of [...Object.values(corpus.questions).flat().map(q => q.q),
    "백업 복구 복구", "next.js", "90%", "a_b", "path\\file", "ＣＰＵ", "CPU", "__", "%%"]) {
    assert.deepEqual(await read(q), candidates(source, q), q);
  }
  assert.deepEqual(await read("복구", "postgres"), candidates(source, "복구"));
  assert.deepEqual(await read("복구", "웹"), []);
  await pool.query(`update public_read_entries set payload=jsonb_set(payload,'{search,text}','"changed"')
    where source_id='backup' and generation_id=(select active_generation from public_read_state)`);
  assert.equal(await read("백업"), null, "damage must invalidate even a nonmatching row");
  await rebuild();
  assert.deepEqual(await read("x"), []);
  assert.deepEqual(await read("a".repeat(41)), []);
  assert.deepEqual(await read("   "), []);
  assert.deepEqual(await read("bad\0query"), []);
  assert.deepEqual(await read("http://localhost"), []);
  // The source FK checks the version ID but permits a version owned by another post.
  const hidden = aggregate({ ...corpus.posts[0], id: "hidden" });
  await repository.savePost({ ...hidden, post: { ...hidden.post, status: "drafted" } });
  await pool.query("update post_versions set post_id='hidden',version_no=2 where id='backup-v1'");
  assert.deepEqual(await read("백업"), [], "a selected version must still belong to its post");
  await pool.query("update post_versions set post_id='backup',version_no=1 where id='backup-v1'");
  await rebuild();
  await pool.query("delete from public_read_entries where source_id='backup'");
  assert.equal(await read("백업"), null);
  await rebuild();
  assert.deepEqual(await read("백업"), candidates(source, "백업"));
  const next = projectionContext({}, { search: context.manifest.search + 1 });
  assert.equal(await read("백업", null, next), null);
  await rebuild(next);
  assert.deepEqual(await read("백업", null, next), candidates(source, "백업"));
  await repository.savePost(aggregate({ ...corpus.posts[0], title: "교체된 글", body: "새로운 내용", version: 2, tags: ["nextjs"] }));
  assert.equal(await read("90%", null, next), null);
  await rebuild(next);
  assert.deepEqual(await read("90%", null, next), []);
  assert.deepEqual((await read("교체", null, next)).map(r => r.postId), ["backup"]);
  assert.deepEqual((await read("next.js", "nextjs", next)).map(r => r.postId), ["backup", "cache"]);
  assert.deepEqual((await read("next.", null, next)).map(r => r.postId), ["cache"]);
  await pool.query("update posts set status='retracted' where id='backup'");
  assert.deepEqual(await read("교체", null, next), []);
  const privatePolicy = projectionContext({ restrictedTerms: [{ category: "organization_name", value: "Redis" }] });
  assert.equal(await read("redis", null, privatePolicy), null);
  await rebuild(privatePolicy);
  assert.deepEqual(await read("redis", null, privatePolicy), []);
});

test("compare the candidate plan with and without the trigram index on the F1 corpus", {
  skip: process.env.HLOG_PROJECTION_TEST !== "1" || process.env.HLOG_SEARCH_BENCHMARK !== "1",
}, async t => {
  const pool = await searchDatabase(t);
  const store = makeBlogFixture(1000);
  store.posts[997].title += " 선별복원 WALArchive";
  const repository = createPostgresBlogRepository(pool);
  for (const post of store.posts) {
    for (const version of store.versions.filter(v => v.postId === post.id)) {
      await repository.savePost({ post: { ...post, currentVersionId: version.id }, version,
        tags: store.tags.filter(t => t.postId === post.id), sources: store.sources.filter(s => s.postId === post.id),
        assets: [], publishJobs: [] });
    }
  }
  await pool.query("update posts set current_version_id=id||'-v1'");
  const context = projectionContext();
  const receipt = await runLocalProjection(pool, { command: "rebuild", kind: "all", confirmOwnedLocal: true, maxSeconds: 600 }, context);
  await pool.query("vacuum analyze public_read_entries");
  await pool.query("analyze");
  const size = await pool.query("select pg_relation_size('public_blog_search_trgm') bytes");
  t.diagnostic(JSON.stringify({ ready: receipt.counts.ready, rebuildMs: receipt.elapsedMs, indexBytes: Number(size.rows[0].bytes) }));

  let candidateStatement;
  const observed = { connect: async () => {
    const client = await pool.connect();
    return { release: () => client.release(), query: async (sql, args) => {
      const result = await client.query(sql, args);
      if (result.fields.some(f => f.name === "keywordScore")) candidateStatement = [sql, args];
      return result;
    } };
  } };
  for (const index of [true, false]) {
    if (!index) await pool.query("drop index public_blog_search_trgm");
    for (const query of ["WALArchive", "선별복원", "복원", "성능", "없는은하", "97%", "WALArchive 없는은하"]) {
      const result = await readBlogSearchCandidates(observed, { query }, context);
      assert.deepEqual(result, candidates(store, query));
      const [sql, args] = candidateStatement;
      const plan = await pool.query("explain (analyze, buffers) " + sql, args);
      const scans = plan.rows.map(row => row["QUERY PLAN"].trim()).filter(line => /Scan.*(public_blog_search_trgm|on public_read_entries)/.test(line));
      const times = [];
      for (let i = 0; i < 32; i++) {
        const start = performance.now();
        await readBlogSearchCandidates(pool, { query }, context);
        times.push(performance.now() - start);
      }
      const { median, p95 } = statistics(times, true);
      t.diagnostic(JSON.stringify({ index, query, hits: result.length, p50: median, p95, scans }));
    }
  }
});

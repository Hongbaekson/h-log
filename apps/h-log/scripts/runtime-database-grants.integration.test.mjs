import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { execFile } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import test from "node:test";
import pg from "pg";
import { changeAutomationPolicy } from "../lib/blog-automation-policy.ts";
import { createDraftRequestRepository, prepareDraftInput, runDraftRequestOnce } from "../lib/blog-draft-requests.ts";
import { createHermesArticleGenerator } from "../lib/blog-hermes-article-provider.ts";
import { createBlogEditorialRepository } from "../lib/blog-editorial-actions.ts";
import { createPublishJobIdempotencyKey, requiredPublishJobTypes } from "../lib/blog-content-model.ts";
import { runPersistentWorkerOnce } from "../lib/blog-persistent-worker.ts";
import { createPostgresBlogRepository } from "../lib/blog-postgres-repository.ts";
import { readPublicBlogList } from "../lib/public-blog-list.ts";
import { runLocalProjection } from "../lib/public-read-rebuild.ts";
import { makeBlogFixture } from "./performance-fixtures.mjs";

async function fixturePool(t, connectionString) {
  assert(connectionString, "Supply the role's test URL for a disposable B0 database");
  const url = new URL(connectionString);
  assert.equal(url.hostname, "127.0.0.1");
  assert.match(url.pathname, /^\/hlog_projection_b0(?:_[a-z0-9]+)?$/);
  assert.equal(url.search, "");
  const pool = new pg.Pool({ connectionString: url.href });
  t.after(() => pool.end());
  const db = (await pool.query(`select datname, shobj_description(oid,'pg_database') marker
    from pg_database where datname=current_database()`)).rows[0];
  assert.equal(db.datname, url.pathname.slice(1));
  assert.equal(db.marker, "hlog-public-read-local-v1");
  return pool;
}

test("runtime login can serve posts and finish jobs without ownership or DDL privileges", async t => {
  const pool = await fixturePool(t, process.env.HLOG_RUNTIME_TEST_URL);
  const role = (await pool.query(`select rolsuper, rolcreatedb, rolcreaterole, rolreplication, rolbypassrls
    from pg_roles where rolname=current_user`)).rows[0];
  assert(Object.values(role).every(value => value === false), "runtime login must have no cluster administration privileges");
  assert.equal((await pool.query("select pg_has_role(datdba,'USAGE') owns from pg_database where datname=current_database()")).rows[0].owns, false);
  assert.equal((await pool.query("select pg_has_role(nspowner,'USAGE') owns from pg_namespace where nspname='public'")).rows[0].owns, false);
  assert.equal((await pool.query(`select relname from pg_class where relnamespace='public'::regnamespace
    and relkind in ('r','p','S') and pg_has_role(relowner,'USAGE')`)).rowCount, 0);

  const client = await pool.connect();
  try {
    for (const sql of [
      "create table public.b0_ddl_probe(id integer)", "create temp table b0_temp(id integer)",
      "alter table posts add column b0_probe integer", "truncate posts cascade",
      "update schema_migrations set applied_at=now() where false",
      "update public_read_state set active_generation=null where false",
      "delete from admin_actions where false", "set role hlog_migrator",
    ]) {
      await client.query("begin");
      try { await assert.rejects(client.query(sql), { code: "42501" }, sql); }
      finally { await client.query("rollback"); }
    }
    // PostgreSQL can acknowledge GRANT with a warning and grant nothing.
    await client.query("begin");
    try {
      await client.query("grant select on posts to public");
      assert.equal((await client.query("select has_table_privilege('public','posts','select') granted")).rows[0].granted, false);
    } finally { await client.query("rollback"); }
  } finally { client.release(); }

  const id = randomUUID();
  const fixture = makeBlogFixture(10);
  const post = { ...fixture.posts[0], id, slug: id, currentVersionId: id + "-v1" };
  const version = { ...fixture.versions[0], id: post.currentVersionId, postId: id };
  await createPostgresBlogRepository(pool).savePost({
    post, version, tags: [], sources: [], assets: [],
    publishJobs: [{ id, postId: id, postVersionId: version.id, type: "search_index", importance: "retryable",
      idempotencyKey: createPublishJobIdempotencyKey("search_index", version),
      status: "queued", retryCount: 0, error: null, startedAt: null, finishedAt: null }],
  });
  for (const mode of ["source", "projected"]) {
    const page = await readPublicBlogList(pool, { pageSize: 100 }, undefined, mode);
    assert(page.posts.some(item => item.slug === post.slug));
  }
  const marker = await pool.query("select metadata_revision from public_read_sources where source_id=$1 and kind='blog' and not deleted", [id]);
  assert(Number(marker.rows[0].metadata_revision) > 0);

  const { revision } = (await pool.query("select revision from blog_automation_policy where singleton")).rows[0];
  const command = { commandId: randomUUID(), expectedRevision: revision, generation: false, publication: true, jobs: true, reason: "로컬 권한 검증" };
  const receipt = await changeAutomationPolicy(pool, command);
  assert.equal(receipt.revision, revision + 1);
  assert.deepEqual(await changeAutomationPolicy(pool, command), receipt);
  const job = await runPersistentWorkerOnce({ pool, postId: id, workerId: "b0-test", runAt: new Date().toISOString(),
    environment: { HLOG_BLOG_JOBS_ENABLED: "1", HLOG_BLOG_AUTO_PUBLISH_ENABLED: "1" },
    adapter: { async run() { return { status: "succeeded" }; } },
  });
  assert.equal(job.status, "succeeded");
  assert.equal(job.job.id, id);
});

test("new migrator objects stay private and the migrator can rebuild the projection", async t => {
  const pool = await fixturePool(t, process.env.HLOG_MIGRATOR_TEST_URL);
  const owner = (await pool.query(`select current_user, pg_get_userbyid(relowner) table_owner
    from pg_class where oid='public.posts'::regclass`)).rows[0];
  assert.equal(owner.current_user, "hlog_migrator");
  assert.equal(owner.table_owner, owner.current_user);
  const client = await pool.connect();
  try {
    await client.query("begin");
    await client.query("create table b0_next_table(id bigint generated always as identity)");
    await client.query("create function b0_next_function() returns int language sql as 'select 1'");
    const acl = (await client.query(`select has_table_privilege('hlog_runtime','b0_next_table','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') table_access,
      has_sequence_privilege('hlog_runtime',pg_get_serial_sequence('b0_next_table','id'),'SELECT,USAGE,UPDATE') sequence_access,
      has_function_privilege('hlog_runtime','b0_next_function()','EXECUTE') can_execute`)).rows[0];
    assert.deepEqual(acl, { table_access: false, sequence_access: false, can_execute: false });
  } finally {
    try { await client.query("rollback"); } finally { client.release(); }
  }
  const rebuilt = await runLocalProjection(pool, { command: "rebuild", kind: "all", confirmOwnedLocal: true });
  assert.equal(rebuilt.status, "active");
});

test("the parent saves, publishes and retracts a draft while Hermes receives only its own environment", async t => {
  const pool = await fixturePool(t, process.env.HLOG_RUNTIME_TEST_URL);
  const dir = await mkdtemp(join(tmpdir(), "hlog-hermes-b1-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const command = join(dir, "hermes");
  const settings = { HERMES_HOME: dir, HLOG_HERMES_COMMAND: command, DATABASE_URL: process.env.HLOG_RUNTIME_TEST_URL,
    HLOG_ADMIN_TOKEN: "test-only", POSTGRES_PASSWORD: "test-only", PGPASSWORD: "test-only", HLOG_BLOG_DRAFT_GENERATION_ENABLED: "1",
    HLOG_BLOG_JOBS_ENABLED: "1", HLOG_BLOG_MANUAL_PUBLISH_ENABLED: "1" };
  const previous = { ...process.env };
  Object.assign(process.env, settings);
  t.after(() => {
    for (const key of Object.keys(settings)) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  });
  const source = { id: "source", publisher: "Example", title: "런타임 변경 확인", summary: "공식 릴리스의 변경 사항을 정리합니다.", url: "https://example.com/releases/runtime" };
  const claim = { id: "claim", text: "API 동작이 바뀌었습니다.", type: "api", sourceId: source.id };
  const article = { title: "런타임 변경과 워커 적용 조건", description: "공식 문서를 읽고 적용 조건을 정리해요.", articleMode: "applied_analysis",
    contentMarkdown: "## 변경 내용\n\n" + claim.text, tags: ["운영"], claims: [claim], sources: [source.url],
    evidencePaths: [], personalContextIds: ["context"], publishDecision: "publish", blockReason: null };
  await writeFile(command, `#!/usr/bin/env node
const fs = require("node:fs");
if (["DATABASE_URL","HLOG_RUNTIME_TEST_URL","HLOG_MIGRATOR_TEST_URL","PGPASSWORD","POSTGRES_PASSWORD","HLOG_ADMIN_TOKEN","HLOG_HERMES_COMMAND"].some(k => k in process.env)) process.exit(9);
if (process.env.HERMES_HOME !== __dirname) process.exit(10);
const args = process.argv.slice(2);
if (args.join(" ") === "auth status openai-codex") {
  console.log(fs.existsSync(__dirname + "/logged-out") ? "openai-codex: logged out" : "openai-codex: logged in");
} else {
  const input = JSON.parse(args[args.indexOf("--oneshot")+1].split("\\nINPUT=").at(-1));
  fs.writeFileSync(args[args.indexOf("--usage-file")+1], JSON.stringify({api_calls:1,completed:true,failed:false,cost_status:"included",estimated_cost_usd:0,model:args[args.indexOf("--model")+1],provider:"openai-codex"}));
  console.log(JSON.stringify({...JSON.parse(fs.readFileSync(__dirname + "/article.json")),slug:input.postId}));
}`, { mode: 0o700 });
  await writeFile(join(dir, "article.json"), JSON.stringify(article));
  const preflight = () => promisify(execFile)(process.execPath, ["--experimental-strip-types", "scripts/blog-hermes-auth-preflight.mjs"]);
  await preflight();
  await writeFile(join(dir, "logged-out"), "");
  await assert.rejects(preflight(), /OAuth is not authenticated/);
  await rm(join(dir, "logged-out"));

  const now = new Date().toISOString();
  const prepared = prepareDraftInput({
    personalContextItems: [{ id: "context", category: "H-Log", title: "워커 적용 검토", summary: "공개 자료로 워커 적용을 검토합니다.", allowedUsage: "applied_analysis", publicSafe: true, createdAt: now, updatedAt: now, version: 1 }],
    topicSources: [{ ...source, sourceType: "official_release_note", signals: { backendAutomationFit: true, directVerificationAvailable: true, originalSourceAvailable: true }, relevanceReason: "워커 적용 조건 검토" }],
    researchPackSources: [{ ...source, fetchedAt: now, sourceRole: "official", excerpt: "공식 API 변경", claimMetadata: [{ claimId: claim.id, claimText: claim.text, sourceId: source.id }] }],
  });
  await pool.query("update blog_automation_policy set generation=true, jobs=true where singleton");
  const receipt = await createDraftRequestRepository(pool).submit({ commandId: randomUUID(), inputHash: prepared.hash, reason: "로컬 합성 초안" }, async () => prepared, true);
  const result = await runDraftRequestOnce({ pool, generateArticle: createHermesArticleGenerator(), enabled: true,
    policy: { dailyEstimatedCostLimit: 1, monthlyEstimatedCostLimit: 10 } });
  assert.equal(result.status, "completed");
  const post = (await pool.query("select p.* from posts p join blog_draft_requests r on r.post_id=p.id where r.id=$1", [receipt.requestId])).rows[0];
  assert.equal(post.status, "drafted");
  const editorial = createBlogEditorialRepository(pool, { publishEnabled: true });
  const base = { postId: post.id, expectedCurrentVersionId: post.current_version_id, reason: "합성 검토 완료" };
  const storedSource = (await pool.query("select id from post_sources where post_id=$1", [post.id])).rows[0];
  const saved = await editorial.execute({ ...base, action: "save", commandId: randomUUID(), expectedRevision: 0, expectedStatus: "drafted", versionId: post.current_version_id,
    draft: { title: article.title, description: article.description, contentMarkdown: article.contentMarkdown, evidencePaths: [],
      claims: [{ text: claim.text, type: claim.type, sourceId: storedSource.id, evidencePath: "", evidenceQuote: "" }] } });
  const { content_hash: hash } = (await pool.query("select content_hash from post_versions where id=$1", [saved.versionId])).rows[0];
  const published = await editorial.execute({ ...base, action: "publish", commandId: randomUUID(), expectedRevision: saved.commandRevision,
    expectedStatus: saved.status, versionId: saved.versionId, contentHash: hash, confirmed: true });
  assert.equal(published.status, "publishing");
  const worker = { pool, postId: post.id, workerId: "b1-test", runAt: now, adapter: { async run() { return { status: "succeeded" }; } } };
  for (let i = 0; i < requiredPublishJobTypes.length; i++) {
    assert.equal((await runPersistentWorkerOnce(worker)).status, "succeeded");
  }
  const visible = async () => (await createPostgresBlogRepository(pool).findPublicBlogContent()).posts.some(p => p.id === post.id);
  assert(await visible());
  await editorial.execute({ ...base, expectedCurrentVersionId: saved.versionId, action: "retract", commandId: randomUUID(),
    expectedRevision: published.commandRevision, expectedStatus: "published", versionId: saved.versionId });
  assert.equal(await visible(), false);
  assert.equal((await pool.query("select content_hash from post_versions where id=$1", [saved.versionId])).rows[0].content_hash, hash);
});

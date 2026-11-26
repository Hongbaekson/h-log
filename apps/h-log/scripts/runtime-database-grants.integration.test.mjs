import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import pg from "pg";
import { changeAutomationPolicy } from "../lib/blog-automation-policy.ts";
import { createPublishJobIdempotencyKey } from "../lib/blog-content-model.ts";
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

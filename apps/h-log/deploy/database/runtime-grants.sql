-- Apply as hlog_migrator, the table owner, after db:migrate or a derived table reset.
-- A --no-owner --no-acl restore must first re-establish ownership and default privileges.
BEGIN;
SET LOCAL search_path = pg_catalog, public;
GRANT SELECT ON posts, post_versions, post_tags, post_sources, post_assets,
  publish_jobs, publish_verifications, usage_events, admin_actions, blog_draft_requests,
  blog_automation_policy, brain_notes, brain_note_versions, brain_note_reviews,
  resume_pdf_state, resume_pdf_versions, public_read_state, public_read_sources,
  public_read_generations, public_read_entries TO hlog_runtime;
GRANT SELECT (version) ON schema_migrations TO hlog_runtime;

GRANT INSERT ON posts, post_versions, post_tags, post_sources, post_assets,
  publish_jobs, usage_events, admin_actions, blog_draft_requests, brain_notes,
  brain_note_versions, brain_note_reviews, resume_pdf_versions, public_read_sources TO hlog_runtime;
GRANT UPDATE ON posts, publish_jobs, blog_draft_requests, blog_automation_policy,
  brain_notes, resume_pdf_state TO hlog_runtime;
GRANT UPDATE (tag) ON post_tags TO hlog_runtime;
GRANT UPDATE (research_pack_id, url, title, publisher, source_role, fetched_at, summary, snapshot_hash)
  ON post_sources TO hlog_runtime;
GRANT UPDATE (status, asset_hash, verified_at, path, alt) ON post_assets TO hlog_runtime;
GRANT UPDATE (command_receipt, target_id) ON admin_actions TO hlog_runtime;
GRANT UPDATE (note) ON resume_pdf_versions TO hlog_runtime;

-- Ordinary source writers run the freshness triggers with the caller's privileges.
GRANT UPDATE (source_revision) ON public_read_state TO hlog_runtime;
GRANT UPDATE (metadata_revision, deleted) ON public_read_sources TO hlog_runtime;
GRANT EXECUTE ON FUNCTION public_read_lock(), public_read_mark(text,text),
  public_read_list_hash(text,jsonb), public_read_valid_blog_list(jsonb) TO hlog_runtime;
COMMIT;

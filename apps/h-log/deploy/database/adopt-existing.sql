-- Operator only, with writers stopped. Pass -v source_owner=<verified object owner>.
-- The extension, monitoring schema, unrelated objects and other databases keep their owners.
\set ON_ERROR_STOP on
BEGIN;
SET LOCAL search_path = pg_catalog, public;
\ir database-access.sql
SELECT set_config('hlog.source_owner', :'source_owner', true);
DO $$
DECLARE
  previous_owner oid := current_setting('hlog.source_owner')::regrole;
  migrator oid := 'hlog_migrator'::regrole;
  name text;
  relation regclass;
  routine regprocedure;
BEGIN
  IF to_regclass('public.schema_migrations') IS NULL THEN
    RAISE EXCEPTION 'Expected an existing H-Log migration registry';
  END IF;
  FOREACH name IN ARRAY ARRAY[
    'schema_migrations','posts','post_versions','post_tags','post_sources','post_assets',
    'publish_jobs','usage_events','publish_verifications','admin_actions','brain_notes',
    'brain_note_versions','brain_note_reviews','resume_pdf_versions','resume_pdf_state',
    'blog_draft_requests','blog_automation_policy','public_read_generations','public_read_state',
    'public_read_sources','public_read_entries'
  ] LOOP
    relation := to_regclass(format('public.%I', name));
    IF relation IS NULL THEN CONTINUE; END IF;
    IF NOT EXISTS (SELECT FROM pg_class WHERE oid=relation AND relkind='r' AND relowner IN (previous_owner,migrator)) THEN
      RAISE EXCEPTION 'Unexpected owner or object type for %', name;
    END IF;
    EXECUTE format('ALTER TABLE %s OWNER TO hlog_migrator', relation);
  END LOOP;
  FOREACH name IN ARRAY ARRAY[
    'preserve_brain_history()', 'preserve_resume_pdf_version()', 'public_read_lock()',
    'public_read_mark(text,text)', 'public_read_before_write()', 'public_read_after_write()',
    'public_read_after_truncate()', 'public_read_list_hash(text,jsonb)', 'public_read_valid_blog_list(jsonb)',
    'public_read_search_hash(text,jsonb,jsonb)'
  ] LOOP
    routine := to_regprocedure('public.' || name);
    IF routine IS NULL THEN CONTINUE; END IF;
    IF NOT EXISTS (SELECT FROM pg_proc WHERE oid=routine AND proowner IN (previous_owner,migrator)) THEN
      RAISE EXCEPTION 'Unexpected owner for %', name;
    END IF;
    EXECUTE format('ALTER FUNCTION %s OWNER TO hlog_migrator', routine);
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC', routine);
  END LOOP;
END $$;
COMMIT;

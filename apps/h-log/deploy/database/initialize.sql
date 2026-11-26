-- PostgreSQL image entrypoint (fresh data directory) or an explicit operator cutover.
\set ON_ERROR_STOP on
\set runtime_password ''
\set migrator_password ''
\set bootstrap_password ''
\getenv runtime_password HLOG_RUNTIME_DB_PASSWORD
\getenv migrator_password HLOG_MIGRATOR_DB_PASSWORD
\getenv bootstrap_password POSTGRES_PASSWORD
SELECT length(:'runtime_password') > 0 AND length(:'migrator_password') > 0 AND length(:'bootstrap_password') > 0
   AND :'runtime_password' <> :'migrator_password' AND :'runtime_password' <> :'bootstrap_password'
   AND :'migrator_password' <> :'bootstrap_password' AS distinct_credentials \gset
\if :distinct_credentials
\i /opt/hlog-database/bootstrap.sql
BEGIN;
ALTER ROLE hlog_runtime LOGIN PASSWORD :'runtime_password';
ALTER ROLE hlog_migrator LOGIN PASSWORD :'migrator_password';
COMMIT;
\else
DO $$ BEGIN RAISE EXCEPTION 'Provide separate bootstrap, runtime and migrator credentials'; END $$;
\endif

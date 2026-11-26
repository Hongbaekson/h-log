-- Fresh dedicated database, once as cluster administrator, before db:migrate.
-- Enable LOGIN and install credentials separately. Existing role names abort the transaction.
BEGIN;
CREATE ROLE hlog_migrator NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE ROLE hlog_runtime NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA public;

DO $$ BEGIN
  EXECUTE format('REVOKE CREATE, TEMPORARY ON DATABASE %I FROM PUBLIC', current_database());
END $$;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE, CREATE ON SCHEMA public TO hlog_migrator;
GRANT USAGE ON SCHEMA public TO hlog_runtime;
-- A new migrator-owned function must opt in to runtime execution.
ALTER DEFAULT PRIVILEGES FOR ROLE hlog_migrator REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
COMMIT;

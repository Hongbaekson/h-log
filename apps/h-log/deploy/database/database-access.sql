-- Database-local policy for the two provisioned roles; also needed after recreating a DB.
CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA public;
CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA public;
DO $$ BEGIN
  EXECUTE format('REVOKE CREATE, TEMPORARY ON DATABASE %I FROM PUBLIC', current_database());
END $$;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE, CREATE ON SCHEMA public TO hlog_migrator;
GRANT USAGE ON SCHEMA public TO hlog_runtime;
ALTER DEFAULT PRIVILEGES FOR ROLE hlog_migrator REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

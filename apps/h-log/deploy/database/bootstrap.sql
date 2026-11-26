-- Fresh dedicated database, once as cluster administrator, before db:migrate.
-- Enable LOGIN and install credentials separately. Existing role names abort the transaction.
BEGIN;
CREATE ROLE hlog_migrator NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE ROLE hlog_runtime NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
\ir database-access.sql
COMMIT;

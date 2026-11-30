-- The current-version projector owns the normalized text. Only blog documents are indexed.
create extension if not exists pg_trgm with schema public;
create or replace function public_read_search_hash(result text, document jsonb, tags jsonb)
returns bytea language sql immutable as $$
  select sha256(convert_to('h-log/public-read-search/v1:' || jsonb_build_array(result, document, tags)::text, 'UTF8'))
$$;
alter table public_read_entries add column search_hash bytea;
-- NULL marks an unverified document, including old generations. A verified exclusion has empty text.
alter table public_read_entries add column search_text text collate "C" generated always as (
  case when kind='blog' and search_hash=public_read_search_hash(result, payload->'search', list_payload->'tags')
    then case when result='excluded' then '' else payload #>> '{search,text}' end end
) stored;
create index public_blog_search_trgm on public_read_entries using gin (search_text gin_trgm_ops)
  where kind='blog' and result='ready';

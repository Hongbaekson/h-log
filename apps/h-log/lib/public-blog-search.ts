import type { Pool } from "pg";
import { blogSearchScore, compareSearchResults, DEFAULT_BLOG_SEARCH_REQUEST_POLICY, isAbnormalSearchQuery, normalizeSearchQuery } from "./blog-search.ts";
import { blogTagSearchSpellings, normalizeBlogTag } from "./blog-tags.ts";
import type { ProjectionContext } from "./public-read-model.ts";
import { withPublicReadSnapshot } from "./public-read-transaction.ts";

type Candidate = { postId: string; slug: string; tags: string[]; keywordScore: number; score: number };

// null is a projection miss. [] is a completed search with no matches.
export async function readBlogSearchCandidates(pool: Pool, input: { query: string; tag?: string | null }, context: ProjectionContext): Promise<Candidate[] | null> {
  const query = normalizeSearchQuery(input.query);
  const tag = normalizeBlogTag(input.tag ?? "");
  if (query.length < DEFAULT_BLOG_SEARCH_REQUEST_POLICY.minQueryLength || isAbnormalSearchQuery(query)
    || [query, tag].some(value => value.includes("\0") || !value.isWellFormed())) return [];

  const tokens = query.split(" ");
  const tagTokens = tokens.map(token => normalizeSearchQuery(normalizeBlogTag(token)));
  const patterns = [...new Set(tokens.flatMap(blogTagSearchSpellings))]
    .map(term => "%" + term.replace(/[\\%_]/g, "\\$&") + "%");

  return withPublicReadSnapshot(pool, async client => {
    const generation = await client.query<{ id: string }>(`
      select g.id from public_read_state st join public_read_generations g on g.id=st.active_generation
      where st.id=1 and st.writer_protocol=1 and g.status='active' and g.source_epoch=st.source_epoch
        and g.version_manifest=$1::jsonb and g.policy_fingerprint=$2
        and not exists (
          select 1 from posts p join post_versions v on v.id=p.current_version_id and v.post_id=p.id
          left join public_read_sources s on s.kind='blog' and s.source_id=p.id and not s.deleted
          left join public_read_entries e on e.generation_id=g.id and e.kind='blog' and e.source_id=p.id
            and e.source_version=v.id and e.metadata_revision=s.metadata_revision
          where p.status='published' and e.search_text is null)`, [context.manifest, context.policyFingerprint]);
    if (!generation.rowCount) return null;

    // LIKE can use the trigram index. Recheck literal substrings and exact tag aliases
    // so extra spellings in ordinary prose do not increase the keyword score.
    const { rows } = await client.query<Omit<Candidate, "score">>(`
      select p.id as "postId", p.slug, e.list_payload->'tags' as tags, hits.n::float8/cardinality($3::text[]) as "keywordScore"
      from public_read_entries e
      join posts p on p.id=e.source_id and p.status='published' and p.current_version_id=e.source_version
      join post_versions v on v.id=p.current_version_id and v.post_id=p.id
      cross join lateral (select count(*) as n from unnest($3::text[], $4::text[]) as t(token, alias)
        where strpos(e.search_text,t.token)>0 or (e.payload #> '{search,tags}') ? t.alias) hits
      where e.kind='blog' and e.result='ready' and e.generation_id=$1 and e.search_text like any($2::text[])
        and ($5::text='' or (e.list_payload->'tags') ? $5) and hits.n>0`,
    [generation.rows[0].id, patterns, tokens, tagTokens, tag]);
    return rows.map(row => ({ ...row, score: blogSearchScore(row.keywordScore) })).sort(compareSearchResults);
  });
}

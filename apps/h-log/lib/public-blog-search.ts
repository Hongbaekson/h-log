import type { Pool, PoolClient } from "pg";
import { blogSearchScore, compareSearchResults, DEFAULT_BLOG_SEARCH_REQUEST_POLICY, isAbnormalSearchQuery, normalizeSearchQuery,
  scoreBlogSearchDocument, searchPagination, type BlogSearchResult, type SearchPageCache, type SearchPageOptions, type SearchPageRead } from "./blog-search.ts";
import { blogTagSearchSpellings, normalizeBlogTag } from "./blog-tags.ts";
import { fingerprint, type ProjectionContext } from "./public-read-model.ts";
import { prepareBlogProjection, withBlogReadSnapshot } from "./public-blog-projection.ts";
import type { PublicBlogListItem } from "./blog-public.ts";
import { verifyPublicBlogThumbnail } from "./blog-thumbnails.ts";

type Candidate = Pick<BlogSearchResult, "postId" | "slug" | "tags" | "keywordScore" | "score">;
type Projection = Awaited<ReturnType<typeof prepareBlogProjection>>;
type SearchInput = Pick<SearchPageOptions, "query" | "tag">;

function searchTerms(input: SearchInput) {
  const query = normalizeSearchQuery(input.query);
  const tag = normalizeBlogTag(input.tag ?? "");
  if (query.length < DEFAULT_BLOG_SEARCH_REQUEST_POLICY.minQueryLength || isAbnormalSearchQuery(query)
    || [query, tag].some(value => value.includes("\0") || !value.isWellFormed())) return null;
  return { query, tag, tokens: query.split(" ") };
}

async function missingDocuments(client: PoolClient, generation: string | null) {
  return (await client.query<{ id: string; current_version_id: string; metadata_revision: string | null }>(`
    select p.id,p.current_version_id,s.metadata_revision from posts p
    join post_versions v on v.id=p.current_version_id and v.post_id=p.id
    left join public_read_sources s on s.kind='blog' and s.source_id=p.id and not s.deleted
    left join public_read_entries e on e.generation_id=$1 and e.kind='blog' and e.source_id=p.id
      and e.source_version=v.id and e.metadata_revision=s.metadata_revision
    where p.status='published' and e.search_text is null limit 11`, [generation])).rows;
}

async function indexedMatches(client: PoolClient, generation: string | null, terms: NonNullable<ReturnType<typeof searchTerms>>, stale: string[]) {
  if (!generation) return [];
  const { tokens, tag } = terms;
  const tagTokens = tokens.map(token => normalizeSearchQuery(normalizeBlogTag(token)));
  const patterns = [...new Set(tokens.flatMap(blogTagSearchSpellings))].map(term => "%" + term.replace(/[\\%_]/g, "\\$&") + "%");
  const { rows } = await client.query<Omit<Candidate, "score">>(`
    select p.id as "postId", p.slug, e.list_payload->'tags' as tags, hits.n::float8/cardinality($3::text[]) as "keywordScore"
    from public_read_entries e
    join posts p on p.id=e.source_id and p.status='published' and p.current_version_id=e.source_version
    join post_versions v on v.id=p.current_version_id and v.post_id=p.id
    cross join lateral (select count(*) as n from unnest($3::text[], $4::text[]) as t(token, alias)
      where strpos(e.search_text,t.token)>0 or (e.payload #> '{search,tags}') ? t.alias) hits
    where e.kind='blog' and e.result='ready' and e.generation_id=$1 and e.search_text like any($2::text[])
      and ($5::text='' or (e.list_payload->'tags') ? $5) and hits.n>0 and not (p.id=any($6::text[]))`,
  [generation, patterns, tokens, tagTokens, tag, stale]);
  return rows.map(row => ({ ...row, score: blogSearchScore(row.keywordScore) }));
}

// A strict index read is also used to verify a rebuilt generation against the source.
export async function readBlogSearchCandidates(pool: Pool, input: SearchInput, context: ProjectionContext): Promise<Candidate[] | null> {
  const terms = searchTerms(input);
  if (!terms) return [];
  return withBlogReadSnapshot(pool, async client => {
    const projection = await prepareBlogProjection(client, context);
    const generation = projection.state.active_generation;
    if (!projection.compatible || (await missingDocuments(client, generation)).length) return null;
    return (await indexedMatches(client, generation, terms, [])).sort(compareSearchResults);
  });
}

export async function projectedSearchPage(client: PoolClient, options: SearchPageOptions, context: ProjectionContext,
  previous?: SearchPageCache): Promise<SearchPageRead> {
  const terms = searchTerms(options);
  const empty = searchPagination(0, options.page, options.pageSize);
  if (!terms) return { results: [], pagination: empty, hit: false };
  const projection = await prepareBlogProjection(client, context);
  const { state } = projection;
  const generation = projection.compatible ? state.active_generation : null;
  const missing = await missingDocuments(client, generation);
  if (missing.length > 10) throw new Error("projection_fallback_limit");
  const key = generation && !missing.length ? fingerprint([state.source_epoch, generation, state.source_revision,
    context.manifestHash, context.policyFingerprint, terms.query, terms.tag, options.page ?? 1, options.pageSize]) : null;
  const hit = Boolean(previous && key === previous.key);
  let page = hit ? previous : undefined;
  if (!page) {
    const matches = await indexedMatches(client, generation, terms, missing.map(row => row.id));
    for (const row of missing) {
      if (row.metadata_revision === null) throw new Error("projection_marker_missing");
      const { item, search } = await projection.recover({ ...row, metadata_revision: row.metadata_revision });
      if (!item || !search || (terms.tag && !item.tags.includes(terms.tag))) continue;
      const keywordScore = scoreBlogSearchDocument(search, terms.tokens);
      if (keywordScore) matches.push({ postId: row.id, slug: item.slug, tags: item.tags, keywordScore, score: blogSearchScore(keywordScore) });
    }
    matches.sort(compareSearchResults);
    const pagination = searchPagination(matches.length, options.page, options.pageSize);
    const offset = (pagination.currentPage - 1) * pagination.pageSize;
    page = { key: key ?? "", pagination, matches: matches.slice(offset, offset + pagination.pageSize)
      .map(({ postId, slug, keywordScore, score }) => ({ postId, slug, keywordScore, score })) };
  }
  const results = await searchResults(client, projection, page.matches);
  return { results, pagination: page.pagination, cache: key ? page : undefined, hit };
}

async function searchResults(client: PoolClient, projection: Projection, matches: SearchPageCache["matches"]): Promise<BlogSearchResult[]> {
  if (!matches.length) return [];
  const { sql, args } = await projection.visible(matches.map(row => row.slug));
  const { rows } = await client.query<{ id: string; item: PublicBlogListItem }>(sql + " select id,item from visible", args);
  const items = new Map(rows.map(({ id, item }) => [id, item]));
  return Promise.all(matches.map(async match => {
    const item = items.get(match.postId);
    if (!item || item.slug !== match.slug) throw new Error("projection_search_item_missing");
    return { ...match, href: item.href, title: item.title, description: item.description, tags: item.tags, publishedAt: item.publishedAt,
      thumbnail: await verifyPublicBlogThumbnail(item.thumbnail), matchedBy: { keyword: true, vector: false }, matchReason: "keyword", vectorScore: 0 };
  }));
}

import { buildPublishedTagCounts } from "./blog-public.ts";
import { readPublicBlogContent } from "./blog-postgres-repository.ts";
import { getBlogPublicPool, loadPublicBlogContentStore, publicBlogProjectionContext } from "./blog-public-source.ts";
import { buildSearchPage, createBlogSearchRuntimeState, handleBlogSearchApiRequest,
  type BlogSearchApiResponse, type BlogSearchHttpResponse, type SearchPageOptions, type SearchPageCache } from "./blog-search.ts";
import { normalizeBlogTags } from "./blog-tags.ts";
import { verifyBlogThumbnailFiles } from "./blog-thumbnails.ts";
import { projectedSearchPage } from "./public-blog-search.ts";
import { projectedSearchTags } from "./public-blog-list.ts";
import { publicReadMode, withBlogReadSnapshot } from "./public-blog-projection.ts";
import { canonicalJson } from "./public-read-model.ts";
import type { PoolClient } from "pg";

// The page and route may be evaluated in different Next.js module bundles.
const shared = globalThis as typeof globalThis & { hlogSearchState?: ReturnType<typeof createBlogSearchRuntimeState> };
const state = shared.hlogSearchState ??= createBlogSearchRuntimeState();
const policy = { resultLimit: 6 };
type Browse = Omit<SearchPageOptions, "pageSize">;
type Context = ReturnType<typeof publicBlogProjectionContext>;

function httpBody({ guardReason, ...rest }: BlogSearchApiResponse): BlogSearchHttpResponse {
  return { ...rest, reason: guardReason };
}

async function readPage(client: PoolClient, options: SearchPageOptions, context: Context, previous: SearchPageCache | undefined, shadow: boolean,
  source?: Awaited<ReturnType<typeof readPublicBlogContent>>) {
  const candidate = await projectedSearchPage(client, options, context, previous);
  if (!shadow) return candidate;
  const store = source ?? await readPublicBlogContent(client, { privacyScanPolicy: context.policy });
  const original = buildSearchPage(await verifyBlogThumbnailFiles(store), options, options.pageSize, []);
  if (canonicalJson(original) !== canonicalJson({ results: candidate.results, pagination: candidate.pagination })) console.error("public_blog_search_shadow_mismatch");
  return { ...candidate, ...original };
}

export async function publicBlogSearch(clientId: string, browse: Browse) {
  const input = { ...browse, clientId, state, policy };
  const mode = publicReadMode();
  return httpBody(await handleBlogSearchApiRequest(mode === "source" ? { ...input, loadStore: loadPublicBlogContentStore } : {
    ...input, loadPage: (options, previous) => withBlogReadSnapshot(getBlogPublicPool(), client =>
      readPage(client, options, publicBlogProjectionContext(), previous, mode === "shadow")),
  }));
}

// In source/rollback mode privacy filtering needs the originals. Use that same
// snapshot for the initial response so hydration does not request the originals again.
export async function loadSearchShell(browse: Browse, clientId: string) {
  const mode = publicReadMode(), context = publicBlogProjectionContext();
  return withBlogReadSnapshot(getBlogPublicPool(), async client => {
    if (mode === "projected") return { tags: await projectedSearchTags(client, context), initial: undefined };
    const store = await readPublicBlogContent(client, { privacyScanPolicy: context.policy });
    const tags = buildPublishedTagCounts([...Map.groupBy(store.tags, t => t.postId).values()]
      .map(group => ({ tags: normalizeBlogTags(group.map(t => t.tag)) })));
    const input = { ...browse, clientId, state, policy };
    if (mode === "shadow" && canonicalJson(tags) !== canonicalJson(await projectedSearchTags(client, context))) console.error("public_blog_search_tags_shadow_mismatch");
    const result = await handleBlogSearchApiRequest(mode === "source" ? { ...input, loadStore: () => verifyBlogThumbnailFiles(store) } : {
      ...input, loadPage: (options, previous) => readPage(client, options, context, previous, true, store),
    });
    return { tags, initial: httpBody(result) };
  });
}

import "server-only";
import { cache } from "react";
import pg from "pg";
import { mergePublishedBrain } from "./brain-curation.ts";
import { brainCatalog } from "./brain-catalog.ts";
import { brainDetail, brainSearchText, selectPublicBrain, summarizeBrainGraph, type BrainDetail } from "./brain.ts";
import { createBrainRepository, readPublishedBrainGraph, readPublishedBrainNeighborhood } from "./brain-postgres-repository.ts";
import { createBlogPrivacyScanPolicyFromEnvironment } from "./blog-privacy-scanner.ts";
import { getBlogPublicPool, publicBlogProjectionContext } from "./blog-public-source.ts";
import { resolveBrainBlogTitles } from "./brain-blog-sources.ts";
import { withBlogReadSnapshot } from "./public-blog-projection.ts";
import { readBlogTitles } from "./public-blog-detail.ts";
import { resolvePublicSiteOrigin } from "./public-site-origin.ts";

export function getBrainRepository() {
  if (process.env.HLOG_BRAIN_DATABASE_ENABLED !== "1" || !process.env.DATABASE_URL) throw new Error("storage_unavailable");
  const shared = globalThis as typeof globalThis & { hlogBrainPool?: pg.Pool };
  shared.hlogBrainPool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
  return createBrainRepository(shared.hlogBrainPool, createBlogPrivacyScanPolicyFromEnvironment(process.env), selectPublicBrain(brainCatalog));
}

const catalog = selectPublicBrain(brainCatalog);
const dbEnabled = () => process.env.HLOG_BRAIN_DATABASE_ENABLED === "1";

export const loadBrainOverview = cache(async () => {
  const graph = dbEnabled() ? await withBlogReadSnapshot(getBlogPublicPool(), client =>
    readPublishedBrainGraph(client, publicBlogProjectionContext().policy, catalog)) : catalog;
  return summarizeBrainGraph(graph);
});

export const loadBrainDetail = cache(async (id: string): Promise<BrainDetail | undefined> => {
  if (!/^[a-z0-9-]{1,128}$/.test(id)) return;
  const origin = process.env.HLOG_PUBLIC_BASE_URL ? resolvePublicSiteOrigin(process.env.HLOG_PUBLIC_BASE_URL) : undefined;
  async function resolveSources(detail: BrainDetail | undefined, load: Parameters<typeof resolveBrainBlogTitles>[1]) {
    if (!detail) return;
    const { nodes: [node] } = await resolveBrainBlogTitles({nodes:[detail.node], edges:[]}, load, origin);
    return { ...detail, node };
  }
  if (!dbEnabled()) return resolveSources(brainDetail(catalog, id), slugs =>
    withBlogReadSnapshot(getBlogPublicPool(), client => readBlogTitles(client, slugs, publicBlogProjectionContext())));
  return withBlogReadSnapshot(getBlogPublicPool(), async client => {
    const context = publicBlogProjectionContext();
    const graph = await readPublishedBrainNeighborhood(client, id, context.policy, catalog);
    return resolveSources(brainDetail(graph, id), slugs => readBlogTitles(client, slugs, context));
  });
});

export async function loadBrainSearchWords(ids: string[]) {
  const wanted = new Set(ids);
  const base = { nodes: catalog.nodes.filter(node => wanted.has(node.id)), edges: [] };
  const graph = dbEnabled() ? await withBlogReadSnapshot(getBlogPublicPool(), async client => {
    const { rows } = await client.query("select public_node from brain_notes where id = any($1::text[]) and published_revision is not null", [ids]);
    return mergePublishedBrain(base, rows.map(row => row.public_node), publicBlogProjectionContext().policy);
  }) : base;
  // Every query term is whitespace-free. Word order and duplicate words do not
  // affect substring matching, so the search response need not carry prose order.
  return graph.nodes.map(node => [node.id, [...new Set(brainSearchText(node).split(/\s+/))].sort().join(" ")] as const);
}

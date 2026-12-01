import { createPostgresBlogRepository } from "../lib/blog-postgres-repository.ts";
import { readFile } from "node:fs/promises";
import { createPostVersionContentFromMarkdown } from "../lib/blog-content-model.ts";

export const corpus = JSON.parse(await readFile(new URL("./fixtures/blog-search-ko-v1.json", import.meta.url)));
const stamp = corpus.reviewedOn + "T00:00:00.000Z";
export function aggregate({ id, version, title, body, tags }) {
  const versionId = id + "-v" + version;
  return {
    post: { id, slug: id, title, description: title, articleMode: "document_analysis", status: "published",
      currentVersionId: versionId, createdAt: stamp, updatedAt: stamp, publishedAt: stamp, unpublishedAt: null, retractedAt: null },
    version: { ...createPostVersionContentFromMarkdown(body), id: versionId, postId: id, title, description: title,
      versionNo: version, createdAt: stamp, createdBy: "admin", personaVersionId: null, researchPackId: null },
    tags: tags.map((tag, i) => ({ id: id + "-tag-" + i, postId: id, tag, createdAt: stamp })),
    sources: [], assets: [], publishJobs: [],
  };
}

export const articles = corpus.posts.map(aggregate);
export const source = { posts: articles.map(a => a.post), versions: articles.map(a => a.version), tags: articles.flatMap(a => a.tags), sources: [], assets: [] };

export async function savePerformanceCorpus(pool, store) {
  const repository = createPostgresBlogRepository(pool);
  for (const post of store.posts) {
    for (const version of store.versions.filter(v => v.postId === post.id)) {
      await repository.savePost({ post: { ...post, currentVersionId: version.id }, version,
        tags: store.tags.filter(t => t.postId === post.id), sources: store.sources.filter(s => s.postId === post.id),
        assets: [], publishJobs: [] });
    }
  }
  await pool.query("update posts set current_version_id=id||'-v1'");
}

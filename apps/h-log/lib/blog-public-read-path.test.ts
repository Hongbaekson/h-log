import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";

const productionBlogSurfaces = [
  "../app/blog/(index)/page.tsx",
  "../app/blog/[slug]/page.tsx",
  "../app/blog-markdown/[slug]/route.ts",
  "../app/api/search/route.ts",
  "../app/sitemap.xml/route.ts",
  "../app/feed.xml/route.ts",
  "../app/llms.txt/route.ts",
  "../app/llms-full.txt/route.ts",
];
const crawlerSurfaces = productionBlogSurfaces.slice(4);

describe("DB-backed public blog read path", () => {
  it("keeps every production blog surface off the static fixture store", async () => {
    for (const path of productionBlogSurfaces) {
      const source = await readFile(new URL(path, import.meta.url), "utf8");

      assert.doesNotMatch(source, /blog-public-data/);
      if (path === productionBlogSurfaces[0]) {
        assert.match(source, /loadPublicBlogIndex/);
        assert.match(source, /index\.series/);
        assert.doesNotMatch(source, /loadPublicBlogContentStore/);
      } else if (path === productionBlogSurfaces[1]) {
        assert.match(source, /loadPublicBlogDetail\(slug\)/);
        assert.doesNotMatch(source, /loadPublicBlogContentStore/);
      } else if (crawlerSurfaces.includes(path)) {
        const name = path.split("/")[2];
        assert.ok(source.includes(`publicCrawlerResponse("${name}", request)`), path);
        assert.doesNotMatch(source, /buildBlogCrawlerOutputs|loadPublicBlogContentStore/);
      } else if (path === productionBlogSurfaces[2]) {
        assert.match(source, /loadPublicBlogContentStoreBySlug\(slug\)/);
      } else {
        assert.match(source, /publicBlogSearch/);
      }
    }
  });

  it("builds crawler URLs from the configured public origin", async () => {
    const handler = await readFile(new URL("./blog-public-source.ts", import.meta.url), "utf8");
    assert.match(handler, /resolvePublicSiteOrigin\(request.url\)/);
    for (const path of crawlerSurfaces) {
      const source = await readFile(new URL(path, import.meta.url), "utf8");

      assert.match(source, /publicCrawlerResponse/);
    }
  });

  it("keeps the public source free of a test-only content loader", async () => {
    const source = await readFile(
      new URL("./blog-public-source.ts", import.meta.url),
      "utf8",
    );

    assert.doesNotMatch(source, /createBlogPublicContentLoader/);
  });
});

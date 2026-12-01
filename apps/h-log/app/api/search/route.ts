import { type NextRequest, NextResponse } from "next/server";

import { publicBlogSearch } from "@/lib/blog-search-service";
import { parseBlogBrowseParams } from "@/lib/blog-search-ui";
import type { BlogSearchHttpResponse } from "@/lib/blog-search";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const { query, tag, page } = parseBlogBrowseParams({
    q: request.nextUrl.searchParams.get("q") ?? undefined,
    tag: request.nextUrl.searchParams.get("tag") ?? undefined,
    page: request.nextUrl.searchParams.get("page") ?? undefined,
  });
  const response = await publicBlogSearch(getSearchClientId(request), { query, tag, page });
  return NextResponse.json(response, { status: getSearchHttpStatus(response), headers: { "Cache-Control": "private, no-store" } });
}

function getSearchClientId(request: NextRequest): string {
  return request.headers.get("x-real-ip")?.trim() || "local";
}

function getSearchHttpStatus(response: BlogSearchHttpResponse): number {
  if (response.status === "ok") {
    return 200;
  }

  if (
    response.reason === "duplicate_query" ||
    response.reason === "budget_exceeded" ||
    response.reason === "rate_limited"
  ) {
    return 429;
  }

  return 400;
}

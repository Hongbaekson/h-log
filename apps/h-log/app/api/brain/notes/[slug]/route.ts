import { loadBrainDetail } from "@/lib/brain-server";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const headers = { "Cache-Control": "private, no-store" };
  try {
    const detail = await loadBrainDetail((await params).slug);
    return Response.json(detail ?? null, { status: detail ? 200 : 404, headers });
  } catch {
    return Response.json(null, { status: 503, headers });
  }
}

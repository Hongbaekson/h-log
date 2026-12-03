import { brainSearchBatchSize } from "@/lib/brain";
import { loadBrainSearchWords } from "@/lib/brain-server";

export async function GET(request: Request) {
  const ids = (new URL(request.url).searchParams.get("ids") ?? "").split(",");
  const headers = { "Cache-Control": "private, no-store" };
  if (ids.length > brainSearchBatchSize || ids.some(id => !/^[a-z0-9-]{1,128}$/.test(id))) {
    return Response.json(null, { status: 400, headers });
  }
  try {
    return Response.json(await loadBrainSearchWords(ids), { headers });
  } catch {
    return Response.json(null, { status: 503, headers });
  }
}

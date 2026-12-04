import { createHash } from "node:crypto";
import type { BrainOrder } from "./brain-curation.ts";

function invalid(): never { throw new Error("invalid_owner_query"); }
export function checkKeys(params: URLSearchParams, keys: string[]) {
  for (const key of params.keys()) if (!keys.includes(key) || params.getAll(key).length !== 1) invalid();
}
export function ownerRevision(value: string | null) {
  if (!value || !/^[1-9]\d{0,9}$/.test(value) || Number(value) > 2147483647) invalid();
  return Number(value);
}
export function historyBefore(id: string, cursor: string | null) {
  if (cursor === null) return null;
  if (!cursor.startsWith(id + ":")) invalid();
  return ownerRevision(cursor.slice(id.length + 1));
}

const noteId = /^note-[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
type Anchor = { day: string; stamp: string; id: string };
export function ownerListQuery(params = new URLSearchParams()) {
  checkKeys(params, ["q", "order", "after", "revises"]);
  const order = params.get("order") ?? "recent";
  const q = (params.get("q") ?? "").normalize("NFKC").trim().toLowerCase();
  const revises = params.get("revises");
  if (!["recent", "recorded", "event"].includes(order) || q.length > 1000 || q.includes("\0") || (revises !== null && !noteId.test(revises))) invalid();
  const scope = createHash("sha256").update(JSON.stringify([order, q, revises])).digest("hex").slice(0, 16);
  const cursor = params.get("after");
  let anchor: Anchor | null = null;
  if (cursor !== null) {
    const [key, day, stamp, id, ...extra] = cursor.split(":");
    if (extra.length || key !== scope || !/^(?:|z|\d{4}-\d\d-\d\d)$/.test(day) || !/^-?\d{1,18}$/.test(stamp) || !noteId.test(id)) invalid();
    anchor = { day, stamp, id };
  }
  return { order: order as BrainOrder, q, revises, scope, anchor };
}

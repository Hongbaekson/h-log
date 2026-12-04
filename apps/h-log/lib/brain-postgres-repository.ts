import { createHash, randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { suggestBrainLinks, type BrainCandidate, type SuggestionInput } from "./brain-suggestions.ts";
import { ownerListQuery } from "./brain-owner-pages.ts";
import type { BrainGraph } from "./brain.ts";
import { mergePublishedBrain } from "./brain-curation.ts";
import { parseBrainCommand, parseBrainDraft, toPublicBrainNode, type BrainAction, type BrainCommand, type BrainCommandReceipt, type BrainDraft, type BrainNoteSummary, type BrainNotesPage, type BrainHistoryPage, type BrainRevision, type BrainOwnerNote, type BrainSnapshot } from "./brain-capture.ts";
import type { BlogPrivacyScanPolicy } from "./blog-privacy-scanner.ts";
import { brainReviewDetail, parseBrainReview, type BrainReviewEntry, type BrainReviewInput, type BrainReviewItem, type BrainReviewQuery, type BrainReviewQueue } from "./brain-review.ts";

type LockedNote = { id: string; current_revision: number; command_revision: number; created_at: Date };
function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([key, item]) => [key, canonical(item)]));
  return value;
}
export function assertBrainNoteId(id: unknown): asserts id is string {
  if (typeof id !== "string" || !/^note-[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id)) throw new Error("invalid_note_id");
}

// Both reads use the caller's repeatable-read snapshot. Each candidate's complete
// published copy passes the same privacy check as the graph before links are exposed.
export async function readPublishedBrainNeighborhood(reader: Pick<Pool, "query">, id: string, policy: BlogPrivacyScanPolicy, catalog: BrainGraph) {
  const { rows } = await reader.query<{ public_node: BrainSnapshot }>(`
    select n.public_node from brain_notes n where n.published_revision is not null and (
      n.id = $1 or n.public_node->'links' @> jsonb_build_array(jsonb_build_object('target', $1::text))
      or n.id in (select link->>'target' from brain_notes selected
        cross join lateral jsonb_array_elements(selected.public_node->'links') link
        where selected.id = $1 and selected.published_revision is not null))
    order by n.created_at, n.id`, [id]);
  return mergePublishedBrain(catalog, rows.map(row => row.public_node), policy);
}

export async function readPublishedBrainGraph(reader: Pick<Pool, "query">, policy: BlogPrivacyScanPolicy, catalog: BrainGraph) {
  const result = await reader.query<{ public_node: BrainSnapshot }>("select public_node from brain_notes where published_revision is not null order by created_at, id");
  return mergePublishedBrain(catalog, result.rows.map(row => row.public_node), policy);
}

export function createBrainRepository(pool: Pool, policy: BlogPrivacyScanPolicy = {}, catalog: BrainGraph = { nodes: [], edges: [] }) {
  async function withNote(action: BrainAction["action"], id: string | undefined, revision: number, input: BrainCommand, payload: BrainDraft | BrainReviewInput | null, change: (client: PoolClient, note: LockedNote) => Promise<void>): Promise<BrainCommandReceipt> {
    if (id !== undefined) assertBrainNoteId(id);
    if (!Number.isSafeInteger(revision) || (id ? revision < 1 : revision !== 0)) throw new Error("invalid_revision");
    const command = parseBrainCommand(input);
    const fingerprint = createHash("sha256").update(JSON.stringify(canonical({ action, id: id ?? null, revision, commandRevision: command.commandRevision,
      ...(action === "review" ? { review: payload } : { draft: payload }) }))).digest("hex");
    const receipt = { id: id ?? `note-${randomUUID()}`, revision: revision + (action === "save" ? 1 : 0), commandRevision: command.commandRevision + 1 };
    const client = await pool.connect();
    try {
      await client.query("begin");
      await client.query("select public_read_lock()");
      // The unique key waits for a concurrent retry. The reservation and mutation commit together.
      const reserved = await client.query(`insert into admin_actions
        (id, action_type, actor_type, actor_id, target_type, target_id, reason, created_at, command_id, request_fingerprint, command_receipt)
        values ($1, $2, 'admin', 'owner', 'brain_note', $3, $4, now(), $5, $6, $7)
        on conflict (actor_type, actor_id, command_id) where command_id is not null do nothing returning id`,
      [randomUUID(), action, receipt.id, action === "review" ? ((payload as BrainReviewInput).result === "confirmed" ? "manual_review_confirmed" : "manual_review_requested")
        : { save: "private_note_saved", publish: "reviewed_public_copy", unpublish: "public_copy_removed" }[action], command.commandId, fingerprint, JSON.stringify(receipt)]);
      if (!reserved.rowCount) {
        const previous = await client.query<{ request_fingerprint: string; command_receipt: BrainCommandReceipt }>("select request_fingerprint, command_receipt from admin_actions where actor_type = 'admin' and actor_id = 'owner' and command_id = $1", [command.commandId]);
        if (previous.rows[0].request_fingerprint !== fingerprint) throw new Error("command_conflict");
        await client.query("commit");
        return previous.rows[0].command_receipt;
      }
      const result = id
        ? await client.query<LockedNote>("select id, current_revision, command_revision, created_at from brain_notes where id = $1 for update", [id])
        : await client.query<LockedNote>("insert into brain_notes (id) values ($1) returning id, current_revision, command_revision, created_at", [receipt.id]);
      const note = result.rows[0];
      if (!note) throw new Error("note_not_found");
      if (note.current_revision !== revision) throw new Error("revision_conflict");
      if (note.command_revision !== command.commandRevision) throw new Error("command_revision_conflict");
      await change(client, note);
      await client.query("update brain_notes set command_revision = command_revision + 1 where id = $1", [note.id]);
      await client.query("commit");
      return receipt;
    } catch (error) {
      await client.query("rollback");
      throw error;
    } finally { client.release(); }
  }
  return {
    async reviewNote(id: string, revision: number, input: unknown, command: BrainCommand) {
      const review = parseBrainReview(input);
      return withNote("review", id, revision, command, review, async (client, note) => {
        await client.query(`insert into brain_note_reviews (note_id, revision, command_revision, command_id, result, memo)
          values ($1,$2,$3,$4,$5,$6)`, [id, revision, note.command_revision + 1, command.commandId, review.result, review.memo]);
      });
    },
    async listReviewNotes(query: BrainReviewQuery): Promise<BrainReviewQueue> {
      const client = await pool.connect();
      try {
        await client.query("begin isolation level repeatable read read only");
        await client.query("set local statement_timeout = '3s'");
        const { rows } = await client.query<BrainReviewItem>(`with state as (
          select n.id, left(v.draft->>'title',160) as title, n.current_revision as revision,
            n.command_revision as "commandRevision", n.published_revision as "publishedRevision", v.draft,
            r.revision as reviewed_revision, r.result,
            case when r.revision=n.current_revision then r.result when r.revision is not null then 'needs_review' else 'unreviewed' end as status,
            case when r.revision=n.current_revision and r.result='confirmed' then r.recorded_at::text end as "checkedAt"
          from brain_notes n join brain_note_versions v on v.note_id=n.id and v.revision=n.current_revision
          left join lateral (select revision,result,recorded_at from brain_note_reviews where note_id=n.id order by command_revision desc limit 1) r on true
        ), candidates as (
          select s.*, array_remove(array[
            case when jsonb_array_length(coalesce(draft->'questions','[]'::jsonb))>0 then 'questions' end,
            case when not exists (select 1 from jsonb_array_elements(coalesce(draft->'links','[]'::jsonb)) l
              where l->>'target'<>s.id and (l->>'target'=any($1::text[]) or exists(select 1 from brain_notes t where t.id=l->>'target')))
              and not exists (select 1 from brain_notes n join brain_note_versions v on v.note_id=n.id and v.revision=n.current_revision
                where n.id<>s.id and v.draft->'links' @> jsonb_build_array(jsonb_build_object('target',s.id)))
              and not (s.id=any($2::text[])) then 'unlinked' end,
            case when reviewed_revision=revision and result='needs_review' then 'manual' end,
            case when reviewed_revision is not null and reviewed_revision<>revision then 'version_changed' end
          ],null) as reasons from state s
        ) select id,title,revision,"commandRevision","publishedRevision",status,reasons,"checkedAt" from candidates
          where ($3='all' or ($3='attention' and cardinality(reasons)>0 and status<>'confirmed') or status=$3)
            and ($4='all' or $4=any(reasons)) and ($5::text is null or id>$5)
          order by id limit 21`, [catalog.nodes.map(n => n.id), catalog.edges.map(e => e.to), query.status, query.reason, query.after]);
        await client.query("commit");
        return { notes: rows.slice(0, 20), nextCursor: rows.length > 20 ? rows[19].id : null };
      } catch (error) { await client.query("rollback"); throw error; }
      finally { client.release(); }
    },
    async saveDraft(input: unknown, id: string | undefined, revision: number, command: BrainCommand) {
      const draft = parseBrainDraft(input);
      return withNote("save", id, revision, command, draft, async (client, note) => {
        const targets = (draft.links ?? []).map(link => link.target);
        if (targets.length) {
          const records = await client.query<{ id: string }>("select id from brain_notes where id = any($1::text[])", [targets]);
          const known = new Set([...catalog.nodes.map(node => node.id), ...records.rows.map(row => row.id)]);
          if (targets.some(target => target === note.id || !known.has(target))) throw new Error("invalid_link");
        }
        const next = note.current_revision + 1;
        await client.query("insert into brain_note_versions (note_id, revision, draft) values ($1, $2, $3)", [note.id, next, JSON.stringify(draft)]);
        await client.query("update brain_notes set current_revision = $2, updated_at = now() where id = $1", [note.id, next]);
      });
    },
    async publish(id: string, revision: number, confirmed: boolean, command: BrainCommand) {
      if (confirmed !== true) throw new Error("publication_confirmation_required");
      return withNote("publish", id, revision, command, null, async (client, note) => {
        const version = await client.query<{ draft: BrainDraft }>("select draft from brain_note_versions where note_id = $1 and revision = $2", [id, revision]);
        const recordedAt = note.created_at.toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });
        const publicNode = toPublicBrainNode(version.rows[0].draft, id, recordedAt, policy);
        await client.query("update brain_notes set public_node = $2, published_revision = $3, updated_at = now() where id = $1", [id, JSON.stringify(publicNode), revision]);
      });
    },
    async unpublish(id: string, revision: number, command: BrainCommand) {
      return withNote("unpublish", id, revision, command, null, async (client) => {
        await client.query("update brain_notes set public_node = null, published_revision = null, updated_at = now() where id = $1", [id]);
      });
    },
    async getOwnerNote(id: string): Promise<BrainOwnerNote | null> {
      assertBrainNoteId(id);
      const result = await pool.query<{
        current_revision: number; command_revision: number; published_revision: number | null; draft: BrainDraft; created_at: Date; linked: { id: string; title: string }[];
      }>(`select n.current_revision, n.command_revision, n.published_revision, v.draft, n.created_at,
            array(select jsonb_build_object('id', t.id, 'title', tv.draft->>'title')
              from jsonb_array_elements(v.draft->'links') l join brain_notes t on t.id=l->>'target'
              join brain_note_versions tv on tv.note_id=t.id and tv.revision=t.current_revision) as linked
          from brain_notes n join brain_note_versions v on v.note_id=n.id and v.revision=n.current_revision
          where n.id=$1`, [id]);
      const current = result.rows[0];
      if (!current) return null;
      const reviews = await pool.query<Omit<BrainReviewEntry, "recordedAt"> & { recordedAt: Date }>(`select revision, command_revision as "commandRevision", result, memo, recorded_at as "recordedAt"
        from brain_note_reviews where note_id=$1 and command_revision<=$2 order by command_revision desc limit 21`, [id, current.command_revision]);
      const actions = await pool.query(`select action_type as action, command_receipt->'revision' as revision,
        command_receipt->'commandRevision' as "commandRevision", created_at as "createdAt"
        from admin_actions where target_type = 'brain_note' and target_id = $1
        and (command_receipt->>'commandRevision')::integer <= $2
        order by (command_receipt->>'commandRevision')::integer desc limit 20`, [id, current.command_revision]);
      return {
        id, revision: current.current_revision, commandRevision: current.command_revision, publishedRevision: current.published_revision,
        title: current.draft.title, draft: current.draft,
        createdAt: current.created_at.toISOString(), occurredOn: current.draft.occurredOn,
        tags: current.draft.tags, topic: current.draft.topic, links: current.draft.links,
        linked: current.linked,
        actions: actions.rows.map(row => ({ ...row, createdAt: row.createdAt.toISOString() })),
        review: brainReviewDetail(current.current_revision, reviews.rows.map(row => ({ ...row, recordedAt: row.recordedAt.toISOString() }))),
      };
    },
    async getOwnerRevision(id: string, revision: number): Promise<BrainRevision | null> {
      assertBrainNoteId(id);
      const { rows } = await pool.query("select revision, created_at, draft from brain_note_versions where note_id=$1 and revision=$2", [id, revision]);
      return rows.length ? { revision, createdAt: rows[0].created_at.toISOString(), draft: rows[0].draft } : null;
    },
    async listOwnerHistory(id: string, before: number | null = null): Promise<BrainHistoryPage> {
      assertBrainNoteId(id);
      const { rows } = await pool.query("select revision, created_at from brain_note_versions where note_id=$1 and ($2::int is null or revision<$2) order by revision desc limit 21", [id, before]);
      return { versions: rows.slice(0, 20).map(row => ({ revision: row.revision, createdAt: row.created_at.toISOString() })),
        nextCursor: rows.length > 20 ? `${id}:${rows[19].revision}` : null };
    },
    async suggestOwnerLinks(draft: SuggestionInput, currentId?: string) {
      let best: BrainCandidate[] = catalog.nodes;
      let after = "";
      for (;;) {
        const { rows } = await pool.query<BrainCandidate>(`select n.id, v.draft->>'title' as title, v.draft->'tags' as tags, v.draft->>'topic' as topic
          from brain_notes n join brain_note_versions v on v.note_id=n.id and v.revision=n.current_revision
          where n.id>$1 order by n.id limit 100`, [after]);
        const candidates = [...best, ...rows];
        const suggestions = suggestBrainLinks(draft, candidates, currentId);
        if (rows.length < 100) return suggestions;
        const keep = new Set(suggestions.links.map(item => item.id));
        best = candidates.filter(item => keep.has(item.id));
        after = rows[rows.length - 1].id;
      }
    },
    async listOwnerNotes(query = ownerListQuery()): Promise<BrainNotesPage> {
      const { anchor } = query;
      const { rows } = await pool.query<BrainNoteSummary & { day: string; stamp: string }>(`with summaries as (
        select n.id, n.current_revision as revision, n.command_revision as "commandRevision", n.published_revision as "publishedRevision",
          v.draft->>'title' as title, n.created_at as "createdAt", v.draft->>'occurredOn' as "occurredOn", v.draft->'tags' as tags, v.draft->>'topic' as topic,
          case when $1='event' then coalesce(nullif(v.draft->>'occurredOn',''),'z') else '' end as day,
          (extract(epoch from n.created_at)*1000000)::bigint * (case when $1='recent' then -1 else 1 end) as stamp
        from brain_notes n join brain_note_versions v on v.note_id=n.id and v.revision=n.current_revision
        where ($2='' or strpos(lower(normalize(concat(v.draft->>'title',' ',array_to_string(array(select jsonb_array_elements_text(v.draft->'tags')),' ')), NFKC)), $2)>0)
          and ($3::text is null or v.draft->'links' @> jsonb_build_array(jsonb_build_object('target',$3::text,'relation','revises')))
      ) select * from summaries where $4::text is null or (day,stamp,id)>($4,$5::bigint,$6::text)
        order by day, stamp, id limit 21`, [query.order, query.q, query.revises, anchor?.day, anchor?.stamp, anchor?.id]);
      const last = rows[19];
      return { notes: rows.slice(0, 20).map(row => ({
        id: row.id, revision: row.revision, commandRevision: row.commandRevision, publishedRevision: row.publishedRevision,
        createdAt: new Date(row.createdAt).toISOString(), occurredOn: row.occurredOn, title: row.title, tags: row.tags, topic: row.topic,
      })), nextCursor: rows.length > 20 ? [query.scope, last.day, last.stamp, last.id].join(":") : null };
    },
    findPublicGraph() {
      return readPublishedBrainGraph(pool, policy, catalog);
    },
  };
}

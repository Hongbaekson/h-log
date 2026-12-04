"use client";

import { useEffect, useState } from "react";
import type { BrainHistoryPage, BrainNotesPage, BrainRevision } from "@/lib/brain-capture";
import { request } from "./owner-records";

export function useOwnerRead<T>(path: string | null, refresh?: unknown) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{path: string; attempt: number; refresh: unknown; data?: T; error?: string}>();
  useEffect(() => {
    if (path === null) return;
    const controller = new AbortController();
    request<T>(path, undefined, controller.signal).then(data => {
      if (!controller.signal.aborted) setResult({ path, attempt, refresh, data });
    }).catch(() => {
      if (!controller.signal.aborted) setResult({ path, attempt, refresh, error: "기록을 불러오지 못했습니다." });
    });
    return () => controller.abort();
  }, [path, attempt, refresh]);
  const current = result?.path === path && result?.attempt === attempt && result?.refresh === refresh ? result : undefined;
  return { data: current?.data, error: current?.error, retry: () => setAttempt(n => n + 1) };
}

export function PageNav({ cursors, next, go }: { cursors: string[]; next?: string | null; go: (cursors: string[]) => void }) {
  return <div className="capture-actions">
    {cursors.length > 0 && <button type="button" onClick={() => go(cursors.slice(0, -1))}>이전 페이지</button>}
    {next && <button type="button" onClick={() => go([...cursors, next])}>다음 페이지</button>}
  </div>;
}
export function ReadStatus({ error, retry }: { error?: string; retry: () => void }) {
  return error ? <p role="alert">{error} <button type="button" onClick={retry}>다시 불러오기</button></p> : <p role="status">불러오는 중…</p>;
}

export function LaterReflections({ id, open, locked }: { id: string; open: (id: string) => void; locked: boolean }) {
  const [cursors, go] = useState<string[]>([]);
  const params = new URLSearchParams({ revises: id });
  if (cursors.length) params.set("after", cursors.at(-1)!);
  const page = useOwnerRead<BrainNotesPage>("?" + params);
  if (!page.data && !page.error) return null;
  if (!page.error && !cursors.length && !page.data?.notes.length) return null;
  return <section aria-label="이후 회고"><h2>이후 회고</h2>
    {page.error && <ReadStatus {...page} />}
    {page.data?.notes.map(item => <button key={item.id} type="button" disabled={locked} onClick={() => open(item.id)}>{item.title}</button>)}
    <PageNav cursors={cursors} next={page.data?.nextCursor} go={go} />
  </section>;
}

function Versions({ id }: { id: string }) {
  const [cursors, go] = useState<string[]>([]);
  const [selected, select] = useState<number | null>(null);
  const params = new URLSearchParams({ view: "history", id });
  if (cursors.length) params.set("after", cursors.at(-1)!);
  const page = useOwnerRead<BrainHistoryPage>("?" + params);
  const original = useOwnerRead<{ version: BrainRevision }>(selected ? `?id=${id}&revision=${selected}` : null);
  return <>
    {!page.data && <ReadStatus {...page} />}
    <ul>{page.data?.versions.map(version => <li key={version.revision}>
      <button type="button" aria-expanded={selected === version.revision} onClick={() => select(selected === version.revision ? null : version.revision)}>
        v{version.revision} · {new Date(version.createdAt).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" })}
      </button>
      {selected === version.revision && (original.data ? <><h3>{original.data.version.draft.title}</h3><pre>{original.data.version.draft.originalText}</pre></> : <ReadStatus {...original} />)}
    </li>)}</ul>
    <PageNav cursors={cursors} next={page.data?.nextCursor} go={next => { select(null); go(next); }} />
  </>;
}
export function OwnerHistory({ id, revision }: {id: string; revision: number}) {
  const [opened, setOpened] = useState(false);
  return <details className="capture-history" onToggle={event => setOpened(event.currentTarget.open)}>
    <summary>수정 이력 · {revision}개</summary>
    <noscript><a href={`/admin/brain?history=${id}`}>수정 이력 열기</a></noscript>
    {opened && <Versions id={id} />}
  </details>;
}

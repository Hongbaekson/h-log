"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Menu, RotateCcw, Search, X } from "lucide-react";
import { useEffect, useEffectEvent, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import type { BrainSceneHandle } from "./BrainScene";
import { brainBasisLabels, brainKindColors, brainKindLabels, brainRelationLabels, brainTopics, findBrainNode, indexBrainGraph, brainSearchBatchSize, type BrainDetail, type BrainOverview, type BrainKind, type BrainSummary, type BrainRelation, type BrainTopic } from "@/lib/brain";
import { filterBrainGraph, type BrainLayout } from "@/lib/brain-layout";
import { sortBrainNodes, type BrainOrder } from "@/lib/brain-curation";

const BrainScene = dynamic(() => import("./BrainScene"), { ssr: false, loading: () => <p className="mem-loading" role="status">기억의 연결을 펼치는 중…</p> });
const layouts: Record<BrainLayout, string> = { brain: "브레인", free: "자유", topics: "주제별", hierarchy: "계층", timeline: "시간순" };
const motionQuery = "(prefers-reduced-motion: reduce)";
function subscribeMotion(callback: () => void) {
  const media = window.matchMedia(motionQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}
const readMotion = () => window.matchMedia(motionQuery).matches;
const serverMotion = () => true;

function MemoryDialog({ type, onClose, children }: { type: "reader" | "filters"; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    const trigger = document.activeElement as HTMLElement | null;
    const media = window.matchMedia("(max-width: 767px)");
    const show = () => {
      dialog.close();
      if (type === "filters" || media.matches) dialog.showModal(); else dialog.show();
      if (type === "filters") dialog.querySelector<HTMLButtonElement>("button")?.focus({preventScroll:true});
    };
    show();
    media.addEventListener("change", show);
    return () => {
      media.removeEventListener("change", show);
      dialog.close();
      const target = trigger?.isConnected && trigger !== document.body ? trigger : document.querySelector<HTMLInputElement>('.mem-search');
      target?.focus({preventScroll:true});
    };
  }, [type]);
  return <dialog ref={ref} className={type === "reader" ? "mem-detail" : "mem-mobile-dialog"} aria-label={type === "reader" ? "기록 읽기" : "그래프 필터"}
    onCancel={event => { event.preventDefault(); onClose(); }}
    onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); onClose(); } }}
    onClick={event => {
      if (event.target !== event.currentTarget) return;
      const r = event.currentTarget.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) onClose();
    }}>{children}</dialog>;
}

function MemoryNote({ node, related, select, onClose }: BrainDetail & { select: (id: string) => void; onClose: () => void }) {
  return <article aria-label="선택한 기록">
    <header className="mem-detail-header"><div><div className="mem-preview-kicker">{brainKindLabels[node.kind]}</div><h2>{node.title}</h2><p className="mem-summary">{node.summary}</p></div><button type="button" className="mem-round" aria-label="기록 닫기" onClick={onClose}><X size={14} /></button></header>
    <div className="mem-detail-scroll">
    <div className="mem-detail-toolbar"><Link href={`/brain/${node.id}`}>개별 페이지 ↗</Link></div>
    <div className="mem-meta"><span className="mem-badge">{brainTopics[node.topic].label}</span><span className="mem-badge">{brainKindLabels[node.kind]}</span><span className="mem-badge">{related.length}개 연결</span><span className="mem-badge">{brainBasisLabels[node.basis].label}</span></div>
    {node.occurredOn && <p className="mem-status">사건 날짜 <time dateTime={node.occurredOn}>{node.occurredOn}</time></p>}
    <section className="mem-detail-section"><h3 className="mem-detail-title">태그</h3><div className="mem-meta">{node.tags.map(tag => <span className="mem-badge" key={tag}>{tag}</span>)}</div></section>
    {node.sections.map(section => <section className="mem-detail-section" key={section.heading}><h3 className="mem-detail-title">{section.heading}</h3><div className="mem-body">{section.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}</div></section>)}
    <section className="mem-detail-section"><h3 className="mem-detail-title">기록의 근거 · {brainBasisLabels[node.basis].label}</h3><div className="mem-body"><p>{brainBasisLabels[node.basis].description}</p></div></section>
    {node.questions.length > 0 && <section className="mem-detail-section"><h3 className="mem-detail-title">남겨 둔 질문</h3><div className="mem-body">{node.questions.map(question => <p key={question}>{question}</p>)}</div></section>}
    {related.length > 0 && <section className="mem-detail-section" aria-label="연결된 기록"><h3 className="mem-detail-title">연결 노드</h3><div className="mem-list">{related.map(edge => {
      return <button className="mem-row" type="button" key={`${edge.id}-${edge.incoming}-${edge.relation}`} onClick={() => select(edge.id)}><strong>{edge.title}</strong><small>{edge.relation === "revises" && edge.incoming ? "이후 회고" : brainRelationLabels[edge.relation]} · {edge.reason}</small></button>;
    })}</div></section>}
    <section className="mem-detail-section" aria-label="기록의 출처"><h3 className="mem-detail-title">참고한 기록</h3><div className="mem-body">{node.sources.map((source, index) => <p key={index}>{source.href ? <a href={source.href} {...(source.href.startsWith("https:") ? {target:"_blank",rel:"noreferrer","aria-label":`${source.label} (새 창)`} : {})}>{source.label}</a> : source.label}</p>)}{node.sourcesUnavailable && <p role="status">블로그 출처를 확인하지 못했습니다. 잠시 후 <a href={`/brain?note=${node.id}`}>다시 확인해 주세요.</a></p>}<p>정리일 <time dateTime={node.recordedAt}>{node.recordedAt}</time></p></div></section>
    </div>
  </article>;
}

function BrainReader({ id, select, onClose, focusReader }: { id: string; focusReader: () => void; select: (id: string) => void; onClose: () => void }) {
  const [result, setResult] = useState<BrainDetail | "missing" | "error">();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function read() {
      try {
        const response = await fetch(`/api/brain/notes/${encodeURIComponent(id)}`, { cache: "no-store", signal: controller.signal });
        if (!response.ok && response.status !== 404) throw new Error("reader_unavailable");
        const current: BrainDetail | "missing" = response.ok ? await response.json() : "missing";
        if (!controller.signal.aborted) setResult(current);
      } catch {
        if (!controller.signal.aborted) setResult("error");
      }
    }
    void read();
    return () => controller.abort();
  }, [id, attempt]);
  if (result && typeof result === "object") return <MemoryNote {...result} select={select} onClose={onClose} />;
  return <div className="mem-detail-header"><div role="status">
    {result === "missing" ? "공개된 기록을 찾을 수 없습니다." : result === "error" ? "기록을 불러오지 못했습니다." : "기록을 불러오는 중…"}
    {result === "error" && <button type="button" onClick={() => { focusReader(); setResult(undefined); setAttempt(value => value + 1); }}>다시 시도</button>}
  </div><button type="button" className="mem-round" aria-label="기록 닫기" onClick={onClose}><X size={14} /></button></div>;
}

function useBrainSearchIndex(graph: BrainOverview, active: boolean) {
  const [result, setResult] = useState<{ graph: BrainOverview; text: Map<BrainSummary, string> | null }>();
  const [attempt, setAttempt] = useState(0);
  const ready = result?.graph === graph && result.text !== null;
  useEffect(() => {
    if (!active || ready) return;
    const controller = new AbortController();
    async function load() {
      const words = new Map<string, string>();
      for (let start = 0; start < graph.nodes.length; start += brainSearchBatchSize) {
        const ids = graph.nodes.slice(start, start + brainSearchBatchSize).map(node => node.id);
        const response = await fetch("/api/brain/search-index?" + new URLSearchParams({ ids: ids.join(",") }),
          { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error("index_unavailable");
        const entries: [string, string][] = await response.json();
        for (const [id, text] of entries) words.set(id, text);
      }
      if (!controller.signal.aborted) setResult({ graph, text: new Map(graph.nodes.map(node => [node, words.get(node.id) ?? ""])) });
    }
    void load().catch(() => { if (!controller.signal.aborted) setResult({ graph, text: null }); });
    return () => controller.abort();
  }, [active, graph, ready, attempt]);
  return { text: active && result?.graph === graph ? result.text : undefined,
    retry: () => { setResult(undefined); setAttempt(value => value + 1); } };
}

function Chip({ active, onClick, children, count }: { active: boolean; onClick: () => void; children: ReactNode; count?: number }) {
  return <button type="button" className={`mem-chip${active ? " active" : ""}`} aria-pressed={active} onClick={onClick}><span>{children}</span>{count !== undefined && <span>{count}</span>}</button>;
}

export function BrainExplorer({ graph }: { graph: BrainOverview }) {
  const params = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const api = useRef<BrainSceneHandle | null>(null);
  const readerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const reducedMotion = useSyncExternalStore(subscribeMotion, readMotion, serverMotion);
  const query = params.get("q") ?? "";
  const topic = params.get("topic") ?? "all";
  const tag = params.get("tag") ?? "";
  const kind = params.get("kind") ?? "";
  const relation = params.get("relation") ?? "";
  const basis = params.get("basis") ?? "";
  const lens = params.get("lens") ?? "all";
  const layout = Object.hasOwn(layouts, params.get("layout") ?? "") ? params.get("layout") as BrainLayout : "brain";
  const color = params.get("color") === "topic" ? "topic" : "kind";
  const spread = params.get("spacing") === "wide" ? 1.34 : params.get("spacing") === "compact" ? .72 : 1;
  const labels = params.get("labels") !== "off";
  const view = params.get("view") === "list" || unavailable ? "list" : "graph";
  const order: BrainOrder = params.get("order") === "event" ? "event" : params.get("order") === "recorded" ? "recorded" : "recent";
  const selected = params.get("note");
  const search = useBrainSearchIndex(graph, Boolean(query.trim()));
  const waiting = Boolean(query.trim()) && search.text === undefined;
  const pendingEnter = useRef<string | null>(null);
  const index = useMemo(() => indexBrainGraph(graph), [graph]);
  const results = useMemo(() => filterBrainGraph(graph, {query, topic, tag, kinds:kind && kind !== "all" ? kind.split(",") : [], relations:relation ? relation.split(",") : [], basis}, search.text ?? index.text), [graph, index, search.text, query, topic, tag, kind, relation, basis]);
  const preview = view === "graph" && !filtersOpen && hovered && hovered !== selected ? findBrainNode(results, hovered) : undefined;
  const filtered = Boolean(query || topic !== "all" || tag || kind || relation || basis);
  useEffect(() => { if (selected) { readerRef.current?.focus({preventScroll:true}); readerRef.current?.querySelector(".mem-detail-scroll")?.scrollTo(0,0); } }, [selected]);
  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey || document.querySelector("dialog[open]")) return;
      const target = event.target as HTMLElement;
      if (target.isContentEditable || target.closest("input, textarea, select")) return;
      event.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);

  function update(values: Record<string, string | null>, replace = false) {
    const next = new URLSearchParams(window.location.search);
    Object.entries(values).forEach(([key,value]) => value && value !== "all" ? next.set(key,value) : next.delete(key));
    const url = `${window.location.pathname}${next.size ? `?${next}` : ""}`;
    if (replace) window.history.replaceState(null,"",url); else window.history.pushState(null,"",url);
    setHovered(null);
  }
  function clearFilters() { update({q:null,topic:null,tag:null,kind:null,relation:null,basis:null,lens:null,note:null}); }
  function select(id: string | null, revealRelated = false) {
    const outside = id && !results.nodes.some(node => node.id === id);
    if (outside && !revealRelated) return;
    update({note:id, ...(outside ? {q:null,topic:null,tag:null,kind:null,relation:null,basis:null,lens:null} : {})});
    setFiltersOpen(false);
  }
  function toggle(key: "kind" | "relation", value: string) {
    const values = new Set((params.get(key) ?? "").split(",").filter(Boolean));
    if (values.has(value)) values.delete(value); else values.add(value);
    update({[key]:[...values].join(","),lens:null,note:null});
  }
  function chooseLens(value: string) {
    update({lens:value,topic:null,tag:null,q:null,kind:value === "thoughts" ? "reflection,question" : null,relation:null,basis:null,
      layout:value === "topics" ? "topics" : value === "connections" ? "hierarchy" : "brain",color:value === "topics" ? "topic" : "kind",note:null});
  }

  const openPendingResult = useEffectEvent(() => {
    if (pendingEnter.current === window.location.href && document.activeElement === searchRef.current && results.nodes[0]) {
      select(results.nodes[0].id);
    }
    pendingEnter.current = null;
  });
  useEffect(() => { if (!waiting) openPendingResult(); }, [waiting]);

  function sidebar(mobile = false) {
    const Title = mobile ? "h2" : "h1";
    return <aside className="mem-side" aria-label="Second Brain 필터">
      <div className="mem-side-top"><Link href="/" className="mem-round" aria-label="H-Log 홈으로"><ArrowLeft size={14} /></Link><span className="mem-brand">H-LOG</span>{mobile && <button type="button" className="mem-round" aria-label="필터 닫기" onClick={() => setFiltersOpen(false)}><X size={14} /></button>}</div>
      <div><div className="mem-eyebrow">지식 그래프</div><Title className="mem-title">Second Brain</Title><div className="mem-counts"><span><strong>{graph.nodes.length}</strong> 노드</span><span>·</span><span><strong>{graph.edges.length}</strong> 엣지</span></div></div>
      <div className="mem-rule" />
      <section className="mem-section"><div className="mem-section-title">렌즈</div><div className="mem-chipset mem-lenses">{[["all","전체"],["topics","토픽별"],["connections","연결별"],["thoughts","생각별"],["basis","기록 vs 내 생각"]].map(([value,label]) => <Chip key={value} active={lens === value} onClick={() => chooseLens(value)}>{label}</Chip>)}</div>
        {lens === "basis" && <div className="mem-chipset mem-status">{Object.entries(brainBasisLabels).map(([value,description]) => <Chip key={value} active={basis === value} count={index.bases.get(value) ?? 0} onClick={() => update({basis:basis === value ? null : value,note:null})}>{description.label}</Chip>)}</div>}
      </section>
      <div className="mem-rule" />
      <section className="mem-section"><div className="mem-section-title">주제 · 태그로 보기</div>
        <div className="mem-mini">태그</div><div className="mem-chipset"><Chip active={!tag} count={graph.nodes.length} onClick={() => update({tag:null,note:null})}>전체</Chip>{index.tags.map(([value,count]) => <Chip key={value} active={tag === value} count={count} onClick={() => update({tag:tag === value ? null : value,note:null})}>{value}</Chip>)}</div>
        <div className="mem-mini">토픽</div><div className="mem-chipset"><Chip active={topic === "all"} count={graph.nodes.length} onClick={() => update({topic:null,note:null})}>전체</Chip>{(Object.keys(brainTopics) as BrainTopic[]).map(value => <Chip key={value} active={topic === value} count={index.topics.get(value) ?? 0} onClick={() => update({topic:topic === value ? null : value,note:null})}>{brainTopics[value].label}</Chip>)}</div>
      </section>
      <div className="mem-rule" />
      <section className="mem-section"><div className="mem-section-title">노드 유형</div><div className="mem-type-list">{(Object.keys(brainKindLabels) as BrainKind[]).map(value => <Chip key={value} active={kind.split(",").includes(value)} count={index.kinds.get(value) ?? 0} onClick={() => toggle("kind",value)}><i aria-hidden="true" className="mem-type-dot" style={{background:brainKindColors[value]}} />{brainKindLabels[value]}</Chip>)}</div></section>
      <section className="mem-section mem-relations"><div className="mem-section-title">엣지 유형</div><div className="mem-type-list"><Chip active={!relation} count={graph.edges.length} onClick={() => update({relation:null,note:null})}><i aria-hidden="true" className="mem-relation-line" />전체</Chip>{(Object.keys(brainRelationLabels) as BrainRelation[]).map(value => <Chip key={value} active={relation.split(",").includes(value)} count={index.relations.get(value) ?? 0} onClick={() => toggle("relation",value)}><i aria-hidden="true" className={`mem-relation-line mem-relation-${value}`} />{brainRelationLabels[value]}</Chip>)}</div></section>
      <section className="mem-section mem-layout-section"><div className="mem-section-title">브레인</div><div className="mem-control mem-layouts" aria-label="배치">{(Object.keys(layouts) as BrainLayout[]).map(value => <button key={value} type="button" className={layout === value ? "active" : ""} aria-pressed={layout === value} data-layout={value} onClick={() => update({layout:value,view:null})}>{layouts[value]}</button>)}</div></section>
      <section className="mem-section"><div className="mem-section-title">색상 기준</div><div className="mem-control" aria-label="색상 기준">{[["kind","유형"],["topic","분야"]].map(([value,label]) => <button key={value} type="button" className={color === value ? "active" : ""} aria-pressed={color === value} onClick={() => update({color:value})}>{label}</button>)}</div></section>
      <section className="mem-section"><div className="mem-section-title">노드 간격</div><div className="mem-control" aria-label="노드 간격">{[["compact","좁게",.72],["normal","보통",1],["wide","넓게",1.34]].map(([value,label,factor]) => <button key={value} type="button" className={spread === factor ? "active" : ""} aria-pressed={spread === factor} onClick={() => update({spacing:String(value)})}>{label}</button>)}</div></section>
      <div className="mem-actions">
        <button type="button" onClick={() => api.current?.reset()}><RotateCcw size={12} />다시 정렬</button><button type="button" aria-pressed={labels} onClick={() => update({labels:labels ? "off" : null})}>{labels ? "라벨 숨기기" : "라벨 보이기"}</button>
        <Chip active={view === "list"} onClick={() => { setUnavailable(false); update({view:view === "graph" ? "list" : null}); }}>{view === "graph" ? "목록 보기" : "그래프 보기"}</Chip>
        {!reducedMotion && <Chip active={paused} onClick={() => setPaused(value => !value)}>{paused ? "움직임 시작" : "움직임 멈추기"}</Chip>}
        <Chip active={false} onClick={() => api.current?.fit()}>전체 보기</Chip>
        {filtered && <Chip active={false} onClick={clearFilters}>필터 초기화</Chip>}
      </div>
      <div className="mem-status" role="status" aria-live="polite">{results.nodes.length}/{graph.nodes.length}개 노드 표시{"\n"}{results.edges.length}/{graph.edges.length}개 연결 표시{layout === "timeline" && "\n정리일 기준"}{layout === "hierarchy" && "\n유형별 계층"}</div>
      <div className="mem-hint"><p>{layout === "brain" ? "드래그로 돌리고 스크롤로 확대해 보세요." : "화면을 끌어 이동하고 노드를 드래그해 보세요."}</p><p>기록을 선택하면 본문이 열립니다.</p></div>
    </aside>;
  }

  return <div className="mem-app" data-layout={layout}>
    {sidebar()}
    <section className="mem-stage" data-reader={selected ? "open" : "closed"} aria-label="Second Brain 그래프">
      {view === "graph" && <BrainScene graph={graph} query={query} matches={results} selectedId={selected} layout={layout} spread={spread} color={color} labels={labels} paused={paused} apiRef={api} onSelect={select} onHover={setHovered} onUnavailable={() => setUnavailable(true)} />}
      <button className="mem-round mem-menu" type="button" aria-label="필터 열기" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(true)}><Menu size={16} /></button>
      <div className="mem-search-area" role="search" aria-label="Second Brain 검색">
        <label className="mem-search-shell"><Search size={16} strokeWidth={1.5} aria-hidden="true" /><input ref={searchRef} className="mem-search" type="search" value={query} aria-label="기록 검색" aria-keyshortcuts="/" placeholder="Second Brain에서 생각, 해결 방법 검색" onChange={event => update({q:event.target.value,note:null},true)} onKeyDown={event => { if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
          if (waiting) pendingEnter.current = window.location.href;
          else if (results.nodes[0]) select(results.nodes[0].id); }} /><span className="mem-key" aria-hidden="true">/</span></label>
        <div className="mem-search-results" aria-label="검색 결과" aria-live="polite">{query && !selected && <>{results.nodes.slice(0,8).map(node => <button className="mem-search-hit" type="button" key={node.id} onClick={() => select(node.id)}><strong>{node.title}</strong><small>{brainTopics[node.topic].label} · {brainBasisLabels[node.basis].label}</small><small>{node.summary}</small></button>)}{waiting ? <div className="mem-status">본문 검색 중…</div> : search.text === null ? <div className="mem-status">본문 검색을 불러오지 못했습니다. <button type="button" onClick={search.retry}>다시 시도</button></div> : !results.nodes.length && <div className="mem-status">검색 결과 없음</div>}</>}</div>
      </div>
      {view === "list" && <section className="mem-catalog" aria-label="기록 목록"><h2>기록 모아보기</h2><label htmlFor="memory-order">기록 정렬</label><select id="memory-order" className="mem-search" value={order} onChange={event => update({order:event.target.value})}><option value="recent">최근에 쓴 기록부터</option><option value="recorded">처음 쓴 기록부터</option><option value="event">사건 날짜순 · 모르면 맨 뒤</option></select>{unavailable && <p className="mem-status" role="status">이 환경에서는 그래프를 열 수 없어 기록을 목록으로 보여드립니다.</p>}<div className="mem-list">{sortBrainNodes(results.nodes, order).map(node => <a href={`/brain/${node.id}`} className="mem-row" key={node.id} onClick={event => {
        if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
          event.preventDefault();
          select(node.id);
        }
      }}><strong>{node.title}</strong><small>{brainKindLabels[node.kind]} · {brainTopics[node.topic].label}</small><small>정리일 {node.recordedAt}{node.occurredOn ? ` · 사건 ${node.occurredOn}` : ""}</small><small>{node.summary}</small></a>)}</div></section>}
      {!results.nodes.length && !waiting && search.text !== null && <div className="mem-empty"><p>이 조건에 맞는 기록이 없습니다.</p><Chip active={false} onClick={clearFilters}>필터 초기화</Chip></div>}
      {preview && <section className="mem-preview" aria-live="polite"><div className="mem-preview-kicker">{brainKindLabels[preview.kind]}</div><h3>{preview.title}</h3><p>{preview.summary.length > 128 ? `${preview.summary.slice(0,125)}…` : preview.summary}</p><small>클릭하시면 본문이 열립니다.</small></section>}
      {selected && <MemoryDialog type="reader" onClose={() => select(null)}><div ref={readerRef} className="mem-detail-content" tabIndex={-1}><BrainReader key={selected} id={selected} focusReader={() => readerRef.current?.focus({preventScroll:true})} select={id => select(id, true)} onClose={() => select(null)} /></div></MemoryDialog>}
    </section>
    {filtersOpen && <MemoryDialog type="filters" onClose={() => setFiltersOpen(false)}>{sidebar(true)}</MemoryDialog>}
  </div>;
}

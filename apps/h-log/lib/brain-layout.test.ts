import assert from "node:assert/strict";
import { it } from "node:test";
import { brainCatalog } from "./brain-catalog.ts";
import { indexBrainGraph, selectPublicBrain } from "./brain.ts";
import { layoutBrainGraph, filterBrainGraph, createBrainLayoutCache, prepareBrainLayout } from "./brain-layout.ts";

const graph = selectPublicBrain(brainCatalog);

it("indexes public search fields and facet counts once per graph", () => {
  let reads = 0;
  const node = { ...graph.nodes[0], get summary() { reads++; return "유니코드 ＲＥＤＩＳ"; } };
  const one = {nodes:[node],edges:[]};
  const index = indexBrainGraph(one);
  for (const query of [" REDIS ", "유니코드 redis", "없는기록"]) {
    const result = filterBrainGraph(one, {query}, index.text);
    assert.equal(result.nodes.length,query === "없는기록" ? 0 : 1);
  }
  assert.equal(reads,1);
  assert.equal(index.topics.get(node.topic),1);
  assert.equal(index.kinds.get(node.kind),1);
  assert.equal(index.bases.get(node.basis),1);
  assert.deepEqual(index.tags,node.tags.map(tag => [tag,1]));
});

it("reuses coordinate bytes for equivalent inputs and restores the current graph after dragging", () => {
  const cache = createBrainLayoutCache();
  const input = prepareBrainLayout(graph);
  for (const layout of ["brain","free","topics","hierarchy","timeline"] as const) {
    const original = layoutBrainGraph(graph, layout, 1);
    const first = cache.layout(input, layout, 1);
    assert.deepEqual(first, original);
    first[0].x += 100;
    const edited = structuredClone(graph);
    edited.nodes[0].title = "새 공개 제목";
    const before = cache.computations;
    const reset = cache.layout(prepareBrainLayout(edited), layout, 1);
    assert.equal(cache.computations, before);
    assert.deepEqual(reset, original.map((n,i) => i ? n : { ...n, title: edited.nodes[0].title }));
  }
  const changed = filterBrainGraph(graph, { relations: ["supports"] });
  for (const next of [changed, { nodes: [...graph.nodes].reverse(), edges: graph.edges },
    { nodes: graph.nodes, edges: [...graph.edges].reverse() }]) {
    const before = cache.computations;
    assert.deepEqual(cache.layout(prepareBrainLayout(next), "brain", 1), layoutBrainGraph(next,"brain",1));
    assert.equal(cache.computations, before + 1);
  }
  assert.deepEqual(cache.layout(input, "brain", 1.34), layoutBrainGraph(graph,"brain",1.34));
  const updated = structuredClone(graph);
  updated.nodes[0].recordedAt = "2000-01-01";
  assert.deepEqual(cache.layout(prepareBrainLayout(updated), "timeline", 1), layoutBrainGraph(updated,"timeline",1));
});

it("evicts the least recently used layout at either bound and rebuilds oversized inputs", () => {
  const input = prepareBrainLayout(graph);
  const cache = createBrainLayoutCache(2);
  const first = cache.layout(input,"timeline",1);
  const entryBytes = cache.bytes;
  cache.layout(input,"timeline",2);
  cache.layout(input,"timeline",1);
  cache.layout(input,"timeline",3);
  cache.layout(input,"timeline",1);
  assert.equal(cache.computations, 3);
  cache.layout(input,"timeline",2);
  assert.equal(cache.computations, 4);
  assert.equal(cache.size, 2);
  for (const limit of [entryBytes, entryBytes - 1]) {
    const bounded = createBrainLayoutCache(24, limit);
    bounded.layout(input,"timeline",1);
    bounded.layout(input,"timeline",2);
    assert.deepEqual(bounded.layout(input,"timeline",1), first);
    assert.equal(bounded.computations,3);
    assert(bounded.bytes <= limit);
    assert.equal(bounded.size,limit === entryBytes ? 1 : 0);
  }
});

it("uses real connections to bring related records closer in the brain layout", () => {
  const connected = layoutBrainGraph(graph, "brain", 1);
  const disconnected = layoutBrainGraph({ ...graph, edges: [] }, "brain", 1);
  const linkDistance = (nodes: typeof connected) => graph.edges.reduce((sum, edge) => {
    const a = nodes.find(node => node.id === edge.from)!;
    const b = nodes.find(node => node.id === edge.to)!;
    return sum + Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  }, 0);
  assert.ok(linkDistance(connected) < linkDistance(disconnected), "actual connections must influence spatial proximity");
});

it("lays out the real connections in three dimensions without mutating the public catalog", () => {
  const before = JSON.stringify(graph);
  const result = layoutBrainGraph(graph, "brain", 1);
  assert.equal(result.length, graph.nodes.length);
  assert.equal(JSON.stringify(graph), before);
  assert.deepEqual(result, layoutBrainGraph(graph, "brain", 1));
  assert.ok(result.every(n => [n.x, n.y, n.z].every(Number.isFinite)));
  assert.ok(new Set(result.map(n => Math.round(n.z))).size > 5);
  assert.ok(new Set(result.map(n => `${n.x},${n.y},${n.z}`)).size === result.length);
  for (const node of result) {
    assert.equal(node.degree, graph.edges.filter(e => e.from === node.id || e.to === node.id).length);
  }
});

it("provides distinct reference layouts and widens spacing without fabricating nodes", () => {
  const layouts = ["free", "topics", "hierarchy", "timeline"] as const;
  const shapes = layouts.map(layout => layoutBrainGraph(graph, layout, 1));
  assert.equal(new Set(shapes.map(shape => JSON.stringify(shape))).size, layouts.length);
  for (const shape of shapes) {
    assert.ok(shape.every(n => [n.x, n.y, n.z].every(Number.isFinite)));
    assert.equal(shape.length, graph.nodes.length);
  }
  const normal = layoutBrainGraph(graph, "brain", 1);
  const wide = layoutBrainGraph(graph, "brain", 1.5);
  assert.ok(wide.reduce((sum,n) => sum + Math.hypot(n.x,n.y,n.z),0) > normal.reduce((sum,n) => sum + Math.hypot(n.x,n.y,n.z),0));
  assert.deepEqual(layoutBrainGraph({nodes:[],edges:[]}, "brain", 1), []);
  assert.equal(layoutBrainGraph({nodes:graph.nodes.slice(0,1),edges:[]}, "hierarchy", 1).length, 1);
});

it("keeps every non-brain layout on a flat plane and preserves recording order", () => {
  for (const layout of ["free", "topics", "hierarchy", "timeline"] as const) {
    const before = JSON.stringify(graph);
    const nodes = layoutBrainGraph(graph, layout, 1);
    assert.ok(nodes.every(node => node.z === 0), `${layout} is a 2D layout`);
    assert.deepEqual(nodes.map(node => node.id), graph.nodes.map(node => node.id));
    assert.equal(JSON.stringify(graph), before);
    assert.deepEqual(nodes, layoutBrainGraph(graph, layout, 1));
  }
  const nodes = layoutBrainGraph(graph, "timeline", 1);
  for (const a of nodes) for (const b of nodes) {
    if (a.recordedAt < b.recordedAt) assert.ok(a.x < b.x, "earlier records appear before later records");
  }
});

it("combines search, tag, kind and relation filters while keeping only matching edge endpoints", () => {
  const result = filterBrainGraph(graph, { query: "Redis", kinds: ["question"], relations: ["questions"] });
  assert.ok(result.nodes.length > 0);
  assert.ok(result.nodes.every(n => n.kind === "question"));
  const ids = new Set(result.nodes.map(n => n.id));
  assert.ok(result.edges.every(e => e.relation === "questions" && ids.has(e.from) && ids.has(e.to)));
  const tag = graph.nodes[0].tags[0];
  assert.deepEqual(filterBrainGraph(graph, {tag}).nodes.map(n => n.id), graph.nodes.filter(n => n.tags.includes(tag)).map(n => n.id));
  assert.equal(filterBrainGraph(graph, {query:"no-such-note-918723"}).nodes.length, 0);
  assert.deepEqual(filterBrainGraph(graph, {}), graph);
});

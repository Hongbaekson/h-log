import { brainKindLabels, brainTopics, searchBrainNodes, type BrainGraph, type BrainConnection, type BrainOverview, type BrainSummary, type BrainNode } from "./brain.ts";
import { forceCenter, forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY, type SimulationNode } from "d3-force-3d";

export type BrainLayout = "brain" | "free" | "topics" | "hierarchy" | "timeline";
export type PositionedBrainNode = BrainSummary & { x: number; y: number; z: number; degree: number };
export type BrainFilters = { query?: string; topic?: string; tag?: string; kinds?: string[]; relations?: string[]; basis?: string };

// Stable animation phases use only public note IDs.
function hash(value: string) {
  let out = 2166136261;
  for (let i = 0; i < value.length; i++) { out ^= value.charCodeAt(i); out = Math.imul(out, 16777619); }
  return out >>> 0;
}
export function brainUnit(id: string, salt: number) { return (hash(`${id}.${salt}`) % 10000) / 10000; }

export function prepareBrainLayout(graph: BrainOverview) {
  const degrees = new Map<string, number>();
  for (const { from, to } of graph.edges) {
    degrees.set(from, (degrees.get(from) ?? 0) + 1);
    if (from !== to) degrees.set(to, (degrees.get(to) ?? 0) + 1);
  }
  // Order affects both d3's ticks and the positions of notes recorded on the same day.
  const fingerprint = JSON.stringify([
    graph.nodes.map(({ id, kind, topic, recordedAt }) => [id, kind, topic, recordedAt]),
    graph.edges.map(({ from, to, relation }) => [from, to, relation]),
  ]);
  return { graph, degrees, fingerprint };
}

export type LayoutInput = ReturnType<typeof prepareBrainLayout>;

type LayoutFields = Pick<BrainNode, "id" | "kind" | "topic" | "recordedAt">;
type LayoutGraph = { nodes: LayoutFields[]; edges: { from: string; to: string }[] };

export function coordinates(graph: LayoutGraph, layout: BrainLayout, spread: number) {
  const positions = new Float64Array(graph.nodes.length * 3);
  if (!graph.nodes.length) return positions;
  const kinds = Object.keys(brainKindLabels);
  const topics = Object.keys(brainTopics);
  type LayoutNode = LayoutFields & SimulationNode;
  // d3 mutates nodes and resolves link endpoints in place; keep those copies local.
  const nodes: LayoutNode[] = graph.nodes.map(({ id, kind, topic, recordedAt }) => ({ id, kind, topic, recordedAt }));
  if (layout === "timeline") {
    const groups = new Map<string, LayoutNode[]>();
    for (const node of nodes) {
      const group = groups.get(node.recordedAt);
      if (group) group.push(node);
      else groups.set(node.recordedAt, [node]);
    }
    [...groups.keys()].sort().forEach((date, column) => {
      const group = groups.get(date)!;
      group.forEach((node, row) => {
        node.x = (column - (groups.size - 1) / 2) * 220;
        node.y = (row - (group.length - 1) / 2) * 45;
      });
    });
  } else {
    const brain = layout === "brain";
    const links = graph.edges.map(edge => ({ source: edge.from, target: edge.to }));
    const simulation = forceSimulation(nodes, brain ? 3 : 2).stop()
      .force("link", forceLink<LayoutNode>(links).id(node => node.id).distance(brain ? 30 * spread : 70).strength(brain ? .5 : .35))
      .force("charge", forceManyBody<LayoutNode>().strength(brain ? -60 * spread : layout === "free" ? -220 : -130))
      .force("center", forceCenter<LayoutNode>(0, 0, 0))
      .force("collide", forceCollide<LayoutNode>(brain ? 5 : 14));
    if (layout === "topics") {
      const angle = (node: LayoutNode) => topics.indexOf(node.topic) / topics.length * Math.PI * 2 - Math.PI / 2;
      simulation.force("topic-x", forceX<LayoutNode>(node => Math.cos(angle(node)) * 240).strength(.18))
        .force("topic-y", forceY<LayoutNode>(node => Math.sin(angle(node)) * 240).strength(.18));
    } else if (layout === "hierarchy") {
      simulation.force("lane-y", forceY<LayoutNode>(node => (kinds.indexOf(node.kind) - (kinds.length - 1) / 2) * 120).strength(.8));
    }
    // The fixed d3 random source and tick count make reset and reduced motion stable.
    simulation.tick(250);
  }
  const scale = layout === "brain" ? 1 : spread;
  nodes.forEach((node, i) => {
    positions[i*3] = node.x! * scale;
    positions[i*3+1] = node.y! * scale;
    positions[i*3+2] = layout === "brain" ? node.z! : 0;
  });
  return positions;
}

export function positionNodes({ graph, degrees }: LayoutInput, positions: Float64Array): PositionedBrainNode[] {
  return graph.nodes.map((node, i) => ({ ...node, x: positions[i*3], y: positions[i*3+1], z: positions[i*3+2],
    degree: degrees.get(node.id) ?? 0 }));
}

export function layoutBrainGraph(graph: BrainOverview, layout: BrainLayout, spread: number) {
  return positionNodes(prepareBrainLayout(graph), coordinates(graph, layout, spread));
}

export function layoutKey(fingerprint: string, layout: BrainLayout, spread: number) {
  return `v1|${layout}|${spread}|${fingerprint}`;
}

// One scene owns these entries. Only coordinate arrays and their exact input keys are retained.
export function createCoordinateCache(maxEntries = 24, maxBytes = 2 * 1024 * 1024) {
  const entries = new Map<string, Float64Array>();
  let bytes = 0;
  const entryBytes = (key: string, value: Float64Array) => key.length * 2 + value.byteLength;
  return {
    get size() { return entries.size; },
    get bytes() { return bytes; },
    get(key: string) {
      const value = entries.get(key);
      if (value) {
        entries.delete(key);
        entries.set(key, value);
      }
      return value;
    },
    insert(key: string, value: Float64Array) {
      const size = entryBytes(key, value);
      if (maxEntries <= 0 || size > maxBytes || entries.has(key)) return;
      while (entries.size >= maxEntries || bytes + size > maxBytes) {
        const [oldKey, oldValue] = entries.entries().next().value!;
        entries.delete(oldKey);
        bytes -= entryBytes(oldKey, oldValue);
      }
      entries.set(key, value);
      bytes += size;
    },
  };
}

export function createBrainLayoutCache(maxEntries?: number, maxBytes?: number) {
  const cache = createCoordinateCache(maxEntries, maxBytes);
  let computations = 0;
  return {
    get size() { return cache.size; },
    get bytes() { return cache.bytes; },
    get computations() { return computations; },
    layout(input: LayoutInput, layout: BrainLayout, spread: number) {
      const key = layoutKey(input.fingerprint, layout, spread);
      let value = cache.get(key);
      if (!value) {
        value = coordinates(input.graph, layout, spread);
        cache.insert(key, value);
        computations++;
      }
      return positionNodes(input, value);
    },
  };
}

export function filterBrainGraph<N extends BrainSummary, E extends BrainConnection>(graph: BrainGraph<N, E>, filters: BrainFilters, text?: ReadonlyMap<N, string>): BrainGraph<N, E> {
  const nodes = searchBrainNodes(graph, filters, text).filter(node =>
    (!filters.tag || node.tags.includes(filters.tag)) &&
    (!filters.kinds?.length || filters.kinds.includes(node.kind)) &&
    (!filters.basis || node.basis === filters.basis));
  const ids = new Set(nodes.map(node => node.id));
  return { nodes, edges: graph.edges.filter(edge => ids.has(edge.from) && ids.has(edge.to) &&
    (!filters.relations?.length || filters.relations.includes(edge.relation))) };
}

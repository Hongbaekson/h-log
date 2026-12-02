import type { BrainNode } from "./brain.ts";
import { coordinates, createCoordinateCache, layoutKey, positionNodes, type BrainLayout, type LayoutInput, type PositionedBrainNode } from "./brain-layout.ts";

export type LayoutRequest = { sequence: number; fingerprint: string; layout: BrainLayout; spread: number };
type NodeFields = [string, BrainNode["kind"], BrainNode["topic"], string];

export function computeLayoutReply({ sequence, fingerprint, layout, spread }: LayoutRequest) {
  const [nodes, edges]: [NodeFields[], [string, string, string][]] = JSON.parse(fingerprint);
  const positions = coordinates({
    nodes: nodes.map(([id,kind,topic,recordedAt]) => ({id,kind,topic,recordedAt})),
    edges: edges.map(([from,to]) => ({from,to})),
  },layout,spread);
  return {sequence, key:layoutKey(fingerprint,layout,spread), positions};
}

export function createLayoutRequests(createWorker: () => Worker) {
  const cache = createCoordinateCache();
  let sequence = 0;
  let active: Worker | undefined;
  function cancel() {
    if (active) {
      active.terminate();
      active = undefined;
    }
  }
  return {
    cancel,
    run(input: LayoutInput, layout: BrainLayout, spread: number, apply: (nodes: PositionedBrainNode[]) => void, unavailable: () => void) {
      cancel();
      const key = layoutKey(input.fingerprint,layout,spread);
      const cached = cache.get(key);
      if (cached || !input.graph.nodes.length) {
        apply(positionNodes(input,cached ?? new Float64Array()));
        return;
      }
      const request = {sequence:++sequence, fingerprint:input.fingerprint, layout, spread};
      try {
        const worker = active = createWorker();
        function failed() {
          if (active !== worker) return;
          cancel();
          unavailable();
        }
        worker.onerror = worker.onmessageerror = failed;
        worker.onmessage = ({data}: MessageEvent<ReturnType<typeof computeLayoutReply>>) => {
          if (active !== worker || data.sequence !== request.sequence || data.key !== key) return;
          if (!(data.positions instanceof Float64Array) || data.positions.length !== input.graph.nodes.length * 3) {
            failed();
            return;
          }
          cancel();
          cache.insert(key,data.positions);
          apply(positionNodes(input,data.positions));
        };
        worker.postMessage(request);
      } catch {
        cancel();
        unavailable();
      }
    },
  };
}

import assert from "node:assert/strict";
import { it } from "node:test";
import { brainCatalog } from "./brain-catalog.ts";
import { selectPublicBrain } from "./brain.ts";
import { layoutBrainGraph, prepareBrainLayout } from "./brain-layout.ts";
import { computeLayoutReply, createLayoutRequests, type LayoutRequest } from "./brain-layout-worker.ts";

const graph = selectPublicBrain(brainCatalog);
const input = prepareBrainLayout(graph);

function fakeWorker() {
  return {
    sent: [] as LayoutRequest[], stops: 0,
    onmessage: null as Worker["onmessage"], onerror: null as Worker["onerror"], onmessageerror: null as Worker["onmessageerror"],
    postMessage(message: LayoutRequest) { this.sent.push(structuredClone(message)); },
    terminate() { this.stops++; },
    reply(request?: LayoutRequest) {
      this.onmessage?.call(this as unknown as Worker, new MessageEvent("message", {data:computeLayoutReply(request ?? this.sent[0])}));
    },
  };
}

function setup() {
  const workers: ReturnType<typeof fakeWorker>[] = [];
  const requests = createLayoutRequests(() => {
    const worker = fakeWorker();
    workers.push(worker);
    return worker as unknown as Worker;
  });
  return {workers,requests};
}

it("transfers only layout fields and preserves the reference coordinates and reset for all layouts", () => {
  const {workers,requests} = setup();
  for (const layout of ["brain","free","topics","hierarchy","timeline"] as const) {
    const expected = layoutBrainGraph(graph,layout,1.2);
    let calls = 0;
    const apply = (nodes: typeof expected) => { assert.deepEqual(nodes,expected); nodes[0].x++; calls++; };
    requests.run(input,layout,1.2,apply,assert.fail);
    const worker = workers.at(-1)!;
    const request = worker.sent.at(-1)!;
    assert.deepEqual(Object.keys(request).sort(), ["fingerprint","layout","sequence","spread"]);
    assert.deepEqual(JSON.parse(request.fingerprint), [
      graph.nodes.map(n => [n.id,n.kind,n.topic,n.recordedAt]),graph.edges.map(e => [e.from,e.to,e.relation]),
    ]);
    worker.reply(request);
    const count = workers.length;
    requests.run(input,layout,1.2,apply,assert.fail);
    assert.equal(calls,2);
    assert.equal(workers.length,count);
  }
  requests.cancel();
});

it("cancels obsolete and unmounted jobs, and ignores mismatched replies", () => {
  const {workers,requests} = setup();
  const applied: string[] = [];
  const run = (spread: number) => requests.run(input,"timeline",spread,() => applied.push(String(spread)),assert.fail);
  run(1); run(2);
  assert.equal(workers[0].stops,1);
  workers[0].reply();
  const current = workers[1], request = current.sent[0];
  current.reply({...request,sequence:request.sequence-1});
  current.reply({...request,spread:9});
  assert.deepEqual(applied,[]);
  current.reply();
  run(3); requests.cancel();
  workers.at(-1)!.reply();
  assert.deepEqual(applied,["2"]);
  assert(workers.every(w => w.stops === 1));
});

it("reports an unavailable worker without calculating coordinates on the caller", () => {
  const requests = createLayoutRequests(() => { throw new Error("worker disabled"); });
  let failed = false;
  requests.run(input,"brain",1,() => assert.fail("unexpected coordinates"),() => { failed = true; });
  assert(failed);
});

it("reports worker errors once and can retry the same layout", () => {
  const {workers,requests} = setup();
  let failures = 0, applied = 0;
  const run = () => requests.run(input,"timeline",1,() => { applied++; },() => { failures++; });
  run();
  workers[0].onerror?.call(workers[0] as unknown as Worker, new Event("error") as ErrorEvent);
  workers[0].reply();
  run();
  workers[1].reply();
  assert.deepEqual([failures,applied],[1,1]);
  assert(workers.every(w => w.stops === 1));
});

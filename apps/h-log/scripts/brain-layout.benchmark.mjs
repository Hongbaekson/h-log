// Run from apps/h-log with node --experimental-strip-types scripts/brain-layout.benchmark.mjs.
import assert from "node:assert/strict";
import { createBrainLayoutCache, layoutBrainGraph, prepareBrainLayout } from "../lib/brain-layout.ts";
import { BRAIN_SIZES, makeBrainFixture, statistics } from "./performance-fixtures.mjs";

function measure(run) {
  const times = [];
  for (let i = 0; i < 7; i++) {
    // Batching exceeds the process CPU clock resolution even on small cache hits.
    let calls = 0;
    const until = performance.now() + 200;
    const start = process.cpuUsage();
    do { run(); calls++; } while (performance.now() < until);
    const used = process.cpuUsage(start);
    if (i >= 2) times.push((used.user + used.system) / 1000 / calls);
  }
  return statistics(times).median;
}
for (const count of BRAIN_SIZES) {
  const { graph } = makeBrainFixture(count);
  const input = prepareBrainLayout(graph);
  const cache = createBrainLayoutCache();
  assert.deepEqual(cache.layout(input,"brain",1), layoutBrainGraph(graph,"brain",1));
  const rawCpuMs = measure(() => layoutBrainGraph(graph,"brain",1));
  const hitCpuMs = measure(() => cache.layout(input,"brain",1));
  assert.equal(cache.computations, 1);
  console.log(JSON.stringify({nodes:count,edges:graph.edges.length,rawCpuMs,hitCpuMs,cacheBytes:cache.bytes}));
}

import assert from "node:assert/strict";
import { once } from "node:events";
import { searchBrainNodes } from "../lib/brain.ts";
import { statistics } from "./performance-fixtures.mjs";

// Exercise the actual bundled worker, with a deterministic startup failure and a
// suspended topics request so the input checks cannot race a fast machine.
export async function verifyBrainWorkerRecovery(page, origin, graph) {
  await page.addInitScript(() => {
    const NativeWorker = window.Worker;
    let failStartup = true;
    window.Worker = class extends NativeWorker {
      constructor(...args) {
        if (failStartup) { failStartup = false; throw new Error("test worker startup failure"); }
        super(...args);
      }
      postMessage(message, ...options) {
        if (message.layout !== "topics") super.postMessage(message, ...options);
      }
    };
  });
  await page.goto(origin + "/brain");
  await page.getByRole("status").filter({hasText:"목록으로"}).waitFor();
  assert.equal(await page.locator(".mem-list a").count(),graph.nodes.length);
  await page.getByRole("button",{name:"그래프 보기",exact:true}).click();
  const canvas = page.locator("#mem-canvas");
  await page.locator('#mem-canvas[data-layout="brain"][aria-busy="false"]').waitFor();
  await page.locator('button[data-layout="topics"]:visible').click();
  await page.locator('#mem-canvas[aria-busy="true"]').waitFor();
  const point = await page.locator("[data-node]:visible").first().evaluate(node => ({
    id:node.dataset.node, transform:node.style.transform,
  }));
  await canvas.focus();
  for (const key of ["Control+ArrowRight","+"]) {
    await page.keyboard.press(key);
    const changed = await page.waitForFunction(({id,transform}) => {
      const next = document.querySelector(`[data-node="${id}"]`).style.transform;
      return next !== transform && next;
    },point);
    point.transform = await changed.jsonValue();
    await changed.dispose();
  }
  const input = page.getByRole("searchbox",{name:"기록 검색"});
  await input.fill(graph.nodes[0].title);
  await page.locator(".mem-search-hit").first().waitFor();
  await input.press("Enter");
  await page.getByRole("dialog",{name:"기록 읽기",exact:true}).waitFor();
  await page.goBack();
  await page.getByRole("dialog",{name:"기록 읽기",exact:true}).waitFor({state:"hidden"});
  await page.locator('button[data-layout="timeline"]:visible').click();
  await page.locator('#mem-canvas[data-layout="timeline"][aria-busy="false"]').waitFor();
  const [worker] = await Promise.all([
    page.waitForEvent("worker"), page.locator('button[data-layout="topics"]:visible').click(),
  ]);
  await page.locator('#mem-canvas[aria-busy="true"]').waitFor();
  await Promise.all([
    once(worker,"close",{signal:AbortSignal.timeout(30000)}),
    page.getByRole("button",{name:"목록 보기",exact:true}).click(),
  ]);
  await page.locator(".mem-catalog").waitFor();
  assert.equal(page.workers().length,0);
}

// Call on a settled reduced-motion graph, before measuring timings.
export async function verifyPendingBrainSelection(page, graph) {
  const query = graph.nodes[0].title;
  const included = searchBrainNodes(graph, {query}).map(node => node.id);
  await page.evaluate(ids => {
    const old = [...document.querySelectorAll("[data-node]")].find(button => !button.hidden && !ids.includes(button.dataset.node));
    if (!old) throw new Error("missing graph target outside the pending search");
    window.pendingSelectionChecked = false;
    const observer = new MutationObserver(() => {
      if (!document.querySelector(".mem-search-hit")) return;
      observer.disconnect();
      old.click();
      requestAnimationFrame(() => requestAnimationFrame(() => { window.pendingSelectionChecked = true; }));
    });
    observer.observe(document.querySelector(".mem-search-results"), {childList:true,subtree:true});
  }, included);
  const input = page.getByRole("searchbox", {name:"기록 검색"});
  await input.fill(query);
  await page.waitForFunction(() => window.pendingSelectionChecked);
  assert.equal(await input.inputValue(), query);
  assert.equal(await page.getByRole("dialog", {name:"기록 읽기",exact:true}).count(), 0);
  await input.fill("");
}

// Same reduced-motion viewport and query on both builds. Wait for actual canvas
// target updates between samples so a pending layout cannot warm the next sample.
export async function measureBrainSearchInput(browser, origin, graph) {
  assert.equal(new URL(origin).hostname, "127.0.0.1");
  const context = await browser.newContext({viewport:{width:1440,height:900}, reducedMotion:"reduce", serviceWorkers:"block"});
  try {
    await context.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(origin + "/brain");
    await page.locator("[data-node][style*=translate]").first().waitFor({state:"attached"});
    assert.equal(await page.locator("[data-node]").count(), graph.nodes.length);
    const input = page.getByRole("searchbox", {name:"기록 검색"});
    const query = "기록", expected = searchBrainNodes(graph, {query});
    assert(expected.length > 0 && expected.length < graph.nodes.length);
    // Retained nodes move even when every excluded node starts outside the viewport.
    const ids = [expected[0].id, expected[Math.floor(expected.length/2)].id, expected.at(-1).id];
    const initial = await page.evaluate(ids => ids.map(id => document.querySelector('[data-node="'+id+'"]').style.transform), ids);
    assert(initial.every(Boolean));
    const waitForLayout = restored => page.waitForFunction(({ids, initial, restored}) =>
      ids.every((id, i) => document.querySelector('[data-node="'+id+'"]').style.transform === initial[i]) === restored,
    {ids, initial, restored});
    const samples = [];
    for (let run = 0; run < 4; run++) {
      await input.evaluate((element, first) => {
        window.inputToFrames = null;
        element.addEventListener("input", () => {
          const start = performance.now();
          const ready = () => {
            if (document.querySelector(".mem-search-hit strong")?.textContent !== first) return;
            observer.disconnect();
            requestAnimationFrame(() => requestAnimationFrame(() => { window.inputToFrames = performance.now() - start; }));
          };
          const observer = new MutationObserver(ready);
          observer.observe(document.querySelector(".mem-search-results"), {childList:true,subtree:true});
          ready();
        }, {once:true,capture:true});
      }, expected[0].title);
      await input.fill(query);
      await page.waitForFunction(() => window.inputToFrames !== null);
      if (run) samples.push(await page.evaluate(() => window.inputToFrames));
      await waitForLayout(false);
      await input.fill("");
      await waitForLayout(true);
    }
    assert.deepEqual(errors, []);
    return {nodes:graph.nodes.length,edges:graph.edges.length,hits:expected.length,samples,median:statistics(samples).median};
  } finally { await context.close(); }
}

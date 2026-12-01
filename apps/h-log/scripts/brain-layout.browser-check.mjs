import assert from "node:assert/strict";
import { searchBrainNodes } from "../lib/brain.ts";
import { statistics } from "./performance-fixtures.mjs";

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

import assert from "node:assert/strict";
import { statistics } from "./performance-fixtures.mjs";

// Each sample uses a fresh context and a moving, already laid-out graph. Keep
// allocation sampling out of the timings because the sampler adds overhead.
export async function measureBrainFrames(browser, origin, nodeCount) {
  assert.equal(new URL(origin).hostname,"127.0.0.1");
  const context = await browser.newContext({viewport:{width:1440,height:900}, reducedMotion:"no-preference", serviceWorkers:"block"});
  try {
    await context.route("**/*", route => new URL(route.request().url()).origin===origin ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.addInitScript(() => {
      const raf=window.requestAnimationFrame.bind(window), clear=WebGLRenderingContext.prototype.clear;
      window.graphFrames=0;
      WebGLRenderingContext.prototype.clear=function(mask) {
        if (this.canvas.id==="mem-canvas") window.graphFrames++;
        clear.call(this,mask);
      };
      window.requestAnimationFrame=callback => raf(time => {
        const before=window.graphFrames, start=performance.now();
        callback(time);
        if (window.graphFrames!==before && window.frameTimes?.length<30) window.frameTimes.push(performance.now()-start);
      });
    });
    await page.goto(origin+"/brain");
    await page.locator('#mem-canvas[data-layout="brain"][aria-busy="false"]').waitFor({timeout:120000});
    assert.equal(await page.locator("[data-node]").count(),nodeCount);
    const capture=async () => {
      await page.evaluate(() => { window.frameTimes=[]; });
      await page.waitForFunction(() => window.frameTimes.length===30,undefined,{timeout:120000});
    };
    const cdp=await context.newCDPSession(page);
    await cdp.send("Performance.enable");
    const threadTime=async () => (await cdp.send("Performance.getMetrics")).metrics.find(m=>m.name==="ThreadTime").value;
    await capture();
    const startFrame=await page.evaluate(() => window.graphFrames), startTime=await threadTime();
    await capture();
    const elapsed=await threadTime()-startTime;
    const timing=await page.evaluate(() => ({frames:window.graphFrames,times:window.frameTimes}));
    await cdp.send("HeapProfiler.startSampling",{
      samplingInterval:16384,includeObjectsCollectedByMajorGC:true,includeObjectsCollectedByMinorGC:true,
    });
    const first=await page.evaluate(() => window.graphFrames);
    await capture();
    const last=await page.evaluate(() => window.graphFrames);
    const {profile}=await cdp.send("HeapProfiler.stopSampling");
    const sampledBytes=node => node.children.reduce((sum,child) => sum+sampledBytes(child),node.selfSize);
    const renderer=await page.locator("#mem-canvas").evaluate(canvas => {
      const gl=canvas.getContext("webgl"), info=gl.getExtension("WEBGL_debug_renderer_info");
      return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : null;
    });
    return {nodes:nodeCount,renderer,callback_ms:statistics(timing.times).median,
      thread_ms_per_frame:elapsed*1000/(timing.frames-startFrame),
      sampled_bytes_per_frame:sampledBytes(profile.head)/(last-first)};
  } finally { await context.close(); }
}

export async function verifyBrainFrameWork(page, origin) {
  await page.goto(origin + "/brain?layout=topics");
  await page.locator('#mem-canvas[data-layout="topics"][aria-busy="false"]').waitFor();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const paint = () => page.evaluate(() => new Promise(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await paint();
  await page.evaluate(() => {
    const counters = window.frameWork = {measurements:0, targetWrites:0};
    const ctx = document.querySelector("#mem-label-canvas").getContext("2d");
    const measure = ctx.measureText.bind(ctx);
    ctx.measureText = text => { counters.measurements++; return measure(text); };
    new MutationObserver(records => { counters.targetWrites += records.length; })
      .observe(document.querySelector(".mem-node-targets"), {
        subtree:true, attributes:true, attributeFilter:["hidden","style"],
      });
  });
  await page.getByRole("button",{name:"라벨 숨기기",exact:true}).click();
  await paint();
  await page.getByRole("button",{name:"라벨 보이기",exact:true}).click();
  await paint();
  assert.deepEqual(await page.evaluate(() => window.frameWork), {measurements:0, targetWrites:0},
    "Toggling labels at a fixed projection should reuse widths and keyboard target positions");

  await page.locator('button[data-layout="brain"]:visible').click();
  await page.locator('#mem-canvas[data-layout="brain"][aria-busy="false"]').waitFor();
  await page.evaluate(() => {
    window.brainDraws = 0;
    const gl = document.querySelector("#mem-canvas").getContext("webgl");
    const clear = gl.clear.bind(gl);
    gl.clear = mask => { window.brainDraws++; clear(mask); };
  });
  const draws = () => page.evaluate(async () => {
    const before = window.brainDraws;
    for (let frame=0; frame<5; frame++) await new Promise(requestAnimationFrame);
    return window.brainDraws - before;
  });
  await paint();
  assert.equal(await draws(),0,"A settled reduced-motion graph should be idle");
  const viewport=page.viewportSize();
  await page.setViewportSize({width:390,height:viewport.height});
  await paint();
  const before=await page.evaluate(() => window.brainDraws);
  await page.getByRole("button",{name:"필터 열기",exact:true}).click();
  await paint();
  assert.equal(await page.evaluate(() => window.brainDraws),before,"Opening the filter drawer should not repaint a stationary graph");
  const targets=page.locator(".mem-node-targets");
  assert.equal(await targets.isVisible(),false,"A modal filter should take the inactive keyboard targets out of layout");
  await page.getByRole("button",{name:"필터 닫기",exact:true}).click();
  await targets.waitFor({state:"visible"});
  await page.setViewportSize(viewport);
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.waitForFunction(() => window.brainDraws > 1);
  const search = page.getByRole("searchbox",{name:"기록 검색"});
  await search.fill("no-such-brain-node-f5s2");
  await page.waitForFunction(() => !document.querySelector("[data-node]:not([hidden])"));
  await paint();
  assert.equal(await draws(),0,"An empty graph should sleep until new results arrive");
  await search.fill("");
  await page.locator("[data-node]:visible").first().waitFor();
  assert(await draws()>0,"Restoring the results should restart the animation");
  await page.emulateMedia({reducedMotion:"reduce"});
}

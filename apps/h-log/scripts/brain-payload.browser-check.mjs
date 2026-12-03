import assert from "node:assert/strict";
import { brainSearchBatchSize, searchBrainNodes } from "../lib/brain.ts";

export async function verifyBrainPayload(origin, graph) {
  assert.equal(new URL(origin).hostname, "127.0.0.1");
  const note = graph.nodes[0];
  const paragraph = note.sections[0].paragraphs[0];
  for (const headers of [{}, { RSC: "1" }]) {
    const response = await fetch(origin + "/brain", { headers });
    assert.equal(response.status, 200);
    const payload = await response.text();
    assert(payload.includes(note.summary));
    assert(!payload.includes(paragraph), "Initial graph must omit reader paragraphs");
  }
  const oversized = await fetch(origin + "/api/brain/search-index?ids=" + Array(65).fill(note.id).join(","));
  assert.equal(oversized.status, 400);
  assert.match(oversized.headers.get("cache-control"), /no-store/);
  const words = new Map();
  for (let start = 0; start < graph.nodes.length; start += brainSearchBatchSize) {
    const ids = graph.nodes.slice(start, start + brainSearchBatchSize).map(node => node.id);
    const response = await fetch(origin + "/api/brain/search-index?" + new URLSearchParams({ ids: ids.join(",") }));
    assert.equal(response.status, 200);
    for (const [id, text] of await response.json()) words.set(id, text);
  }
  assert.equal(words.size, graph.nodes.length);
  const index = new Map(graph.nodes.map(node => [node, words.get(node.id)]));
  const last = graph.nodes.at(-1);
  for (const query of [note.title, last.summary, last.tags[0], note.sections[0].heading, paragraph, last.questions[0], "  ＲＥＤＩＳ  "].filter(Boolean)) {
    assert.deepEqual(searchBrainNodes(graph, { query }, index), searchBrainNodes(graph, { query }));
  }
  const reader = await fetch(origin + "/api/brain/notes/" + note.id);
  assert.equal(reader.status, 200);
  assert.match(reader.headers.get("cache-control"), /no-store/);
  const detail = await reader.json();
  assert.deepEqual(detail.node.sections, note.sections);
  assert.deepEqual(detail.related.map(ref => ref.id), graph.edges
    .filter(edge => edge.from === note.id || edge.to === note.id)
    .map(edge => edge.from === note.id ? edge.to : edge.from));
}

// Hold one response across a second selection. Navigating back must read the
// first record again and closing the reader must leave the search URL intact.
export async function verifyBrainReader(page, origin, graph) {
  const [first, second] = graph.nodes;
  const firstApi = origin + "/api/brain/notes/" + first.id;
  let release;
  const held = new Promise(resolve => { release = resolve; });
  let responseMode = "hold";
  await page.route(firstApi, async route => {
    if (responseMode === "hold") {
      await held;
      return route.fulfill({ status: 404, contentType: "application/json", body: "null" }).catch(() => {});
    }
    if (responseMode === "error") return route.fulfill({ status: 503, body: "null" });
    await route.continue();
  });
  try {
    await page.goto(origin + "/brain?view=list");
    await Promise.all([
      page.waitForRequest(firstApi),
      page.locator(`.mem-row[href="/brain/${first.id}"]`).click(),
    ]);
    const reader = page.getByRole("dialog", { name: "기록 읽기" });
    await reader.getByText("기록을 불러오는 중…").waitFor();
    await page.locator(`.mem-row[href="/brain/${second.id}"]`).press("Enter");
    await reader.getByRole("heading", { name: second.title, exact: true }).waitFor();
    responseMode = "error";
    release();
    await page.goBack();
    const retry = reader.getByRole("button", { name: "다시 시도" });
    await retry.waitFor();
    responseMode = "ready";
    await retry.click();
    await reader.getByText(first.sections[0].paragraphs[0], { exact: true }).first().waitFor();
    await page.keyboard.press("Escape");
    await reader.waitFor({ state: "hidden" });
    const input = page.getByRole("searchbox", { name: "기록 검색" });
    const query = first.sections[0].paragraphs[0].split(/\s+/).slice(-3).join(" ");
    await input.fill(query);
    const expected = searchBrainNodes(graph, { query }).map(note => note.id);
    await page.waitForFunction(ids => {
      const list = [...document.querySelectorAll(".mem-list a")].map(link => link.pathname.split("/").pop()).sort();
      return JSON.stringify(list) === JSON.stringify(ids) && !document.querySelector(".mem-search-results")?.textContent.includes("본문 검색 중");
    }, expected.sort());
    await input.press("Enter");
    await reader.getByRole("article", { name: "선택한 기록" }).waitFor();
    await page.goBack();
    assert.equal(await input.inputValue(), query);
  } finally {
    release();
    await page.unroute(firstApi);
  }
}


// An unavailable full-text index must not suppress an empty metadata filter
// after the visitor clears the query. Retrying should restore full-text hits.
export async function verifyBrainSearchRetry(page, origin) {
  const endpoint = origin + "/api/brain/search-index?*";
  await page.route(endpoint, route => route.fulfill({ status: 503, body: "null" }));
  try {
    await page.goto(origin + "/brain?view=list&tag=unmatched-f5-tag&q=retry");
    const retry = page.getByRole("button", { name: "다시 시도", exact: true });
    await retry.waitFor();
    await page.getByRole("searchbox").fill("");
    await page.locator(".mem-empty").waitFor({ timeout: 3000 });
    await page.getByRole("searchbox").fill("retry");
    await retry.waitFor();
    await page.unroute(endpoint);
    await retry.click();
    await page.getByText("검색 결과 없음", { exact: true }).waitFor();
  } finally { await page.unroute(endpoint); }
}

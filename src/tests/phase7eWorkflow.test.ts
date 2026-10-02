import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createServer, type ViteDevServer } from "vite";
import react from "@vitejs/plugin-react";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { resolve } from "node:path";

// Reuse an existing browser runtime; no project dependency installation or upgrade.
const require = createRequire(import.meta.url);
function playwright() {
  if (process.env.ELECTRO_LAB_PLAYWRIGHT_MODULE) return require(process.env.ELECTRO_LAB_PLAYWRIGHT_MODULE);
  try { return require("playwright"); }
  catch { return require(resolve(homedir(), ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright")); }
}
type Browser = Awaited<ReturnType<ReturnType<typeof playwright>["chromium"]["launch"]>>;
let browser: Browser;
let page: Awaited<ReturnType<Browser["newPage"]>>;
let server: ViteDevServer;
let url: string;
let errors: string[];

describe("Phase 7E real application workflow", () => {
  beforeAll(async () => {
    server = await createServer({ configFile: false, cacheDir: "node_modules/.vite-phase7e", root: process.cwd(), plugins: [react()], resolve: { alias: { "@": process.cwd() } }, server: { host: "127.0.0.1", port: 0 } });
    await server.listen(); url = `${server.resolvedUrls!.local[0]}src/tests/fixtures/product.html`;
    browser = await playwright().chromium.launch({ headless: true });
  }, 30000);
  beforeEach(async () => {
    errors = []; page = await browser.newPage({ viewport: { width: 375, height: 812 } });
    page.on("pageerror", (error: Error) => errors.push(error.message));
    await page.goto(url, { timeout: 60000 }); await page.waitForSelector(".calculate-page", { timeout: 60000 });
  }, 90000);
  afterEach(async () => { await page?.close(); expect(errors).toEqual([]); });
  afterAll(async () => { await browser?.close(); await server?.close(); });
  it("best potential experiments navigate by exact ID and Back preserves material, reaction, time and expanded group", async () => {
    await page.getByRole("button", { name: "洞察", exact: true }).click();
    expect(await page.locator(".calendar-grid").count()).toBe(0);
    await page.locator(".insight-analysis-card .insight-condition-disclosure > summary").click();
    const group = page.locator(".insight-analysis-card .insight-condition-disclosure");
    expect(await group.locator(":scope > .expandable-list-content > .insight-linked-experiments [data-record-id]").evaluateAll((rows: Element[]) => rows.map((row) => row.getAttribute("data-record-id")).sort())).toEqual(["c", "d"]);
    await group.locator(':scope > .expandable-list-content > .insight-linked-experiments [data-record-id="c"]').click(); await page.waitForSelector(".detail-page");
    expect(await page.getByText("实验条件", { exact: true }).count()).toBe(1);
    expect(await page.locator(".detail-page").textContent()).toContain("NaOH");
    await page.getByRole("button", { name: "返回", exact: true }).click(); await page.waitForSelector(".insights-page");
    expect(await page.locator(".insight-analysis-card .insight-condition-disclosure").getAttribute("open")).not.toBeNull();
    expect(await page.locator(".insight-filter-panel").textContent()).toContain("A");
    await page.locator(".insight-analysis-card details details > summary").filter({ hasText: "其他条件" }).click();
    const other = page.locator(".insight-analysis-card details details").filter({ has: page.locator("summary").filter({ hasText: "其他条件" }) });
    expect(await other.locator("[data-record-id]").evaluateAll((rows: Element[]) => rows.map((row) => row.getAttribute("data-record-id")).sort())).toEqual(["a", "b"]);
    await page.locator(".insight-analysis-card details details > summary").filter({ hasText: "该电位全部实验" }).click();
    const all = page.locator(".insight-analysis-card details details").filter({ has: page.locator("summary").filter({ hasText: "该电位全部实验" }) });
    expect(await all.locator("[data-record-id]").count()).toBe(4);
  }, 30000);
  it("electrolyte and all-material expansions contain only their representative-group IDs", async () => {
    await page.getByRole("button", { name: "洞察", exact: true }).click();
    await page.locator(".electrolyte-comparison .insight-condition-disclosure > summary").first().click();
    expect(await page.locator(".electrolyte-comparison details[open] [data-record-id]").evaluateAll((rows: Element[]) => rows.map((row) => row.getAttribute("data-record-id")).sort())).toEqual(["c", "d"]);
    const electrolyteRows = page.locator(".electrolyte-comparison .insight-condition-disclosure");
    expect(await electrolyteRows.nth(1).evaluate((row: Element) => getComputedStyle(row).borderTopWidth)).toBe("1px");
    expect(await electrolyteRows.nth(1).locator(":scope > summary > span").evaluate((row: Element) => getComputedStyle(row).borderBottomWidth)).toBe("0px");
    await page.getByRole("button", { name: "清除A筛选", exact: true }).click();
    const ranking = page.locator(".material-ranking-summary");
    expect(await ranking.evaluateAll((rows: Element[]) => rows.map((row) => row.getAttribute("aria-expanded")))).toEqual(["false", "false"]);
    const defaultBackground = await ranking.first().evaluate((row: Element) => getComputedStyle(row).backgroundColor);
    expect(await ranking.nth(1).evaluate((row: Element) => getComputedStyle(row).backgroundColor)).toBe(defaultBackground);
    expect(await page.locator(".material-ranking-item").nth(1).evaluate((row: Element) => getComputedStyle(row).borderTopWidth)).toBe("1px");
    expect(await ranking.nth(1).evaluate((row: Element) => getComputedStyle(row).borderBottomWidth)).toBe("0px");
    await ranking.first().click();
    expect(await ranking.first().evaluate((row: Element) => getComputedStyle(row).backgroundColor)).not.toBe(defaultBackground);
    expect(await ranking.nth(1).evaluate((row: Element) => getComputedStyle(row).backgroundColor)).toBe(defaultBackground);
    expect(await page.locator(".material-best-condition-details [data-record-id]").evaluateAll((rows: Element[]) => rows.map((row) => row.getAttribute("data-record-id")).sort())).toEqual(["c", "d"]);
    expect(await page.locator(".insight-core-stack").textContent()).not.toContain("材料最佳条件性能");
    expect(await page.locator(".floating-calculator").count()).toBe(0);
    expect(await page.locator(".material-best-condition-details").textContent()).not.toContain("最佳完整条件");
    const rows = page.locator(".material-best-condition-details [data-record-id]");
    expect(await rows.nth(1).evaluate((row: Element) => [getComputedStyle(row).borderTopWidth, getComputedStyle(row).borderBottomWidth])).toEqual(["1px", "0px"]);
  }, 30000);
  it.each([
    ["no2-to-oxime", "＋NH₃ 检测"],
    ["no3-to-oxime", "＋NH₃ 检测"],
    ["no2-to-nh3", null],
    ["no3-to-nh3", "＋NO₂⁻ 检测"],
  ] as const)("%s puts parallel count and allowed additional action in the same bottom row", async (id, action) => {
    await page.goto(`${url}?template=${id}`); await page.waitForSelector(".calculate-page");
    const card = page.locator(".product-detection-card").first();
    const actions = card.locator(".detection-input-actions");
    expect(await card.locator(".replicate-count").count()).toBe(0);
    await actions.getByRole("button", { name: "＋平行检测", exact: true }).click();
    let dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "添加一个平行样", exact: true }).click();
    await dialog.locator("input").last().fill("0.4");
    await dialog.getByRole("button", { name: "完成", exact: true }).click();
    expect(await actions.textContent()).toContain("2 个平行样");
    expect(await card.locator(".signal-row").textContent()).not.toContain("个平行样");
    await actions.getByRole("button", { name: "2 个平行样", exact: true }).click();
    expect(await page.getByRole("dialog").locator("input").evaluateAll((inputs: HTMLInputElement[]) => inputs.map((input) => input.value).filter(Boolean))).toEqual(["0.2", "0.4"]);
    await page.getByRole("dialog").getByRole("button", { name: "完成", exact: true }).click();
    if (action) {
      const additional = actions.getByRole("button", { name: action, exact: true });
      expect(await additional.getAttribute("class")).toBe("detection-action");
      const boxes = await Promise.all([actions.getByRole("button", { name: "2 个平行样", exact: true }).boundingBox(), additional.boundingBox()]);
      expect(Math.abs(boxes[0]!.y - boxes[1]!.y)).toBeLessThanOrEqual(1);
      await additional.click();
      const extra = page.locator(".product-detection-card").nth(1);
      await extra.locator(".detection-input-actions").getByRole("button", { name: "＋平行检测", exact: true }).click();
      dialog = page.getByRole("dialog");
      await dialog.locator("input").first().fill("0.3");
      await dialog.getByRole("button", { name: "添加一个平行样", exact: true }).click();
      await dialog.locator("input").last().fill("0.4");
      await dialog.getByRole("button", { name: "完成", exact: true }).click();
      expect(await extra.locator(".detection-input-actions").textContent()).toContain("2 个平行样");
      expect(await extra.locator(".signal-row").textContent()).not.toContain("个平行样");
      await extra.getByRole("button", { name: "移除", exact: true }).click();
      expect(await page.locator(".product-detection-card").count()).toBe(1);
      expect(await additional.count()).toBe(1);
    } else expect(await actions.locator("button").count()).toBe(1);
    expect(await page.locator(".result-card").textContent()).not.toContain("FE 极差");
    expect(await page.locator(".inline-add-row").count()).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
    await page.evaluate(() => { document.documentElement.dataset.theme = "dark"; });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  }, 30000);
  it("Oxime compact actions add real NH3 primitive; two peak editor filters exact historical selection", async () => {
    const actions = page.locator(".product-detection-card").first().locator(".detection-input-actions");
    expect(await actions.textContent()).toContain("平行检测"); expect(await actions.textContent()).toContain("NH₃ 检测");
    await actions.getByRole("button", { name: "＋NH₃ 检测", exact: true }).click();
    expect(await page.locator(".product-detection-card").count()).toBe(2);
    await page.locator(".product-detection-card").nth(1).locator("input").fill("0.4");
    await page.getByText("本次高级参数", { exact: true }).click();
    await page.locator(".advanced-parameter-section").filter({ has: page.getByRole("heading", { name: "环己酮肟", exact: true }) }).getByRole("button", { name: "修改", exact: true }).click();
    const editor = page.getByRole("dialog", { name: "环己酮肟 高级参数", exact: true });
    expect(await editor.locator(".current-curve-row").count()).toBe(2);
    await editor.locator(".current-curve-row").filter({ hasText: "1.95 ppm" }).click();
    const selector = page.getByRole("dialog", { name: "选择本次标曲", exact: true });
    expect(await selector.textContent()).not.toContain("1.35");
    await selector.getByRole("button").filter({ hasText: "7E 1.95 历史标曲" }).click();
    expect(await editor.textContent()).toContain("0.12345");
    await editor.getByRole("button", { name: "保存", exact: true }).click();
    expect(await page.locator(".curve-summary-list .selected").textContent()).toContain("0.12345");
    const width = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
    expect(width.scroll).toBeLessThanOrEqual(width.client);
    await page.evaluate(() => { document.documentElement.dataset.theme = "dark"; });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
    await page.getByRole("button", { name: "保存实验记录", exact: true }).click();
    await page.waitForSelector('[aria-label="实验已保存"]');
    const saved = await page.evaluate(async () => (await window.phase7eRecords()).find((record) => !["a", "b", "c", "d", "e"].includes(record.id)));
    expect(saved?.inputSnapshot.standardCurveId).toBe("7e-historical-195");
    expect(saved?.parameterSnapshot.standardCurveSnapshot?.standardCurveId).toBe("7e-historical-195");
    expect(saved?.additionalAnalytes?.[0].electronNumber).toBe(6);
  }, 30000);
});

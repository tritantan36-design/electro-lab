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
  it("Insights hierarchy keeps card titles together and existing values while supporting narrow screens and enlarged text", async () => {
    await page.setViewportSize({ width: 320, height: 812 });
    await page.goto(`${url}?hierarchyUi=1`); await page.waitForSelector(".calculate-page");
    await page.getByRole("button", { name: "洞察", exact: true }).click();
    const card = page.locator(".insight-analysis-card");
    expect(await card.locator(".chart-box svg").count()).toBeGreaterThan(0);
    expect(await card.locator(".insight-potential-disclosure").count()).toBe(3);
    expect(await card.textContent()).not.toContain("各电位实验");
    expect(await card.textContent()).not.toContain("个电位");
    expect(await card.textContent()).not.toContain("暂无平行实验");
    expect(await card.locator(".insight-core-result-row").textContent()).toContain("最佳电位-1.30 VFE 75.00% · n=1");
    const styles = await page.locator(".insights-section-title").evaluateAll((els: Element[]) => els.map((el) => { const s = getComputedStyle(el); return [s.fontSize, s.fontWeight, s.lineHeight]; }));
    expect(styles.length).toBe(3); expect(styles.every((s: string[]) => JSON.stringify(s) === JSON.stringify(styles[0]))).toBe(true);
    const first = card.locator(".insight-potential-disclosure > summary").first();
    const weights = await first.locator(":scope > strong, .insight-potential-fe > span").evaluateAll((els: Element[]) => els.map((el) => [getComputedStyle(el).fontSize, getComputedStyle(el).fontWeight]));
    expect(weights[0]).toEqual(weights[1]);
    const context = page.locator(".insight-comparison-context");
    expect(await context.textContent()).toContain("比较范围");
    expect(await context.locator("strong").textContent()).toContain("A");
    expect(await context.locator("em").textContent()).toContain("条有效记录");
    expect(await context.locator("strong, em").evaluateAll((els: Element[]) => els.every((el) => getComputedStyle(el).textAlign === "right"))).toBe(true);
    for (const theme of ["light", "dark"]) {
      await page.evaluate((value: string) => { document.documentElement.dataset.theme = value; }, theme);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
      await page.screenshot({ path: `outputs/insights-hierarchy-single-${theme}-320.png`, fullPage: true });
    }
    await page.getByRole("button", { name: "清除A筛选", exact: true }).click();
    const ranking = page.locator(".material-ranking-card");
    expect(await ranking.locator(".insights-section-title").textContent()).toBe("核心分析");
    expect(await ranking.locator(".material-ranking-summary").count()).toBe(3);
    expect(await ranking.locator(".material-ranking-summary").first().textContent()).toContain("75.00%");
    expect(await ranking.locator("[aria-expanded=true]").count()).toBe(0);
    await page.screenshot({ path: "outputs/insights-hierarchy-all-materials-320.png", fullPage: true });
    // Select the long-name material: one potential still retains the chart.
    const name = "new 3-1 BiCe-CNT 长材料名称用于窄屏验收";
    await page.getByRole("button", { name: "全部材料", exact: true }).click();
    await page.getByRole("dialog").getByRole("button").filter({ hasText: name }).click();
    expect(await card.locator(".insight-potential-disclosure").count()).toBe(1);
    expect(await card.locator(".chart-box svg").count()).toBeGreaterThan(0);
    expect(await context.locator("strong").textContent()).toContain(name);
    await page.getByRole("button", { name: "全部时间", exact: true }).click();
    await page.getByRole("dialog").getByRole("button", { name: "近12个月", exact: true }).click();
    expect(await context.locator("em").textContent()).toContain("近12个月");
    await page.locator(".insight-comparison-context span, .insight-comparison-context strong, .insight-comparison-context em, .insight-best-potential span, .insight-best-potential strong, .insight-best-fe, .insight-potential-disclosure > summary > strong, .insight-potential-fe > span").evaluateAll((els: Element[]) => els.forEach((el) => { (el as HTMLElement).style.fontSize = `${parseFloat(getComputedStyle(el).fontSize) * 1.3}px`; }));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    const bounds = await context.locator(":scope > span, strong").evaluateAll((els: Element[]) => els.map((el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right }; }));
    expect(bounds[0].right).toBeLessThanOrEqual(bounds[1].left);
    await page.screenshot({ path: "outputs/insights-hierarchy-long-name-scaled-320.png", fullPage: true });
  }, 30000);
  it("expanded UI remains compact at narrow width and scaled fonts with multiple potentials, missing values and long electrolyte", async () => {
    await page.setViewportSize({ width: 320, height: 812 });
    await page.goto(`${url}?expandedUi=1`); await page.waitForSelector(".calculate-page");
    await page.getByRole("button", { name: "洞察", exact: true }).click();
    const summaries = page.locator(".insight-analysis-card .insight-condition-disclosure > summary");
    expect(await summaries.count()).toBe(2);
    await summaries.filter({ hasText: "-1.3 V" }).click();
    const expanded = page.locator(".insight-analysis-card .insight-condition-disclosure[open]");
    const conditions = expanded.locator(":scope > .expandable-list-content > .insight-expanded-conditions");
    expect(await conditions.textContent()).not.toContain("平行样数量");
    expect(await conditions.textContent()).toContain("库伦量—测试时间—");
    expect(await conditions.textContent()).toContain("不裁剪保存配方");
    expect(await expanded.textContent()).not.toContain("Mean FE");
    expect(await expanded.textContent()).not.toContain("n=");
    const row = expanded.locator('[data-record-id="long-ui"]');
    expect(await row.textContent()).toContain("75.00%");
    expect(await row.textContent()).not.toContain("-1.3 V");
    expect(await row.locator("svg").count()).toBe(1);
    expect((await row.boundingBox())!.height).toBeGreaterThanOrEqual(48);
    expect(await expanded.locator(":scope > summary").evaluate((el: Element) => getComputedStyle(el).borderRadius)).toBe("8px");
    await expanded.locator(".material-best-condition-row span, .material-best-condition-row strong, .insight-raw-record-row span, .insight-raw-record-row strong").evaluateAll((els: Element[]) => els.forEach((el) => { (el as HTMLElement).style.fontSize = `${parseFloat(getComputedStyle(el).fontSize) * 1.3}px`; }));
    for (const theme of ["light", "dark"]) {
      await page.evaluate((value: string) => { document.documentElement.dataset.theme = value; }, theme);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
      const boxes = await row.locator("span, strong, svg").evaluateAll((els: Element[]) => els.map((el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right }; }));
      expect(boxes[0].right).toBeLessThanOrEqual(boxes[1].left);
      expect(boxes[1].right).toBeLessThanOrEqual(boxes[2].left);
      await page.screenshot({ path: `outputs/insights-expanded-ui-${theme}-320.png`, fullPage: true });
    }
    await row.click(); await page.waitForSelector(".detail-page");
    expect(await page.locator(".detail-page").textContent()).toContain("不裁剪保存配方");
    await page.getByRole("button", { name: "返回", exact: true }).click();
    await summaries.filter({ hasText: "-1.2 V" }).click();
    const best = page.locator(".insight-analysis-card .insight-condition-disclosure").filter({ has: page.locator(":scope > summary").filter({ hasText: "-1.2 V" }) });
    expect(await best.textContent()).not.toContain("其他条件");
    expect(await best.locator(":scope > .expandable-list-content > .insight-expanded-conditions").textContent()).not.toContain("平行样数量");
    await page.screenshot({ path: "outputs/insights-expanded-ui-n2-320.png", fullPage: true });
    await best.locator("details > summary").filter({ hasText: "该电位全部实验（4）" }).click();
    expect(await best.locator("details[open] [data-record-id]").count()).toBe(4);
    const secondary = best.locator(".insight-secondary-disclosure");
    expect(await secondary.locator(":scope > summary").evaluate((el: Element) => getComputedStyle(el).borderRadius)).toBe("8px");
    expect(await secondary.locator(":scope > summary").evaluate((el: Element) => getComputedStyle(el).fontSize)).toBe("13px");
    expect(await secondary.locator(".insight-linked-experiments").evaluate((el: Element) => getComputedStyle(el).borderTopWidth)).toBe("0px");
    expect(await best.locator(":scope > .expandable-list-content > .insight-linked-experiments").evaluate((el: Element) => getComputedStyle(el).borderTopWidth)).toBe("1px");
    await page.screenshot({ path: "outputs/insights-expanded-ui-secondary-320.png", fullPage: true });
  }, 30000);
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
    expect(await group.textContent()).not.toContain("其他条件");
    expect(await group.locator(":scope > .expandable-list-content > .insight-expanded-conditions").textContent()).not.toContain("平行样数量");
    await page.locator(".insight-analysis-card details details > summary").filter({ hasText: "该电位全部实验" }).click();
    const all = page.locator(".insight-analysis-card details details").filter({ has: page.locator("summary").filter({ hasText: "该电位全部实验" }) });
    expect(await all.locator("[data-record-id]").count()).toBe(4);
  }, 30000);
  it("electrolyte and all-material expansions contain only their representative-group IDs", async () => {
    await page.getByRole("button", { name: "洞察", exact: true }).click();
    await page.locator(".electrolyte-comparison .insight-condition-disclosure > summary").first().click();
    expect(await page.locator(".electrolyte-comparison details[open] [data-record-id]").evaluateAll((rows: Element[]) => rows.map((row) => row.getAttribute("data-record-id")).sort())).toEqual(["c", "d"]);
    expect(await page.locator(".electrolyte-comparison details[open] .insight-expanded-conditions").textContent()).not.toContain("平行样数量");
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

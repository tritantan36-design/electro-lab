import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Browser } from "playwright";
import type { ViteDevServer } from "vite";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { createBrowserFixture, closeBrowserFixture } from "../../scripts/test-browser.mjs";

let browser: Browser;
let server: ViteDevServer;
let page: Awaited<ReturnType<Browser["newPage"]>>;
let url: string;
let errors: string[];
const shotDir = resolve("outputs/audits/material-comparison-calibration-20261020/visual-comparison");

async function openAllMaterials(query: string) {
  await page.goto(`${url}?${query}`, { timeout: 60000 });
  await page.waitForSelector(".calculate-page", { timeout: 60000 });
  await page.getByRole("button", { name: "洞察", exact: true }).click();
  await page.getByRole("button", { name: "清除A筛选", exact: true }).click();
  const card = page.locator(".material-comparison-card");
  await card.waitFor();
  return card;
}

async function settle() {
  await page.evaluate(() => new Promise<void>((resolveFrame) => requestAnimationFrame(() => requestAnimationFrame(() => resolveFrame()))));
}

describe("Insights all-material performance comparison", { timeout: 60000 }, () => {
  beforeAll(async () => {
    ({ server, browser } = await createBrowserFixture({ cacheDir: "node_modules/.vite-insights-comparison" }));
    url = `${server.resolvedUrls!.local[0]}src/tests/fixtures/product.html`;
    mkdirSync(shotDir, { recursive: true });
  }, 60000);
  beforeEach(async () => {
    errors = [];
    page = await browser.newPage({ viewport: { width: 375, height: 812 }, reducedMotion: "reduce" });
    page.on("pageerror", (error: Error) => errors.push(error.message));
  }, 60000);
  afterEach(async () => { await page?.close(); expect(errors).toEqual([]); });
  afterAll(async () => { await closeBrowserFixture(browser, server); });

  it("renders one numeric chart with two distinct series and no single-material summary row", async () => {
    const card = await openAllMaterials("hierarchyUi=1");
    expect(await card.locator(".insights-section-title").textContent()).toBe("性能对比");
    expect(await card.locator(".material-comparison-select").count()).toBe(2);
    expect(await card.locator(".material-comparison-select").nth(0).getAttribute("aria-label")).toBe("材料 A：A");
    expect(await card.locator(".material-comparison-select").nth(1).getAttribute("aria-label")).toBe("材料 B：B");
    const legend = await card.locator(".material-comparison-legend-item").allTextContents();
    expect(legend).toEqual(["材料 A · A", "材料 B · B"]);
    const legendColors = await card.locator(".material-comparison-legend-item .material-comparison-dot").evaluateAll((elements) => elements.map((element) => getComputedStyle(element).backgroundColor));
    const toggleColors = await card.locator(".material-comparison-history-toggle .material-comparison-dot").evaluateAll((elements) => elements.map((element) => getComputedStyle(element).backgroundColor));
    expect(new Set(legendColors).size).toBe(2);
    expect(toggleColors).toEqual(legendColors);
    expect(await card.locator(".material-comparison-chart svg").count()).toBe(1);
    expect(await card.locator(".material-comparison-chart .recharts-scatter").count()).toBe(2);
    expect(await card.locator(".material-comparison-chart circle").count()).toBeGreaterThanOrEqual(4);

    const dots = await card.locator(".material-comparison-chart circle").evaluateAll((elements) => elements.map((element) => ({
      fill: element.getAttribute("fill"),
      cx: Number(element.getAttribute("cx")),
      cy: Number(element.getAttribute("cy")),
    })));
    const seriesA = dots.filter((dot) => dot.fill === "var(--series-a)");
    const seriesB = dots.filter((dot) => dot.fill === "var(--series-b)");
    expect(seriesA).toHaveLength(3);
    expect(seriesB).toHaveLength(1);
    // Both materials keep their own point at -1.2 V on the same numeric X coordinate.
    expect(Math.abs(Math.max(...seriesA.map((dot) => dot.cx)) - seriesB[0].cx)).toBeLessThanOrEqual(1);
    // A is 65.00% (best condition mean) and B is 55.00% at that potential, so B is lower on screen.
    const aAtShared = seriesA.reduce((best, dot) => dot.cx > best.cx ? dot : best, seriesA[0]);
    expect(seriesB[0].cy).toBeGreaterThan(aAtShared.cy);
    expect(await page.locator(".insight-core-result-row").count()).toBe(0);
    expect(await page.locator(".insight-analysis-card").count()).toBe(0);
    await page.screenshot({ path: resolve(shotDir, "all-materials-375.png"), fullPage: true });
  });

  it("keeps the single-material chart and list while deleting only the pre-chart summary", async () => {
    await page.goto(`${url}?hierarchyUi=1`, { timeout: 60000 });
    await page.waitForSelector(".calculate-page", { timeout: 60000 });
    await page.getByRole("button", { name: "洞察", exact: true }).click();
    const analysis = page.locator(".insight-analysis-card");
    await analysis.waitFor();
    expect(await analysis.locator(".insight-core-result-row").count()).toBe(0);
    expect(await analysis.textContent()).not.toContain("最佳电位");
    expect(await analysis.locator(".chart-box svg").count()).toBeGreaterThan(0);
    expect(await analysis.locator(".insight-potential-disclosure").count()).toBe(3);
    expect(await analysis.locator(".insight-potential-disclosure").first().textContent()).toContain("最佳 FE");
    expect(await page.locator(".material-comparison-card").count()).toBe(0);
    expect(await page.locator(".insights-summary-card").textContent()).toContain("最高 FE");
    await page.screenshot({ path: resolve(shotDir, "single-material-375.png"), fullPage: true });
  });

  it("prevents the same material in both selectors and refreshes each independent history panel", async () => {
    const card = await openAllMaterials("hierarchyUi=1");
    await card.locator(".material-comparison-history-toggle").first().click();
    const historyA = card.locator("#comparison-history-a");
    await historyA.waitFor();
    expect(await historyA.locator("[data-record-id]").count()).toBe(6);
    expect(await historyA.locator("[data-record-id]").evaluateAll((rows) => [...new Set(rows.map((row) => row.getAttribute("data-material")))]))
      .toEqual(["A"]);
    expect(await historyA.locator("[data-record-id]").evaluateAll((rows) => rows.map((row) => row.getAttribute("data-record-id"))))
      .toEqual(["hierarchy-14", "hierarchy-13", "a", "b", "c", "d"]);
    const rowA = await historyA.locator('[data-record-id="a"]').textContent();
    expect(rowA).toContain("-1.2 V · FE 20.00%");
    expect(rowA).toContain("NO₂⁻ → 肟 · KOH");
    expect(rowA).toContain("09/30");
    expect(await card.locator("#comparison-history-b").count()).toBe(0);

    await card.locator(".material-comparison-history-toggle").nth(1).click();
    const historyB = card.locator("#comparison-history-b");
    await historyB.waitFor();
    expect(await historyB.locator("[data-record-id]").count()).toBe(1);
    expect(await historyB.locator("[data-record-id]").first().getAttribute("data-record-id")).toBe("e");
    expect(await card.locator("[id^=comparison-history-]").count()).toBe(2);

    await card.locator(".material-comparison-select").first().click();
    const dialogA = page.getByRole("dialog", { name: "选择材料 A" });
    const optionsA = await dialogA.getByRole("button").filter({ hasText: /^A|^new 3-1/ }).allTextContents();
    expect(optionsA.some((text) => text.startsWith("B"))).toBe(false);
    await dialogA.getByRole("button").filter({ hasText: "new 3-1 BiCe-CNT" }).click();
    expect(await card.locator(".material-comparison-select").first().getAttribute("aria-label")).toBe("材料 A：new 3-1 BiCe-CNT 长材料名称用于窄屏验收");
    expect(await card.locator("#comparison-history-a").count()).toBe(1);
    expect(await card.locator("#comparison-history-a [data-record-id]").count()).toBe(1);
    expect(await card.locator("#comparison-history-a [data-record-id]").getAttribute("data-record-id")).toBe("hierarchy-long-material");
    expect(await card.locator("#comparison-history-a").textContent()).not.toContain("-1.2 V · FE 20.00%");
    expect(await card.locator("#comparison-history-b").count()).toBe(1);
    expect(await card.locator(".material-comparison-history-toggle").first().getAttribute("aria-expanded")).toBe("true");

    await card.locator(".material-comparison-select").nth(1).click();
    const dialogB = page.getByRole("dialog", { name: "选择材料 B" });
    const optionsB = await dialogB.getByRole("button").allTextContents();
    expect(optionsB.some((text) => text.startsWith("new 3-1 BiCe-CNT"))).toBe(false);
    await dialogB.getByRole("button").filter({ hasText: /^B/ }).click();
    expect(await card.locator("#comparison-history-b [data-record-id]").first().getAttribute("data-record-id")).toBe("e");
    await page.screenshot({ path: resolve(shotDir, "comparison-history-375.png"), fullPage: true });
  });

  it("navigates a history row to its exact saved record and Back keeps the expanded panel", async () => {
    const card = await openAllMaterials("hierarchyUi=1");
    await card.locator(".material-comparison-history-toggle").first().click();
    await card.locator('#comparison-history-a [data-record-id="a"]').click();
    await page.waitForSelector(".detail-page");
    expect(await page.locator(".detail-page").textContent()).toContain("KOH");
    expect(await page.locator(".detail-page").textContent()).not.toContain("NaOH");
    await page.getByRole("button", { name: "返回", exact: true }).click();
    await page.waitForSelector(".insights-page");
    expect(await card.locator("#comparison-history-a").count()).toBe(1);
    expect(await card.locator("#comparison-history-a [data-record-id]").count()).toBe(6);
    expect(await card.locator(".material-comparison-history-toggle").first().getAttribute("aria-expanded")).toBe("true");
  });

  it("keeps long material names inside 320/375/430 layouts with accessible full names", async () => {
    const card = await openAllMaterials("hierarchyUi=1");
    await card.locator(".material-comparison-select").first().click();
    await page.getByRole("dialog", { name: "选择材料 A" }).getByRole("button").filter({ hasText: "new 3-1 BiCe-CNT" }).click();
    const longName = "new 3-1 BiCe-CNT 长材料名称用于窄屏验收";
    for (const width of [320, 375, 430]) {
      await page.setViewportSize({ width, height: 812 });
      await settle();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      const boxes = await card.locator(".material-comparison-select").evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().toJSON()));
      expect(boxes[0].right).toBeLessThanOrEqual(boxes[1].left);
      expect(boxes[1].right).toBeLessThanOrEqual(width);
      expect(await card.locator(".material-comparison-select").first().getAttribute("aria-label")).toContain(longName);
      expect(await card.locator(".material-comparison-select").first().locator("strong").getAttribute("title")).toBe(longName);
      expect(await card.locator(".material-comparison-history-toggle").first().getAttribute("aria-label")).toContain(longName);
      await page.screenshot({ path: resolve(shotDir, `comparison-long-name-${width}.png`), fullPage: true });
    }
    await page.evaluate(() => { document.documentElement.dataset.theme = "dark"; });
    await settle();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(430);
  });

  it("shows explicit empty states for one material and for incompatible saved products", async () => {
    let card = await openAllMaterials("comparisonSingle=1");
    expect(await card.textContent()).toContain("至少需要两种不同的有效材料");
    expect(await card.locator(".material-comparison-chart").count()).toBe(0);
    expect(await card.locator(".material-comparison-select").count()).toBe(0);

    card = await openAllMaterials("comparisonMismatch=1");
    expect(await card.textContent()).toContain("反应产物不一致");
    expect(await card.locator(".material-comparison-chart").count()).toBe(0);
    expect(await card.locator(".material-comparison-history-toggle").count()).toBe(2);
    await page.screenshot({ path: resolve(shotDir, "product-mismatch-375.png"), fullPage: true });

    card = await openAllMaterials("comparisonInvalid=1");
    expect(await card.textContent()).toContain("缺少有效 FE 或电位");
    expect(await card.locator(".material-comparison-chart .recharts-scatter").count()).toBe(1);
    expect(await card.locator("#comparison-history-b").count()).toBe(0);
    await card.locator(".material-comparison-history-toggle").nth(1).click();
    expect(await card.locator("#comparison-history-b [data-record-id]").count()).toBe(1);
    expect(await card.locator("#comparison-history-b [data-record-id]").textContent()).toContain("FE —");
    await page.screenshot({ path: resolve(shotDir, "invalid-fe-375.png"), fullPage: true });
  });

  it("places non-equidistant potentials on a numeric X axis", async () => {
    const card = await openAllMaterials("hierarchyUi=1&comparisonNumeric=1");
    const dots = await card.locator(".material-comparison-chart circle").evaluateAll((elements) => elements.map((element) => ({
      fill: element.getAttribute("fill"),
      cx: Number(element.getAttribute("cx")),
    })));
    const seriesA = dots.filter((dot) => dot.fill === "var(--series-a)").map((dot) => dot.cx).sort((a, b) => a - b);
    const seriesB = dots.filter((dot) => dot.fill === "var(--series-b)").map((dot) => dot.cx).sort((a, b) => a - b);
    expect(seriesA).toHaveLength(3);
    expect(seriesB).toHaveLength(3);
    // A spans -1.4..-1.2 (0.2 V); B spans -1.5..-1.0 (0.5 V). Numeric spacing keeps the 0.4 ratio.
    const ratio = (seriesA[seriesA.length - 1] - seriesA[0]) / (seriesB[seriesB.length - 1] - seriesB[0]);
    expect(ratio).toBeCloseTo(0.4, 1);
    await page.screenshot({ path: resolve(shotDir, "comparison-numeric-axis-375.png"), fullPage: true });
  });
});


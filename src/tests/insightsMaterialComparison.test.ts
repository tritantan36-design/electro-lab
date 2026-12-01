import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Browser } from "playwright";
import type { ViteDevServer } from "vite";
import { createBrowserFixture, closeBrowserFixture } from "../../scripts/test-browser.mjs";
import { createBrowserEvidenceRun, browserEvidencePath, finishBrowserEvidenceRun, verifyBrowserEvidenceRun, writeBrowserEvidence } from "../../scripts/browser-evidence.mjs";

let browser: Browser;
let server: ViteDevServer;
let page: Awaited<ReturnType<Browser["newPage"]>>;
let url: string;
let errors: string[];
let evidence: ReturnType<typeof createBrowserEvidenceRun>;
let evidenceFailed = false;
const shotPath = (name: string) => browserEvidencePath(evidence, name);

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
    evidence = createBrowserEvidenceRun("material-comparison");
    console.info(`Material comparison evidence: ${evidence.directory}`);
    try { ({ server, browser } = await createBrowserFixture({ cacheDir: "node_modules/.vite-insights-comparison" })); }
    catch (error) { evidenceFailed = true; throw error; }
    url = `${server.resolvedUrls!.local[0]}src/tests/fixtures/product.html`;
  }, 60000);
  beforeEach(async () => {
    errors = [];
    page = await browser.newPage({ viewport: { width: 375, height: 812 }, reducedMotion: "reduce" });
    // Fixed September records must remain in the three-month window regardless of execution date.
    await page.clock.setFixedTime(new Date("2026-11-15T12:00:00.000Z"));
    page.on("pageerror", (error: Error) => errors.push(error.message));
  }, 60000);
  afterEach(async (context) => {
    if (context.task.result?.state === "fail") evidenceFailed = true;
    try { await page?.close(); expect(errors).toEqual([]); }
    catch (error) { evidenceFailed = true; throw error; }
  });
  afterAll(async () => {
    try { await closeBrowserFixture(browser, server); }
    catch (error) { evidenceFailed = true; throw error; }
    finally { if (evidence) { const receipt = finishBrowserEvidenceRun(evidence, evidenceFailed ? "FAILED" : "COMPLETED");
      expect(verifyBrowserEvidenceRun(evidence.directory).manifestSha256).toBe(receipt.manifestSha256);
      console.info(`Material comparison evidence manifest: ${receipt.manifestSha256}`); } }
  });

  it("renders one numeric chart with two distinct series and no single-material summary row", async () => {
    const card = await openAllMaterials("hierarchyUi=1");
    expect(await card.locator(".insights-section-title").textContent()).toBe("性能对比");
    expect(await card.locator(".material-comparison-select").count()).toBe(2);
    expect(await card.locator(".material-comparison-select").nth(0).getAttribute("aria-label")).toBe("材料 A：A");
    expect(await card.locator(".material-comparison-select").nth(1).getAttribute("aria-label")).toBe("材料 B：B");
    const legend = await card.locator(".material-comparison-legend-item").allTextContents();
    expect(legend).toEqual(["材料 A · A", "材料 B · B"]);
    const legendColors = await card.locator(".material-comparison-legend-item .material-comparison-dot").evaluateAll((elements) => elements.map((element) => getComputedStyle(element).backgroundColor));
    const selectorColors = await card.locator(".material-comparison-select .material-comparison-dot").evaluateAll((elements) => elements.map((element) => getComputedStyle(element).backgroundColor));
    const pointColors = await card.locator(".recharts-scatter").evaluateAll(groups => groups.map(group => getComputedStyle(group.querySelector("circle")!).fill));
    expect(new Set(legendColors).size).toBe(2);
    expect(selectorColors).toEqual(legendColors);
    expect(selectorColors).toEqual(pointColors);
    expect(await card.getByRole("tab").locator(".material-comparison-dot").count()).toBe(0);
    expect(await card.textContent()).not.toContain("图表每个电位显示");
    expect(await card.getByRole("tablist").count()).toBe(1);
    expect(await card.getByRole("tabpanel").count()).toBe(1);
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
    await page.screenshot({ path: shotPath("all-materials-375.png"), fullPage: true });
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
    await page.screenshot({ path: shotPath("single-material-375.png"), fullPage: true });
  });

  it("saves a range anomaly and traces four core metrics back to the same eligible electrolysis records", async () => {
    await page.goto(url, { timeout: 60000 });
    await page.waitForSelector(".calculate-page", { timeout: 60000 });
    const previous = await page.evaluate(async () => (await window.phase7eRecords()).map(record => record.id));
    await page.locator(".product-detection-card").first().locator("input").first().fill("0.30");
    expect(await page.locator(".result-card").textContent()).toContain("标曲越界");
    await page.getByRole("button", { name: "保存实验记录" }).click();
    await page.getByRole("dialog", { name: "实验已保存" }).waitFor();
    const abnormal = (await page.evaluate(() => window.phase7eRecords())).find(record => !previous.includes(record.id))!;
    expect(abnormal.calculationSnapshot?.parameters.standardCurveSnapshot?.standardCurveValidMax).toBe(2);
    await page.getByRole("button", { name: "查看记录" }).click();
    await page.getByRole("button", { name: "异常", exact: true }).click();
    const recordCard = page.locator(".record-card").first();
    expect(await recordCard.textContent()).toContain("需检查");
    await recordCard.click();
    expect(await page.locator(".detail-hero").textContent()).toContain("标曲越界");
    await page.getByRole("button", { name: "返回", exact: true }).click();
    await page.getByRole("button", { name: "洞察", exact: true }).click();
    const core = page.locator(".insight-analysis-card");
    const group = core.locator(".insight-potential-disclosure").first();
    await group.locator("summary").first().click();
    const controls = core.getByRole("group", { name: "核心分析指标" });
    const chart = core.locator(".fe-potential-chart");
    for (const width of [320, 375, 430]) for (const theme of ["light", "dark"]) {
      await page.setViewportSize({ width, height: 812 });
      await page.evaluate(value => {
        document.documentElement.dataset.theme = value;
        document.documentElement.style.fontSize = "125%";
      }, theme);
      const heading = await core.locator(".insight-metric-heading").evaluate(element => {
        const title = element.firstElementChild!.getBoundingClientRect();
        const tabs = element.lastElementChild!.getBoundingClientRect();
        return { centerDelta: Math.abs((title.top + title.bottom - tabs.top - tabs.bottom) / 2), gap: tabs.left - title.right,
          inside: tabs.right <= element.getBoundingClientRect().right + 0.5 };
      });
      expect(heading.centerDelta).toBeLessThanOrEqual(3);
      expect(heading.gap).toBeGreaterThanOrEqual(0);
      expect(heading.inside).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
    await page.setViewportSize({ width: 375, height: 812 });
    await page.evaluate(() => {
      document.documentElement.dataset.theme = "light";
      document.documentElement.style.removeProperty("font-size");
    });
    await settle();
    const geometry = await chart.boundingBox();
    for (const [metric, file] of [["FE", "fe"], ["产率", "yield"], ["j", "j"], ["jₚ", "jp"]]) {
      await controls.getByRole("button", { name: metric, exact: true }).click();
      await settle();
      expect(await controls.getByRole("button", { name: metric, exact: true }).getAttribute("aria-pressed")).toBe("true");
      expect(await chart.boundingBox()).toMatchObject({ width: geometry?.width, height: geometry?.height });
      if (metric !== "FE") {
        const unitIsAbovePlot = await chart.evaluate(element => {
          const unit = element.querySelector(".fe-potential-unit")!.getBoundingClientRect();
          const plot = element.querySelector(".recharts-cartesian-grid")!.getBoundingClientRect();
          return unit.bottom <= plot.top;
        });
        expect(unitIsAbovePlot).toBe(true);
      }
      if (metric === "FE" || metric === "jₚ") expect(await chart.locator(".recharts-errorBar line, .recharts-errorBars line").count()).toBeGreaterThan(0);
      expect(await group.locator(".insight-linked-experiments").first().locator("button").evaluateAll(rows => rows.map(row => row.dataset.recordId).sort())).toEqual(["c", "d"]);
      expect(await group.textContent()).toContain("最佳 FE 条件 n=2");
      await core.screenshot({ path: shotPath(`scientific-core-${file}.png`) });
    }
    await group.locator('[data-record-id="c"]').first().click();
    await page.getByRole("heading", { name: "实验详情", exact: true }).waitFor();
    expect(await page.getByText("测试电位", { exact: true }).count()).toBe(1);
    await page.getByRole("button", { name: "返回", exact: true }).click();
    expect(await controls.getByRole("button", { name: "jₚ", exact: true }).getAttribute("aria-pressed")).toBe("true");
    expect(await group.getAttribute("open")).not.toBeNull();
  });

  it("switches one name-only history tab at a time and resets potential details when material selection changes", async () => {
    const card = await openAllMaterials("hierarchyUi=1");
    expect(await card.getByRole("tab").allTextContents()).toEqual(["A", "B"]);
    expect(await card.getByRole("tabpanel").count()).toBe(1);
    let panel = card.getByRole("tabpanel", { name: "A", exact: true });
    expect(await panel.locator(".insight-potential-disclosure").count()).toBe(3);
    const potential = panel.locator(".insight-potential-disclosure").last();
    await potential.locator(":scope > summary").click();
    expect(await potential.textContent()).toContain("最佳 FE 65.00%");
    expect(await potential.locator(".insight-expanded-conditions").textContent()).toContain("NaOH");
    expect(await potential.locator("[data-record-id]:visible").evaluateAll(rows => rows.map(row => row.getAttribute("data-record-id")))).toEqual(["c", "d"]);
    await potential.locator(".insight-secondary-disclosure > summary").click();
    expect(await potential.locator(".insight-secondary-disclosure [data-record-id]").evaluateAll(rows => rows.map(row => row.getAttribute("data-record-id")))).toEqual(["a", "b", "c", "d"]);
    await card.getByRole("tab", { name: "B", exact: true }).click();
    panel = card.getByRole("tabpanel", { name: "B", exact: true });
    expect(await card.getByRole("tabpanel").count()).toBe(1);
    expect(await panel.locator("details[open]").count()).toBe(0);
    await panel.locator(".insight-potential-disclosure > summary").click();
    expect(await panel.locator("[data-record-id]").getAttribute("data-record-id")).toBe("e");
    await card.getByRole("tab", { name: "A", exact: true }).click();
    expect(await card.getByRole("tabpanel").locator("details[open]").count()).toBe(0);
    await card.locator(".material-comparison-select").first().click();
    const dialogA = page.getByRole("dialog", { name: "选择材料 A" });
    expect((await dialogA.getByRole("button").allTextContents()).some(text => /^B/.test(text))).toBe(false);
    await dialogA.getByRole("button").filter({ hasText: "new 3-1 BiCe-CNT" }).click();
    const longName = "new 3-1 BiCe-CNT 长材料名称用于窄屏验收";
    expect(await card.getByRole("tab").first().textContent()).toBe(longName);
    expect(await card.getByRole("tabpanel").getAttribute("data-material")).toBe(longName);
    expect(await card.getByRole("tabpanel").locator("details[open]").count()).toBe(0);
    await card.getByRole("tabpanel").locator(".insight-potential-disclosure > summary").click();
    expect(await card.getByRole("tabpanel").locator("[data-record-id]").getAttribute("data-record-id")).toBe("hierarchy-long-material");
    await card.locator(".material-comparison-select").nth(1).click();
    const dialogB = page.getByRole("dialog", { name: "选择材料 B" });
    expect((await dialogB.getByRole("button").allTextContents()).some(text => text.startsWith(longName))).toBe(false);
    await dialogB.getByRole("button").filter({ hasText: /^B/ }).click();
    await page.screenshot({ path: shotPath("tabs-expanded-375.png"), fullPage: true });
  });

  it("navigates the exact non-best saved record and Back restores the selected tab and its potential details", async () => {
    const card = await openAllMaterials("hierarchyUi=1");
    await card.getByRole("tabpanel").locator(".insight-potential-disclosure").last().locator(":scope > summary").click();
    await card.getByRole("tabpanel").locator(".insight-secondary-disclosure > summary").click();
    await card.getByRole("tabpanel").locator('[data-record-id="a"]').click();
    await page.waitForSelector(".detail-page");
    expect(await page.locator(".detail-page").textContent()).toContain("KOH");
    expect(await page.locator(".detail-page").textContent()).not.toContain("NaOH");
    await page.getByRole("button", { name: "返回", exact: true }).click();
    await page.waitForSelector(".insights-page");
    expect(await card.getByRole("tab", { name: "A", exact: true }).getAttribute("aria-selected")).toBe("true");
    expect(await card.getByRole("tabpanel").locator("details[open]").count()).toBe(2);
    expect(await card.getByRole("tabpanel").locator(".insight-secondary-disclosure [data-record-id]").count()).toBe(4);
  });

  it("supports keyboard tab selection with one roving focus target and clears old details", async () => {
    const card = await openAllMaterials("hierarchyUi=1");
    const a = card.getByRole("tab", { name: "A", exact: true }), b = card.getByRole("tab", { name: "B", exact: true });
    await card.getByRole("tabpanel").locator(".insight-potential-disclosure").last().locator(":scope > summary").click();
    await a.focus(); await page.keyboard.press("ArrowRight");
    expect(await b.evaluate(element => element === document.activeElement)).toBe(true);
    expect(await b.getAttribute("aria-selected")).toBe("true"); expect(await a.getAttribute("tabindex")).toBe("-1");
    expect(await card.getByRole("tabpanel").getAttribute("aria-labelledby")).toBe(await b.getAttribute("id"));
    expect(await card.getByRole("tabpanel").locator("details[open]").count()).toBe(0);
    await page.keyboard.press("Home"); expect(await a.getAttribute("aria-selected")).toBe("true");
    await page.keyboard.press("End"); expect(await b.getAttribute("aria-selected")).toBe("true");
    await page.keyboard.press("ArrowRight"); expect(await a.evaluate(element => element === document.activeElement)).toBe(true);
    expect(await card.getByRole("tabpanel").locator("details[open]").count()).toBe(0);
  });

  it("invalidates history on global filter changes and saved record deletion without leaking old expansions", async () => {
    const card = await openAllMaterials("hierarchyUi=1");
    await card.getByRole("tab", { name: "B", exact: true }).click();
    await card.getByRole("tabpanel").locator(".insight-potential-disclosure > summary").click();
    await page.getByRole("button", { name: "全部时间", exact: true }).click();
    await page.getByRole("dialog", { name: "选择时间范围" }).getByRole("button").filter({ hasText: "近3个月" }).click();
    expect(await card.getByRole("tab", { name: "A", exact: true }).getAttribute("aria-selected")).toBe("true");
    expect(await card.getByRole("tabpanel").locator("details[open]").count()).toBe(0);
    await card.getByRole("tab", { name: "B", exact: true }).click();
    await card.getByRole("tabpanel").locator(".insight-potential-disclosure > summary").click();
    await card.getByRole("tabpanel").locator('[data-record-id="e"]').click();
    await page.getByRole("button", { name: "删除", exact: true }).click();
    await page.waitForSelector(".insights-page");
    await page.waitForFunction(() => !Array.from(document.querySelectorAll('[role="tab"]')).some(element => element.textContent === "B"));
    expect(await card.getByRole("tabpanel").locator("details[open]").count()).toBe(0);
    expect(await card.getByRole("tabpanel").getAttribute("data-material")).not.toBe("B");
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
      expect(await card.getByRole("tab").first().getAttribute("aria-label")).toBe(longName);
      expect(await card.getByRole("tab").first().textContent()).toBe(longName);
      expect(await card.getByRole("tab").first().getAttribute("title")).toBe(longName);
      const tabs = await card.getByRole("tab").evaluateAll(elements => elements.map(element => element.getBoundingClientRect().toJSON()));
      expect(Math.abs(tabs[0].width - tabs[1].width)).toBeLessThan(1);
      await page.screenshot({ path: shotPath(`comparison-long-name-${width}.png`), fullPage: true });
    }
    await page.evaluate(() => { document.documentElement.dataset.theme = "dark"; });
    await settle();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(430);
    await card.evaluate(element => { const nodes = [element, ...element.querySelectorAll<HTMLElement>("*")];
      const sizes = nodes.map(node => parseFloat(getComputedStyle(node).fontSize));
      nodes.forEach((node, index) => { (node as HTMLElement).style.fontSize = `${sizes[index] * 1.25}px`; }); });
    for (const theme of ["light", "dark"]) for (const width of [320, 375, 430]) {
      await page.evaluate(value => { document.documentElement.dataset.theme = value; }, theme);
      await page.setViewportSize({ width, height: 812 }); await settle();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      const sizes = await card.getByRole("tab").evaluateAll(elements => elements.map(element => element.getBoundingClientRect().toJSON()));
      expect(sizes[0].right).toBeLessThanOrEqual(sizes[1].left);
      expect(sizes.every(size => size.height >= 44 && size.right <= width)).toBe(true);
      await page.screenshot({ path: shotPath(`tabs-${theme}-${width}-125.png`), fullPage: true });
    }
  });

  it("shares roomy numeric chart geometry without clipping labels, boundary points or errors at all mobile sizes", async () => {
    await page.goto(`${url}?hierarchyUi=1&chartEdges=1`, { timeout: 60000 });
    await page.waitForSelector(".calculate-page");
    await page.getByRole("button", { name: "洞察", exact: true }).click();
    const measurements: unknown[] = [];
    for (const mode of ["core", "comparison"]) {
      if (mode === "comparison") await page.getByRole("button", { name: "清除A筛选", exact: true }).click();
      const chart = page.locator(mode === "core" ? ".insight-analysis-card .fe-potential-chart" : ".material-comparison-chart");
      await chart.locator("circle").first().waitFor();
      for (const scale of [1, 1.25]) {
        await chart.locator("svg text").evaluateAll((nodes, factor) => nodes.forEach(node => {
          (node as SVGElement).style.fontSize = `${12 * factor}px`;
        }), scale);
        for (const theme of ["light", "dark"]) for (const width of [320, 375, 430]) {
          await page.evaluate(value => { document.documentElement.dataset.theme = value; }, theme);
          await page.setViewportSize({ width, height: 900 }); await settle();
          await chart.evaluate(element => window.scrollTo({ top: window.scrollY + element.getBoundingClientRect().top - 80 }));
          await settle();
          const geometry = await chart.evaluate(element => {
            const bounds = element.getBoundingClientRect();
            const box = (node: Element) => { const b = node.getBoundingClientRect(); return { x: b.x - bounds.x, y: b.y - bounds.y,
              right: b.right - bounds.x, bottom: b.bottom - bounds.y, width: b.width, height: b.height, text: node.textContent ?? "" }; };
            return { width: bounds.width, height: bounds.height, plot: box(element.querySelector(".recharts-cartesian-grid")!),
              texts: Array.from(element.querySelectorAll("svg text")).map(box),
              ticks: Array.from(element.querySelectorAll(".recharts-cartesian-axis-tick-value")).map(box),
              dots: Array.from(element.querySelectorAll("circle")).map(box),
              errors: Array.from(element.querySelectorAll('.recharts-errorBar line, .recharts-errorBars line')).map(box) };
          });
          measurements.push({ mode, scale, theme, viewportWidth: width, ...geometry });
          expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
          expect(geometry.height).toBeGreaterThanOrEqual(254);
          expect(geometry.plot.width / geometry.width).toBeGreaterThan(0.65);
          expect(geometry.dots.length).toBe(mode === "core" ? 6 : 10);
          expect(geometry.errors.length).toBeGreaterThan(0);
          expect(await chart.evaluate(element => { const b = element.getBoundingClientRect();
            return element.contains(document.elementFromPoint(b.left + b.width / 2, b.bottom - 8)); })).toBe(true);
          for (const item of [...geometry.texts, ...geometry.dots, ...geometry.errors]) {
            expect(item.x, `${mode}/${width}/${scale}: ${item.text}`).toBeGreaterThanOrEqual(-1);
            expect(item.y).toBeGreaterThanOrEqual(-1);
            expect(item.right).toBeLessThanOrEqual(geometry.width + 1);
            expect(item.bottom).toBeLessThanOrEqual(geometry.height + 1);
          }
          const xTicks = geometry.ticks.filter(tick => !tick.text.includes("%"));
          expect(xTicks.length).toBeGreaterThanOrEqual(2);
          expect(xTicks.every(tick => !tick.text.includes("V"))).toBe(true);
          for (let i = 1; i < xTicks.length; i++) expect(xTicks[i - 1].right + 2).toBeLessThanOrEqual(xTicks[i].x);
          const yTicks = geometry.ticks.filter(tick => tick.text.includes("%")).sort((a, b) => a.y - b.y);
          for (let i = 1; i < yTicks.length; i++) expect(yTicks[i - 1].bottom + 2).toBeLessThanOrEqual(yTicks[i].y);
          await chart.screenshot({ path: shotPath(`chart-${mode}-${theme}-${width}-${scale}.png`) });
        }
      }
      await chart.locator("circle").last().hover();
      await chart.locator(".recharts-tooltip-wrapper").waitFor({ state: "visible" });
      expect(await chart.locator(".recharts-tooltip-wrapper").textContent()).toContain("98.55");
    }
    writeBrowserEvidence(evidence, "chart-geometry.json", JSON.stringify(measurements, null, 2) + "\n");
  });

  it("polishes selectors and history tabs without losing series identity, two-line names or readable inactive controls", async () => {
    const card = await openAllMaterials("hierarchyUi=1&comparisonPolishNames=1");
    const names = ["铋铈复合碳纳米管催化剂超长中文名称用于双行验收",
      "BiCeCNTUnbrokenCatalystNameForTwoLineResponsiveAcceptance",
      "new 3-1 BiCe-CNT 长材料名称混合文字用于双行验收"];
    const measurements: unknown[] = [];
    for (let pair = 0; pair < names.length; pair++) {
      await page.setViewportSize({ width: 320, height: 900 });
      const aName = names[pair], bName = names[(pair + 1) % names.length];
      for (const [side, name] of [[1, bName], [0, aName]] as const) {
        await card.locator(".material-comparison-select").nth(side).click();
        const sheet = page.getByRole("dialog", { name: `选择材料 ${side === 0 ? "A" : "B"}` });
        await sheet.locator(".select-row strong").evaluateAll(nodes => nodes.forEach(node => { (node as HTMLElement).style.fontSize = "18.75px"; }));
        const option = sheet.getByRole("button").filter({ hasText: name });
        expect(await option.textContent()).toContain(name);
        const optionGeometry = await option.evaluate(button => {
          const text = button.querySelector("strong")!, range = document.createRange(); range.selectNodeContents(text);
          const bounds = button.getBoundingClientRect();
          return { right: bounds.right, left: bounds.left, textRects: [...range.getClientRects()].map(rect => ({ left: rect.left, right: rect.right })) };
        });
        expect(optionGeometry.textRects.every(rect => rect.left >= optionGeometry.left && rect.right <= optionGeometry.right), "full material name must remain readable inside Sheet row").toBe(true);
        await option.click();
      }
      for (const theme of ["light", "dark"]) for (const scale of [1, 1.25]) {
        await page.evaluate(value => { document.documentElement.dataset.theme = value; }, theme);
        await card.evaluate((element, factor) => {
          element.querySelectorAll<HTMLElement>(".material-comparison-select small").forEach(node => node.style.fontSize = `${11 * factor}px`);
          element.querySelectorAll<HTMLElement>(".material-comparison-select strong, .material-comparison-history-tab").forEach(node => node.style.fontSize = `${13 * factor}px`);
        }, scale);
        for (const width of [320, 375, 430]) {
          await page.setViewportSize({ width, height: 900 }); await settle();
          const result = await card.evaluate(element => {
            const box = (node: Element) => { const b = node.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom, width: b.width, height: b.height }; };
            const readable = (node: Element) => { const s = getComputedStyle(node), b = box(node); return { ...b, clamp: s.webkitLineClamp,
              fontSize: parseFloat(s.fontSize), lineHeight: parseFloat(s.lineHeight), whiteSpace: s.whiteSpace, color: s.color,
              background: s.backgroundColor, weight: Number(s.fontWeight), border: s.borderColor }; };
            return { selectors: [...element.querySelectorAll(".material-comparison-select")].map(readable),
              selectorNames: [...element.querySelectorAll(".material-comparison-select strong")].map(readable),
              tabs: [...element.querySelectorAll('[role="tab"]')].map(readable), tabNames: [...element.querySelectorAll('[role="tab"] > span')].map(readable),
              inactive: readable(element.querySelector('[role="tab"][aria-selected="false"]')!),
              strip: readable(element.querySelector('[role="tablist"]')!),
              selected: readable(element.querySelector('[role="tab"][aria-selected="true"]')!),
              pointColors: ["a", "b"].map(side => getComputedStyle(element.querySelector(`circle[fill="var(--series-${side})"]`)!).fill),
              dots: [...element.querySelectorAll(".material-comparison-select .material-comparison-dot")].map(node => getComputedStyle(node).backgroundColor) };
          });
          measurements.push({ pair, theme, scale, width, result });
          expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
          expect(result.selectors[0].right).toBeLessThanOrEqual(result.selectors[1].left);
          for (const [index, name] of result.selectorNames.entries()) {
            expect(name.clamp).toBe("2"); expect(name.whiteSpace).toBe("normal");
            expect(name.height).toBeLessThanOrEqual(name.lineHeight * 2 + 1);
            expect(name.width).toBeGreaterThan(result.selectors[index].width - 56);
            expect(name.right).toBeLessThanOrEqual(result.selectors[index].right);
            expect(name.bottom).toBeLessThanOrEqual(result.selectors[index].bottom);
          }
          expect(result.tabs.every(tab => tab.height >= 44)).toBe(true);
          expect(result.dots).toEqual(result.pointColors);
          expect(Math.abs(result.tabs[0].width - result.tabs[1].width)).toBeLessThan(1);
          expect(result.tabNames.every(name => name.clamp === "2" && name.height <= name.lineHeight * 2 + 1)).toBe(true);
          const luminance = (color: string) => { const rgb = color.match(/[\d.]+/g)!.slice(0, 3).map(value => {
            const c = Number(value) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
          }); return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722; };
          const l1 = luminance(result.inactive.color), l2 = luminance(result.strip.background);
          expect((Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05)).toBeGreaterThanOrEqual(4.5);
          expect(result.selected.background).not.toBe(result.inactive.background);
          // Deletion subitem STOP: existing Tooltip has no material name and cannot be changed in this task.
          expect(await card.locator(".material-comparison-legend").count()).toBe(1);
          expect(await card.locator(".material-comparison-legend").textContent()).toContain(aName);
          expect(await card.locator(".material-comparison-legend").textContent()).toContain(bName);
          expect(await card.getByRole("tab").locator(".material-comparison-dot").count()).toBe(0);
          expect(await card.locator(".material-comparison-chart").getAttribute("aria-label")).toContain(aName);
          expect(await card.locator(".material-comparison-chart").getAttribute("aria-label")).toContain(bName);
          if (width === 320) await card.screenshot({ path: shotPath(`controls-${pair}-${theme}-${scale}.png`) });
        }
      }
      expect(await card.getByRole("tab").allTextContents()).toEqual([aName, bName]);
      const seriesBefore = await card.locator(".material-comparison-chart circle").evaluateAll(nodes => nodes.map(node => [node.getAttribute("cx"), node.getAttribute("cy"), node.getAttribute("fill")]));
      const selectorsBefore = await card.locator(".material-comparison-select").allTextContents();
      await card.getByRole("tab", { name: bName, exact: true }).click();
      expect(await card.locator(".material-comparison-select").allTextContents()).toEqual(selectorsBefore);
      expect(await card.locator(".material-comparison-chart circle").evaluateAll(nodes => nodes.map(node => [node.getAttribute("cx"), node.getAttribute("cy"), node.getAttribute("fill")]))).toEqual(seriesBefore);
      await card.locator('.material-comparison-chart circle[fill="var(--series-b)"]').last().hover();
      await card.locator(".recharts-tooltip-wrapper").waitFor({ state: "visible" });
      await expect.poll(() => card.locator(".recharts-tooltip-wrapper").textContent()).toContain(String(10 + ((pair + 1) % names.length) * 30));
      expect(await card.locator(".material-comparison-legend-item").nth(1).textContent()).toContain(bName);
    }
    writeBrowserEvidence(evidence, "controls-geometry.json", JSON.stringify(measurements, null, 2) + "\n");
  });

  it("shows explicit empty states for one material and for incompatible saved products", async () => {
    let card = await openAllMaterials("comparisonSingle=1");
    expect(await card.textContent()).toContain("至少需要两种不同的有效材料");
    expect(await card.locator(".material-comparison-chart").count()).toBe(0);
    expect(await card.locator(".material-comparison-select").count()).toBe(0);

    card = await openAllMaterials("comparisonMismatch=1");
    expect(await card.textContent()).toContain("反应产物不一致");
    expect(await card.locator(".material-comparison-chart").count()).toBe(0);
    expect(await card.getByRole("tab").count()).toBe(2);
    await page.screenshot({ path: shotPath("product-mismatch-375.png"), fullPage: true });

    card = await openAllMaterials("comparisonInvalid=1");
    expect(await card.textContent()).toContain("缺少有效 FE 或电位");
    expect(await card.locator(".material-comparison-chart .recharts-scatter").count()).toBe(1);
    await card.getByRole("tab", { name: "B", exact: true }).click();
    expect(await card.getByRole("tabpanel").locator("[data-record-id]").count()).toBe(1);
    expect(await card.getByRole("tabpanel").locator("[data-record-id]").textContent()).toContain("—");
    await page.screenshot({ path: shotPath("invalid-fe-375.png"), fullPage: true });
  });

  it("blocks cross-material, internal mixed and unknown references while keeping real history readable", async () => {
    for (const variant of ["cross", "internal", "unknown"]) {
      const card = await openAllMaterials(`comparisonAuditCase=${variant}`);
      expect(await card.locator(".material-comparison-chart").count()).toBe(0);
      expect(await card.locator('[role="status"]').allTextContents()).toEqual(expect.arrayContaining([expect.stringContaining("电位参比")]));
      expect(await card.textContent()).not.toContain("缺少有效 FE 或电位");
      await card.getByRole("tab", { name: variant === "internal" ? "A" : "B", exact: true }).click();
      const panel = card.getByRole("tabpanel");
      if (await panel.locator(".insight-potential-disclosure").count()) await panel.locator(".insight-potential-disclosure > summary").click();
      expect(await panel.locator("[data-record-id]:visible").count()).toBeGreaterThan(0);
      await page.screenshot({ path: shotPath(`reference-${variant}.png`), fullPage: true });
    }
  });

  it("keeps mixed valid/missing/invalid-potential history reachable and opens exact original record details", async () => {
    const card = await openAllMaterials("comparisonAuditCase=orphans");
    const unplotted = card.locator(".insight-unplotted-history");
    expect(await unplotted.locator("h4").textContent()).toBe("未入图实验（2）");
    expect(await unplotted.locator("[data-record-id]").evaluateAll(rows => rows.map(row => row.getAttribute("data-record-id")))).toEqual(["missing-other-potential", "invalid-potential"]);
    expect(await unplotted.textContent()).toContain("-1.5 V");
    expect(await unplotted.textContent()).toContain("电位 —");
    expect(await card.locator(".material-comparison-chart circle").count()).toBe(2);
    for (const id of ["missing-other-potential", "invalid-potential"]) {
      await unplotted.locator(`[data-record-id="${id}"]`).click();
      await page.waitForSelector(".detail-page");
      if (id === "missing-other-potential") expect(await page.locator(".detail-page").textContent()).toContain("-1.5");
      await page.getByRole("button", { name: "返回", exact: true }).click();
      await unplotted.waitFor();
      expect(await unplotted.locator("[data-record-id]").count()).toBe(2);
    }
    await page.screenshot({ path: shotPath("unplotted-history.png"), fullPage: true });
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
    await page.screenshot({ path: shotPath("comparison-numeric-axis-375.png"), fullPage: true });
  });
});


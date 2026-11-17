import { afterAll, beforeAll, expect, it } from "vitest";
import type { Browser, Locator } from "playwright";
import type { ViteDevServer } from "vite";
import { createBrowserFixture, closeBrowserFixture } from "../../scripts/test-browser.mjs";
import { createBrowserEvidenceRun, captureBrowserEvidence, writeBrowserEvidence, finishBrowserEvidenceRun, verifyBrowserEvidenceRun } from "../../scripts/browser-evidence.mjs";

let browser: Browser, server: ViteDevServer;
let evidence: ReturnType<typeof createBrowserEvidenceRun>;
let failed = true;
async function waitForHorizontalScrollEnd(scroll: Locator) {
  await scroll.evaluate(async element => {
    let previous = element.scrollLeft, stableFrames = 0;
    while (stableFrames < 3) {
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
      const current = element.scrollLeft;
      stableFrames = current === previous ? stableFrames + 1 : 0;
      previous = current;
    }
  });
}
beforeAll(async () => {
  evidence = createBrowserEvidenceRun("reference-dilution");
  ({ browser, server } = await createBrowserFixture({ cacheDir: "node_modules/.vite-reference-dilution" }));
}, 30000);
afterAll(async () => {
  try { await closeBrowserFixture(browser, server); }
  finally {
    if (evidence) {
      const receipt = finishBrowserEvidenceRun(evidence, failed ? "FAILED" : "COMPLETED");
      expect(verifyBrowserEvidenceRun(evidence.directory).manifestSha256).toBe(receipt.manifestSha256);
      console.info("Dilution browser evidence:", evidence.directory, receipt.manifestSha256);
    }
  }
});
it("keeps dilution and detection readable at 320/375/430 px in both themes without persistence or navigation changes", async () => {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  try {
    await page.goto(server.resolvedUrls!.local[0] + "src/tests/fixtures/product.html");
    await page.locator(".calculate-page").waitFor();
    await page.getByRole("button", { name: "设置", exact: true }).click();
    const before = await page.evaluate(() => window.phase7eReference.snapshot());
    await page.getByRole("button").filter({ hasText: "实验速查" }).click();
    for (const [index, label] of ["标曲配置方案", "显色/检测试剂配置"].entries()) {
      await page.getByRole("region", { name: "实验速查分类" }).getByRole("button").nth(index).click();
      await page.getByRole("heading", { name: label, exact: true }).waitFor();
      const detail = page.locator(".experiment-reference-detail");
      for (const width of [320, 375, 430]) for (const theme of ["light", "dark"]) {
        await page.setViewportSize({ width, height: 812 });
        await page.evaluate(value => { document.documentElement.dataset.theme = value; }, theme);
        const geometry = await detail.locator("h2,h3,h4,dt,dd,p").evaluateAll(elements => elements.map(element => {
          const r = element.getBoundingClientRect(), style = getComputedStyle(element);
          return { tag: element.tagName, text: element.textContent, left: r.left, right: r.right, client: element.clientWidth, scroll: element.scrollWidth, align: style.textAlign, color: style.color };
        }));
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        for (const box of geometry) {
          expect(box.left).toBeGreaterThanOrEqual(0);
          expect(box.right).toBeLessThanOrEqual(width);
          expect(box.scroll).toBeLessThanOrEqual(box.client + 1);
          if (box.tag === "DD") expect(box.align).toBe("right");
        }
        if (index === 0) {
          const sections = detail.locator(".experiment-reference-matrix-section");
          expect(await sections.count()).toBe(3);
          for (let matrixIndex = 0; matrixIndex < 3; matrixIndex++) {
            const section = sections.nth(matrixIndex);
            expect(await section.locator("h3").textContent()).toBe("稀释参数表");
            expect(await section.textContent()).not.toContain("浓度单位：ppm-N");
            const scroll = section.getByRole("region");
            await scroll.evaluate(element => { element.scrollLeft = 0; });
            await waitForHorizontalScrollEnd(scroll);
            const beforeScroll = await scroll.evaluate(element => {
              const cell = element.querySelector("tbody th")!;
              const rect = cell.getBoundingClientRect();
              return { left: rect.left, client: element.clientWidth, scroll: element.scrollWidth };
            });
            expect(beforeScroll.scroll).toBeGreaterThan(beforeScroll.client);
            const table = section.getByRole("table");
            expect(await table.locator("thead th").nth(1).textContent()).toMatch(/^\d+\.\d{3} ppm$/);
            expect(await table.locator('thead th[scope="col"]').first().textContent()).toBe("参数");
            const baselineFont = await detail.locator("dt strong").first().evaluate(element => {
              const style = getComputedStyle(element); return { size: style.fontSize, weight: style.fontWeight, family: style.fontFamily, lineHeight: style.lineHeight };
            });
            expect(await section.locator("h3").evaluate(element => {
              const style = getComputedStyle(element); return { size: style.fontSize, weight: style.fontWeight, family: style.fontFamily, lineHeight: style.lineHeight };
            })).toEqual(baselineFont);
            expect(await section.evaluate(element => {
              const style = getComputedStyle(element); return { border: style.borderTopWidth, style: style.borderTopStyle, padding: style.paddingTop };
            })).toEqual({ border: "1px", style: "solid", padding: "12px" });
            expect(await table.locator("tbody th").first().evaluate(element => {
              const style = getComputedStyle(element); return { size: style.fontSize, weight: style.fontWeight, family: style.fontFamily, lineHeight: style.lineHeight };
            })).toEqual(baselineFont);
            expect(await table.locator("th,td").evaluateAll(elements => elements.every(element => element.scrollWidth <= element.clientWidth))).toBe(true);
            expect(await table.locator("tbody tr").evaluateAll(rows => rows.every(row => {
              const label = row.querySelector("th")!.getBoundingClientRect();
              const value = row.querySelector("td")!.getBoundingClientRect();
              return value.left >= label.right - 1;
            }))).toBe(true);
            await captureBrowserEvidence(evidence, `matrix-${matrixIndex}-${theme}-${width}-start.png`, () => section.screenshot());
            await scroll.focus();
            await page.keyboard.press("ArrowRight");
            await page.waitForFunction(element => (element as HTMLElement).scrollLeft > 0, await scroll.elementHandle());
            await waitForHorizontalScrollEnd(scroll);
            await scroll.evaluate(element => { element.scrollLeft = element.scrollWidth; });
            const end = await scroll.evaluate(element => {
              const sticky = element.querySelector("tbody th")!.getBoundingClientRect();
              const last = element.querySelector("thead th:last-child")!.getBoundingClientRect();
              const viewport = element.getBoundingClientRect();
              return { offset: element.scrollLeft, stickyLeft: sticky.left, lastRight: last.right, viewportRight: viewport.right };
            });
            expect(end.offset).toBeGreaterThan(0);
            expect(end.stickyLeft).toBeCloseTo(beforeScroll.left, 1);
            expect(end.lastRight).toBeLessThanOrEqual(end.viewportRight + 1);
            expect(await table.locator("thead th").last().textContent()).toBe("0 ppm");
            writeBrowserEvidence(evidence, `matrix-${matrixIndex}-${theme}-${width}.json`, JSON.stringify({ beforeScroll, end, baselineFont }, null, 2));
            await captureBrowserEvidence(evidence, `matrix-${matrixIndex}-${theme}-${width}-end.png`, () => section.screenshot());
            await scroll.evaluate(element => { element.scrollLeft = 0; });
            await waitForHorizontalScrollEnd(scroll);
            expect(await scroll.evaluate(element => element.scrollLeft)).toBe(0);
          }
        }
        writeBrowserEvidence(evidence, `${index}-${theme}-${width}.json`, JSON.stringify(geometry, null, 2));
        if (index === 0) {
          const hints = detail.locator(".experiment-reference-dilution-help");
          expect(await hints.count()).toBe(3);
          for (let hintIndex = 0; hintIndex < 3; hintIndex++) {
            const hint = hints.nth(hintIndex);
            const content = hint.locator(".experiment-reference-help-content");
            expect(await content.isVisible()).toBe(false);
            await hint.locator("summary").click();
            expect(await content.isVisible()).toBe(true);
            expect(await content.locator("p").count()).toBe(3);
            expect(await hints.locator(":scope[open]").count()).toBe(1);
            expect(await content.locator("p").evaluateAll(elements => elements.every(element => element.scrollWidth <= element.clientWidth))).toBe(true);
            if (hintIndex === 0) await captureBrowserEvidence(evidence, `hint-open-${theme}-${width}.png`, () => hint.screenshot());
            await hint.locator("summary").focus();
            await page.keyboard.press("Enter");
            expect(await content.isVisible()).toBe(false);
          }
        }
        await captureBrowserEvidence(evidence, `${index}-${theme}-${width}.png`, () => page.screenshot({ fullPage: true }));
      }
      if (index === 0) {
        expect(await detail.locator(".experiment-reference-dilution-row").count()).toBe(0);
        expect(await detail.textContent()).not.toContain("中间工作液");
        expect(await detail.textContent()).not.toContain("备用范围的具体点位按实际标曲设置，暂不固定。");
        expect(await detail.textContent()).not.toContain("100.000 ppm-N");
        expect(await detail.textContent()).toContain("0.125 ppm");
      } else {
        expect(await detail.locator(".experiment-reference-volume").count()).toBe(0);
        for (const removed of ["标曲 / 待测液取量", "理论终体积", "按现有试剂体积加和", "同一检测方法中"]) expect(await detail.textContent()).not.toContain(removed);
        expect(await detail.locator(".experiment-reference-detection-card").count()).toBe(3);
      }
      expect(await page.evaluate(() => window.phase7eReference.snapshot())).toEqual(before);
      await page.getByRole("button", { name: "返回", exact: true }).click();
      await page.getByRole("heading", { name: "实验速查", exact: true }).waitFor();
    }
    await page.getByRole("button", { name: "返回", exact: true }).click();
    expect(await page.evaluate(() => window.phase7eReference.snapshot())).toEqual(before);
    expect(errors).toEqual([]);
    failed = false;
  } finally { await page.close(); }
}, 60000);

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Browser, Page } from "playwright";
import type { ViteDevServer } from "vite";
import { createBrowserFixture, closeBrowserFixture } from "../../scripts/test-browser.mjs";
import { createBrowserEvidenceRun, captureBrowserEvidence, finishBrowserEvidenceRun, verifyBrowserEvidenceRun } from "../../scripts/browser-evidence.mjs";

let browser: Browser, server: ViteDevServer, url: string;
let evidence: ReturnType<typeof createBrowserEvidenceRun>;
let failed = false;
const capture = (page: Page, name: string) => captureBrowserEvidence(evidence, name, () => page.screenshot({ fullPage: true }));
async function editor(page: Page) { await page.getByRole("button", { name: "测试备注", exact: true }).click(); return page.getByRole("dialog", { name: "测试备注", exact: true }); }
async function configure(page: Page) {
  const sheet = await editor(page);
  await sheet.getByRole("switch", { name: "脉冲电解", exact: true }).check();
  expect(await sheet.getByRole("textbox", { name: "还原电位（V）", exact: true }).inputValue()).toBe("-1.5");
  for (const [name, value] of [["还原阶段时间（s）", "300"], ["氧化电位（V）", "0"], ["恢复/氧化阶段时间（s）", "40"]]) await sheet.getByRole("textbox", { name, exact: true }).fill(value);
  return sheet;
}
describe("isolated real pulse-note workflows", () => {
  beforeAll(async () => {
    evidence = createBrowserEvidenceRun("pulse-note");
    ({ server, browser } = await createBrowserFixture({ cacheDir: "node_modules/.vite-pulse-note" }));
    url = `${server.resolvedUrls!.local[0]}src/tests/fixtures/pulse.html`;
  }, 30000);
  afterAll(async () => {
    await closeBrowserFixture(browser, server);
    const receipt = finishBrowserEvidenceRun(evidence, failed ? "FAILED" : "COMPLETED");
    expect(verifyBrowserEvidenceRun(evidence.directory).manifestSha256).toBe(receipt.manifestSha256);
    console.info(`Pulse browser evidence: ${evidence.directory}; manifest ${receipt.manifestSha256}`);
  });
  it("keeps confirmation/cancel, saved MRU, failed saves, reload and direct derived-draft editing separate", async () => {
    const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
    const errors: string[] = []; page.on("pageerror", e => errors.push(e.message));
    try {
      await page.goto(url); await page.locator(".calculate-page").waitFor();
      const originalResult = await page.locator(".result-card").textContent();
      await capture(page, "ordinary-375.png");
      let sheet = await configure(page);
      expect(await sheet.textContent()).toContain("88.24%");
      expect(await sheet.textContent()).toContain("340 s");
      await page.evaluate(() => window.pulseFixture.back());
      await sheet.waitFor({ state: "hidden" });
      await expect.poll(() => page.evaluate(async () => (await window.pulseFixture.snapshot()).drafts[0]?.pulseConfig)).toBeUndefined();
      sheet = await configure(page);
      await sheet.getByRole("textbox", { name: "测试备注", exact: true }).fill("反应后轻微脱落\n保留原文");
      await capture(page, "editor-375.png");
      await sheet.getByRole("button", { name: "保存备注" }).click(); await sheet.waitFor({ state: "hidden" });
      expect(await page.locator(".result-card").textContent()).toBe(originalResult);
      expect(await page.locator(".pulse-note-row").textContent()).toContain("脉冲电解");
      await page.getByRole("spinbutton", { name: /测试电压/ }).fill("-1.4");
      await expect.poll(() => page.evaluate(async () => (await window.pulseFixture.snapshot()).drafts[0]?.pulseConfig?.reductionPotentialV)).toBe(-1.4);
      await page.evaluate(() => window.pulseFixture.failSave(true));
      await page.getByRole("button", { name: "保存实验记录" }).click();
      await page.getByText("实验记录保存失败，当前输入已保留，请重试", { exact: true }).last().waitFor();
      expect((await page.evaluate(() => window.pulseFixture.snapshot())).revisions).toHaveLength(0);
      await page.evaluate(() => window.pulseFixture.failSave(false));
      await page.getByRole("button", { name: "保存实验记录" }).click();
      await page.getByRole("dialog", { name: "实验已保存" }).waitFor();
      const saved = (await page.evaluate(() => window.pulseFixture.snapshot())).records[0];
      expect(saved.pulseConfig).toEqual({ reductionPotentialV: -1.4, reductionDurationS: 300, recoveryPotentialV: 0, recoveryDurationS: 40 });
      expect(saved.chargeC).toBe(269.37); expect(saved.durationSeconds).toBe(3600);
      await page.getByRole("button", { name: /查看记录/ }).click();
      await page.locator(".record-card").first().click();
      expect(await page.getByRole("button", { name: "编辑备注", exact: true }).count()).toBe(0);
      expect(await page.getByRole("region", { name: "脉冲参数", exact: true }).count()).toBe(1);
      expect(await page.locator(".test-note-detail-value").textContent()).toBe(saved.testNote);
      expect(await page.locator(".record-identity-helper").textContent()).toContain("_Pulse_-1.4V");
      await page.evaluate(() => window.pulseFixture.mockClipboard());
      await page.getByRole("button", { name: "复制推荐文件名" }).click();
      expect(await page.evaluate(() => window.pulseFixture.copiedText())).toContain("_Pulse_-1.4V");
      await capture(page, "detail-375.png");
      await page.getByRole("button", { name: "编辑", exact: true }).click();
      await page.locator(".calculate-page").waitFor();
      expect(await page.getByRole("dialog", { name: "编辑实验", exact: true }).count()).toBe(0);
      expect((await page.evaluate(() => window.pulseFixture.snapshot())).records[0]).toEqual(saved);
      sheet = await editor(page);
      sheet = page.getByRole("dialog", { name: "测试备注", exact: true });
      expect(await sheet.getByRole("switch", { name: "脉冲电解" }).isChecked()).toBe(true);
      await sheet.getByRole("textbox", { name: "测试备注", exact: true }).fill("新的未确认文字");
      await sheet.locator(".note-recent-list button").first().click();
      expect(await sheet.getByRole("group", { name: "替换备注草稿" }).count()).toBe(0);
      expect(await sheet.getByRole("textbox", { name: "测试备注", exact: true }).inputValue()).toBe(saved.testNote);
      await capture(page, "recent-375.png");
      await sheet.getByRole("switch", { name: "脉冲电解" }).uncheck();
      await sheet.getByRole("button", { name: "保存备注" }).click(); await sheet.waitFor({ state: "hidden" });
      expect((await page.evaluate(() => window.pulseFixture.snapshot())).records[0]).toEqual(saved);
      await page.getByRole("button", { name: "保存实验记录" }).click();
      await page.getByRole("dialog", { name: "实验已保存" }).waitFor();
      const records = (await page.evaluate(() => window.pulseFixture.snapshot())).records;
      const cleared = records.find(record => record.id !== saved.id)!;
      expect(records.find(record => record.id === saved.id)).toEqual(saved);
      expect(cleared.experimentId).not.toBe(saved.experimentId);
      expect(cleared.pulseConfig).toBeUndefined(); expect(cleared.testNote).toBe(saved.testNote);
      expect(cleared.resultSnapshot).toEqual(saved.resultSnapshot);
      await page.getByRole("button", { name: /查看记录/ }).click(); await page.locator(".record-card").first().click();
      expect(await page.getByRole("region", { name: "脉冲参数", exact: true }).count()).toBe(0);
      await page.reload(); await page.locator(".calculate-page").waitFor();
      sheet = await editor(page);
      expect(await sheet.getByRole("switch", { name: "脉冲电解" }).isChecked()).toBe(false);
      expect(await sheet.getByRole("region", { name: "最近使用" }).count()).toBe(1);
      await sheet.getByRole("textbox", { name: "测试备注", exact: true }).fill(saved.testNote!);
      await sheet.getByRole("switch", { name: "脉冲电解" }).check();
      await sheet.getByRole("textbox", { name: "还原阶段时间（s）", exact: true }).fill("0.07");
      await sheet.locator(".note-recent-list button").first().click();
      expect(await sheet.getByRole("group", { name: "替换备注草稿" }).count()).toBe(0);
      expect(await sheet.getByRole("switch", { name: "脉冲电解" }).isChecked()).toBe(false);
      expect(await sheet.getByRole("textbox", { name: "还原阶段时间（s）", exact: true }).count()).toBe(0);
      expect(await sheet.getByRole("textbox", { name: "测试备注", exact: true }).inputValue()).toBe(saved.testNote);
      expect(errors).toEqual([]);
    } catch (error) { failed = true; throw error; } finally { await page.close(); }
  }, 90000);
  it("keeps actual phase proportions and readable metadata at 320/375/430 in both themes", async () => {
    for (const width of [320, 375, 430]) for (const theme of ["light", "dark"]) {
      const page = await browser.newPage({ viewport: { width, height: 812 } });
      try {
        await page.goto(url); await page.locator(".calculate-page").waitFor();
        await page.evaluate(t => { document.documentElement.dataset.theme = t; }, theme);
        const sheet = await configure(page);
        await sheet.getByRole("textbox", { name: "测试备注", exact: true }).fill("长备注中文换行\n".repeat(12));
        await sheet.getByRole("textbox", { name: "还原阶段时间（s）", exact: true }).fill("0.001");
        await sheet.getByRole("textbox", { name: "氧化电位（V）", exact: true }).fill("-2");
        await capture(page, `editor-${theme}-${width}.png`);
        await sheet.getByRole("button", { name: "保存备注" }).click(); await sheet.waitFor({ state: "hidden" });
        await page.getByRole("button", { name: "保存实验记录" }).click();
        await page.getByRole("dialog", { name: "实验已保存" }).waitFor();
        await page.getByRole("button", { name: /查看记录/ }).click(); await page.locator(".record-card").first().click();
        const points = await page.locator(".pulse-wave").getAttribute("points");
        const pairs = points!.split(" ").map(pair => pair.split(",").map(Number));
        expect((pairs[1][0] - pairs[0][0]) / 105).toBeCloseTo(0.001 / 40.001, 12);
        expect(pairs[0][1]).toBeLessThan(pairs[2][1]); // Recovery is below reduction, not assumed to be zero/higher.
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        await capture(page, `detail-${theme}-${width}.png`);
      } catch (error) { failed = true; throw error; } finally { await page.close(); }
    }
  }, 90000);
  it("validates all four fields and keeps confirmation reachable in a keyboard-sized viewport", async () => {
    const page = await browser.newPage({ viewport: { width: 320, height: 420 } });
    try {
      await page.goto(url); await page.locator(".calculate-page").waitFor();
      const sheet = await configure(page), save = sheet.getByRole("button", { name: "保存备注" });
      const time = sheet.getByRole("textbox", { name: "还原阶段时间（s）", exact: true });
      for (const invalid of ["", "0", "-1", "NaN", "Infinity", "1e309"]) {
        await time.fill(invalid); expect(await save.isDisabled()).toBe(true);
      }
      await time.fill("0.1");
      await sheet.getByRole("textbox", { name: "恢复/氧化阶段时间（s）", exact: true }).fill("0.2");
      await sheet.getByRole("textbox", { name: "还原电位（V）", exact: true }).fill("−0.0");
      expect(await sheet.textContent()).toContain("两阶段电位相同");
      expect(await sheet.textContent()).toContain("0.3 s");
      expect(await sheet.textContent()).toContain("主测试电位将由 -1.5 V 更新为 0 V");
      await save.scrollIntoViewIfNeeded();
      const box = (await save.boundingBox())!;
      expect(box.y).toBeGreaterThanOrEqual(0); expect(box.y + box.height).toBeLessThanOrEqual(420);
      await capture(page, "keyboard-sized-320.png");
      await save.click(); await sheet.waitFor({ state: "hidden" });
      await page.getByRole("button", { name: "保存实验记录" }).click();
      await page.getByRole("dialog", { name: "实验已保存" }).waitFor();
      await page.getByRole("button", { name: /查看记录/ }).click(); await page.locator(".record-card").first().click();
      const points = (await page.locator(".pulse-wave").getAttribute("points"))!.split(" ").map(x => Number(x.split(",")[1]));
      expect(new Set(points).size).toBe(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
      await page.getByRole("button", { name: "编辑", exact: true }).click();
      await page.locator(".calculate-page").waitFor();
      const long = await editor(page);
      await long.getByRole("textbox", { name: "还原电位（V）", exact: true }).fill("1234567890123456.75");
      await long.getByRole("textbox", { name: "氧化电位（V）", exact: true }).fill("-1234567890123456.75");
      await long.getByRole("textbox", { name: "还原阶段时间（s）", exact: true }).fill("1234567890.12345");
      await long.getByRole("button", { name: "保存备注" }).click(); await long.waitFor({ state: "hidden" });
      await page.getByRole("button", { name: "保存实验记录" }).click();
      await page.getByRole("dialog", { name: "实验已保存" }).waitFor();
      await page.getByRole("button", { name: /查看记录/ }).click(); await page.locator(".record-card").first().click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
      await capture(page, "long-labels-320.png");
    } catch (error) { failed = true; throw error; } finally { await page.close(); }
  }, 45000);
});

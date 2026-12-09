import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Browser } from "playwright";
import type { ViteDevServer } from "vite";
import { createBrowserFixture, closeBrowserFixture } from "../../scripts/test-browser.mjs";
import { createBrowserEvidenceRun, captureBrowserEvidence, writeBrowserEvidence, finishBrowserEvidenceRun } from "../../scripts/browser-evidence.mjs";

let browser: Browser, server: ViteDevServer, url: string;
let evidence: ReturnType<typeof createBrowserEvidenceRun>;
let failed = false;
const rawNote = "-1.5v 300s 0v 40s";
describe("pulse-note V3 scoped UI and direct edit navigation", () => {
  beforeAll(async () => {
    evidence = createBrowserEvidenceRun("pulse-ui-v3");
    ({ browser, server } = await createBrowserFixture({ cacheDir: "node_modules/.vite-pulse-ui-v2" }));
    url = `${server.resolvedUrls!.local[0]}src/tests/fixtures/pulse.html`;
  }, 30000);
  afterAll(async () => {
    await closeBrowserFixture(browser, server);
    console.info("Pulse V3 evidence", finishBrowserEvidenceRun(evidence, failed ? "FAILED" : "COMPLETED"));
  });
  it.each([320, 375, 430].flatMap(width => ["light", "dark"].map(theme => ({ width, theme }))))("measures scoped fonts, wrapping and source-preserving direct navigation at $width / $theme", async ({ width, theme }) => {
    const page = await browser.newPage({ viewport: { width, height: 812 } });
    const errors: string[] = []; page.on("pageerror", e => errors.push(e.message));
    const capture = (name: string) => captureBrowserEvidence(evidence, `${theme}-${width}-${name}.png`, () => page.screenshot({ fullPage: true }));
    try {
      await page.goto(url); await page.locator(".calculate-page").waitFor();
      await page.evaluate(t => { document.documentElement.dataset.theme = t; }, theme);
      const sheet = page.getByRole("dialog", { name: "测试备注", exact: true });
      const open = () => page.getByRole("button", { name: "测试备注", exact: true }).click();
      await open(); await sheet.getByRole("textbox", { name: "测试备注", exact: true }).fill(rawNote);
      await sheet.getByRole("switch", { name: "脉冲电解" }).check();
      for (const [name, value] of [["还原阶段时间（s）", "300"], ["氧化电位（V）", "0"], ["恢复/氧化阶段时间（s）", "40"]]) await sheet.getByRole("textbox", { name, exact: true }).fill(value);
      await sheet.getByRole("button", { name: "保存备注" }).click(); await sheet.waitFor({ state: "hidden" });
      const row = page.locator(".pulse-note-row");
      expect(await row.locator(".pulse-free-note").count()).toBe(0);
      expect(await row.getByRole("button").textContent()).toContain("-1.5 V · 300 s");
      const geometry = await row.evaluate(el => {
        const button = el.querySelector("button")!, last = button.lastElementChild!.getBoundingClientRect(), rect = el.getBoundingClientRect();
        const divider = el.closest(".compact-input-card")!.querySelector(".input-section-divider")!.getBoundingClientRect();
        return { height: rect.height, lastLineBottomGap: divider.top - last.bottom, buttonHeight: button.getBoundingClientRect().height, weight: getComputedStyle(button).fontWeight, family: getComputedStyle(button).fontFamily };
      });
      expect(geometry.lastLineBottomGap).toBeGreaterThanOrEqual(12);
      expect(geometry.lastLineBottomGap).toBeLessThanOrEqual(16);
      expect(geometry.buttonHeight).toBeGreaterThanOrEqual(44);
      await capture("calculate");
      await open(); expect(await sheet.locator("textarea").inputValue()).toBe(rawNote);
      await sheet.locator("textarea").fill(`${rawNote}；电极脱落`);
      await sheet.getByRole("button", { name: "保存备注" }).click(); await sheet.waitFor({ state: "hidden" });
      expect(await row.locator(".pulse-free-note").textContent()).toBe("电极脱落");
      await open(); await sheet.locator("textarea").fill(rawNote); await sheet.getByRole("button", { name: "保存备注" }).click(); await sheet.waitFor({ state: "hidden" });
      await page.getByRole("button", { name: "保存实验记录" }).click(); await page.getByRole("dialog", { name: "实验已保存" }).waitFor();
      const saved = (await page.evaluate(() => window.pulseFixture.snapshot())).records[0];
      await page.evaluate(() => window.pulseFixture.seedRecentNotes(["普通候选中文 −1.5 V\n保持原文", "第二条混合 English 300 s", "第三条候选"]));
      // The application loads revisions through its repository refresh, not a live-query subscription.
      await page.reload(); await page.locator(".calculate-page").waitFor();
      await page.evaluate(t => { document.documentElement.dataset.theme = t; }, theme);
      await page.getByRole("button", { name: "记录", exact: true }).click(); await page.locator(".record-card").first().click();
      await capture("detail");
      expect(await page.locator(".test-note-detail-value").count()).toBe(0);
      // Exercise both original edit entry points. Neither should write the source record.
      for (const action of ["编辑", "修改"]) {
        await page.getByRole("button", { name: action, exact: true }).click(); await page.locator(".calculate-page").waitFor();
        expect(await page.getByRole("dialog", { name: "编辑实验", exact: true }).count()).toBe(0);
        expect(await page.getByRole("spinbutton", { name: /测试电压/ }).inputValue()).toBe("-1.5");
        expect((await page.evaluate(() => window.pulseFixture.snapshot())).records[0]).toEqual(saved);
        await open();
        expect(await sheet.locator("textarea").inputValue()).toBe(rawNote);
        expect(await sheet.getByRole("switch", { name: "脉冲电解" }).isChecked()).toBe(true);
        expect(await sheet.getByRole("textbox", { name: "还原阶段时间（s）", exact: true }).inputValue()).toBe("300");
        expect(await sheet.getByRole("textbox", { name: "氧化电位（V）", exact: true }).inputValue()).toBe("0");
        expect(await sheet.getByRole("textbox", { name: "恢复/氧化阶段时间（s）", exact: true }).inputValue()).toBe("40");
        await sheet.getByRole("button", { name: "取消", exact: true }).click();
        await expect.poll(async () => (await page.evaluate(() => window.pulseFixture.snapshot())).drafts[0]).toMatchObject({
          sourceExperimentId: saved.id, catalystName: saved.catalystName, potentialV: saved.potentialV,
          durationSeconds: saved.durationSeconds, chargeC: saved.chargeC, signalValues: saved.signalValues,
          testNote: saved.testNote, pulseConfig: saved.pulseConfig,
        });
        if (action === "编辑") { await page.getByRole("button", { name: "记录", exact: true }).click(); await page.locator(".record-card").first().click(); }
      }
      await capture("direct-refill"); await open();
      const candidates = sheet.locator(".note-recent-list button");
      expect(await candidates.count()).toBe(3);
      expect(await sheet.textContent()).not.toContain("点击填入"); expect(await sheet.textContent()).not.toContain("上次使用");
      const fonts = await sheet.locator("textarea,.note-recent-list button > span:first-child").evaluateAll(els => els.map(el => ({ weight: getComputedStyle(el).fontWeight, family: getComputedStyle(el).fontFamily, size: getComputedStyle(el).fontSize })));
      expect(fonts).toHaveLength(4);
      expect(fonts[0].weight).toBe("850"); expect(fonts[0].size).toBe("14px");
      for (const font of fonts.slice(1)) { expect(font.weight).toBe("760"); expect(font.size).toBe("14px"); }
      for (const font of fonts) expect(font.family).toBe(geometry.family);
      for (const button of await candidates.all()) {
        expect(await button.locator('[aria-hidden="true"]').textContent()).toBe("↵");
        expect(await button.locator('[aria-hidden="true"]').evaluate(el => getComputedStyle(el).fontSize)).toBe("12px");
        expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      }
      const hierarchy = await sheet.evaluate(el => {
        const css = (selector: string) => getComputedStyle(el.querySelector(selector)!);
        const input = el.querySelector("textarea")!;
        return { placeholder: getComputedStyle(input, "::placeholder").fontSize, explanation: css(".note-editor-explanation").fontSize, preview: css(".test-note-preview").fontSize,
          sections: [...el.querySelectorAll(".test-note-editor > .note-editor-section")].map(part => ({ width: getComputedStyle(part).borderTopWidth, color: getComputedStyle(part).borderTopColor })) };
      });
      expect(hierarchy.placeholder).toBe("12px"); expect(hierarchy.explanation).toBe("12px"); expect(hierarchy.preview).toBe("13px");
      expect(hierarchy.sections).toHaveLength(5); for (const section of hierarchy.sections) expect(section.width).toBe("1px");
      await capture("editor");
      // Keyboard selection now directly replaces only this unsaved popup draft.
      await sheet.locator("textarea").fill("未确认的不同备注草稿");
      await candidates.first().focus(); await page.keyboard.press("Enter");
      expect(await sheet.getByRole("group", { name: "替换备注草稿" }).count()).toBe(0);
      expect(await sheet.locator("textarea").inputValue()).toBe("第三条候选");
      expect((await page.evaluate(() => window.pulseFixture.snapshot())).records[0]).toEqual(saved);
      const long = "长备注 Mixed English −1.5 V\n".repeat(15);
      await sheet.locator("textarea").fill(long); await sheet.getByRole("button", { name: "保存备注" }).click(); await sheet.waitFor({ state: "hidden" });
      expect(await row.locator(".pulse-free-note").textContent()).toBe(long);
      expect(await row.locator(".pulse-free-note").evaluate(el => el.scrollHeight <= el.clientHeight && getComputedStyle(el).whiteSpace === "pre-wrap")).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await capture("long-note"); await open();
      await page.setViewportSize({ width, height: 420 });
      const save = sheet.getByRole("button", { name: "保存备注" }); await save.scrollIntoViewIfNeeded();
      const rect = (await save.boundingBox())!; expect(rect.y).toBeGreaterThanOrEqual(0); expect(rect.y + rect.height).toBeLessThanOrEqual(420);
      await capture("short-viewport"); await sheet.getByRole("button", { name: "取消", exact: true }).click(); await page.setViewportSize({ width, height: 812 });
      await page.evaluate(() => { localStorage.setItem("electro-insight-catalyst", "MC 1-3 BiCe-CNT"); localStorage.setItem("electro-insight-reaction", "no2-to-oxime"); });
      await page.getByRole("button", { name: "洞察", exact: true }).click(); await page.locator(".insights-summary-card").waitFor();
      const overview = await page.locator(".insights-summary-cell").evaluateAll(els => els.map(el => ({ label: el.querySelector("span")!.textContent, text: el.textContent, weight: getComputedStyle(el.querySelector("span")!).fontWeight, color: getComputedStyle(el.querySelector("span")!).color, valueWeight: getComputedStyle(el.querySelector("strong")!).fontWeight })));
      expect(overview).toHaveLength(6); expect(new Set(overview.map(x => x.weight))).toEqual(new Set(["760"]));
      expect(overview.map(x => x.valueWeight)).toEqual(["920", "920", "920", "760", "760", "760"]);
      expect(overview[3].text).toContain("1");
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await capture("overview");
      writeBrowserEvidence(evidence, `${theme}-${width}-measurements.json`, Buffer.from(JSON.stringify({ geometry, fonts, hierarchy, overview }, null, 2)));
      expect((await page.evaluate(() => window.pulseFixture.snapshot())).records[0]).toEqual(saved);
      expect(errors).toEqual([]);
    } catch (error) { failed = true; throw error; } finally { await page.close(); }
  }, 60000);
  it("switches three mixed candidates immediately without changing storage until explicit save", async () => {
    const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
    try {
      await page.goto(url); await page.locator(".calculate-page").waitFor();
      const sheet = page.getByRole("dialog", { name: "测试备注", exact: true });
      const open = () => page.getByRole("button", { name: "测试备注", exact: true }).click();
      await open(); await sheet.locator("textarea").fill(rawNote); await sheet.getByRole("switch", { name: "脉冲电解" }).check();
      for (const [name, value] of [["还原阶段时间（s）", "300"], ["氧化电位（V）", "0"], ["恢复/氧化阶段时间（s）", "40"]]) await sheet.getByRole("textbox", { name, exact: true }).fill(value);
      await sheet.getByRole("button", { name: "保存备注" }).click(); await sheet.waitFor({ state: "hidden" });
      await page.getByRole("button", { name: "保存实验记录" }).click(); await page.getByRole("dialog", { name: "实验已保存" }).waitFor();
      const saved = (await page.evaluate(() => window.pulseFixture.snapshot())).records[0];
      const a = { reductionPotentialV: -1.5, reductionDurationS: 300, recoveryPotentialV: 0, recoveryDurationS: 40 };
      const b = { reductionPotentialV: -1.4, reductionDurationS: 123.5, recoveryPotentialV: 0.2, recoveryDurationS: 6 };
      await page.evaluate(({ a, b }) => window.pulseFixture.seedRecentNotes(["候选A", "候选B", "普通候选"], [a, b, undefined]), { a, b });
      await page.reload(); await page.locator(".calculate-page").waitFor();
      await page.getByRole("button", { name: "记录", exact: true }).click(); await page.locator(".record-card").first().click();
      await page.getByRole("button", { name: "编辑", exact: true }).click(); await page.locator(".calculate-page").waitFor();
      await expect.poll(async () => (await page.evaluate(() => window.pulseFixture.snapshot())).drafts[0]?.pulseConfig).toEqual(a);
      const original = await page.evaluate(() => window.pulseFixture.snapshot());
      await open(); await sheet.locator("textarea").fill("未保存且将被覆盖");
      const buttons = sheet.locator(".note-recent-list button");
      for (const [index, text, config] of [[0, "普通候选", undefined], [1, "候选B", b], [2, "候选A", a]] as const) {
        await buttons.nth(index).click();
        expect(await sheet.locator("textarea").inputValue()).toBe(text);
        expect(await sheet.getByRole("switch", { name: "脉冲电解" }).isChecked()).toBe(Boolean(config));
        expect(await sheet.getByRole("group", { name: "替换备注草稿" }).count()).toBe(0);
        expect(await sheet.getByRole("button", { name: "替换当前草稿", exact: true }).count()).toBe(0);
        if (config) for (const [label, value] of [["还原电位（V）", config.reductionPotentialV], ["还原阶段时间（s）", config.reductionDurationS], ["氧化电位（V）", config.recoveryPotentialV], ["恢复/氧化阶段时间（s）", config.recoveryDurationS]] as const) expect(await sheet.getByRole("textbox", { name: label, exact: true }).inputValue()).toBe(String(value));
        const snapshot = await page.evaluate(() => window.pulseFixture.snapshot());
        expect(snapshot.records).toEqual(original.records); expect(snapshot.revisions).toEqual(original.revisions);
        expect(snapshot.drafts[0]?.testNote).toBe(rawNote); expect(snapshot.drafts[0]?.pulseConfig).toEqual(a);
      }
      await captureBrowserEvidence(evidence, "mixed-candidates-375.png", () => page.screenshot({ fullPage: true }));
      await sheet.getByRole("button", { name: "取消", exact: true }).click(); await open();
      expect(await sheet.locator("textarea").inputValue()).toBe(rawNote);
      await buttons.nth(1).click(); await sheet.getByRole("button", { name: "保存备注" }).click(); await sheet.waitFor({ state: "hidden" });
      await expect.poll(async () => (await page.evaluate(() => window.pulseFixture.snapshot())).drafts[0]).toMatchObject({ testNote: "候选B", pulseConfig: b, potentialV: -1.4, chargeC: saved.chargeC, durationSeconds: saved.durationSeconds });
      const after = await page.evaluate(() => window.pulseFixture.snapshot());
      expect(after.records).toEqual(original.records); expect(after.revisions).toEqual(original.revisions);
    } catch (error) { failed = true; throw error; } finally { await page.close(); }
  }, 60000);
});

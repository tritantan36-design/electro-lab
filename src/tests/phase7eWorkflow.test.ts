import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { ViteDevServer } from "vite";
import type { Browser } from "playwright";
import { createBrowserFixture, closeBrowserFixture } from "../../scripts/test-browser.mjs";
import type { StandardCurve } from "@/src/types/domain";
import { createBrowserEvidenceRun, captureBrowserEvidence, finishBrowserEvidenceRun, verifyBrowserEvidenceRun } from "../../scripts/browser-evidence.mjs";

let browser: Browser;
let page: Awaited<ReturnType<Browser["newPage"]>>;
let server: ViteDevServer;
let url: string;
let errors: string[];
let evidence: ReturnType<typeof createBrowserEvidenceRun>;
let evidenceFailed = false;
const screenshot = (name: string, options: Omit<NonNullable<Parameters<typeof page.screenshot>[0]>, "path"> = {}) =>
  captureBrowserEvidence(evidence, name, () => page.screenshot(options));

describe("Phase 7E real application workflow", () => {
  beforeAll(async () => {
    evidence = createBrowserEvidenceRun("phase7e-workflow");
    console.info(`Phase 7E screenshot evidence: ${evidence.directory}`);
    try { ({ server, browser } = await createBrowserFixture({ cacheDir: "node_modules/.vite-phase7e" })); }
    catch (error) { evidenceFailed = true; throw error; }
    url = `${server.resolvedUrls!.local[0]}src/tests/fixtures/product.html`;
  }, 30000);
  beforeEach(async () => {
    errors = []; page = await browser.newPage({ viewport: { width: 375, height: 812 } });
    page.on("pageerror", (error: Error) => errors.push(error.message));
    await page.goto(url, { timeout: 60000 }); await page.waitForSelector(".calculate-page", { timeout: 60000 });
  }, 90000);
  afterEach(async (context) => {
    if (context.task.result?.state === "fail") evidenceFailed = true;
    try { await page?.close(); expect(errors).toEqual([]); }
    catch (error) { evidenceFailed = true; throw error; }
  });
  afterAll(async () => {
    try { await closeBrowserFixture(browser, server); }
    catch (error) { evidenceFailed = true; throw error; }
    finally { if (evidence) {
      const receipt = finishBrowserEvidenceRun(evidence, evidenceFailed ? "FAILED" : "COMPLETED");
      expect(verifyBrowserEvidenceRun(evidence.directory).manifestSha256).toBe(receipt.manifestSha256);
      console.info(`Phase 7E screenshot manifest: ${receipt.manifestSha256}`);
    } }
  });
  it("persists the optional test note across draft, save and historical edits without changing the calculation", async () => {
    await page.setViewportSize({ width: 320, height: 812 });
    const note = "脉冲：−1.2 V / −0.3 V，10 s / 2 s\n" + "补加环己酮 50 μL / 5%。".repeat(15);
    const row = page.locator(".compact-input-card > .form-list > .form-row").filter({ hasText: "测试备注" });
    const settings = async () => {
      await page.getByRole("button", { name: "设置", exact: true }).click();
      await page.getByRole("button", { name: /高级设置/ }).click();
      return page.getByRole("switch", { name: "显示测试备注" });
    };
    const calculate = () => page.getByRole("button", { name: "计算", exact: true }).click();
    const defaultGeometry = await page.locator(".compact-input-card").boundingBox();
    expect(await row.count()).toBe(0);
    await screenshot("test-note-off-320.png");
    const toggle = await settings();
    expect(await toggle.isChecked()).toBe(false);
    await toggle.check();
    await page.reload();
    await page.locator(".calculate-page").waitFor();
    expect(await row.textContent()).toContain("选填");
    const trigger = row.getByRole("button", { name: "测试备注" });
    expect(await row.evaluate(el => el.previousElementSibling?.textContent)).toContain("电解液");
    expect(await row.evaluate(el => el === el.parentElement?.lastElementChild)).toBe(true);
    const rowHeight = (await row.boundingBox())!.height;
    expect(rowHeight).toBe(await page.locator(".catalyst-row").evaluate(el => el.getBoundingClientRect().height));
    expect((await page.locator(".compact-input-card").boundingBox())!.height - defaultGeometry!.height).toBeCloseTo(rowHeight, 0);
    await screenshot("test-note-on-320.png");
    const result = await page.locator(".result-card").textContent();
    const editor = page.getByRole("dialog", { name: "测试备注" });
    await trigger.click();
    await editor.getByRole("textbox").fill(note);
    await editor.getByRole("button", { name: "保存备注" }).click();
    await editor.waitFor({ state: "hidden" });
    expect(await row.evaluate(el => el.getBoundingClientRect().height)).toBeGreaterThan(rowHeight);
    expect(await trigger.textContent()).toBe(note);
    expect(await trigger.evaluate(el => el.scrollWidth <= el.clientWidth && getComputedStyle(el).whiteSpace === "pre-wrap")).toBe(true);
    expect(await page.locator(".result-card").textContent()).toBe(result);
    await expect.poll(() => page.evaluate(async () => (await window.phase7eReference.snapshot()).database.drafts[0]?.testNote)).toBe(note);
    await trigger.click();
    expect(await editor.getByRole("textbox").inputValue()).toBe(note);
    await page.evaluate(() => window.phase7eReference.back());
    await editor.waitFor({ state: "hidden" });
    await (await settings()).uncheck();
    await calculate();
    expect(await row.count()).toBe(0);
    await (await settings()).check();
    await calculate();
    await trigger.click();
    expect(await editor.getByRole("textbox").inputValue()).toBe(note);
    await editor.getByRole("button", { name: "取消" }).click();
    await (await settings()).uncheck();
    await calculate();
    const existing = await page.evaluate(async () => (await window.phase7eRecords()).map(record => record.id));
    await page.getByRole("button", { name: "保存实验记录" }).click();
    await page.getByRole("dialog", { name: "实验已保存" }).waitFor();
    const saved = (await page.evaluate(() => window.phase7eRecords())).find(record => !existing.includes(record.id));
    expect(saved?.testNote).toBe(note);
    await page.getByRole("button", { name: "查看记录" }).click();
    await page.locator(".record-card").filter({ hasText: saved!.catalystName }).first().click();
    expect(await page.locator(".test-note-detail-value").textContent()).toBe(note);
    expect(await page.getByRole("button", { name: "编辑备注", exact: true }).count()).toBe(0);
    await page.getByRole("button", { name: "编辑", exact: true }).click();
    await page.locator(".calculate-page").waitFor();
    expect(await page.getByRole("dialog", { name: "编辑实验", exact: true }).count()).toBe(0);
    expect((await page.evaluate(() => window.phase7eRecords())).find(record => record.id === saved!.id)).toEqual(saved);
    await (await settings()).check(); await calculate(); await trigger.click();
    await editor.getByRole("textbox").fill("  ");
    await editor.getByRole("button", { name: "保存备注" }).click();
    await editor.waitFor({ state: "hidden" });
    expect((await page.evaluate(() => window.phase7eRecords())).find(record => record.id === saved!.id)).toEqual(saved);
    await page.getByRole("button", { name: "保存实验记录" }).click();
    await page.getByRole("dialog", { name: "实验已保存" }).waitFor();
    const updated = (await page.evaluate(() => window.phase7eRecords())).find(record => !existing.includes(record.id) && record.id !== saved!.id);
    expect(updated?.testNote).toBeUndefined();
    expect(updated?.resultSnapshot).toEqual(saved?.resultSnapshot);
    expect(updated?.experimentId).not.toBe(saved?.experimentId);
    expect(updated?.revisionCount).toBe(0);
    await page.getByRole("button", { name: "查看记录" }).click();
    await page.locator(".record-card").first().click();
    expect(await page.locator(".test-note-detail-value").count()).toBe(0);
    await calculate();
    await (await settings()).check();
    await calculate();
    expect(await row.textContent()).toContain("选填");
    await trigger.click();
    await editor.getByRole("textbox").fill("预活化 1 h");
    await editor.getByRole("button", { name: "保存备注" }).click();
    await editor.waitFor({ state: "hidden" });
    await page.getByRole("button", { name: "清空", exact: true }).click();
    expect(await row.textContent()).toContain("选填");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  }, 45000);

  it("experiment quick reference exposes four ordered modules, complete mobile details and no persistence writes", async () => {
    await page.getByRole("button", { name: "设置", exact: true }).click();
    const before = await page.evaluate(() => window.phase7eReference.snapshot());
    await page.getByRole("button").filter({ hasText: "实验速查" }).click();
    const labels = ["标曲配置方案", "显色/检测试剂配置", "常用电解液配方", "环己酮肟NMR定量"];
    const links = page.getByRole("region", { name: "实验速查分类" }).getByRole("button");
    expect(await links.count()).toBe(4);
    expect(await links.locator("strong").allTextContents()).toEqual(labels);
    for (const [index, label] of labels.entries()) {
      await links.nth(index).click();
      await page.getByRole("heading", { name: label, exact: true }).waitFor();
      const detail = page.locator(".experiment-reference-detail");
      const expected = [
        ["19.10", "36.09", "30.34", "30.38", "24.63", "100 ppm-N"],
        ["Na₃C₆H₅O₇", "无水柠檬酸三钠", "655 nm", "540 nm", "220 nm", "275 nm", "A = A₂₂₀ − 2A₂₇₅"],
        ["500 mL", "100%", "20.00", "10.00", "28.06", "14.03", "17.25", "3.45", "21.25", "4.25", "21.28", "4.26", "25.28", "5.06", "NO₂⁻ / NO₃⁻ 盐二选一"],
        ["10 mM DMSO", "600", "核磁操作命令", "D1=5 s", "数据处理流程", "2.500", "1.35", "1.95", "相对积分", "峰位速查", "环己酮 · C=O"],
      ][index];
      for (const text of expected) expect(await detail.textContent()).toContain(text);
      if (index === 1) {
        const cards = detail.locator(".experiment-reference-detection-card");
        expect(await cards.count()).toBe(3);
        expect(await cards.locator("h2").allTextContents()).toEqual(["NH₃ / NH₄⁺", "NO₂⁻", "NO₃⁻"]);
        expect(await cards.nth(0).locator("h3").allTextContents()).toEqual(["溶液 A", "溶液 B", "溶液 C", "检测步骤"]);
        expect(await cards.nth(1).locator("h3").allTextContents()).toEqual(["显色剂配置", "检测步骤"]);
        expect(await cards.nth(2).locator("h3").allTextContents()).toEqual(["检测试剂", "检测步骤"]);
        const ammoniaSpacing = await cards.nth(0).locator(".experiment-reference-detection-part").evaluateAll((elements: Element[]) => elements.map(element => ({ margin: getComputedStyle(element).marginTop, padding: getComputedStyle(element).paddingTop })));
        expect(ammoniaSpacing.slice(1, 3)).toEqual([{ margin: "16px", padding: "16px" }, { margin: "16px", padding: "16px" }]);
        expect(ammoniaSpacing[3]).toEqual({ margin: "12px", padding: "12px" });
        expect(await cards.nth(0).locator(".experiment-reference-values > div").evaluateAll((elements: Element[]) => elements.every(element => getComputedStyle(element).paddingTop === "8px" && getComputedStyle(element).paddingBottom === "8px"))).toBe(true);
      }
      if (index === 2) {
        const cards = detail.locator(".experiment-reference-electrolyte-card");
        expect(await cards.count()).toBe(3);
        expect(await cards.locator("h2").allTextContents()).toEqual(["1 M MOH + 0.5 M MNO₂ / MNO₃", "0.5 M MOH + 0.5 M MNO₂ / MNO₃", "1 M MOH + 0.1 M MNO₂ / MNO₃"]);
        for (let card = 0; card < 3; card++) expect(await cards.nth(card).locator("h3").allTextContents()).toEqual(["Na 体系", "K 体系"]);
        expect(await cards.locator("dd").count()).toBe(18);
      }
      if (index === 3) expect(await detail.getByRole("heading", { name: "峰位速查", exact: true }).count()).toBe(1);
      expect(await detail.locator("input, textarea, select, button").count()).toBe(0);
      for (const width of [320, 375]) {
        await page.setViewportSize({ width, height: 812 });
        for (const theme of ["light", "dark"]) {
          await page.evaluate((value: string) => { document.documentElement.dataset.theme = value; }, theme);
          expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
          if (width === 320) await screenshot(`quick-reference-${index}-${theme}-320.png`, { fullPage: true });
          if (index === 1) {
            const parts = detail.locator(".experiment-reference-detection-part");
            const bounds = await parts.evaluateAll((elements: Element[]) => elements.map(element => {
              const rect = element.getBoundingClientRect();
              const parent = element.parentElement!.getBoundingClientRect();
              return { left: rect.left, right: rect.right, parentLeft: parent.left, parentRight: parent.right };
            }));
            for (const bound of bounds) {
              expect(bound.left).toBeCloseTo(bound.parentLeft, 1);
              expect(bound.right).toBeCloseTo(bound.parentRight, 1);
            }
            await screenshot(`detection-${theme}-${width}.png`, { fullPage: true });
          }
          if (index === 2) {
            expect(await detail.locator("dd").evaluateAll((elements: Element[]) => elements.every(element => element.scrollWidth <= element.clientWidth))).toBe(true);
            await screenshot(`common-electrolytes-${theme}-${width}.png`, { fullPage: true });
          }
        }
      }
      expect(await page.evaluate(() => window.phase7eReference.snapshot())).toEqual(before);
      await page.getByRole("button", { name: "返回", exact: true }).click();
      await page.getByRole("heading", { name: "实验速查", exact: true }).waitFor();
    }
    await page.getByRole("button", { name: "返回", exact: true }).click();
    await page.getByRole("heading", { name: "设置", exact: true }).waitFor();
    expect(await page.evaluate(() => window.phase7eReference.snapshot())).toEqual(before);
  }, 30000);
  it.each(["index", "detail", "electrolytes"])("Android Back controller returns reference %s one level without writes or exit", async (level) => {
    await page.getByRole("button", { name: "设置", exact: true }).click();
    const before = await page.evaluate(() => window.phase7eReference.snapshot());
    await page.getByRole("button").filter({ hasText: "实验速查" }).click();
    if (level === "detail") await page.getByRole("button").filter({ hasText: "环己酮肟NMR定量" }).click();
    if (level === "electrolytes") await page.getByRole("button").filter({ hasText: "常用电解液配方" }).click();
    await page.evaluate(() => window.phase7eReference.back());
    await page.getByRole("heading", { name: level === "index" ? "设置" : "实验速查", exact: true }).waitFor();
    expect(await page.evaluate(() => window.phase7eReference.snapshot())).toEqual(before);
  });
  it("A10-1 home entries retain their destinations and Back returns without mutating curves or records", async () => {
    const before = await page.evaluate(async () => ({ curves: await window.phase7eCurves(), records: await window.phase7eRecords() }));
    await page.getByRole("button", { name: "设置", exact: true }).click();
    for (const [entry, title] of [
      ["反应模板", "反应模板"], ["标准曲线", "标准曲线管理"], ["电解液母版", "电解液母版"],
      ["数据管理", "数据管理"], ["高级设置", "高级设置"], ["诊断信息", "诊断信息"], ["应用信息", "应用信息"],
    ]) {
      await page.getByRole("button").filter({ hasText: entry }).click();
      await page.getByRole("heading", { name: title, exact: true }).waitFor();
      await page.getByRole("button", { name: "返回", exact: true }).click();
      await page.getByRole("heading", { name: "设置", exact: true }).waitFor();
    }
    expect(await page.evaluate(async () => ({ curves: await window.phase7eCurves(), records: await window.phase7eRecords() }))).toEqual(before);
  });
  it("A10-2a manager navigation preserves all four groups, current/history detail and Settings return without writes", async () => {
    const before: { curves: StandardCurve[]; records: unknown[] } = await page.evaluate(async () => ({ curves: await window.phase7eCurves(), records: await window.phase7eRecords() }));
    await page.getByRole("button", { name: "设置", exact: true }).click();
    await page.getByRole("button").filter({ hasText: "标准曲线" }).click();
    await page.getByRole("heading", { name: "标准曲线管理", exact: true }).waitFor();
    expect(await page.locator(".calibration-group-link").count()).toBe(4);
    for (const group of [
      { type: "ammonia", label: "氨标曲" }, { type: "nitrite", label: "亚硝酸根标曲" },
      { type: "oxime", label: "肟标曲 · 1.35 ppm", peak: "1.35" }, { type: "oxime", label: "肟标曲 · 1.95 ppm", peak: "1.95" },
    ]) {
      await page.getByRole("button", { name: `管理${group.label}`, exact: true }).click();
      await page.getByRole("heading", { name: group.label, exact: true }).waitFor();
      expect(await page.locator("[data-curve-group]").count()).toBe(1);
      expect(await page.locator("[data-curve-group]").getAttribute("data-curve-group")).toBe(group.peak ?? group.type);
      const curves = before.curves.filter((curve) => curve.type === group.type && (!group.peak || curve.oximeNmrPeak === group.peak));
      const current = curves.find((curve) => curve.isDefault)!;
      await page.getByRole("button", { name: `查看${current.name} v${current.version}`, exact: true }).click();
      await page.getByRole("heading", { name: "标曲详情", exact: true }).waitFor();
      expect(await page.getByLabel("标曲摘要", { exact: true }).textContent()).toContain(current.name);
      await page.getByRole("button", { name: "返回", exact: true }).click();
      await page.getByRole("heading", { name: group.label, exact: true }).waitFor();
      for (const history of curves.filter((curve) => !curve.isDefault)) {
        await page.getByRole("button", { name: `查看${history.name} v${history.version}`, exact: true }).click();
        await page.getByRole("heading", { name: "标曲详情", exact: true }).waitFor();
        expect(await page.getByLabel("标曲摘要", { exact: true }).textContent()).toContain(history.name);
        expect(await page.getByRole("button", { name: "基于此创建新版本", exact: true }).count()).toBe(1);
        await page.getByRole("button", { name: "返回", exact: true }).click();
        await page.getByRole("heading", { name: group.label, exact: true }).waitFor();
      }
      if (group.peak === "1.95") expect(curves.some((curve) => !curve.isDefault)).toBe(true);
      await page.getByRole("button", { name: "返回", exact: true }).click();
      await page.getByRole("heading", { name: "标准曲线管理", exact: true }).waitFor();
    }
    await page.getByRole("button", { name: "返回", exact: true }).click();
    await page.getByRole("heading", { name: "设置", exact: true }).waitFor();
    expect(await page.evaluate(async () => ({ curves: await window.phase7eCurves(), records: await window.phase7eRecords() }))).toEqual(before);
  });
  it.each([
    { analyte: "NH₃", label: "氨标曲" }, { analyte: "NO₂⁻", label: "亚硝酸根标曲" },
    { analyte: "环己酮肟", label: "肟标曲", peak: "1.35" }, { analyte: "环己酮肟", label: "肟标曲", peak: "1.95" },
  ].flatMap((target) => ["手动输入参数", "标准点拟合"].map((mode) => ({ ...target, mode }))))(
    "A10-2b overview creation $analyte $peak $mode hands off a new editor and cancels without writes", async ({ analyte, label, peak, mode }) => {
      const before = await page.evaluate(async () => ({ curves: await window.phase7eCurves(), records: await window.phase7eRecords() }));
      await page.getByRole("button", { name: "设置", exact: true }).click();
      await page.getByRole("button").filter({ hasText: "标准曲线" }).click();
      await page.getByRole("button", { name: "新建标曲", exact: true }).click();
      await page.getByRole("dialog", { name: "选择标准曲线类型", exact: true }).getByRole("button").filter({ hasText: analyte }).click();
      if (peak) await page.getByRole("dialog", { name: "选择 NMR 峰位", exact: true }).getByRole("button").filter({ hasText: `${peak} ppm` }).click();
      else expect(await page.getByRole("dialog", { name: "选择 NMR 峰位", exact: true }).count()).toBe(0);
      await page.getByRole("dialog", { name: "创建方式", exact: true }).getByRole("button").filter({ hasText: mode }).click();
      await page.getByRole("heading", { name: mode, exact: true }).waitFor();
      expect(await page.locator(".calibration-version-note").count()).toBe(0);
      expect(await page.locator(".form-row").filter({ hasText: "标曲类型" }).textContent()).toContain(label);
      if (peak) {
        const selector = page.getByRole("group", { name: "环己酮肟标曲峰位", exact: true });
        expect(await selector.getByRole("button", { name: `${peak} ppm`, exact: true }).getAttribute("aria-pressed")).toBe("true");
        expect(await selector.getByRole("button", { name: `${peak === "1.35" ? "1.95" : "1.35"} ppm`, exact: true }).getAttribute("aria-pressed")).toBe("false");
      }
      if (mode === "手动输入参数") expect(await page.locator(".form-row").filter({ hasText: "斜率 k" }).locator("input").inputValue()).toBe("");
      else expect(await page.locator(".curve-point-row input").evaluateAll((inputs: Element[]) => inputs.map((input) => (input as HTMLInputElement).value))).toEqual(Array(10).fill(""));
      const unsavedName = page.locator(".form-row").filter({ hasText: "标曲名称" }).locator("input");
      await unsavedName.fill(`A10-2c unsaved ${analyte} ${peak ?? ""} ${mode}`);
      await page.getByRole("button", { name: "返回", exact: true }).click();
      await page.getByRole("dialog", { name: "放弃未保存的修改？" }).getByRole("button", { name: "取消", exact: true }).last().click();
      expect(await unsavedName.inputValue()).toContain("A10-2c unsaved");
      expect(await page.evaluate(async () => ({ curves: await window.phase7eCurves(), records: await window.phase7eRecords() }))).toEqual(before);
      await page.getByRole("button", { name: "返回", exact: true }).click();
      await page.getByRole("button", { name: "放弃修改", exact: true }).click();
      await page.getByRole("heading", { name: `${label}${peak ? ` · ${peak} ppm` : ""}`, exact: true }).waitFor();
      expect(await page.getByRole("dialog").count()).toBe(0);
      await page.getByRole("button", { name: "返回", exact: true }).click();
      await page.getByRole("heading", { name: "标准曲线管理", exact: true }).waitFor();
      expect(await page.evaluate(async () => ({ curves: await window.phase7eCurves(), records: await window.phase7eRecords() }))).toEqual(before);
    });
  it("A10-2b Escape closes each existing creation sheet and reopening starts a fresh type selection", async () => {
    const before = await page.evaluate(async () => ({ curves: await window.phase7eCurves(), records: await window.phase7eRecords() }));
    await page.getByRole("button", { name: "设置", exact: true }).click();
    await page.getByRole("button").filter({ hasText: "标准曲线" }).click();
    for (const step of ["选择标准曲线类型", "选择 NMR 峰位", "创建方式"]) {
      await page.getByRole("button", { name: "新建标曲", exact: true }).click();
      const typeSheet = page.getByRole("dialog", { name: "选择标准曲线类型", exact: true });
      await typeSheet.waitFor();
      if (step !== "选择标准曲线类型") await typeSheet.getByRole("button").filter({ hasText: "环己酮肟" }).click();
      if (step === "创建方式") await page.getByRole("dialog", { name: "选择 NMR 峰位", exact: true }).getByRole("button").filter({ hasText: "1.95 ppm" }).click();
      const currentSheet = page.getByRole("dialog", { name: step, exact: true });
      await currentSheet.waitFor();
      await page.keyboard.press("Escape");
      await currentSheet.waitFor({ state: "hidden" });
      expect(await page.getByRole("dialog").count()).toBe(0);
      expect(await page.getByRole("heading", { name: "标准曲线管理", exact: true }).isVisible()).toBe(true);
    }
    expect(await page.evaluate(async () => ({ curves: await window.phase7eCurves(), records: await window.phase7eRecords() }))).toEqual(before);
  });
  it("current/history editor prefills manual and fitted inputs, discards safely and saves immutable new versions", async () => {
    await page.getByRole("button", { name: "设置", exact: true }).click();
    await page.getByRole("button").filter({ hasText: "标准曲线" }).click();
    await page.locator(".calibration-group-link").first().click();
    const before: StandardCurve[] = await page.evaluate(() => window.phase7eCurves());
    const original = before.find((item) => item.type === "ammonia" && item.isDefault)!;
    const field = (label: string) => page.locator(".form-row").filter({ hasText: label }).locator("input");
    await page.locator(".calibration-summary-card").first().click();
    await page.getByRole("button", { name: "基于此修改", exact: true }).click();
    expect(await page.getByRole("heading", { name: "修改标曲", exact: true }).count()).toBe(1);
    expect(await page.getByRole("dialog").count()).toBe(0);
    expect(await page.locator(".calibration-version-note").textContent()).toContain(`基于 v${original.version}`);
    expect(await field("斜率 k").inputValue()).toBe(String(original.slope));
    await page.getByRole("button", { name: "保存为新版本", exact: true }).click();
    await page.getByText("没有需要保存的修改", { exact: true }).waitFor();
    expect(await page.evaluate(() => window.phase7eCurves())).toEqual(before);
    await field("标曲名称").fill("修改未保存");
    await page.getByRole("button", { name: "返回", exact: true }).click();
    await page.getByRole("dialog", { name: "放弃未保存的修改？" }).getByRole("button", { name: "取消", exact: true }).last().click();
    expect(await field("标曲名称").inputValue()).toBe("修改未保存");
    await page.getByRole("button", { name: "返回", exact: true }).click();
    await page.getByRole("button", { name: "放弃修改", exact: true }).click();
    await page.getByRole("button", { name: "基于此修改", exact: true }).click();
    expect(await field("标曲名称").inputValue()).toBe(original.name);
    await field("斜率 k").fill("0.123456789");
    // Both save affordances dispatched in the same tick must create only one row.
    await page.locator(".calibration-editor").evaluate((main: Element) => {
      (main.querySelector('button[aria-label="保存"]') as HTMLButtonElement).click();
      (main.querySelector("button.primary-button") as HTMLButtonElement).click();
    });
    await page.waitForSelector(".calibration-detail-page");
    const first: StandardCurve[] = await page.evaluate(() => window.phase7eCurves());
    expect(first.length).toBe(before.length + 1);
    expect(first.find((item) => item.id === original.id)).toEqual({ ...original, isDefault: false });
    const v2 = first.find((item) => item.type === "ammonia" && item.isDefault)!;
    expect(v2.slope).toBe(.123456789);
    expect(v2.id).not.toBe(original.id);
    expect(v2.parentCurveId).toBe(original.id);
    expect(v2.sourceType).toBe("manual");
    expect(v2.points).toEqual([]);
    expect(v2.pointCount).toBe(0);
    expect(v2.includesBlank).toBe(false);
    expect(v2.residualVariance).toBeNull();
    await page.getByRole("button", { name: "基于此创建新版本", exact: true }).first().click();
    expect(await field("斜率 k").inputValue()).toBe(String(original.slope));
    await field("截距 b").fill("0.06");
    await page.getByRole("button", { name: "保存为新版本", exact: true }).click();
    await page.waitForSelector(".calibration-detail-page");
    const second: StandardCurve[] = await page.evaluate(() => window.phase7eCurves());
    expect(second.find((item) => item.id === original.id)).toEqual(first.find((item) => item.id === original.id));
    expect(second.find((item) => item.id === v2.id)).toEqual({ ...v2, isDefault: false });
    await page.getByRole("button", { name: "返回", exact: true }).click();
    await page.getByRole("button", { name: "新建标曲", exact: true }).click();
    await page.getByRole("button").filter({ hasText: "标准点拟合" }).click();
    const rows = page.locator(".curve-point-row");
    for (let index = 0; index < 3; index++) {
      await rows.nth(index).locator('input[type="number"]').nth(0).fill(String(index));
      await rows.nth(index).locator('input[type="number"]').nth(1).fill(String(.1 + index * .3));
    }
    expect(await rows.first().getAttribute("data-blank")).toBe("true");
    expect(await rows.locator('input[type="checkbox"]').count()).toBe(0);
    await field("标曲名称").fill("标准点拟合很长的名称用于手机屏幕自动换行而不截断");
    expect(await page.getByRole("heading", { name: "拟合结果", exact: true }).count()).toBe(1);
    expect(await page.locator(".curve-chart .recharts-surface").count()).toBeGreaterThan(0);
    await page.getByRole("button", { name: "保存标准曲线", exact: true }).click();
    await page.waitForSelector(".calibration-manager");
    await page.setViewportSize({ width: 320, height: 812 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await screenshot("calibration-versions-long-name-320.png", { fullPage: true });
    const saved = (await page.evaluate(() => window.phase7eCurves()) as StandardCurve[]).find((item) => item.type === "ammonia" && item.isDefault)!;
    expect(saved.points![0].isBlank).toBe(true);
    expect(saved.includesBlank).toBe(true);
    expect(saved.slope).toBeCloseTo(.3, 12);
    expect(saved.intercept).toBeCloseTo(.1, 12);
    expect(saved.sourceType).toBe("fitted");
    expect(saved.pointCount).toBe(3);
    expect(saved.rSquared).toBeCloseTo(1, 12);
    expect(saved.validMin).toBeUndefined();
    expect(saved.validMax).toBeUndefined();
    await page.locator(".calibration-summary-card").first().click();
    await page.getByRole("button", { name: "基于此修改", exact: true }).click();
    expect(await rows.count()).toBe(3);
    expect(await rows.first().getAttribute("data-blank")).toBe("true");
    expect(await rows.nth(1).locator('input[type="number"]').nth(1).inputValue()).toBe(String(saved.points![1].signal));
    await rows.nth(1).locator('input[type="number"]').nth(1).fill("0.41");
    await page.locator(".calibration-editor").evaluate((main: Element) => {
      (main.querySelector('button[aria-label="保存"]') as HTMLButtonElement).click();
      (main.querySelector("button.primary-button") as HTMLButtonElement).click();
    });
    await page.waitForSelector(".calibration-detail-page");
    const final: StandardCurve[] = await page.evaluate(() => window.phase7eCurves());
    expect(final.find((item) => item.id === saved.id)).toEqual({ ...saved, isDefault: false });
    expect(final.filter((item) => item.type === "ammonia" && item.isDefault)).toHaveLength(1);
    expect(final.length).toBe(second.length + 2);
    const fittedVersion = final.find((item) => item.type === "ammonia" && item.isDefault)!;
    expect(fittedVersion.id).not.toBe(saved.id);
    expect(fittedVersion.parentCurveId).toBe(saved.id);
    expect(fittedVersion.sourceType).toBe("fitted");
    await page.getByRole("button", { name: "设为当前", exact: true }).last().click();
    await page.waitForTimeout(100);
    expect((await page.evaluate(() => window.phase7eCurves()) as StandardCurve[]).filter((item) => item.type === "ammonia" && item.isDefault)).toHaveLength(1);
  }, 45000);
  it("manual and fitted calibration basic rows retain separators after the name and around read-only units", async () => {
    await page.getByRole("button", { name: "设置", exact: true }).click();
    await page.getByRole("button").filter({ hasText: "标准曲线" }).click();
    for (let index = 0; index < 4; index++) {
      await page.locator(".calibration-group-link").nth(index).click();
      for (const mode of ["手动输入参数", "标准点拟合"]) {
        await page.getByRole("button", { name: "新建标曲", exact: true }).click();
        await page.getByRole("button").filter({ hasText: mode }).click();
        const rows = page.locator(".calibration-editor > section.card").first().locator(".form-row");
        const spacing = await rows.first().evaluate((el: Element) => {
          const form = el.parentElement!;
          const title = form.previousElementSibling!;
          return { headingGap: form.getBoundingClientRect().top - title.getBoundingClientRect().bottom,
            rowPadding: parseFloat(getComputedStyle(el).paddingTop),
            headingMargin: getComputedStyle(title).marginBottom };
        });
        expect(spacing).toEqual({ headingGap: 8, rowPadding: 7, headingMargin: "0px" });
        expect(spacing.headingGap + spacing.rowPadding).toBeGreaterThan(2 * spacing.rowPadding);
        const borders = await rows.evaluateAll((els: Element[]) => els.map((el) => getComputedStyle(el).borderTopWidth));
        expect(borders[0]).toBe("0px");
        expect(borders.slice(1), `group ${index}, ${mode}`).toEqual(borders.slice(1).map(() => "1px"));
        await page.getByRole("button", { name: "返回", exact: true }).click();
      }
      await page.getByRole("button", { name: "返回", exact: true }).click();
    }
  }, 30000);
  it("calibration current heading and create action stay vertically centered on one row at mobile widths", async () => {
    await page.getByRole("button", { name: "设置", exact: true }).click();
    await page.getByRole("button").filter({ hasText: "标准曲线" }).click();
    for (let index = 0; index < 4; index++) {
      await page.locator(".calibration-group-link").nth(index).click();
      for (const width of [320, 360, 375, 390, 520]) {
        await page.setViewportSize({ width, height: 812 });
        const heading = await page.getByRole("heading", { name: "当前标曲", exact: true }).boundingBox();
        const action = await page.locator(".calibration-create-action").boundingBox();
        expect(heading).not.toBeNull();
        expect(action).not.toBeNull();
        expect(Math.abs(heading!.y + heading!.height / 2 - action!.y - action!.height / 2), `group ${index}, width ${width}`).toBeLessThanOrEqual(1);
        expect(action!.x).toBeGreaterThanOrEqual(heading!.x + heading!.width);
        expect(action!.height).toBeGreaterThanOrEqual(44);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      }
      if (index >= 2) {
        expect(await page.locator(".calibration-summary-equation").first().textContent()).toMatch(/^I = /);
        await page.locator(".calibration-summary-card").first().click();
        expect(await page.locator(".calibration-summary-equation").textContent()).toMatch(/^I = /);
        await page.getByRole("button", { name: "返回", exact: true }).click();
      }
      await page.getByRole("button", { name: "返回", exact: true }).click();
    }
  }, 30000);
  it("all four summaries open independent details and keep three rows, equal heading levels and narrow scaled layout", async () => {
    await page.setViewportSize({ width: 320, height: 812 });
    await page.getByRole("button", { name: "设置", exact: true }).click();
    await page.getByRole("button").filter({ hasText: "标准曲线" }).click();
    const cards = page.locator(".calibration-summary-card");
    const checkRulesFooter = async () => {
      const footer = page.locator("main > .calibration-rules-note");
      expect(await footer.count()).toBe(1);
      expect(await page.locator("main > :last-child").getAttribute("class")).toContain("calibration-rules-note");
      expect(await footer.evaluate((el: Element) => [getComputedStyle(el).fontSize, getComputedStyle(el).fontWeight, el.closest(".card, details") === null])).toEqual(["14px", "400", true]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    };
    await checkRulesFooter();
    expect(await cards.count()).toBe(0);
    expect(await page.locator(".calibration-group-link").count()).toBe(4);
    expect(await page.getByRole("heading", { name: "当前标曲", exact: true }).count()).toBe(0);
    expect(await page.locator(".calibration-create-action").count()).toBe(0);
    expect(await page.locator(".calibration-overview-create").count()).toBe(1);
    expect(await page.locator(".calibration-overview-create").evaluate((el: Element) => el.getBoundingClientRect().width)).toBe(await page.locator(".calibration-type-list").evaluate((el: Element) => el.getBoundingClientRect().width));
    expect(await page.locator(".calibration-type-list.settings-list-surface").count()).toBe(1);
    expect(await page.locator(".calibration-type-list > button > .settings-row .settings-icon svg").count()).toBe(4);
    const borders = await page.locator(".calibration-type-list .settings-row").evaluateAll((els: Element[]) => els.map((el) => getComputedStyle(el).borderTopWidth));
    expect(borders).toEqual(["0px", "1px", "1px", "1px"]);
    expect(await page.locator(".calibration-type-list > .card").count()).toBe(0);
    await page.locator(".calibration-overview-create").click();
    expect(await page.getByRole("dialog").getByText("选择标准曲线类型", { exact: true }).count()).toBe(1);
    await page.getByRole("dialog").getByRole("button", { name: "关闭", exact: true }).click();
    expect(await page.locator(".calibration-create-action svg").count()).toBe(0);
    for (let index = 0; index < 4; index++) {
      await page.locator(".calibration-group-link").nth(index).click();
      await checkRulesFooter();
      expect(await page.getByRole("heading", { name: "当前标曲", exact: true }).count()).toBe(1);
      expect(await page.getByRole("heading", { name: "以往标曲", exact: true }).count()).toBe(1);
      expect(await page.locator(".calibration-create-action").count()).toBe(1);
      const card = cards.first();
      expect(await card.locator(":scope > *").count()).toBe(3);
      expect(await card.locator("button, details, .status-chip").count()).toBe(0);
      const fonts = await card.locator(".calibration-summary-heading > *").evaluateAll((els: Element[]) => els.map((el) => [getComputedStyle(el).fontSize, getComputedStyle(el).fontWeight]));
      expect(fonts[0]).toEqual(fonts[1]);
      expect(await card.locator(".calibration-summary-equation").evaluate((el: Element) => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThan(parseFloat(fonts[0][0]));
      await card.click();
      await page.waitForSelector(".calibration-detail-page");
      await checkRulesFooter();
      const detailSummary = page.locator('.calibration-detail-page [aria-label="标曲摘要"]');
      expect(await detailSummary.locator(":scope > *").count()).toBe(2);
      expect(await detailSummary.locator(".calibration-summary-quality").count()).toBe(0);
      const detailHeadingSize = await page.locator(".calibration-detail-section .card-title").first().evaluate((el: Element) => getComputedStyle(el).fontSize);
      const sectionSpacing = await page.locator(".calibration-detail-section .detail-list").evaluateAll((els: Element[]) => els.map((el) => ({
        headingGap: el.getBoundingClientRect().top - el.previousElementSibling!.getBoundingClientRect().bottom,
        rowGap: parseFloat(getComputedStyle(el).rowGap),
      })));
      for (const spacing of sectionSpacing) {
        expect(spacing.headingGap).toBe(16);
        expect(spacing.rowGap).toBe(12);
        expect(spacing.headingGap).toBeGreaterThan(spacing.rowGap);
      }
      expect(await detailSummary.locator(".calibration-summary-heading > strong").evaluate((el: Element) => getComputedStyle(el).fontSize)).toBe(detailHeadingSize);
      expect(await detailSummary.locator(".calibration-summary-heading > span").evaluate((el: Element) => getComputedStyle(el).fontSize)).toBe(detailHeadingSize);
      expect(await detailSummary.locator(".calibration-summary-equation").evaluate((el: Element) => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThan(parseFloat(detailHeadingSize));
      expect(await page.locator(".calibration-editor").count()).toBe(0);
      expect(await page.getByRole("heading", { name: "科学参数", exact: true }).count()).toBe(1);
      expect(await page.getByRole("button", { name: "基于此修改", exact: true }).count()).toBe(1);
      await page.getByRole("button", { name: "基于此修改", exact: true }).click();
      await checkRulesFooter();
      await page.getByRole("button", { name: "返回", exact: true }).click();
      if (index === 0) {
        await page.evaluate(() => window.scrollTo(0, 0));
        await screenshot("calibration-closeout-detail-320.png", { fullPage: true });
      }
      await page.getByRole("button", { name: "返回", exact: true }).click();
      expect(await page.locator(".calibration-group-sections").count()).toBe(1);
      await page.getByRole("button", { name: "返回", exact: true }).click();
      expect(await page.locator(".calibration-group-link").count()).toBe(4);
    }
    await page.locator(".calibration-group-link .settings-row strong").evaluateAll((els: Element[]) => els.forEach((el) => { (el as HTMLElement).style.fontSize = `${parseFloat(getComputedStyle(el).fontSize) * 1.3}px`; }));
    for (const theme of ["light", "dark"]) {
      await page.evaluate((value: string) => { document.documentElement.dataset.theme = value; }, theme);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
      await page.evaluate(() => window.scrollTo(0, 0));
      await screenshot(`calibration-closeout-overview-${theme}-scaled-320.png`, { fullPage: true });
    }
    await page.locator(".calibration-group-link").last().click();
    expect(await page.locator('[data-curve-group="1.95"]').count()).toBe(1);
    expect(await page.locator('[data-curve-group="1.35"]').count()).toBe(0);
    await page.getByRole("button", { name: "新建标曲", exact: true }).click();
    // Context is retained: no redundant type or peak picker.
    expect(await page.getByRole("dialog").getByText("创建方式", { exact: true }).count()).toBe(1);
    await page.getByRole("button").filter({ hasText: "手动输入参数" }).click();
    await checkRulesFooter();
    expect(await page.locator(".oxime-peak-selector button.active").textContent()).toBe("1.95 ppm");
    expect(await page.locator(".oxime-peak-selector button.active").isDisabled()).toBe(true);
    expect(await page.locator(".calibration-editor > section.card").count()).toBe(2);
    const typeFont = await page.locator(".calibration-readonly-row").filter({ hasText: "标曲类型" }).locator("strong").evaluate((el: Element) => getComputedStyle(el).fontSize);
    expect(await page.locator(".curve-editor-form input").first().evaluate((el: Element) => getComputedStyle(el).fontSize)).toBe(typeFont);
    expect(await page.locator(".calibration-editor").textContent()).not.toContain("历史实验不变");
    await page.getByRole("button", { name: "保存标准曲线", exact: true }).scrollIntoViewIfNeeded();
    expect(await page.getByRole("button", { name: "保存标准曲线", exact: true }).isVisible()).toBe(true);
    await page.evaluate(() => window.scrollTo(0, 0));
    await screenshot("calibration-closeout-manual-1.95-320.png", { fullPage: true });
  }, 30000);
  it("template and calibration management keep compact rows, quality alignment and one fit result at 320px", async () => {
    await page.setViewportSize({ width: 320, height: 812 });
    await page.getByRole("button", { name: "设置", exact: true }).click();
    await page.getByRole("button").filter({ hasText: "反应模板" }).click();
    await page.locator(".settings-template-list > button").first().click();
    expect(await page.locator(".settings-template-detail > section.card").count()).toBe(2);
    expect(await page.locator("[data-readonly-electron-definition]").textContent()).toBe("电子转移数");
    expect(await page.locator(".settings-template-detail .form-row").first().evaluate((el: Element) => el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(48);
    const templateFonts = {
      heading: await page.locator(".settings-template-detail .card-title").last().evaluate((el: Element) => getComputedStyle(el).fontSize),
      label: await page.locator(".settings-template-detail .form-label").first().evaluate((el: Element) => getComputedStyle(el).fontSize),
      value: await page.locator(".settings-template-detail .form-control input").first().evaluate((el: Element) => getComputedStyle(el).fontSize),
    };
    await page.getByRole("button", { name: "返回", exact: true }).click();
    await page.getByRole("button", { name: "返回", exact: true }).click();
    await page.getByRole("button").filter({ hasText: "标准曲线" }).click();
    await page.locator(".calibration-group-link").first().click();
    const main = page.locator("main");
    expect(await main.locator(":scope > .calibration-rules-note").textContent()).toContain("坐标与计算规则");
    expect(await main.locator(":scope > :last-child").getAttribute("class")).toContain("calibration-rules-note");
    const row = page.locator(".calibration-summary-quality").first();
    const positions = await row.locator(":scope > span").evaluateAll((els: Element[]) => els.map((el) => el.getBoundingClientRect().top));
    expect(positions[0]).toBe(positions[1]);
    for (const theme of ["light", "dark"]) {
      await page.evaluate((value: string) => { document.documentElement.dataset.theme = value; }, theme);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
      await screenshot(`template-calibration-management-${theme}-320.png`, { fullPage: true });
    }
    await page.getByRole("button", { name: "新建标曲", exact: true }).click();
    await page.getByRole("button").filter({ hasText: "标准点拟合" }).click();
    expect(await page.getByRole("heading", { name: "拟合结果", exact: true }).count()).toBe(1);
    expect(await page.locator(".curve-point-row").count()).toBe(5);
    expect(await page.locator(".calibration-editor .card-title").first().evaluate((el: Element) => getComputedStyle(el).fontSize)).toBe(templateFonts.heading);
    expect(await page.locator(".calibration-editor .form-label").first().evaluate((el: Element) => getComputedStyle(el).fontSize)).toBe(templateFonts.label);
    expect(await page.locator(".curve-point-column-header").count()).toBe(1);
    expect(await page.locator(".curve-point-column-header .curve-point-inputs > span").allTextContents()).toEqual(["浓度", "吸光度"]);
    expect(await page.locator(".curve-point-column-header .curve-point-inputs > span").first().evaluate((el: Element) => getComputedStyle(el).fontSize)).toBe(templateFonts.label);
    expect(await page.locator(".curve-point-row label > span").count()).toBe(0);
    const headerLefts = await page.locator(".curve-point-column-header .curve-point-inputs > span").evaluateAll((els: Element[]) => els.map((el) => el.getBoundingClientRect().left));
    const inputLefts = await page.locator(".curve-point-row").first().locator('input[type="number"]').evaluateAll((els: Element[]) => els.map((el) => el.getBoundingClientRect().left));
    expect(inputLefts).toEqual(headerLefts);
    expect(await page.locator(".curve-point-inputs input").first().evaluate((el: Element) => getComputedStyle(el).fontSize)).toBe(templateFonts.value);
    expect(await page.locator(".curve-point-index").first().evaluate((el: Element) => getComputedStyle(el).fontSize)).toBe(templateFonts.label);
    expect(await page.locator('.curve-point-row input[type="checkbox"]').count()).toBe(0);
    expect(await page.locator(".curve-point-list").evaluate((el: Element) => getComputedStyle(el).gap)).toBe("0px");
    expect(await page.locator(".calibration-editor .form-control input").first().evaluate((el: Element) => getComputedStyle(el).fontSize)).toBe(templateFonts.value);
    expect(await page.getByRole("heading", { level: 1 }).textContent()).toBe("标准点拟合");
    expect(await page.locator(".calibration-editor").getByText("适用范围", { exact: true }).count()).toBe(0);
    const basicRows = page.locator(".calibration-editor > section.card").first().locator(".form-row");
    const rowMetrics = await basicRows.evaluateAll((els: Element[]) => els.slice(0, 4).map((el) => ({ top: el.getBoundingClientRect().top, bottom: el.getBoundingClientRect().bottom, height: el.getBoundingClientRect().height, border: getComputedStyle(el).borderTopWidth })));
    expect(rowMetrics[1].border).toBe("1px");
    expect(rowMetrics[1].top).toBe(rowMetrics[0].bottom);
    expect(rowMetrics[1].height).toBe(rowMetrics[2].height);
    const addPoint = page.getByRole("button", { name: "添加标准点", exact: true });
    expect((await addPoint.textContent())!.trim()).toBe("");
    expect((await addPoint.boundingBox())!.width).toBeGreaterThanOrEqual(44);
    expect(await addPoint.evaluate((el: Element) => ({ radius: getComputedStyle(el, "::before").borderRadius, width: getComputedStyle(el, "::before").width, color: getComputedStyle(el).color }))).toEqual({ radius: "50%", width: "24px", color: "rgb(255, 255, 255)" });
    expect(await addPoint.evaluate((el: Element) => getComputedStyle(el, "::before").backgroundColor)).not.toBe("rgba(0, 0, 0, 0)");
    await addPoint.click();
    expect(await page.locator(".curve-point-row").count()).toBe(6);
    await page.getByRole("button", { name: "删除标准点", exact: true }).last().click();
    expect(await page.locator(".curve-point-row").count()).toBe(5);
    const concentration = page.locator(".curve-point-row").first().locator('input[type="number"]').first();
    await concentration.fill("0");
    expect(await page.locator(".curve-point-row").first().getAttribute("data-blank")).toBe("true");
    await concentration.fill("0.2");
    expect(await page.locator(".curve-point-row").first().getAttribute("data-blank")).toBe("false");
    await concentration.fill("0.0");
    expect(await page.locator(".curve-point-row").first().getAttribute("data-blank")).toBe("true");
    await concentration.fill("");
    expect(await page.locator(".curve-point-row").first().getAttribute("data-blank")).toBe("false");
    for (let index = 0; index < 2; index++) {
      const inputs = page.locator(".curve-point-row").nth(index).locator('input[type="number"]');
      await inputs.nth(0).fill(String(index));
      await inputs.nth(1).fill(String(.1 + index * .3));
    }
    expect(await page.locator(".curve-result-card strong").evaluate((el: Element) => getComputedStyle(el).fontSize)).toBe(templateFonts.value);
    expect(await page.locator(".fit-grid > span").first().evaluate((el: Element) => getComputedStyle(el).fontSize)).toBe(templateFonts.label);
    expect(await page.locator(".fit-grid strong").first().evaluate((el: Element) => getComputedStyle(el).fontSize)).toBe(templateFonts.value);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await screenshot("calibration-fit-editor-320.png", { fullPage: true });
  }, 30000);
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
    expect(await card.locator(".insight-core-result-row").count()).toBe(0);
    expect(await card.textContent()).not.toContain("最佳电位");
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
      await screenshot(`insights-hierarchy-single-${theme}-320.png`, { fullPage: true });
    }
    await page.getByRole("button", { name: "清除A筛选", exact: true }).click();
    const ranking = page.locator(".material-ranking-card");
    expect(await ranking.locator(".insights-section-title").textContent()).toBe("核心分析");
    expect(await ranking.locator(".material-ranking-summary").count()).toBe(3);
    expect(await ranking.locator(".material-ranking-summary").first().textContent()).toContain("75.00%");
    expect(await ranking.locator("[aria-expanded=true]").count()).toBe(0);
    await screenshot("insights-hierarchy-all-materials-320.png", { fullPage: true });
    // Select the long-name material: one potential still retains the chart.
    const name = "new 3-1 BiCe-CNT 长材料名称用于窄屏验收";
    await page.getByRole("button", { name: "全部材料", exact: true }).click();
    await page.getByRole("dialog").getByRole("button").filter({ hasText: name }).click();
    expect(await card.locator(".insight-potential-disclosure").count()).toBe(1);
    await card.locator(".chart-box svg").waitFor();
    expect(await card.locator(".chart-box svg").count()).toBeGreaterThan(0);
    expect(await context.locator("strong").textContent()).toContain(name);
    await page.getByRole("button", { name: "全部时间", exact: true }).click();
    await page.getByRole("dialog").getByRole("button", { name: "近12个月", exact: true }).click();
    expect(await context.locator("em").textContent()).toContain("近12个月");
    await page.locator(".insight-comparison-context span, .insight-comparison-context strong, .insight-comparison-context em, .insight-potential-disclosure > summary > strong, .insight-potential-fe > span").evaluateAll((els: Element[]) => els.forEach((el) => { (el as HTMLElement).style.fontSize = `${parseFloat(getComputedStyle(el).fontSize) * 1.3}px`; }));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    const bounds = await context.locator(":scope > span, strong").evaluateAll((els: Element[]) => els.map((el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right }; }));
    expect(bounds[0].right).toBeLessThanOrEqual(bounds[1].left);
    await screenshot("insights-hierarchy-long-name-scaled-320.png", { fullPage: true });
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
    expect(await expanded.textContent()).toContain("最佳 FE 条件 n=1");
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
      await screenshot(`insights-expanded-ui-${theme}-320.png`, { fullPage: true });
    }
    await row.click(); await page.waitForSelector(".detail-page");
    expect(await page.locator(".detail-page").textContent()).toContain("不裁剪保存配方");
    await page.getByRole("button", { name: "返回", exact: true }).click();
    await summaries.filter({ hasText: "-1.2 V" }).click();
    const best = page.locator(".insight-analysis-card .insight-condition-disclosure").filter({ has: page.locator(":scope > summary").filter({ hasText: "-1.2 V" }) });
    expect(await best.textContent()).not.toContain("其他条件");
    expect(await best.locator(":scope > .expandable-list-content > .insight-expanded-conditions").textContent()).not.toContain("平行样数量");
    await screenshot("insights-expanded-ui-n2-320.png", { fullPage: true });
    await best.locator("details > summary").filter({ hasText: "该电位全部实验（4）" }).click();
    expect(await best.locator("details[open] [data-record-id]").count()).toBe(4);
    const secondary = best.locator(".insight-secondary-disclosure");
    expect(await secondary.locator(":scope > summary").evaluate((el: Element) => getComputedStyle(el).borderRadius)).toBe("8px");
    expect(await secondary.locator(":scope > summary").evaluate((el: Element) => getComputedStyle(el).fontSize)).toBe("13px");
    expect(await secondary.locator(".insight-linked-experiments").evaluate((el: Element) => getComputedStyle(el).borderTopWidth)).toBe("0px");
    expect(await best.locator(":scope > .expandable-list-content > .insight-linked-experiments").evaluate((el: Element) => getComputedStyle(el).borderTopWidth)).toBe("1px");
    await screenshot("insights-expanded-ui-secondary-320.png", { fullPage: true });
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

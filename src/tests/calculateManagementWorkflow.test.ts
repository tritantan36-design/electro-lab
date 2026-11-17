import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { ViteDevServer } from "vite";
import type { Browser } from "playwright";
import { createBrowserFixture, closeBrowserFixture } from "../../scripts/test-browser.mjs";
import { createBrowserEvidenceRun, captureBrowserEvidence, finishBrowserEvidenceRun, verifyBrowserEvidenceRun } from "../../scripts/browser-evidence.mjs";
import { browserDiagnostics } from "./helpers/browserDiagnostics";
const diagnostics = browserDiagnostics("calculateManagementWorkflow");

let browser: Browser;
let page: Awaited<ReturnType<Browser["newPage"]>>;
let server: ViteDevServer;
let url: string;
let errors: string[];
let evidence: ReturnType<typeof createBrowserEvidenceRun>;
let evidenceFailed = false;
const screenshot = (name: string) => captureBrowserEvidence(evidence, name, () => page.screenshot());
async function load(template = "no3-to-nh3", extra = "") {
  await page.goto(`${url}?template=${template}${extra}`);
  await page.waitForSelector(".calculate-page");
}
async function draft() { return page.evaluate(() => window.managementTest.draft()); }
async function back() {
  await page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
  await page.evaluate(() => window.managementTest.back());
  await page.waitForTimeout(180); // Back controller's existing 150ms repeat suppression.
}
async function returned(target: string) {
  await page.waitForSelector(".calculate-page", { state: "visible" });
  expect(await page.getByRole("dialog").count()).toBe(0);
  expect(await page.evaluate(() => document.activeElement?.getAttribute("data-management-return"))).toBe(target);
}
async function openCurve(module = "primary", peak?: string) {
  if ((await page.locator(".advanced").first().getAttribute("open")) === null) await page.getByText("本次高级参数", { exact: true }).click();
  await page.locator(`[data-management-return="curves-${module}"]`).click();
  const editor = page.getByRole("dialog").last();
  if (peak) await editor.locator(".current-curve-row").filter({ hasText: `${peak} ppm` }).click();
  else await editor.locator(".current-curve-row").click();
}

describe("Calculate management shortcuts real app", { timeout: 30000 }, () => {
  beforeAll(async () => {
    evidence = createBrowserEvidenceRun("calculate-management");
    console.info(`Calculate management screenshot evidence: ${evidence.directory}`);
    try { ({ server, browser } = await createBrowserFixture({ cacheDir: "node_modules/.vite-management", diagnostics })); }
    catch (error) { evidenceFailed = true; throw error; }
    url = `${server.resolvedUrls!.local[0]}src/tests/fixtures/management.html`;
  }, 30000);
  beforeEach(async () => {
    errors = []; page = await browser.newPage({ viewport: { width: 375, height: 812 } });
    diagnostics.page(page);
    page.on("pageerror", (error: Error) => errors.push(error.message));
    await load();
  }, 90000);
  afterEach(async (context) => {
    if (context.task.result?.state === "fail") evidenceFailed = true;
    try { await page?.close(); expect(errors).toEqual([]); }
    catch (error) { evidenceFailed = true; throw error; }
  });
  afterAll(async () => {
    try { await closeBrowserFixture(browser, server); }
    catch (error) { evidenceFailed = true; throw error; }
    finally {
      diagnostics.finish();
      if (evidence) {
        const receipt = finishBrowserEvidenceRun(evidence, evidenceFailed ? "FAILED" : "COMPLETED");
        expect(verifyBrowserEvidenceRun(evidence.directory).manifestSha256).toBe(receipt.manifestSha256);
        console.info(`Calculate management screenshot manifest: ${receipt.manifestSha256}`);
      }
    }
  });

  it("curve editor Android Back confirms discard, failure retains input/DB, retry refreshes Calculate without changing draft", async () => {
    const before = await draft();
    const curves = await page.evaluate(() => window.managementTest.curves());
    await openCurve();
    await page.getByRole("button", { name: "管理标曲", exact: true }).click();
    await page.locator(".calibration-summary-card").first().click();
    await page.getByRole("button", { name: "基于此修改", exact: true }).click();
    const slope = page.locator(".form-row").filter({ hasText: "斜率 k" }).locator("input");
    await slope.fill("0.456");
    await back();
    await page.getByRole("dialog", { name: "放弃未保存的修改？" }).getByRole("button", { name: "取消", exact: true }).last().click();
    expect(await slope.inputValue()).toBe("0.456");
    await page.evaluate(() => window.managementTest.failNextCurveSave());
    await page.getByRole("button", { name: "保存为新版本", exact: true }).click();
    await page.getByText("标曲未能保存，请重试；未保存的输入已保留", { exact: true }).waitFor();
    expect(await page.evaluate(() => window.managementTest.curves())).toEqual(curves);
    expect(await slope.inputValue()).toBe("0.456");
    await page.getByRole("button", { name: "保存为新版本", exact: true }).click();
    await page.waitForSelector(".calibration-detail-page");
    await back(); await page.waitForSelector(".calibration-manager");
    await back(); await returned("curves-primary");
    expect(await draft()).toEqual(before);
    expect(await page.locator(".advanced").first().textContent()).toContain("0.456");
    await page.locator('[data-management-return="curves-primary"]').click();
    // An already-open unsaved advanced draft keeps its exact selected curve,
    // as required by the management shortcut contract; Cancel then reopen
    // initializes a fresh no-ID draft from the newly current curve.
    expect(await page.getByRole("dialog").locator(".current-curve-row").textContent()).toContain("0.2929");
    await page.getByRole("dialog").getByRole("button", { name: "取消", exact: true }).click();
    await page.locator('[data-management-return="curves-primary"]').click();
    expect(await page.getByRole("dialog").locator(".current-curve-row").textContent()).toContain("0.456");
  });

  it("A10-2c-M new manual dirty Back cancel/discard preserves persisted curves and Calculate draft", async () => {
    const before = await draft();
    const curves = await page.evaluate(() => window.managementTest.curves());
    await openCurve();
    await page.getByRole("button", { name: "管理标曲", exact: true }).click();
    await page.getByRole("button", { name: "新建标曲", exact: true }).click();
    await page.getByRole("button").filter({ hasText: "手动输入参数" }).click();
    const name = page.locator(".form-row").filter({ hasText: "标曲名称" }).locator("input");
    await name.fill("A10 manual unsaved");
    await back();
    await page.getByRole("dialog", { name: "放弃未保存的修改？" }).getByRole("button", { name: "取消", exact: true }).last().click();
    expect(await name.inputValue()).toBe("A10 manual unsaved");
    expect(await page.evaluate(() => window.managementTest.curves())).toEqual(curves);
    await back();
    await page.getByRole("button", { name: "放弃修改", exact: true }).click();
    await page.getByRole("heading", { name: "氨标曲", exact: true }).waitFor();
    await back(); await returned("curves-primary");
    expect(await draft()).toEqual(before);
    expect(await page.evaluate(() => window.managementTest.curves())).toEqual(curves);
  });

  it("A10-2c-F fitted dirty discard, partial row, failed save and retry retain canonical data", async () => {
    const before = await draft();
    const curves = await page.evaluate(() => window.managementTest.curves());
    await openCurve();
    await page.getByRole("button", { name: "管理标曲", exact: true }).click();
    await page.getByRole("button", { name: "新建标曲", exact: true }).click();
    await page.getByRole("button").filter({ hasText: "标准点拟合" }).click();
    const rows = page.locator(".curve-point-row");
    await rows.first().locator("input").first().fill("0");
    expect(await page.getByRole("button", { name: "保存标准曲线", exact: true }).isDisabled()).toBe(true);
    await back();
    await page.getByRole("dialog", { name: "放弃未保存的修改？" }).getByRole("button", { name: "取消", exact: true }).last().click();
    expect(await rows.first().locator("input").first().inputValue()).toBe("0");
    expect(await page.evaluate(() => window.managementTest.curves())).toEqual(curves);
    await back();
    await page.getByRole("button", { name: "放弃修改", exact: true }).click();
    await page.getByRole("heading", { name: "氨标曲", exact: true }).waitFor();
    expect(await page.evaluate(() => window.managementTest.curves())).toEqual(curves);
    expect(await draft()).toEqual(before);
    await page.getByRole("button", { name: "新建标曲", exact: true }).click();
    await page.getByRole("button").filter({ hasText: "标准点拟合" }).click();
    for (let index = 0; index < 3; index++) {
      await rows.nth(index).locator("input").nth(0).fill(String(index));
      await rows.nth(index).locator("input").nth(1).fill(String(.1 + index * .3));
    }
    expect(await rows.first().getAttribute("data-blank")).toBe("true");
    await page.evaluate(() => window.managementTest.failNextCurveSave());
    await page.getByRole("button", { name: "保存标准曲线", exact: true }).click();
    await page.getByText("标曲未能保存，请重试；未保存的输入已保留", { exact: true }).waitFor();
    expect(await rows.nth(1).locator("input").nth(1).inputValue()).toBe("0.4");
    expect(await page.evaluate(() => window.managementTest.curves())).toEqual(curves);
    await page.getByRole("button", { name: "保存标准曲线", exact: true }).click();
    await page.getByRole("heading", { name: "氨标曲", exact: true }).waitFor();
    const after = await page.evaluate(() => window.managementTest.curves());
    expect(after.length).toBe(curves.length + 1);
    const saved = after.find((curve) => curve.type === "ammonia" && curve.isDefault)!;
    expect(saved.sourceType).toBe("fitted");
    expect(saved.slope).toBeCloseTo(.3, 12);
    expect(saved.intercept).toBeCloseTo(.1, 12);
    expect(saved.rSquared).toBeCloseTo(1, 12);
    await back(); await returned("curves-primary");
    expect(await draft()).toEqual(before);
  });

  it.each(["no2-to-nh3", "no3-to-nh3", "no2-to-oxime", "no3-to-oxime"])("%s scopes all three managers and returns unchanged draft", async (id) => {
    await load(id);
    const before = await draft();
    const reactionTitle = await page.locator(".reaction-pill").textContent();
    await page.locator(".reaction-pill").click();
    await page.getByRole("button", { name: "管理反应模板", exact: true }).click();
    expect(await page.getByRole("dialog").count()).toBe(0);
    expect(await page.locator('.settings-template-list [aria-current="true"]').textContent()).toContain(reactionTitle!.trim());
    expect(await page.evaluate(() => document.activeElement?.getAttribute("aria-label"))).toBe("返回");
    await back(); await returned("templates");
    await page.getByRole("button", { name: "选择电解液", exact: true }).click();
    await page.getByRole("button", { name: "管理电解液母版", exact: true }).click();
    expect(await page.getByRole("dialog").count()).toBe(0);
    expect(await page.locator(".settings-electrolyte-templates h1").textContent()).toBe(`${id.startsWith("no2") ? "亚硝酸根" : "硝酸根"} → ${id.includes("oxime") ? "肟" : "氨"} 电解液模板`);
    expect(await page.locator(".electrolyte-reaction-template-card").count()).toBe(0);
    await back(); await returned("electrolytes");
    await openCurve("primary", id.includes("oxime") ? "1.35" : undefined);
    await page.getByRole("button", { name: "管理标曲", exact: true }).click();
    expect(await page.getByRole("dialog").count()).toBe(0);
    expect(await page.getByRole("heading", { level: 1 }).textContent()).toContain(id.includes("oxime") ? "1.35 ppm" : "氨标曲");
    await back(); await returned("curves-primary");
    expect(await draft()).toEqual(before);
  }, 30000);

  it("no reaction opens overview without fabricated highlight; missing reaction never displays fallback results", async () => {
    await load("");
    await page.locator(".reaction-pill").click();
    await page.getByRole("button", { name: "管理反应模板", exact: true }).click();
    expect(await page.locator('.settings-template-list [aria-current="true"]').count()).toBe(0);
    await back(); await returned("templates");
    expect(await page.getByRole("alert").textContent()).toContain("当前反应不可用");
    expect(await page.locator(".result-card").count()).toBe(0);
    expect(await page.getByRole("button", { name: "保存实验记录", exact: true }).isDisabled()).toBe(true);
    expect((await draft())!.reactionTemplateId).toBe("");
  });

  it("template edit keeps current experiment defaults; refresh reads latest selector collection without switching", async () => {
    await page.locator(".reaction-pill").click();
    await page.getByRole("button", { name: "管理反应模板", exact: true }).click();
    await page.locator('.settings-template-list [aria-current="true"]').click();
    await back();
    expect(await page.locator(".settings-template-list").isVisible()).toBe(true);
    await page.locator('.settings-template-list [aria-current="true"]').click();
    await page.getByLabel("稀释倍数", { exact: true }).fill("777");
    await page.getByRole("button", { name: "保存模板参数", exact: true }).click();
    await page.waitForSelector(".settings-template-list");
    await page.evaluate(() => window.managementTest.renameReaction("no3-to-nh3"));
    await back(); await returned("templates");
    expect(await page.locator(".reaction-pill").textContent()).toBe("已刷新模板");
    expect((await draft())!.reactionTemplateId).toBe("no3-to-nh3");
    expect((await draft())!.parameterOverrides?.dilutionFactor).not.toBe(777);
    await page.locator(".reaction-pill").click();
    expect(await page.getByRole("dialog").textContent()).toContain("已刷新模板");
  });

  it("removed current collection item requests reselection, never switches or clears input", async () => {
    const before = await draft();
    await page.locator(".reaction-pill").click();
    await page.getByRole("button", { name: "管理反应模板", exact: true }).click();
    await page.evaluate(() => window.managementTest.removeReaction("no3-to-nh3"));
    await back(); await returned("templates");
    expect(await page.getByRole("alert").textContent()).toContain("当前反应不可用");
    expect(await page.locator(".result-card").count()).toBe(0);
    expect(await draft()).toEqual(before);
  });

  it("electrolyte edit refreshes selector without rewriting snapshot; editor Back1 then Calculate Back2", async () => {
    const before = await draft();
    await page.getByRole("button", { name: "选择电解液", exact: true }).click();
    await page.getByRole("button", { name: "管理电解液母版", exact: true }).click();
    await page.locator(".electrolyte-template-card-copy").first().click();
    await page.getByLabel("电解液配方", { exact: true }).fill("新配方不覆盖快照");
    await page.getByRole("button", { name: "保存母版", exact: true }).click();
    await page.waitForSelector(".sheet-backdrop", { state: "detached" });
    await page.locator(".electrolyte-template-card-copy").first().click();
    await back(); expect(await page.getByRole("dialog").count()).toBe(0);
    expect(await page.locator(".settings-electrolyte-templates").isVisible()).toBe(true);
    await back(); await returned("electrolytes");
    expect(await draft()).toEqual(before);
    await page.getByRole("button", { name: "选择电解液", exact: true }).click();
    expect(await page.getByRole("dialog").textContent()).toContain("新配方不覆盖快照");
    expect(await page.getByRole("dialog").textContent()).toContain("已填写实验条件，不能被母版覆盖");
  });

  it.each(["1.35", "1.95"])("Oxime %s context filters manager peak and retains advanced draft", async (peak) => {
    await load("no2-to-oxime");
    const before = await draft();
    await openCurve("primary", peak);
    await page.getByRole("button", { name: "管理标曲", exact: true }).click();
    expect(await page.getByRole("heading", { level: 1 }).textContent()).toContain(`${peak} ppm`);
    expect(await page.locator(`[data-curve-group="${peak}"] .calibration-summary-card`).count()).toBeGreaterThan(0);
    expect(await page.locator(`[data-curve-group="${peak === "1.35" ? "1.95" : "1.35"}"]`).count()).toBe(0);
    await page.locator(".calibration-summary-card").first().click();
    await page.getByRole("heading", { name: "标曲详情", exact: true }).waitFor();
    expect(await page.locator(".calibration-detail-page").textContent()).toContain(`${peak} ppm`);
    await back();
    await page.getByRole("heading", { level: 1 }).filter({ hasText: `${peak} ppm` }).waitFor();
    await back(); await returned("curves-primary");
    expect(await draft()).toEqual(before);
    await page.locator('[data-management-return="curves-primary"]').click();
    await page.getByRole("dialog").locator(".current-curve-row").filter({ hasText: `${peak} ppm` }).click();
    expect(await page.getByRole("dialog").last().textContent()).not.toContain(`${peak === "1.35" ? "1.95" : "1.35"} ppm`);
  });

  it.each([{ peak: "1.35", mode: "手动输入参数" }, { peak: "1.95", mode: "标准点拟合" }])(
    "A10-2b Calculate creation $peak $mode preserves target and exits without saving", async ({ peak, mode }) => {
      await load("no2-to-oxime");
      const before = await draft();
      const curves = await page.evaluate(() => window.managementTest.curves());
      await openCurve("primary", peak);
      await page.getByRole("button", { name: "管理标曲", exact: true }).click();
      await page.getByRole("button", { name: "新建标曲", exact: true }).click();
      const selection = page.getByRole("dialog", { name: "创建方式", exact: true });
      await selection.waitFor();
      expect(await page.getByRole("dialog", { name: "选择标准曲线类型", exact: true }).count()).toBe(0);
      expect(await page.getByRole("dialog", { name: "选择 NMR 峰位", exact: true }).count()).toBe(0);
      await selection.getByRole("button").filter({ hasText: mode }).click();
      await page.getByRole("heading", { name: mode, exact: true }).waitFor();
      expect(await page.getByRole("group", { name: "环己酮肟标曲峰位", exact: true }).getByRole("button", { name: `${peak} ppm`, exact: true }).getAttribute("aria-pressed")).toBe("true");
      expect(await page.locator(".calibration-version-note").count()).toBe(0);
      await back();
      await page.getByRole("heading", { level: 1 }).filter({ hasText: `${peak} ppm` }).waitFor();
      await back(); await returned("curves-primary");
      expect(await draft()).toEqual(before);
      expect(await page.evaluate(() => window.managementTest.curves())).toEqual(curves);
    });
  it("unsaved dilution survives shortcut, while Cancel still does not submit it", async () => {
    const before = await draft();
    await page.getByText("本次高级参数", { exact: true }).click();
    await page.locator('[data-management-return="curves-primary"]').click();
    await page.getByRole("dialog").getByLabel("稀释倍数", { exact: true }).fill("987");
    await page.getByRole("dialog").locator(".current-curve-row").click();
    await page.getByRole("button", { name: "管理标曲", exact: true }).click();
    await back(); await returned("curves-primary");
    await page.locator('[data-management-return="curves-primary"]').click();
    expect(await page.getByRole("dialog").getByLabel("稀释倍数", { exact: true }).inputValue()).toBe("987");
    await page.getByRole("dialog").getByRole("button", { name: "取消", exact: true }).click();
    expect(await draft()).toEqual(before);
  });

  it.each(["nitrite", "ammonia"])("%s secondary selector carries analyte context and unchanged detection draft", async (module) => {
    await load(module === "nitrite" ? "no3-to-nh3" : "no3-to-oxime");
    await page.getByRole("button", { name: module === "nitrite" ? "＋NO₂⁻ 检测" : "＋NH₃ 检测", exact: true }).click();
    await page.locator(".product-detection-card").last().locator("input").fill("0.42");
    await page.waitForTimeout(250);
    const before = await draft();
    await openCurve(module);
    await page.getByRole("button", { name: "管理标曲", exact: true }).click();
    expect(await page.getByRole("heading", { level: 1 }).textContent()).toBe(module === "nitrite" ? "亚硝酸根标曲" : "氨标曲");
    await back(); await returned(`curves-${module}`);
    expect(await draft()).toEqual(before);
  });

  it("an intentional reaction switch discards suspended editor UI, not the existing switch contract", async () => {
    await page.getByText("本次高级参数", { exact: true }).click();
    await page.locator('[data-management-return="curves-primary"]').click();
    await page.getByRole("dialog").getByLabel("稀释倍数", { exact: true }).fill("987");
    await page.getByRole("dialog").locator(".current-curve-row").click();
    await page.getByRole("button", { name: "管理标曲", exact: true }).click();
    await page.getByRole("button", { name: "计算", exact: true }).click();
    await returned("curves-primary");
    await page.locator(".reaction-pill").click();
    await page.getByRole("dialog").locator(".template-option").filter({ hasText: "NO₂⁻ → NH₃" }).click();
    await page.getByText("本次高级参数", { exact: true }).click();
    await page.locator('[data-management-return="curves-primary"]').click();
    expect(await page.getByRole("dialog").getByLabel("稀释倍数", { exact: true }).inputValue()).not.toBe("987");
  });

  it("exact historical curve invalidation does not fall back; editor draft keeps explicit ID and asks reselection", async () => {
    await load("no3-to-oxime", "&historical=1");
    const before = await draft();
    await openCurve("primary", "1.95");
    await page.getByRole("button", { name: "管理标曲", exact: true }).click();
    await page.evaluate(() => window.managementTest.invalidateCurve());
    await back(); await returned("curves-primary");
    expect(await page.getByRole("alert").textContent()).toContain("原选择标曲已不可用");
    expect(await page.getByRole("button", { name: "保存实验记录", exact: true }).isDisabled()).toBe(true);
    expect(await draft()).toEqual(before);
    await page.locator('[data-management-return="curves-primary"]').click();
    expect(await page.getByRole("dialog").getByRole("alert").textContent()).toContain("原选择标曲已不可用");
  });

  it("375px light/dark header hit areas, centered title, keyboard trap, Escape and focus return", async () => {
    for (const theme of ["light", "dark"]) {
      await page.evaluate((value: string) => { document.documentElement.dataset.theme = value; }, theme);
      await page.locator(".reaction-pill").click();
      const leading = page.getByRole("button", { name: "管理反应模板", exact: true });
      const box = await leading.boundingBox();
      expect(box!.width).toBe(44); expect(box!.height).toBe(44);
      const center = await page.locator(".sheet-header h2").boundingBox();
      expect(Math.abs(center!.x + center!.width / 2 - 187.5)).toBeLessThan(1);
      await screenshot(`reaction-${theme}.png`);
      await leading.focus(); await page.keyboard.press("Enter");
      await back(); await returned("templates");
      await page.locator(".reaction-pill").click();
      for (let index = 0; index < 12; index++) {
        await page.keyboard.press("Tab");
        expect(await page.evaluate(() => Boolean(document.activeElement?.closest('[role="dialog"]')))).toBe(true);
      }
      await page.keyboard.press("Escape");
      await returned("templates");
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
    }
  });

  it.each(["electrolytes", "curves"])("%s leading action remains keyboard reachable with nested Escape/trap and original focus return", async (kind) => {
    if (kind === "electrolytes") await page.getByRole("button", { name: "选择电解液", exact: true }).click();
    else await openCurve();
    const dialog = page.getByRole("dialog").last();
    const leading = dialog.getByRole("button", { name: kind === "electrolytes" ? "管理电解液母版" : "管理标曲", exact: true });
    const box = await leading.boundingBox();
    expect(box!.width).toBe(44); expect(box!.height).toBe(44);
    for (const theme of ["light", "dark"]) {
      await page.evaluate((value: string) => { document.documentElement.dataset.theme = value; }, theme);
      await screenshot(`${kind}-${theme}.png`);
    }
    await leading.focus();
    for (let index = 0; index < 12; index++) {
      await page.keyboard.press("Tab");
      expect(await dialog.evaluate((root: Element) => root.contains(document.activeElement))).toBe(true);
    }
    await page.keyboard.press("Escape");
    if (kind === "curves") {
      expect(await page.getByRole("dialog").count()).toBe(1);
      await page.keyboard.press("Escape");
    }
    await returned(kind === "curves" ? "curves-primary" : "electrolytes");
  });
});

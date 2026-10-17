import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createServer, type ViteDevServer } from "vite";
import react from "@vitejs/plugin-react";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { resolve } from "node:path";
import { readFile } from "node:fs/promises";
import type { StandardCurve } from "@/src/types/domain";
import { browserDiagnostics } from "./helpers/browserDiagnostics";
import { browserFixtureWatch } from "./helpers/browserFixtureWatch";
const diagnostics = browserDiagnostics("auditRemediationPhase1Browser");

const require = createRequire(import.meta.url);
function playwright() {
  if (process.env.ELECTRO_LAB_PLAYWRIGHT_MODULE) return require(process.env.ELECTRO_LAB_PLAYWRIGHT_MODULE);
  try { return require("playwright"); }
  catch { return require(resolve(homedir(), ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright")); }
}
type Browser = Awaited<ReturnType<ReturnType<typeof playwright>["chromium"]["launch"]>>;
let browser: Browser;
let server: ViteDevServer;
let url: string;

describe("Phase 1 real browser editor regressions", () => {
  beforeAll(async () => {
    server = await createServer({ configFile: false, cacheDir: "node_modules/.vite-audit-remediation", root: process.cwd(), plugins: [react()], resolve: { alias: { "@": process.cwd() } }, server: { host: "127.0.0.1", port: 0, watch: browserFixtureWatch() } });
    diagnostics.server(server);
    await server.listen(); url = `${server.resolvedUrls!.local[0]}src/tests/fixtures/product.html`;
    browser = await playwright().chromium.launch({ headless: true });
  }, 30000);
  afterAll(async () => { await browser?.close(); await server?.close(); diagnostics.finish(); });

  it.each(["Asia/Shanghai", "Asia/Tokyo", "America/Bogota"])("A05 date-only save/reopen is stable in %s", async timezoneId => {
    const context = await browser.newContext({ timezoneId, viewport: { width: 375, height: 812 } });
    const page = await context.newPage();
    diagnostics.page(page);
    try {
      await page.goto(url); await page.waitForSelector(".calculate-page");
      await page.getByRole("button", { name: "设置", exact: true }).click();
      await page.getByRole("button").filter({ hasText: "标准曲线" }).click();
      await page.locator(".calibration-group-link").first().click();
      await page.getByRole("button", { name: "新建标曲", exact: true }).click();
      await page.getByRole("button").filter({ hasText: "手动输入参数" }).click();
      const field = (label: string) => page.locator(".form-row").filter({ hasText: label }).locator("input");
      await field("标曲名称").fill("phase1 date"); await field("斜率 k").fill("1");
      for (const date of ["2026-10-09", "2026-01-31", "2026-12-31", "2028-02-29"]) {
        await field("建立日期").fill(date);
        await page.getByRole("button", { name: /保存标准曲线|保存为新版本/, exact: true }).click();
        await page.waitForSelector(".calibration-manager, .calibration-detail-page");
        expect((await page.evaluate(() => window.phase7eCurves()) as StandardCurve[]).find(c => c.type === "ammonia" && c.isDefault)!.establishedAt).toBe(`${date}T00:00:00.000Z`);
        if (await page.locator(".calibration-detail-page").count()) await page.getByRole("button", { name: "返回", exact: true }).click();
        await page.locator(".calibration-summary-card").first().click();
        await page.getByRole("button", { name: /基于此修改|基于此创建新版本/, exact: true }).first().click();
        expect(await field("建立日期").inputValue()).toBe(date);
      }
    } finally { await context.close(); }
  }, 60000);

  it("A01/A04 browser locks NH3 units, rejects direct unsupported save, edits narrowed bounds and preserves missing ranges", async () => {
    const page = await browser.newPage({ viewport: { width: 320, height: 812 }, timezoneId: "Asia/Shanghai" });
    try {
      await page.goto(url); await page.waitForSelector(".calculate-page");
      await page.getByRole("button", { name: "设置", exact: true }).click();
      await page.getByRole("button").filter({ hasText: "标准曲线" }).click();
      await page.locator(".calibration-group-link").first().click();
      await page.getByRole("button", { name: "新建标曲", exact: true }).click();
      await page.getByRole("button").filter({ hasText: "标准点拟合" }).click();
      const field = (label: string) => page.locator(".form-row").filter({ hasText: label }).locator("input");
      expect(await field("浓度单位").count()).toBe(0);
      expect(await page.locator(".form-row").filter({ hasText: "浓度单位" }).textContent()).toContain("mg-N/L");
      // String evaluation keeps browser-native import out of Vitest's SSR transform.
      const direct = await page.evaluate(`(async () => {
        const { saveStandardCurveCommand } = await import("/src/application/standardCurves/standardCurveCommands.ts");
        const before = await window.phase7eCurves();
        const response = await saveStandardCurveCommand({ ...before.find(c => c.type === "ammonia"), id: "unsupported-browser", concentrationUnit: "mmol/L" }, true);
        return { response, unchanged: JSON.stringify(before) === JSON.stringify(await window.phase7eCurves()) };
      })()`);
      expect(direct.response.ok).toBe(false); expect(direct.unchanged).toBe(true);
      const rows = page.locator(".curve-point-row");
      for (let i = 0; i < 3; i++) { await rows.nth(i).locator("input").nth(0).fill(String(i)); await rows.nth(i).locator("input").nth(1).fill(String(.1 + i * .3)); }
      await field("标曲名称").fill("phase1 fitted bounds");
      await field("建立日期").fill("2026-12-31");
      await page.getByRole("button", { name: "保存标准曲线", exact: true }).click();
      await page.waitForSelector(".calibration-manager");
      let saved = (await page.evaluate(() => window.phase7eCurves()) as StandardCurve[]).find(c => c.type === "ammonia" && c.isDefault)!;
      expect(saved.validMin).toBeUndefined(); expect(saved.validMax).toBeUndefined();
      expect(saved.establishedAt).toBe("2026-12-31T00:00:00.000Z");
      await page.locator(".calibration-summary-card").first().click();
      await page.getByRole("button", { name: "基于此修改", exact: true }).click();
      expect(await field("建立日期").inputValue()).toBe("2026-12-31");
      expect(await field("有效下限").inputValue()).toBe("");
      expect(await field("有效上限").inputValue()).toBe("");
      await field("有效下限").fill("0"); await field("有效上限").fill("2");
      await rows.nth(2).locator("input").nth(0).fill("1.5"); await rows.nth(2).locator("input").nth(1).fill(".55");
      await page.getByRole("button", { name: "保存为新版本", exact: true }).click();
      await page.getByText("有效上限不能高于标准点最高浓度", { exact: true }).waitFor();
      expect(await page.evaluate(() => window.phase7eCurves())).toContainEqual(saved);
      await field("有效上限").fill("1.5");
      await page.getByRole("button", { name: "保存为新版本", exact: true }).click();
      await page.waitForSelector(".calibration-detail-page");
      const old = saved;
      saved = (await page.evaluate(() => window.phase7eCurves()) as StandardCurve[]).find(c => c.type === "ammonia" && c.isDefault)!;
      expect(saved.validMax).toBe(1.5); expect(saved.validMin).toBe(0);
      expect(saved.points!.map(p => p.concentration)).toEqual([0, 1, 1.5]);
      expect((await page.evaluate(() => window.phase7eCurves()) as StandardCurve[]).find(c => c.id === old.id)).toEqual({ ...old, isDefault: false });
      await page.getByRole("button", { name: "返回", exact: true }).click();
      await page.locator(".calibration-summary-card").first().click();
      await page.getByRole("button", { name: "基于此修改", exact: true }).click();
      await rows.nth(2).locator("input").nth(0).fill("3"); await rows.nth(2).locator("input").nth(1).fill("1");
      await page.getByRole("button", { name: "保存为新版本", exact: true }).click();
      await page.waitForSelector(".calibration-detail-page");
      let latest = (await page.evaluate(() => window.phase7eCurves()) as StandardCurve[]).find(c => c.type === "ammonia" && c.isDefault)!;
      expect(latest.validMax).toBe(1.5); // A wider point interval must not widen an intentional narrower range.
      await page.getByRole("button", { name: "返回", exact: true }).click();
      await page.locator(".calibration-summary-card").first().click();
      await page.getByRole("button", { name: "基于此修改", exact: true }).click();
      await rows.nth(2).getByRole("button", { name: "删除标准点" }).click();
      await page.getByRole("button", { name: "保存为新版本", exact: true }).click();
      await page.getByText("有效上限不能高于标准点最高浓度", { exact: true }).waitFor();
      await field("有效上限").fill("1");
      await page.getByRole("button", { name: "保存为新版本", exact: true }).click();
      await page.waitForSelector(".calibration-detail-page");
      latest = (await page.evaluate(() => window.phase7eCurves()) as StandardCurve[]).find(c => c.type === "ammonia" && c.isDefault)!;
      expect(latest.validMax).toBe(1); expect(latest.points!.map(p => p.concentration)).toEqual([0, 1]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    } finally { await page.close(); }
  }, 45000);

  it.each(["normal", "missing", "invalid", "type", "peak", "oxime195"])("A03 production hook derives saved parameters with %s source and no silent current adoption", async variant => {
    const page = await browser.newPage();
    try {
      await page.goto(url.replace("product.html", `scientificIntegrity.html?variant=${variant}`));
      await page.waitForSelector("#state");
      await page.waitForFunction(() => JSON.parse(document.querySelector("#state")!.textContent!).ready);
      const read = () => page.locator("#state").textContent().then((value: string) => JSON.parse(value));
      const original = await page.evaluate(async () => (await window.phase1Integrity.readData()).records.find(record => record.id === "phase1-legacy-source"));
      await page.getByRole("button", { name: "derive", exact: true }).click();
      await page.waitForFunction(() => JSON.parse(document.querySelector("#state")!.textContent!).input.sourceExperimentId === "phase1-legacy-source");
      const state = await read();
      expect(state.input.standardCurveId).toBe(original!.parameterSnapshot.standardCurve.id);
      expect(state.template.dilutionFactor).toBe(37); expect(state.template.electrolyteVolumeMl).toBe(17);
      expect(state.template.electrodeAreaCm2).toBe(2); expect(state.template.voltageReference).toBe("saved reference");
      expect(state.template.replicateRsdWarningPercent).toBe(4);
      if (["normal", "oxime195"].includes(variant)) {
        expect(state.curve.id).toBe(original!.parameterSnapshot.standardCurve.id);
        expect(state.result).toEqual(original!.resultSnapshot);
        await page.getByRole("button", { name: "save", exact: true }).click();
        await page.waitForFunction(async () => (await window.phase1Integrity.readData()).records.length === 2);
      } else {
        expect(state.curve).toBeNull(); expect(state.result).toBeNull(); expect(state.error).toContain("重新选择");
        await page.getByRole("button", { name: "save", exact: true }).click();
        expect((await read()).response).toContain("重新选择");
        await page.getByRole("button", { name: "reselect", exact: true }).click();
        await page.waitForFunction(() => JSON.parse(document.querySelector("#state")!.textContent!).curve?.id === "phase1-current-v3");
      }
      expect(await page.evaluate(async () => (await window.phase1Integrity.readData()).records.find(record => record.id === "phase1-legacy-source"))).toEqual(original);
    } finally { await page.close(); }
  }, 45000);

  it("A10-5 export delivery failure shows failure only and preserves database/settings", async () => {
    const page = await browser.newPage();
    try {
      await page.goto(url); await page.waitForSelector(".calculate-page");
      await page.getByRole("button", { name: "设置", exact: true }).click();
      await page.getByRole("button").filter({ hasText: "数据管理" }).click();
      const snapshot = () => page.evaluate(`(async () => {
        const { readDatabaseSnapshot } = await import("/src/features/backup/databaseSnapshot.ts");
        return { database: await readDatabaseSnapshot(), settings: { ...localStorage } };
      })()`);
      const before = await snapshot();
      await page.evaluate(() => { URL.createObjectURL = () => { throw new Error("A10-5 delivery failure"); }; });
      await page.getByRole("button").filter({ hasText: "创建完整备份" }).click();
      await page.getByText("备份导出失败，请重试", { exact: true }).waitFor();
      expect(await page.getByText(/^备份已导出：/).count()).toBe(0);
      expect(await snapshot()).toEqual(before);
    } finally { await page.close(); }
  }, 30000);

  it("A10-5 preview Back and confirm cancel do not restore; success resets input for selecting the same backup", async () => {
    const page = await browser.newPage();
    try {
      await page.goto(url); await page.waitForSelector(".calculate-page");
      await page.getByRole("button", { name: "设置", exact: true }).click();
      await page.getByRole("button").filter({ hasText: "数据管理" }).click();
      const downloading = page.waitForEvent("download");
      await page.getByRole("button").filter({ hasText: "创建完整备份" }).click();
      const download = await downloading;
      const content = await readFile((await download.path())!, "utf8");
      await page.getByText(/^备份已导出：/).waitFor();
      const snapshot = () => page.evaluate(`(async () => {
        const { readDatabaseSnapshot } = await import("/src/features/backup/databaseSnapshot.ts");
        return { database: await readDatabaseSnapshot(), settings: { ...localStorage } };
      })()`);
      const before = await snapshot();
      const file = { name: "same-backup.json", mimeType: "application/json", buffer: Buffer.from(content) };
      const input = page.locator('input[type="file"]');
      await input.setInputFiles(file);
      await page.getByRole("dialog", { name: "预览 JSON 备份", exact: true }).waitFor();
      await page.keyboard.press("Escape");
      await page.waitForSelector('[role="dialog"]', { state: "detached" });
      expect(await page.getByRole("heading", { name: "数据管理", exact: true }).isVisible()).toBe(true);
      expect(await snapshot()).toEqual(before);
      // Preserve the original file value after cancel; explicitly clear before another selection.
      expect(await input.inputValue()).toContain("same-backup.json");
      await input.setInputFiles([]); await input.setInputFiles(file);
      await page.getByRole("button", { name: "恢复此备份", exact: true }).click();
      await page.getByRole("dialog", { name: "恢复备份？", exact: true }).locator(".confirm-actions").getByRole("button", { name: "取消", exact: true }).click();
      await page.getByRole("dialog", { name: "预览 JSON 备份", exact: true }).waitFor();
      expect(await snapshot()).toEqual(before);
      await page.getByRole("button", { name: "恢复此备份", exact: true }).click();
      await page.getByRole("button", { name: "确认恢复", exact: true }).click();
      await page.getByText(/^恢复完成：/).waitFor();
      expect(await input.inputValue()).toBe("");
      await input.setInputFiles(file);
      await page.getByRole("dialog", { name: "预览 JSON 备份", exact: true }).waitFor();
    } finally { await page.close(); }
  }, 30000);

  it("A07 real restore coordinator rejects duplicate-current before changing database, settings or input", async () => {
    const page = await browser.newPage();
    try {
      await page.goto(url.replace("product.html", "scientificIntegrity.html"));
      await page.waitForSelector("#state");
      await page.waitForFunction(() => JSON.parse(document.querySelector("#state")!.textContent!).ready);
      const before = await page.evaluate(async () => {
        return { ...await window.phase1Integrity.readData(), input: JSON.parse(document.querySelector("#state")!.textContent!).input };
      });
      await page.getByRole("button", { name: "invalid restore", exact: true }).click();
      await page.waitForFunction(() => JSON.parse(document.querySelector("#state")!.textContent!).response.includes("原数据未修改"));
      const after = await page.evaluate(async () => {
        return { ...await window.phase1Integrity.readData(), input: JSON.parse(document.querySelector("#state")!.textContent!).input };
      });
      expect(after).toEqual(before);
    } finally { await page.close(); }
  }, 30000);
});

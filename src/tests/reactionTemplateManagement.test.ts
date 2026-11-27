import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { ViteDevServer } from "vite";
import type { Browser } from "playwright";
import { createBrowserFixture, closeBrowserFixture } from "../../scripts/test-browser.mjs";
import { defaultTemplates } from "@/src/features/templates/templates";
import { templateDefaultFields } from "@/src/features/templates/settings";
import { FE_RANGE_PREFERENCE_KEY } from "@/src/features/experiments/reliability";
import { browserDiagnostics } from "./helpers/browserDiagnostics";
const diagnostics = browserDiagnostics("reactionTemplateManagement");

let browser: Browser;
let page: Awaited<ReturnType<Browser["newPage"]>>;
let server: ViteDevServer;
let url: string;
let errors: string[];
const target = defaultTemplates.find(template => template.id === "no2-to-oxime")!;
const field = (name: string) => page.getByLabel(new RegExp(`^${name}`));
type TemplateSnapshot = Awaited<ReturnType<Window["reactionTemplateTest"]["snapshot"]>>;
const snapshot = (): Promise<TemplateSnapshot> => page.evaluate(() => window.reactionTemplateTest.snapshot());
async function openList() {
  await page.getByRole("button").filter({ hasText: "反应模板" }).click();
  await page.getByRole("heading", { name: "反应模板", exact: true }).waitFor();
}
async function openDetail(id: string) {
  const template = defaultTemplates.find(item => item.id === id)!;
  await page.locator(".settings-template-list > button").filter({ hasText: template.shortName }).click();
  await page.waitForSelector(".settings-template-detail");
}
async function save() {
  await page.getByRole("button", { name: "保存模板参数", exact: true }).click();
  await page.getByRole("heading", { name: "反应模板", exact: true }).waitFor();
}
async function back() {
  await page.evaluate(() => new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
  await page.evaluate(() => window.reactionTemplateTest.back());
  await page.waitForTimeout(180);
}
function untouchedCollections(after: Awaited<ReturnType<typeof snapshot>>, before: Awaited<ReturnType<typeof snapshot>>) {
  expect(after.records).toEqual(before.records);
  expect(after.revisions).toEqual(before.revisions);
  expect(after.curves).toEqual(before.curves);
}

describe("A10-3 production reaction template management", { timeout: 30000 }, () => {
  beforeAll(async () => {
    ({ server, browser } = await createBrowserFixture({ cacheDir: "node_modules/.vite-reaction-template-management", diagnostics }));
    url = `${server.resolvedUrls!.local[0]}src/tests/fixtures/reactionTemplates.html`;
  }, 30000);
  beforeEach(async () => {
    errors = [];
    page = await browser.newPage({ viewport: { width: 375, height: 812 } });
    diagnostics.page(page);
    page.on("pageerror", (error: Error) => errors.push(error.message));
    await page.goto(url);
    await page.getByRole("heading", { name: "设置", exact: true }).waitFor();
    await page.waitForTimeout(250);
  }, 90000);
  afterEach(async () => { await page?.close(); expect(errors).toEqual([]); });
  afterAll(async () => { try { await closeBrowserFixture(browser, server); } finally { diagnostics.finish(); } });

  it.each(defaultTemplates)("every canonical template $id keeps definitions read-only and Cancel/Android Back writes nothing", async template => {
    const before = await snapshot();
    expect(before.templates.map(item => item.id).sort()).toEqual(defaultTemplates.map(item => item.id).sort());
    await openList();
    expect(await page.locator(".settings-template-list > button").count()).toBe(defaultTemplates.length);
    await openDetail(template.id);
    const definition = page.locator(".settings-template-detail > section.card").first();
    expect(await definition.locator("input, select, textarea").count()).toBe(0);
    expect(await definition.textContent()).toContain(`n = ${template.electronNumber}`);
    expect(await definition.locator("[data-readonly-electron-definition]").count()).toBe(1);
    await field("稀释倍数").fill("777");
    await field("平行 FE 允许偏差").fill("9");
    await page.getByRole("button", { name: "取消", exact: true }).click();
    expect(await snapshot()).toEqual(before);
    await openDetail(template.id);
    expect(await field("稀释倍数").inputValue()).toBe(String(template.dilutionFactor));
    await field("面积").fill("3");
    await back();
    await page.getByRole("heading", { name: "反应模板", exact: true }).waitFor();
    expect(await snapshot()).toEqual(before);
    await back();
    await page.getByRole("heading", { name: "设置", exact: true }).waitFor();
  });

  it("saving only future defaults preserves records/history and freezes existing draft; a new experiment uses saved defaults", async () => {
    const before = await snapshot();
    const oldState = await page.evaluate(() => window.reactionTemplateTest.state());
    await openList(); await openDetail(target.id);
    await field("稀释倍数").fill("777"); await save();
    await openDetail(target.id);
    expect(await field("稀释倍数").inputValue()).toBe("777");
    const after = await snapshot();
    untouchedCollections(after, before);
    expect(after.preferences).toEqual(before.preferences);
    expect(after.templates.filter(item => item.id !== target.id)).toEqual(before.templates.filter(item => item.id !== target.id));
    const saved = after.templates.find(item => item.id === target.id)!;
    const original = before.templates.find(item => item.id === target.id)!;
    expect(saved).toEqual({ ...original, dilutionFactor: 777, parallelFeAllowedDeviation: 10, version: original.version + 1, updatedAt: saved.updatedAt });
    const state = await page.evaluate(() => window.reactionTemplateTest.state());
    expect(state.input).toEqual({ ...oldState.input, parameterOverrides: templateDefaultFields(original) });
    expect(state.template.dilutionFactor).toBe(original.dilutionFactor);
    await page.evaluate(() => window.reactionTemplateTest.newExperiment());
    await page.waitForFunction(() => window.reactionTemplateTest.state().template.dilutionFactor === 777);
    expect((await page.evaluate(() => window.reactionTemplateTest.state())).input.parameterOverrides).toBeUndefined();
    expect((await snapshot()).records).toEqual(before.records);
  });

  it("invalid template save keeps inputs; valid retry persists the reaction deviation without editing preferences", async () => {
    const before = await snapshot();
    await openList(); await openDetail(target.id);
    await field("稀释倍数").fill("0"); await field("平行 FE 允许偏差").fill("9.5");
    await page.getByRole("button", { name: "保存模板参数", exact: true }).click();
    await page.getByText("稀释倍数必须大于0", { exact: true }).waitFor();
    expect(await field("稀释倍数").inputValue()).toBe("0");
    expect(await snapshot()).toEqual(before);
    await field("稀释倍数").fill("777"); await save();
    const after = await snapshot();
    expect(after.templates.find(item => item.id === target.id)!.dilutionFactor).toBe(777);
    expect(after.templates.find(item => item.id === target.id)!.parallelFeAllowedDeviation).toBe(9.5);
    expect(after.preferences).toEqual(before.preferences);
    untouchedCollections(after, before);
  });

  it("rejects out-of-range deviation and ignores the legacy local-storage write path", async () => {
    const before = await snapshot();
    await openList(); await openDetail(target.id);
    await field("稀释倍数").fill("777"); await field("平行 FE 允许偏差").fill("101");
    await page.getByRole("button", { name: "保存模板参数", exact: true }).click();
    await page.getByText("请补全模板参数", { exact: true }).waitFor();
    expect(await snapshot()).toEqual(before);
    await field("平行 FE 允许偏差").fill("0");
    await page.evaluate(() => window.reactionTemplateTest.failNextFeWrite());
    await save();
    await page.getByText("模板参数已更新，平行 FE 偏差按当前阈值评估", { exact: true }).waitFor();
    const after = await snapshot();
    expect(after.templates.find(item => item.id === target.id)!.dilutionFactor).toBe(777);
    expect(after.templates.find(item => item.id === target.id)!.version).toBe(before.templates.find(item => item.id === target.id)!.version + 1);
    expect(after.preferences).toEqual(before.preferences);
    untouchedCollections(after, before);
    await openDetail(target.id);
    expect(await field("稀释倍数").inputValue()).toBe("777");
    expect(await field("平行 FE 允许偏差").inputValue()).toBe("0");
    expect(after.preferences[FE_RANGE_PREFERENCE_KEY]).toBe("2.5");
  });

  it("restore confirmation cancel writes nothing; restore resets only the selected reaction defaults, not FE/electrolytes/curves/history/draft", async () => {
    await openList();
    const other = defaultTemplates.find(item => item.id !== target.id)!;
    for (const [id, value] of [[target.id, "777"], [other.id, "888"]]) {
      await openDetail(id); await field("稀释倍数").fill(value); await save();
    }
    const before = await snapshot();
    const input = (await page.evaluate(() => window.reactionTemplateTest.state())).input;
    await page.getByRole("button", { name: "返回", exact: true }).click();
    await page.getByRole("button").filter({ hasText: "高级设置" }).click();
    await page.locator(".settings-list-group").filter({ hasText: "默认参数" }).getByRole("button").filter({ hasText: target.shortName }).click();
    const confirmation = page.getByRole("dialog").last();
    await confirmation.getByRole("button", { name: "取消", exact: true }).last().click();
    expect(await snapshot()).toEqual(before);
    await page.locator(".settings-list-group").filter({ hasText: "默认参数" }).getByRole("button").filter({ hasText: target.shortName }).click();
    await page.getByRole("dialog").last().getByRole("button", { name: "确认恢复", exact: true }).click();
    await page.getByText(`${target.shortName} 默认参数已恢复`, { exact: true }).waitFor();
    const after = await snapshot();
    expect(templateDefaultFields(after.templates.find(item => item.id === target.id)!)).toEqual(templateDefaultFields(target));
    expect(after.templates.filter(item => item.id !== target.id)).toEqual(before.templates.filter(item => item.id !== target.id));
    expect(after.preferences).toEqual(before.preferences);
    expect(after.drafts).toEqual(before.drafts);
    expect((await page.evaluate(() => window.reactionTemplateTest.state())).input).toEqual(input);
    untouchedCollections(after, before);
  });
});

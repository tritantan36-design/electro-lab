import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Browser } from 'playwright';
import type { ViteDevServer } from 'vite';
import { createBrowserFixture, closeBrowserFixture } from '../../scripts/test-browser.mjs';
import { resolve, relative, isAbsolute } from 'node:path';
import { createBrowserEvidenceRun, captureBrowserEvidence, writeBrowserEvidence, finishBrowserEvidenceRun, verifyBrowserEvidenceRun } from '../../scripts/browser-evidence.mjs';
import { calibrationMutation } from './helpers/calibrationMutation';
import { defaultStandardCurves } from '@/src/features/templates/templates';

let browser: Browser, server: ViteDevServer, page: Awaited<ReturnType<Browser['newPage']>>, url: string;
let errors: string[];
const artifactParent = process.env.P4_VISUAL_DIR ? resolve(process.env.P4_VISUAL_DIR) : undefined;
if (artifactParent) {
  const part = relative(resolve('outputs'), artifactParent);
  if (part.startsWith('..') || isAbsolute(part)) throw Error('Evidence must stay inside project outputs');
}
let evidence: ReturnType<typeof createBrowserEvidenceRun>;
let evidenceFailed = false;
async function load(screen: string, extra = '') {
  await page.goto(`${url}?screen=${screen}${extra}`);
  await page.getByRole('heading', { level: 1 }).waitFor();
}
const field = (name: string) => page.locator('.form-row').filter({ hasText: name }).locator('input');
async function footer() {
  const notes = page.getByText(/^坐标与计算规则：/);
  expect(await notes.count()).toBe(1);
  const geometry = await notes.evaluate(note => {
    const walker = document.createTreeWalker(note.closest('main')!, NodeFilter.SHOW_TEXT);
    let lastVisible: Node | null = null;
    while (walker.nextNode()) {
      if (!walker.currentNode.textContent?.trim()) continue;
      const range = document.createRange(); range.selectNode(walker.currentNode);
      if ([...range.getClientRects()].some(rect => rect.width > 0 && rect.height > 0)) lastVisible = walker.currentNode;
    }
    return { top: note.getBoundingClientRect().top, isLastVisibleText: Boolean(lastVisible && note.contains(lastVisible)),
      actions: [...document.querySelectorAll('main button, main input, main select, main textarea')].filter(el => el.getClientRects().length).map(el => el.getBoundingClientRect().bottom) };
  });
  expect(geometry.actions.every(bottom => bottom <= geometry.top)).toBe(true);
  expect(geometry.isLastVisibleText).toBe(true);
}

describe('Calibration behavior and frozen layout, independent of implementation location', { timeout: 30000 }, () => {
  beforeAll(async () => {
    evidence = createBrowserEvidenceRun('calibration-contract', process.cwd(), artifactParent);
    console.info(`Calibration contract screenshot evidence: ${evidence.directory}`);
    try { ({ server, browser } = await createBrowserFixture({ cacheDir: `node_modules/.vite-calibration-contract${process.env.P4_MUTATION ? '-'+process.env.P4_MUTATION : ''}`, plugins: [calibrationMutation()] })); }
    catch (error) { evidenceFailed = true; throw error; }
    url = `${server.resolvedUrls!.local[0]}src/tests/fixtures/calibration-contract.html`;
  }, 30000);
  beforeEach(async () => { errors = []; page = await browser.newPage({ viewport: { width: 375, height: 812 }, reducedMotion: 'reduce' }); page.on('pageerror', error => errors.push(error.message)); });
  afterEach(async (context) => {
    if (context.task.result?.state === 'fail') evidenceFailed = true;
    try { await page?.close(); expect(errors).toEqual([]); }
    catch (error) { evidenceFailed = true; throw error; }
  });
  afterAll(async () => {
    try { await closeBrowserFixture(browser, server); }
    catch (error) { evidenceFailed = true; throw error; }
    finally { if (evidence) {
      const receipt = finishBrowserEvidenceRun(evidence, evidenceFailed ? 'FAILED' : 'COMPLETED');
      expect(verifyBrowserEvidenceRun(evidence.directory, evidence.root, evidence.outputParent).manifestSha256).toBe(receipt.manifestSha256);
      console.info(`Calibration contract screenshot manifest: ${receipt.manifestSha256}`);
    } }
  });

  it('navigates four types through list/detail and back, with one creation entry and footer', async () => {
    await load('manager');
    expect(await page.getByRole('button', { name: '新建标曲', exact: true }).count()).toBe(1);
    const entries = page.getByRole('button', { name: /^管理/ });
    expect(await entries.allTextContents()).toHaveLength(4);
    await footer();
    for (let i = 0; i < 4; i++) {
      await entries.nth(i).click();
      expect(await page.getByRole('heading', { name: '当前标曲', exact: true }).count()).toBe(1);
      expect(await page.getByRole('heading', { name: '以往标曲', exact: true }).count()).toBe(1);
      expect(await page.getByRole('button', { name: '新建标曲', exact: true }).count()).toBe(1);
      expect(await page.getByRole('button', { name: '设为当前', exact: true }).count()).toBe(0);
      const summaries = page.getByRole('button', { name: /^查看/ });
      for (const text of await summaries.allTextContents()) {
        expect(text).toContain('R²'); expect(text).toContain('范围');
        for (const forbidden of ['设为当前', '基于此', '标曲详情', '数据来源']) expect(text).not.toContain(forbidden);
        for (const curve of defaultStandardCurves) { expect(text).not.toContain(curve.id); if (curve.createdAt) expect(text).not.toContain(curve.createdAt); }
      }
      expect(await summaries.getByText('当前', { exact: true }).count()).toBe(0);
      await page.getByRole('button', { name: /^查看/ }).first().click();
      expect(await page.getByRole('heading', { name: '标曲详情', exact: true }).count()).toBe(1);
      for (const name of ['基本信息', '科学参数', '来源与版本']) expect(await page.getByRole('heading', { name, exact: true }).count()).toBe(1);
      const summary = page.getByLabel('标曲摘要', { exact: true });
      expect(await summary.locator('code').count()).toBe(1);
      expect(await summary.textContent()).not.toMatch(/R²|范围/);
      await footer();
      await page.getByRole('button', { name: '返回', exact: true }).click();
      await page.getByRole('button', { name: '返回', exact: true }).click();
    }
  });
  it('creation sheets select type then peak then mode without redundant steps', async () => {
    await load('manager'); await page.getByRole('button', { name: '新建标曲', exact: true }).click();
    await page.getByRole('dialog', { name: '选择标准曲线类型' }).getByRole('button').filter({ hasText: 'NMR 相对积分标准曲线' }).click();
    await page.getByRole('dialog', { name: '选择 NMR 峰位' }).getByRole('button').filter({ hasText: '1.95 ppm' }).click();
    await page.getByRole('dialog', { name: '创建方式' }).getByRole('button').filter({ hasText: '手动输入参数' }).click();
    expect(await page.getByRole('heading', { level: 1 }).textContent()).toBe('手动输入参数');
    expect(await page.getByRole('group', { name: '环己酮肟标曲峰位' }).getByRole('button', { name: '1.95 ppm' }).getAttribute('aria-pressed')).toBe('true');
    await footer();
  });
  it('historical fitted detail exposes saved points only on expansion and keeps actions outside list', async () => {
    await load('detail', '&points&history');
    expect(await page.getByRole('button', { name: '基于此创建新版本', exact: true }).count()).toBe(1);
    expect(await page.getByRole('button', { name: '基于此修改', exact: true }).count()).toBe(0);
    expect(await page.getByRole('button', { name: '设为当前', exact: true }).count()).toBe(1);
    expect(await page.getByText('来源版本不可用', { exact: true }).count()).toBe(1);
    const table = page.getByRole('table', { name: '标准点数据' });
    expect(await table.isVisible()).toBe(false);
    await page.getByText('标准点', { exact: true }).click();
    expect(await table.getByRole('row').count()).toBe(4);
    expect(await table.getByRole('columnheader').allTextContents()).toEqual(['序号', '浓度', '吸光度']);
    expect(await table.getByRole('cell', { name: '1 空白', exact: true }).count()).toBe(1);
    expect(await table.getByRole('cell', { name: '0.1', exact: true }).count()).toBe(1);
    await footer();
  });
  it('fitted points expose one column header, accessible inputs, automatic blank and real add/remove', async () => {
    await load('fitted');
    expect(await page.getByRole('heading', { level: 1 }).textContent()).toBe('标准点拟合');
    expect(await page.getByText('浓度', { exact: true }).count()).toBe(1);
    expect(await page.getByText('吸光度', { exact: true }).count()).toBe(1);
    expect(await page.getByRole('checkbox').count()).toBe(0);
    expect(await page.getByRole('spinbutton', { name: /^标准点/ }).count()).toBe(10);
    await page.getByRole('button', { name: '添加标准点' }).click();
    expect(await page.getByRole('spinbutton', { name: /^标准点/ }).count()).toBe(12);
    await page.getByRole('button', { name: '删除标准点' }).last().click();
    await page.getByRole('spinbutton', { name: '标准点 1 浓度', exact: true }).fill('0');
    expect(await page.getByRole('spinbutton', { name: '标准点 1 浓度（空白）', exact: true }).count()).toBe(1);
    await page.getByRole('spinbutton', { name: '标准点 1 浓度（空白）', exact: true }).fill('.2');
    expect(await page.getByRole('spinbutton', { name: '标准点 1 浓度', exact: true }).count()).toBe(1);
    expect(await field('有效下限').count()).toBe(1); expect(await field('有效上限').count()).toBe(1);
    expect(await page.getByRole('heading', { name: '拟合结果', exact: true }).count()).toBe(1);
    await footer();
  });
  it('rejects an unsupported existing unit before any save boundary call', async () => {
    await load('manual', '&edit&invalid-unit'); await field('备注').fill('dirty unit check');
    await page.getByRole('button', { name: '保存为新版本', exact: true }).click();
    expect(await page.getByLabel('fixture feedback').textContent()).toMatch(/不支持|单位/);
    expect(await page.evaluate(() => window.calibrationContract.saved())).toEqual([]);
  });
  it('submits exact manual data once despite same-tick save affordances', async () => {
    await load('manual', '&hold'); await field('标曲名称').fill('behavior contract'); await field('斜率 k').fill('.123');
    await page.locator('main').evaluate(main => { (main.querySelector('[aria-label="保存"]') as HTMLButtonElement).click(); (main.querySelector('.primary-button') as HTMLButtonElement).click(); });
    const saved = await page.evaluate(() => window.calibrationContract.saved());
    expect(saved).toHaveLength(1); expect(saved[0]).toMatchObject({ name: 'behavior contract', slope: .123, concentrationUnit: 'mg-N/L', sourceType: 'manual', isDefault: true });
    expect(await field('斜率 k').inputValue()).toBe('.123');
    await page.evaluate(() => window.calibrationContract.release());
    await page.getByText('fixture returned', { exact: true }).waitFor();
  });
  it('unit sheet traps Tab in both directions, Escape returns focus and keeps input', async () => {
    await load('manual', '&type=nitrite'); await field('标曲名称').fill('keep name');
    const trigger = page.getByRole('button', { name: '浓度单位', exact: true }); await trigger.click();
    const dialog = page.getByRole('dialog', { name: '选择浓度单位' });
    const buttons = dialog.getByRole('button').filter({ visible: true });
    // Scrim is deliberately outside the tab order; test the actual focus cycle.
    const tabbable = dialog.locator('button:not([tabindex="-1"]):not(:disabled)');
    await tabbable.last().focus(); await page.keyboard.press('Tab');
    expect(await tabbable.first().evaluate(el => el === document.activeElement)).toBe(true);
    await page.keyboard.press('Shift+Tab'); expect(await tabbable.last().evaluate(el => el === document.activeElement)).toBe(true);
    expect(await buttons.count()).toBeGreaterThan(1);
    await page.keyboard.press('Escape'); expect(await dialog.count()).toBe(0);
    expect(await trigger.evaluate(el => el === document.activeElement)).toBe(true);
    expect(await field('标曲名称').inputValue()).toBe('keep name');
  });

  it('aligns the selectable concentration unit with the same right edge as text values at narrow widths', async () => {
    for (const mode of ['new', 'edit']) {
      for (const width of [320, 375, 430]) {
        await page.setViewportSize({ width, height: 812 });
        await load('manual', `&type=nitrite&long${mode === 'edit' ? '&edit' : ''}`);
        await page.evaluate(() => document.fonts.ready);
        for (const appearance of ['light', 'dark-zoom']) {
          if (appearance === 'dark-zoom') await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; document.documentElement.style.zoom = '1.25'; });
          const geometry = await page.locator('.calibration-readonly-row').filter({ hasText: '浓度单位' }).evaluate((row) => {
            const strong = row.querySelector('strong')!;
            const button = strong.querySelector('button')!;
            const unit = button.querySelector('span')!;
            const label = row.querySelector('.form-label')!;
            const other = [...document.querySelectorAll('.form-row')].find((item) => item.querySelector('.form-label')?.textContent === '标曲类型')!;
            const otherValue = other.querySelector('strong')!;
            const rects = (node: Node) => {
              const range = document.createRange(); range.selectNodeContents(node);
              return [...range.getClientRects()].filter((rect) => rect.width > 0 && rect.height > 0);
            };
            const unitRects = rects(unit);
            const otherRects = rects(otherValue);
            return {
              unitRight: Math.max(...unitRects.map((rect) => rect.right)),
              unitLeft: Math.min(...unitRects.map((rect) => rect.left)),
              otherRight: Math.max(...otherRects.map((rect) => rect.right)),
              columnRight: strong.getBoundingClientRect().right,
              labelRight: label.getBoundingClientRect().right,
              buttonWidth: button.getBoundingClientRect().width,
              strongWidth: strong.getBoundingClientRect().width,
            };
          });
          expect(Math.abs(geometry.unitRight - geometry.otherRight)).toBeLessThanOrEqual(0.5);
          expect(Math.abs(geometry.unitRight - geometry.columnRight)).toBeLessThanOrEqual(0.5);
          expect(geometry.unitLeft).toBeGreaterThanOrEqual(geometry.labelRight - 0.5);
          expect(geometry.buttonWidth).toBeCloseTo(geometry.strongWidth, 1);
          expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        }
        await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; document.documentElement.style.zoom = '1'; });
      }
    }
  });

  it('keeps the selected long unit readable and saved through the existing save contract', async () => {
    await page.setViewportSize({ width: 320, height: 812 });
    await load('manual', '&type=nitrite');
    await page.getByRole('button', { name: '浓度单位', exact: true }).click();
    await page.getByRole('dialog', { name: '选择浓度单位' }).getByRole('button').filter({ hasText: 'mg-NO₂⁻/L' }).click();
    await field('标曲名称').fill('unit alignment save');
    await field('斜率 k').fill('0.2929');
    const geometry = await page.locator('.calibration-readonly-row').filter({ hasText: '浓度单位' }).evaluate((row) => {
      const strong = row.querySelector('strong')!;
      const button = strong.querySelector('button')!;
      const unit = button.querySelector('span')!;
      const label = row.querySelector('.form-label')!;
      const range = document.createRange(); range.selectNodeContents(unit);
      const rects = [...range.getClientRects()].filter((rect) => rect.width > 0 && rect.height > 0);
      return {
        unitRight: Math.max(...rects.map((rect) => rect.right)),
        unitLeft: Math.min(...rects.map((rect) => rect.left)),
        columnRight: strong.getBoundingClientRect().right,
        labelRight: label.getBoundingClientRect().right,
        text: unit.textContent,
      };
    });
    expect(geometry.text).toBe('mg-NO₂⁻/L');
    expect(Math.abs(geometry.unitRight - geometry.columnRight)).toBeLessThanOrEqual(0.5);
    expect(geometry.unitLeft).toBeGreaterThanOrEqual(geometry.labelRight - 0.5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await page.getByRole('button', { name: '保存标准曲线', exact: true }).click();
    const saved = await page.evaluate(() => window.calibrationContract.saved());
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ name: 'unit alignment save', concentrationUnit: 'mg-NO₂⁻/L' });
  });

  for (const width of [320, 375, 430]) for (const theme of ['light', 'dark']) for (const scale of [1, 1.25]) {
    it(`frozen matrix ${width} ${theme} ${scale}`, async () => {
      await page.setViewportSize({ width, height: 812 });
      await page.addInitScript(({ theme, scale }) => { document.addEventListener('DOMContentLoaded', () => { document.documentElement.dataset.theme = theme; document.documentElement.style.zoom = String(scale); }, { once: true }); }, { theme, scale });
      const measurements: Record<string, unknown> = {};
      for (const screen of ['manager', 'detail', 'manual', 'fitted']) {
        await load(screen, '&long&missing&edit');
        await page.evaluate(() => document.fonts.ready);
        await footer();
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        measurements[screen] = await page.locator('main').evaluate(main => {
          const selectors = ['h1','h2','.form-row','.form-label','.form-control input','.calibration-readonly-row > strong','.calibration-summary-heading > strong','.calibration-summary-equation','.calibration-summary-quality','.curve-point-inputs input','.curve-point-index','.curve-result-card strong','.calibration-rules-note'];
          return selectors.flatMap(selector => [...main.querySelectorAll(selector)].map((el, index) => { const r=el.getBoundingClientRect(), s=getComputedStyle(el); return { selector, index, x:r.x, y:r.y, width:r.width, height:r.height, fontSize:s.fontSize, lineHeight:s.lineHeight, color:s.color, border:s.borderTopWidth, margin:s.margin, padding:s.padding }; }));
        });
        if (screen === 'manager') {
          await page.getByRole('button', { name: /^管理氨标曲/ }).click();
          const quality=page.locator('.calibration-summary-quality').first();
          const tops=await quality.locator(':scope > span').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().top));
          expect(tops[0]).toBe(tops[1]);
          expect(await quality.textContent()).toContain('—');
        }
        await captureBrowserEvidence(evidence, `${width}-${theme}-${scale}-${screen}.png`, () => page.screenshot({ fullPage: true, animations: 'disabled' }));
      }
      writeBrowserEvidence(evidence, `${width}-${theme}-${scale}.json`, JSON.stringify(measurements, null, 2)+'\n');
    });
  }
});

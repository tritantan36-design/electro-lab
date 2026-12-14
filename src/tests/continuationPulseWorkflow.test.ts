import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Browser, Page } from 'playwright';
import type { ViteDevServer } from 'vite';
import { createBrowserFixture, closeBrowserFixture } from '../../scripts/test-browser.mjs';
import { createBrowserEvidenceRun, captureBrowserEvidence, finishBrowserEvidenceRun, verifyBrowserEvidenceRun } from '../../scripts/browser-evidence.mjs';
let browser: Browser, server: ViteDevServer, url: string, failed = false;
let evidence: ReturnType<typeof createBrowserEvidenceRun>;
const capture = (p: Page, n: string) => captureBrowserEvidence(evidence, n, () => p.screenshot({ fullPage: true }));
const snapshot = (p: Page) => p.evaluate(() => window.pulseFixture.snapshot());
async function configure(page: Page) {
  await page.getByRole('button', { name: '测试备注', exact: true }).click();
  const s = page.getByRole('dialog', { name: '测试备注', exact: true });
  await s.getByRole('switch', { name: '脉冲电解', exact: true }).check();
  for (const [name, v] of [['还原阶段时间（s）', '75'], ['氧化电位（V）', '0'], ['恢复/氧化阶段时间（s）', '10']])
    await s.getByRole('textbox', { name, exact: true }).fill(v);
  await s.getByRole('textbox', { name: '测试备注', exact: true }).fill('-1.5 V 75 s / 0 V 10 s；观察原文\n保留');
  await s.getByRole('button', { name: '保存备注' }).click();
  await s.waitFor({ state: 'hidden' });
}
describe('real continuation and pulse QC UI', () => {
  beforeAll(async () => { evidence = createBrowserEvidenceRun('continuation-pulse-qc'); ({ browser, server } = await createBrowserFixture({ cacheDir: 'node_modules/.vite-continuation-qc' })); url = server.resolvedUrls!.local[0] + 'src/tests/fixtures/pulse.html'; }, 30000);
  afterAll(async () => { await closeBrowserFixture(browser, server); const r = finishBrowserEvidenceRun(evidence, failed ? 'FAILED' : 'COMPLETED'); expect(verifyBrowserEvidenceRun(evidence.directory).manifestSha256).toBe(r.manifestSha256); console.info('Continuation evidence: ' + evidence.directory); });
  it.each(['恒时间测试', '恒库伦测试'])('continues %s only after success and explicit choice, cancels safely and restores valid drafts', async (mode) => {
    const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
    try {
      await page.goto(url);
      await page.locator('.calculate-page').waitFor();
      await page.getByRole('spinbutton', { name: /总电荷量/ }).fill('122.16');
      await configure(page);
      await page.evaluate(() => window.pulseFixture.failSave(true));
      await page.getByRole('button', { name: '保存实验记录' }).click();
      await page.getByText('实验记录保存失败，当前输入已保留，请重试', { exact: true }).last().waitFor();
      expect(await page.getByRole('spinbutton', { name: /测试电压/ }).inputValue()).toBe('-1.5');
      expect((await snapshot(page)).records).toHaveLength(0);
      await page.evaluate(() => window.pulseFixture.failSave(false));
      await page.getByRole('button', { name: '保存实验记录' }).click();
      let savedSheet = page.getByRole('dialog', { name: '实验已保存' });
      await savedSheet.waitFor();
      const saved = (await snapshot(page)).records[0];
      await page.evaluate(() => window.pulseFixture.back());
      await savedSheet.waitFor({ state: 'hidden' });
      expect(await page.getByRole('spinbutton', { name: /总电荷量/ }).inputValue()).toBe('122.16');
      expect(await page.getByRole('spinbutton', { name: /测试电压/ }).inputValue()).toBe('-1.5');
      // Save an independent record again, then use its own successful snapshot for continuation.
      await page.getByRole('button', { name: '保存实验记录' }).click();
      savedSheet = page.getByRole('dialog', { name: '实验已保存' });
      await savedSheet.waitFor();
      await savedSheet.getByRole('button', { name: new RegExp(mode) }).click();
      await savedSheet.waitFor({ state: 'hidden' });
      expect(await page.getByRole('spinbutton', { name: /测试电压/ }).inputValue()).toBe('');
      expect(await page.getByRole('spinbutton', { name: /测试时间/ }).inputValue()).toBe(mode === '恒时间测试' ? '3600' : '');
      expect(await page.getByRole('spinbutton', { name: /总电荷量/ }).inputValue()).toBe(mode === '恒库伦测试' ? '122.16' : '');
      const trigger = page.locator('.test-note-trigger');
      expect(await trigger.textContent()).toContain('— V · 75 s');
      expect(await trigger.textContent()).toContain('0 V · 10 s');
      expect(await trigger.textContent()).not.toContain('-1.5');
      expect(await trigger.textContent()).toContain('观察原文');
      await page.locator('.toast').waitFor({ state: 'hidden' });
      await capture(page, mode === '恒时间测试' ? 'time-pending.png' : 'charge-pending.png');
      await page.getByRole('button', { name: '保存实验记录' }).click();
      await page.getByText('请补全脉冲还原电位', { exact: true }).last().waitFor();
      expect((await snapshot(page)).records).toHaveLength(2);
      await trigger.click();
      const editor = page.getByRole('dialog', { name: '测试备注', exact: true });
      expect(await editor.getByRole('switch', { name: '脉冲电解' }).isChecked()).toBe(true);
      expect(await editor.getByRole('textbox', { name: '还原电位（V）', exact: true }).inputValue()).toBe('');
      await editor.getByRole('button', { name: '取消', exact: true }).click();
      await page.getByRole('spinbutton', { name: /测试电压/ }).fill('-1.45');
      await expect.poll(async () => (await snapshot(page)).drafts[0]?.pulseConfig?.reductionPotentialV).toBe(-1.45);
      await page.reload();
      await page.locator('.calculate-page').waitFor();
      expect(await page.locator('.test-note-trigger').textContent()).toContain('-1.45 V · 75 s');
      await page.getByRole('spinbutton', { name: /测试电压/ }).fill('');
      await expect.poll(async () => (await snapshot(page)).drafts[0]?.pulseConfig).toBeUndefined();
      await page.reload();
      await page.locator('.calculate-page').waitFor();
      expect(await page.getByRole('spinbutton', { name: /测试电压/ }).inputValue()).toBe('');
      expect(await page.locator('.pulse-note-badge').count()).toBe(0);
      expect((await snapshot(page)).records.find(r => r.id === saved.id)).toEqual(saved);
      expect((await snapshot(page)).revisions).toHaveLength(2);
    }
    catch (e) {
      failed = true;
      throw e;
    }
    finally {
      await page.close();
    }
  }, 60000);
  it('uses themed valid-input colors and retains readable pending pulse layout at all supported widths', async () => {
    for (const width of [320, 375, 430])
      for (const theme of ['light', 'dark']) {
        const page = await browser.newPage({ viewport: { width, height: 812 } });
        try {
          await page.goto(url);
          await page.locator('.calculate-page').waitFor();
          await configure(page);
          await page.evaluate(t => document.documentElement.dataset.theme = t, theme);
          const styles = await page.locator('.test-note-trigger').evaluate(el => ({ color: getComputedStyle(el).color, text: getComputedStyle(document.documentElement).getPropertyValue('--text').trim(), placeholder: el.getAttribute('data-placeholder'), weight: getComputedStyle(el).fontWeight, spanColor: getComputedStyle(el.querySelector('.pulse-free-note')!).color }));
          expect(styles.placeholder).toBe('false');
          expect(styles.spanColor).toBe(styles.color);
          expect(styles.color).toBe(await page.getByRole('spinbutton', { name: /测试电压/ }).evaluate(el => getComputedStyle(el).color));
          await page.getByRole('combobox', { name: /催化剂名称/ }).fill('非空烧 MC 1-3 BiCe-CNT'.repeat(5));
          expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
          await capture(page, `after-${theme}-${width}.png`);
          await page.getByRole('spinbutton', { name: /测试电压/ }).fill('');
          expect(await page.locator('.test-note-trigger').textContent()).toContain('— V · 75 s');
          expect(await page.locator('.test-note-trigger').textContent()).not.toContain('-1.5');
          await capture(page, `pending-${theme}-${width}.png`);
        }
        catch (e) {
          failed = true;
          throw e;
        }
        finally {
          await page.close();
        }
      }
  }, 60000);
  it('shows live pulse-specific status in the records list, detail and needs-review filter', async () => {
    const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
    try {
      await page.goto(url);
      await page.locator('.calculate-page').waitFor();
      await page.evaluate(() => window.pulseFixture.seedQcRecords());
      await page.reload();
      await page.locator('.calculate-page').waitFor();
      await page.getByRole('button', { name: '记录', exact: true }).click();
      await page.locator('.record-card').first().waitFor();
      expect(await page.locator('.record-card').count()).toBe(4);
      expect(await page.locator('.record-card').filter({ hasText: '需检查' }).count()).toBe(0);
      await page.evaluate(() => window.pulseFixture.seedQcRecords(true));
      await page.reload();
      await page.locator('.calculate-page').waitFor();
      await page.getByRole('button', { name: '记录', exact: true }).click();
      await page.locator('.record-card').first().waitFor();
      expect(await page.locator('.record-card').filter({ hasText: '需检查' }).count()).toBe(2);
      await capture(page, 'qc-record-list-375.png');
      await page.locator('.record-card').filter({ hasText: '需检查' }).first().click();
      expect(await page.locator('.warning').allTextContents()).toContain('同条件电解平行 FE 偏差 55.14 pp（阈值 10 pp，n=2）');
      await capture(page, 'qc-detail-375.png');
    }
    catch (e) {
      failed = true;
      throw e;
    }
    finally {
      await page.close();
    }
  }, 60000);
});

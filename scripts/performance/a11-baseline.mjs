import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import { createRequire } from 'node:module';
import { homedir, cpus, totalmem, release } from 'node:os';
import { resolve } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { sourceDigest } from '../release-metadata.mjs';
import { a11ProfilePlugin } from './a11-profile.mjs';
const require = createRequire(import.meta.url);
let pw, pwModule = 'playwright'; try { pw = require(pwModule); } catch { pwModule = resolve(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'); pw = require(pwModule); }
const counted = process.argv.includes('--counts');
const coldOnly = process.argv.includes('--cold');
const stamp = new Date().toISOString().replace(/[^0-9]/g, '');
const output = `outputs/performance/a11-${stamp}-${sourceDigest().slice(0, 12)}${counted ? '-counts' : coldOnly ? '-cold' : ''}`;
mkdirSync(output, { recursive: true });
const server = await createServer({ configFile: false, root: process.cwd(), cacheDir: 'node_modules/.vite-a11', plugins: [react(), ...(counted ? [a11ProfilePlugin()] : [])], resolve: { alias: { '@': process.cwd() } }, server: { host: '127.0.0.1', port: 0, watch: { ignored: ['**/outputs/**', '**/android/**', '**/dist*/**'] } } });
await server.listen();
const browser = await pw.chromium.launch({ headless: true });
const evidence = { startedAt: new Date().toISOString(), sourceSha256: sourceDigest(), head: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), mode: 'Vite development / real app / real IndexedDB / headless / no StrictMode', counted, coldOnly, warmup: 3, measuredRuns: counted ? 1 : 10, environment: { os: `${process.platform} ${release()}`, cpu: cpus()[0]?.model, logicalCpus: cpus().length, ramBytes: totalmem(), node: process.version, npm: execFileSync('npm.cmd', ['--version'], { encoding: 'utf8', shell: true }).trim(), chromium: browser.version(), playwright: require(`${pwModule}/package.json`).version }, scenarios: [] };
const stats = values => { const a = [...values].sort((a,b) => a-b); return { samples: values, minMs: a[0], maxMs: a.at(-1), medianMs: (a[Math.floor((a.length-1)/2)] + a[Math.ceil((a.length-1)/2)])/2, p95Ms: a[Math.ceil(a.length*.95)-1] }; };
try {
  for (const n of [100,500,1000]) for (const heavy of [false,true]) for (const points of (n === 1000 && heavy ? [5,50,200] : [5])) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => { window.__a11Counts = {}; window.__a11Long = []; if (PerformanceObserver.supportedEntryTypes.includes('longtask')) new PerformanceObserver(list => window.__a11Long.push(...list.getEntries().map(e => ({ start: e.startTime, duration: e.duration })))).observe({ type: 'longtask', buffered: true }); });
    await page.goto(`${server.resolvedUrls.local[0]}src/tests/performance/a11.html?n=${n}&heavy=${heavy ? 1 : 0}&points=${points}`);
    await page.locator('.calculate-page').waitFor();
    const dataset = { n, heavy, points, versions: await page.evaluate(() => window.a11.versions), validation: await page.evaluate(() => window.a11.validation) };
    const original = await page.evaluate(async () => JSON.stringify(await window.a11.snapshot()));
    const settle = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    const button = name => page.getByRole('button', { name, exact: true });
    if (coldOnly) {
      const samples = [];
      for (let i=0;i<13;i++) {
        if(i) { await page.reload(); await page.locator('.calculate-page').waitFor(); }
        await settle(); await page.evaluate(()=>{window.__a11Start=performance.now();});
        await button('设置').click(); await page.getByRole('heading',{name:'设置',exact:true}).waitFor(); await settle();
        if(i>=3) samples.push(await page.evaluate(()=>performance.now()-window.__a11Start));
      }
      evidence.scenarios.push({name:'cold-ish-settings-10-reloaded-documents',dataset,...stats(samples)});
      if(errors.length) throw new Error(JSON.stringify(errors));
      await page.close(); continue;
    }
    const back = async () => { await button('返回').first().click(); await settle(); };
    const group = async i => { await page.locator('.calibration-group-link').nth(i).click(); await page.locator('[data-curve-group]').waitFor(); if(await page.locator('.calibration-summary-card').count() !== dataset.versions[i]) throw new Error('Group count mismatch'); };
    const measure = async (name, setup, action, visible, cleanup) => {
      const samples = [], diagnostic = [];
      for (let i = 0; i < (counted ? 1 : 13); i++) {
        await setup(); await settle();
        await page.evaluate(() => { window.__a11Counts = {}; window.__a11Start = performance.now(); });
        await action(); await visible(); await settle();
        const sample = await page.evaluate(() => ({ ms: performance.now() - window.__a11Start, counts: window.__a11Counts, nodes: document.querySelectorAll('*').length, longTasks: window.__a11Long.filter(e => e.start >= window.__a11Start), heap: performance.memory?.usedJSHeapSize ?? null }));
        if (counted || i >= 3) { samples.push(sample.ms); diagnostic.push(sample); }
        await cleanup();
      }
      evidence.scenarios.push({ name, dataset, ...stats(samples), diagnostic });
      console.log(JSON.stringify({ name, ...dataset, ...stats(samples), samples: undefined }));
    };
    // First navigation is retained separately; it is module-warm, not a cold app launch.
    await page.evaluate(() => { window.__a11Start = performance.now(); });
    await button('设置').click(); await page.getByRole('heading', { name: '设置', exact: true }).waitFor(); await settle();
    evidence.scenarios.push({ name: 'cold-ish-first-settings', dataset, ...stats([await page.evaluate(() => performance.now()-window.__a11Start)]) });
    await button('计算').click(); await page.locator('.calculate-page').waitFor();
    await measure('settings-open', async()=>{}, ()=>button('设置').click(), ()=>page.getByRole('heading',{name:'设置',exact:true}).waitFor(), async()=>{ await button('计算').click(); await page.locator('.calculate-page').waitFor(); });
    await button('设置').click();
    await measure('manager-open', async()=>{}, ()=>page.getByRole('button').filter({hasText:'标准曲线'}).click(), ()=>page.locator('.calibration-group-link').first().waitFor(), back);
    await page.getByRole('button').filter({hasText:'标准曲线'}).click();
    for (let index=0; index<4; index++) await measure(`group-${index}`, async()=>{}, ()=>group(index), ()=>page.locator('.calibration-summary-card').first().waitFor(), back);
    await group(0);
    await measure('detail-current', async()=>{}, ()=>page.locator('.calibration-summary-card').first().click(), ()=>page.locator('.calibration-detail-page').waitFor(), back);
    await measure('manual-editor', async()=>{ await page.locator('.calibration-summary-card').first().click(); }, ()=>button('基于此修改').click(), ()=>page.locator('.form-row').filter({hasText:'斜率 k'}).waitFor(), async()=>{await back();await back();});
    await measure('fitted-editor', async()=>{ await page.locator('.calibration-summary-card').nth(1).click(); }, ()=>button('基于此创建新版本').click(), async()=>{await page.locator('.curve-point-row').first().waitFor();if(await page.locator('.curve-point-row').count()!==points)throw new Error('Point count mismatch');await page.locator('.recharts-surface').first().waitFor();}, async()=>{await back();await back();});
    await page.locator('.calibration-summary-card').nth(1).click(); await button('基于此创建新版本').click();
    let edit = 0;
    await measure('fitted-update', async()=>{}, ()=>page.locator('.curve-point-row input').nth(1).fill(String(0.0481+(++edit)*0.000001)), ()=>page.locator('.recharts-surface').first().waitFor(), async()=>{});
    await button('返回').first().click(); await button('放弃修改').click(); await back();
    const nav=[];
    for(let i=0;i<20;i++){await page.evaluate(()=>{window.__a11Start=performance.now();});await page.locator('.calibration-summary-card').first().click();await page.locator('.calibration-detail-page').waitFor();await settle();nav.push(await page.evaluate(()=>({ms:performance.now()-window.__a11Start,heap:performance.memory?.usedJSHeapSize??null})));await back();}
    evidence.scenarios.push({name:'repeated-detail-20',dataset,...stats(nav.map(v=>v.ms)),diagnostic:nav});
    const micro=await page.evaluate(()=>window.a11.micro());
    for(const [name,samples] of Object.entries(micro)) evidence.scenarios.push({name:`micro-${name}`,dataset,...stats(samples)});
    if(errors.length) throw new Error(JSON.stringify(errors));
    if(await page.evaluate(async () => JSON.stringify(await window.a11.snapshot())) !== original) throw new Error('Benchmark navigation/unsaved edits changed persisted curves');
    await page.close();
  }
  evidence.status='COMPLETE';
} catch(e) { evidence.status='FAILED';evidence.error=String(e);process.exitCode=1; }
finally { evidence.finishedAt=new Date().toISOString();writeFileSync(`${output}/baseline.json`,JSON.stringify(evidence,null,2),{flag:'wx'});console.log(`${output}/baseline.json`);await browser.close();await server.close(); }

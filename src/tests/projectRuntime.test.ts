import { afterEach, describe, expect, it } from 'vitest';
import { readFileSync, writeFileSync, mkdirSync, renameSync, symlinkSync, existsSync } from 'node:fs';
import { join, resolve, relative, dirname } from 'node:path';
import { createProjectScratch, removeProjectScratch, projectDirectory, projectEnvironment } from '../../scripts/project-workspace.mjs';
import { projectCommand } from '../../scripts/run-project-command.mjs';
import { loadProjectPlaywright, closeBrowserFixture } from '../../scripts/test-browser.mjs';

const roots: string[] = [];
const environment = { ...process.env };
afterEach(() => {
  for (const path of roots.splice(0).reverse()) removeProjectScratch(path);
  for (const key of Object.keys(process.env)) if (!(key in environment)) delete process.env[key];
  Object.assign(process.env, environment);
});
function fixture() { const path = createProjectScratch('runtime-contract'); roots.push(path); return path; }
function browserFixture(executableOverride?: string) {
  const root = fixture(), moduleDir = join(root, 'node_modules/playwright');
  mkdirSync(moduleDir, { recursive: true });
  const executable = join(projectDirectory(root, '.release-work/browsers/chromium-fixture'), 'chrome.exe');
  writeFileSync(executable, 'Not an executable; metadata fixture only');
  writeFileSync(join(root, 'package.json'), JSON.stringify({ devDependencies: { playwright: '1.62.1' } }));
  writeFileSync(join(root, 'package-lock.json'), JSON.stringify({ packages: { '': { devDependencies: { playwright: '1.62.1' } }, 'node_modules/playwright': { version: '1.62.1' } } }));
  writeFileSync(join(moduleDir, 'package.json'), JSON.stringify({ version: '1.62.1', main: 'index.cjs' }));
  writeFileSync(join(moduleDir, 'index.cjs'), `module.exports={chromium:{executablePath:()=>${JSON.stringify(executableOverride ?? executable)}}};`);
  return { root, module: moduleDir, executable };
}

describe('project-owned test/runtime bootstrap', () => {
  it('creates only root-local scratch and caches even when inherited temp/browser paths point elsewhere', () => {
    const root = fixture(), base = { ...process.env, TEMP: 'external-temp', TMP: 'external-tmp', PLAYWRIGHT_BROWSERS_PATH: 'external-browser' };
    const env = projectEnvironment(root, base);
    for (const key of ['TEMP', 'TMP', 'TMPDIR', 'npm_config_cache', 'PLAYWRIGHT_BROWSERS_PATH', 'GRADLE_USER_HOME', 'ANDROID_USER_HOME'] as const) {
      expect(relative(root, env[key])).not.toMatch(/^\.\./);
      expect(existsSync(env[key])).toBe(true);
    }
    expect(base.TEMP).toBe('external-temp');
    const nested = createProjectScratch('nested', root); expect(nested.startsWith(root)).toBe(true); removeProjectScratch(nested);
  });
  it('rejects escape, reparse paths, broad cleanup and replaced owned directory', () => {
    const root = fixture();
    expect(() => projectDirectory(root, '../escape')).toThrow('outside');
    expect(() => removeProjectScratch(process.cwd())).toThrow('not owned');
    const target = projectDirectory(root, 'target');
    symlinkSync(target, join(root, 'linked'), process.platform === 'win32' ? 'junction' : 'dir');
    expect(() => projectDirectory(root, 'linked/child')).toThrow('Unsafe');
    const child = createProjectScratch('replace', root);
    renameSync(child, child + '-original'); mkdirSync(child);
    expect(() => removeProjectScratch(child)).toThrow('replaced');
    // The outer fixture remains owned; its exact subtree is cleaned after test.
  });
  it('keeps native/browser commands explicit, forwards test args and does not invent machine paths', () => {
    const root = fixture(), plan = projectCommand(root, 'test', ['src/tests/example.test.ts', '--maxWorkers=2']);
    expect(plan.args.slice(1)).toEqual(['run', 'src/tests/example.test.ts', '--maxWorkers=2']);
    expect(plan.cwd).toBe(root);
    expect(projectCommand(root, 'build', []).args[0]).toBe(join(root, 'node_modules/vinext/dist/cli.js'));
    expect(projectCommand(root, 'start', ['--port', '4173']).args).toEqual([join(root, 'node_modules/vite/bin/vite.js'), 'preview', '--port', '4173']);
    expect(projectCommand(root, 'android:assemble-debug', []).cwd).toBe(join(root, 'android'));
    expect(() => projectCommand(root, 'unknown', [])).toThrow('Unknown');
  });
  it('loads only the locked project module and project browser, ignoring any personal runtime override', () => {
    const f = browserFixture(); process.env.ELECTRO_LAB_PLAYWRIGHT_MODULE = 'not-a-project-module';
    expect(loadProjectPlaywright(f.root).chromium.executablePath()).toBe(f.executable);
    expect(process.env.PLAYWRIGHT_BROWSERS_PATH).toBe(join(f.root, '.release-work/browsers'));
  });
  it.each(['missing-module', 'package', 'lock', 'missing-browser', 'outside-browser', 'linked-browser'])('fails early rather than falling back or skipping: %s', (damage) => {
    const outside = fixture(); writeFileSync(join(outside, 'chrome.exe'), 'fixture');
    const f = browserFixture(damage === 'outside-browser' ? join(outside, 'chrome.exe') : undefined);
    if (damage === 'missing-module') renameSync(f.module, f.module + '-absent');
    if (damage === 'package') writeFileSync(join(f.module, 'package.json'), JSON.stringify({ version: '0.0.1', main: 'index.cjs' }));
    if (damage === 'lock') writeFileSync(join(f.root, 'package-lock.json'), '{}');
    if (damage === 'missing-browser') renameSync(f.executable, f.executable + '-absent');
    if (damage === 'linked-browser') {
      const directory = dirname(f.executable); renameSync(directory, directory + '-actual');
      symlinkSync(directory + '-actual', directory, process.platform === 'win32' ? 'junction' : 'dir');
    }
    expect(() => loadProjectPlaywright(f.root)).toThrow(damage.includes('browser') ? 'Chromium unavailable' : 'Playwright unavailable');
  });
  it('always closes the fixture server even when browser cleanup fails', async () => {
    let closed = false;
    await expect(closeBrowserFixture({ close: async () => { throw Error('browser close failure'); } } as never,
      { close: async () => { closed = true; } } as never)).rejects.toThrow('browser close failure');
    expect(closed).toBe(true);
  });
  it('all five live browser suites import the common bootstrap without external runtime fallback', () => {
    for (const name of ['phase7dInteraction', 'phase7eWorkflow', 'auditRemediationPhase1Browser', 'calculateManagementWorkflow', 'reactionTemplateManagement']) {
      const source = readFileSync(resolve('src/tests', name + '.test.ts'), 'utf8');
      expect(source).toContain('createBrowserFixture');
      expect(source).not.toContain('codex-primary-runtime');
      expect(source).not.toContain('function playwright()');
    }
  });
});

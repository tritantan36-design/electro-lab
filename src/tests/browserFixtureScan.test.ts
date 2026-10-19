import { describe, expect, it } from 'vitest';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createServer, createLogger } from 'vite';
import postcss from 'postcss';
import { createProjectScratch, removeProjectScratch } from '../../scripts/project-workspace.mjs';
import { browserFixtureOptimization, browserFixtureCss } from '../../scripts/test-browser.mjs';

describe('Fixture dependency discovery is independent of retained project history', () => {
  it('generates genuine UI utilities but never scans unrelated history/docs for CSS candidates', async () => {
    const root = createProjectScratch('fixture-css');
    const put = (name: string, text: string) => { mkdirSync(dirname(join(root, name)), { recursive: true }); writeFileSync(join(root, name), text); };
    put('src/Ui.tsx', '<div className="text-red-500" />');
    put('outputs/history/old.html', '<div class="text-blue-500"></div>');
    put('docs/report.md', '<div class="text-purple-500"></div>');
    put('app/globals.css', '@import "tailwindcss";');
    try {
      const options = await browserFixtureCss(root);
      const result = await postcss(options.postcss.plugins).process(readFileSync(join(root, 'app/globals.css'), 'utf8'), { from: join(root, 'app/globals.css') });
      expect(result.css).toContain('.text-red-500');
      expect(result.css).not.toContain('.text-blue-500'); expect(result.css).not.toContain('.text-purple-500');
    } finally { removeProjectScratch(root); }
  });
  it('scans the genuine fixture dependency but not invalid HTML in historical/generated roots', async () => {
    const root = createProjectScratch('fixture-scan'), errors: string[] = [];
    const put = (name: string, text: string) => { mkdirSync(dirname(join(root, name)), { recursive: true }); writeFileSync(join(root, name), text); };
    put('src/tests/fixtures/real.html', '<script type="module" src="./entry.js"></script>');
    put('src/tests/fixtures/entry.js', 'import value from "fixture-dep"; window.fixture = value;');
    put('node_modules/fixture-dep/package.json', JSON.stringify({ name: 'fixture-dep', version: '1.0.0', main: 'index.js' }));
    put('node_modules/fixture-dep/index.js', 'module.exports = { genuine: true };');
    for (const directory of ['outputs/history', 'android/app/build/assets', 'dist-mobile', 'examples/old', '.release-work/old-checkout']) {
      put(directory + '/bad.html', '<script type="module">import "unrelated-history-must-not-be-resolved"</script>');
    }
    const logger = createLogger('silent'); logger.error = message => { errors.push(message); };
    const server = await createServer({ root, configFile: false, cacheDir: join(root, '.vite'), customLogger: logger, optimizeDeps: browserFixtureOptimization(), server: { host: '127.0.0.1', port: 0, watch: null } });
    try {
      await server.listen(); const optimizer = server.environments.client.depsOptimizer;
      expect(optimizer).toBeDefined(); await optimizer?.scanProcessing;
      const deps = { ...optimizer?.metadata.optimized, ...optimizer?.metadata.discovered };
      expect(Object.keys(deps)).toContain('fixture-dep'); expect(errors).toEqual([]);
      expect(readFileSync(join(root, 'outputs/history/bad.html'), 'utf8')).toContain('unrelated-history');
    } finally { await server.close(); removeProjectScratch(root); }
  });
});

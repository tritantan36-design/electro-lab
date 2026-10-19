import { describe, expect, it } from 'vitest';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createServer, createLogger } from 'vite';
import { createProjectScratch, removeProjectScratch } from '../../scripts/project-workspace.mjs';
import { browserFixtureOptimization } from '../../scripts/test-browser.mjs';

describe('Fixture dependency discovery is independent of retained project history', () => {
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

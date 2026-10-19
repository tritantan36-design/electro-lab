import { createRequire } from 'node:module';
import { readFileSync, existsSync, realpathSync } from 'node:fs';
import { join, relative, resolve, isAbsolute } from 'node:path';
import { pathToFileURL } from 'node:url';
import { projectEnvironment } from './project-workspace.mjs';

export function browserFixtureWatch(root = process.cwd()) {
  return { ignored: ['.release-work', '.npm-cache', 'outputs', 'android', 'dist', 'dist-mobile']
    .map(p => `${resolve(root, p).replaceAll('\\', '/')}/**`) };
}
export function browserFixtureOptimization() {
  // Vite's default **/*.html dependency scan is independent of watcher ignores.
  // Never crawl generated Android/Web builds, reports or historical checkouts.
  return { entries: ['src/tests/fixtures/*.html'] };
}
export async function browserFixtureCss(root = process.cwd()) {
  const { default: tailwind } = await import('@tailwindcss/postcss');
  // Match the existing PostCSS plugin/options, but discover candidates only in
  // actual fixture/UI source. Its independent native scan ignores Vite's watch
  // and optimizeDeps boundaries and must never consume reports/build archives.
  return { postcss: { plugins: [tailwind({ base: join(root, 'src') })] } };
}

/** @returns {typeof import('playwright')} */
export function loadProjectPlaywright(root = process.cwd()) {
  root = resolve(root);
  const env = projectEnvironment(root);
  // Set before require: Playwright snapshots the browser registry at module load.
  for (const key of ['TEMP', 'TMP', 'TMPDIR', 'PLAYWRIGHT_BROWSERS_PATH', 'PLAYWRIGHT_SKIP_BROWSER_GC']) process.env[key] = env[key];
  const require = createRequire(join(root, 'package.json'));
  const expected = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).devDependencies?.playwright;
  let library;
  try {
    const moduleFile = require.resolve('playwright');
    const moduleRoot = realpathSync(join(root, 'node_modules/playwright'));
    const part = relative(moduleRoot, realpathSync(moduleFile));
    if (moduleRoot !== join(root, 'node_modules/playwright') || part.startsWith('..') || isAbsolute(part)) throw Error('Non-project browser module');
    const installed = JSON.parse(readFileSync(join(moduleRoot, 'package.json'), 'utf8')).version;
    if (!/^\d+\.\d+\.\d+$/.test(expected ?? '') || installed !== expected) throw Error('Browser package/lock installation mismatch');
    const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8'));
    if (lock.packages?.['node_modules/playwright']?.version !== expected || lock.packages?.['']?.devDependencies?.playwright !== expected) throw Error('Browser package/lock installation mismatch');
    library = require(moduleFile);
  } catch (error) { throw Error('Project Playwright unavailable or inconsistent; run npm ci. No external runtime fallback.', { cause: error }); }
  const executable = library.chromium.executablePath();
  const part = relative(env.PLAYWRIGHT_BROWSERS_PATH, executable);
  if (!part || part.startsWith('..') || isAbsolute(part) || !existsSync(executable) || realpathSync(executable) !== resolve(executable)) throw Error('Project Chromium unavailable; run npm run browser:install (CI: -- --with-deps).');
  return library;
}

/** @param {{cacheDir: string, diagnostics?: {server: (server: import('vite').ViteDevServer) => void}, plugins?: import('vite').Plugin[]}} options */
export async function createBrowserFixture(options) {
  const pw = loadProjectPlaywright();
  const { createServer } = await import('vite');
  const { default: react } = await import('@vitejs/plugin-react');
  const root = process.cwd();
  const server = await createServer({ configFile: false, root, cacheDir: options.cacheDir, plugins: [...(options.plugins ?? []), react()], optimizeDeps: browserFixtureOptimization(), css: await browserFixtureCss(root),
    resolve: { alias: { '@': root } }, server: { host: '127.0.0.1', port: 0, watch: browserFixtureWatch(root) } });
  try {
    options.diagnostics?.server(server);
    await server.listen();
    const browser = await pw.chromium.launch({ headless: true });
    return { server, browser };
  } catch (error) { await server.close(); throw error; }
}

/** @param {import('playwright').Browser | undefined} browser @param {import('vite').ViteDevServer | undefined} server */
export async function closeBrowserFixture(browser, server) {
  try { await browser?.close(); } finally { await server?.close(); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (process.argv.length !== 3 || process.argv[2] !== '--check') throw Error('Use --check');
  const pw = loadProjectPlaywright();
  const browser = await pw.chromium.launch({ headless: true });
  try { console.log(JSON.stringify({ ok: true, chromium: browser.version(), executable: pw.chromium.executablePath(), projectRuntimeOnly: true })); }
  finally { await browser.close(); }
}

import { projectEnvironment } from '../../../scripts/project-workspace.mjs';

// Also protects direct vitest invocations, not just npm's managed launcher.
const environment = projectEnvironment();
for (const key of ['TEMP', 'TMP', 'TMPDIR', 'npm_config_cache', 'PLAYWRIGHT_BROWSERS_PATH', 'PLAYWRIGHT_SKIP_BROWSER_GC'] as const) {
  process.env[key] = environment[key];
}

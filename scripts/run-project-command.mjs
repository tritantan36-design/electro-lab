import { spawnSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { projectEnvironment } from './project-workspace.mjs';

export function projectCommand(root, command, args, env = projectEnvironment(root)) {
  const commands = { test: ['vitest/vitest.mjs', 'run'], benchmark: ['vitest/vitest.mjs', 'run', '--config', 'vitest.benchmark.config.ts'],
    'browser:install': ['playwright/cli.js', 'install', 'chromium'], 'browser:check': [null],
    dev: ['vinext/dist/cli.js', 'dev'], start: ['vite/bin/vite.js', 'preview'], build: ['vinext/dist/cli.js', 'build'],
    'build:mobile': ['vite/bin/vite.js', 'build', '--config', 'vite.mobile.config.ts'],
    'android:sync': ['@capacitor/cli/bin/capacitor', 'sync', 'android'] };
  if (command === 'android:assemble-debug') return { command: process.platform === 'win32' ? 'cmd.exe' : 'sh',
    args: process.platform === 'win32' ? ['/d', '/s', '/c', 'gradlew.bat assembleDebug'] : ['gradlew', 'assembleDebug'], cwd: join(root, 'android'), env };
  const spec = commands[command];
  if (!spec) throw Error('Unknown project command');
  if (command === 'browser:check') return { command: process.execPath, args: [join(root, 'scripts/test-browser.mjs'), '--check'], cwd: root, env };
  return { command: process.execPath, args: [join(root, 'node_modules', spec[0]), ...spec.slice(1), ...args], cwd: root, env };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const root = process.cwd(), [name, ...args] = process.argv.slice(2), plan = projectCommand(root, name, args);
    const result = spawnSync(plan.command, plan.args, { cwd: plan.cwd, env: plan.env, stdio: 'inherit' });
    if (result.error) throw result.error;
    process.exitCode = result.status ?? 1;
  } catch (error) { console.error(String(error)); process.exitCode = 1; }
}

import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { projectEnvironment } from './project-workspace.mjs';
import { checkDrizzleToolchain } from './check-drizzle-toolchain.mjs';

// Installation capabilities are not permission to certify or publish a Release.
// No environment switch is consumed by postinstall: default/fresh npm ci stays full.
export function capabilityPlan(profile) {
  if (!['local', 'd1'].includes(profile)) throw Error('Unknown capability; expected local or d1');
  return { profile, rootInstall: true, d1Install: profile === 'd1', releaseCertified: false };
}

export function checkCapability(root, profile) {
  const plan = capabilityPlan(profile);
  const checked = checkDrizzleToolchain(root, { metadataOnly: !plan.d1Install });
  const hosting = JSON.parse(readFileSync(join(root, '.openai/hosting.json'), 'utf8'));
  return { ...plan, ...checked, d1BindingConfigured: hosting.d1 !== null, r2BindingConfigured: hosting.r2 !== null };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const [action, profile, ...extra] = process.argv.slice(2);
    const root = process.cwd(), plan = capabilityPlan(profile);
    if (extra.length || !['check', 'install'].includes(action)) throw Error('Expected check|install local|d1; no bypass arguments');
    if (action === 'install') {
      if (!plan.d1Install) throw Error('Local development uses the existing root installation; npm ci remains full. D1 retirement/install-policy changes require separate review.');
      const result = spawnSync(process.execPath, [join(dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js'), 'ci', '--prefix', 'tools/drizzle', '--include=dev', '--ignore-scripts'], { cwd: root, env: projectEnvironment(root), stdio: 'inherit' });
      if (result.status !== 0 || result.error) throw Error('D1 installation failed');
    }
    const result = checkCapability(root, profile);
    console.log(JSON.stringify(result, null, 2)); process.exitCode = result.ok ? 0 : 1;
  } catch (error) { console.error(String(error)); process.exitCode = 1; }
}

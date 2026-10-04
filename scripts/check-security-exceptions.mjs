import { spawnSync, execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync, rmSync, realpathSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { RELEASE_AUDIT_COMMANDS } from './check-drizzle-toolchain.mjs';
import { readGit, readVersions, sourceDigest } from './release-metadata.mjs';
import { ADVISORY, AUDIT_NAMES, approvedException, objectDigest, readJson, readSecurityPolicy, patchIdentity, evaluateSecurityException, digest, projectIdentity } from './security-exception-policy.mjs';

export function runSecurityAudits(root, evidence) {
  const results = {};
  RELEASE_AUDIT_COMMANDS.forEach((command, index) => {
    const result = spawnSync(command + ' --json', { cwd: root, shell: true, encoding: 'utf8', timeout: 60000, maxBuffer: 4 * 1024 * 1024 });
    if (evidence) {
      writeFileSync(join(evidence, AUDIT_NAMES[index] + '.audit.json'), result.stdout ?? '');
      writeFileSync(join(evidence, AUDIT_NAMES[index] + '.stderr.log'), result.stderr ?? '');
    }
    let audit;
    try { audit = JSON.parse(result.stdout); } catch { audit = null; }
    results[AUDIT_NAMES[index]] = { exitCode: result.status ?? 1, audit, error: result.error?.message ?? null };
  });
  return results;
}
function fetchPublicJson(url) {
  const code = `const r=await fetch(process.argv[1],{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('HTTP '+r.status);console.log(JSON.stringify(await r.json()));`;
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', code, url], { encoding: 'utf8', timeout: 25000, maxBuffer: 1024 * 1024 });
  if (result.status !== 0 || result.error) throw new Error('Live advisory/registry unavailable; exception cannot be verified');
  return JSON.parse(result.stdout);
}
export function runSecuritySuite(root, evidence) {
  const result = spawnSync(process.execPath, [join(root, 'node_modules/vitest/vitest.mjs'), 'run', 'src/tests/bracesSecurityPatch.test.ts'], {
    cwd: root, encoding: 'utf8', timeout: 90000, maxBuffer: 4 * 1024 * 1024, env: { ...process.env, FORCE_COLOR: '0' },
  });
  if (evidence) writeFileSync(join(evidence, 'security-suite.log'), (result.stdout ?? '') + '\n' + (result.stderr ?? ''));
  return { exitCode: result.status ?? 1, testsPassed: /Tests\s+32 passed\s+\(32\)/.test(result.stdout ?? '') ? 32 : 0,
    suiteSha256: digest(readFileSync(join(root, 'src/tests/bracesSecurityPatch.test.ts'))) };
}
export function runFreshSecurityValidation(root, policy, evidence) {
  const git = readGit(root), expectedSource = sourceDigest(root);
  if (!git.gitAvailable || git.gitDirty) throw new Error('Exception fresh verification requires clean known source');
  const parent = realpathSync(dirname(root));
  const base = mkdtempSync(join(parent, '.electro-security-fresh-'));
  const checkout = join(base, 'checkout');
  if (dirname(realpathSync(base)) !== parent || resolve(checkout) !== join(base, 'checkout')) throw new Error('Unsafe temporary checkout target');
  let added = false;
  try {
    execFileSync('git', ['worktree', 'add', '--detach', checkout, git.gitCommit], { cwd: root, encoding: 'utf8', stdio: 'pipe' });
    added = true;
    const install = spawnSync('npm ci --include=dev --fetch-timeout=30000 --fetch-retries=1 --no-fund', {
      cwd: checkout, shell: true, encoding: 'utf8', timeout: 180000, maxBuffer: 8 * 1024 * 1024,
    });
    writeFileSync(join(evidence, 'fresh-install.log'), (install.stdout ?? '') + '\n' + (install.stderr ?? ''));
    if (install.status !== 0 || install.error) throw new Error('Fresh npm ci failed; exception invalid');
    if (realpathSync(join(checkout, 'node_modules')) !== join(checkout, 'node_modules')) throw new Error('Fresh dependency installation is not independent');
    const identity = patchIdentity(checkout, policy), security = runSecuritySuite(checkout, evidence);
    const freshGit = readGit(checkout), freshSource = sourceDigest(checkout);
    if (security.exitCode !== 0 || security.testsPassed !== 32 || freshGit.gitDirty || freshGit.gitCommit !== git.gitCommit || freshSource !== expectedSource) throw new Error('Fresh integrity/security/source validation failed');
    const rawDirectory = join(checkout, '.release-work');
    for (const name of readdirSync(rawDirectory).filter(name => /^braces-security-.+\.json$/.test(name))) writeFileSync(join(evidence, 'fresh-' + name), readFileSync(join(rawDirectory, name)));
    const receipt = { ok: true, gitCommit: freshGit.gitCommit, sourceSha256: freshSource, installedPostimageSetSha256: identity.installedPostimageSetSha256,
      testsPassed: security.testsPassed, installExitCode: install.status, verifiedAt: new Date().toISOString() };
    writeFileSync(join(evidence, 'fresh-receipt.json'), JSON.stringify(receipt, null, 2));
    return receipt;
  } finally {
    if (added) {
      const cleanupGit = readGit(checkout);
      if (realpathSync(checkout) !== checkout || dirname(checkout) !== base || cleanupGit.gitCommit !== git.gitCommit || cleanupGit.gitDirty) throw new Error('Unexpected temporary checkout change; preserve it for review');
      execFileSync('git', ['worktree', 'remove', '--force', checkout], { cwd: root, encoding: 'utf8', stdio: 'pipe' });
    }
    if (realpathSync(base) !== base || dirname(base) !== parent) throw new Error('Unsafe cleanup target');
    rmSync(base, { recursive: true, force: true });
  }
}
export function checkSecurityExceptions(root = process.cwd(), auditReceipts) {
  mkdirSync(join(root, '.release-work'), { recursive: true });
  const evidence = mkdtempSync(join(root, '.release-work/security-exception-'));
  const audits = auditReceipts ?? runSecurityAudits(root, evidence);
  let result;
  try {
    const counts = audits.rootFull.audit?.metadata?.vulnerabilities;
    if (audits.rootFull.exitCode === 0 && counts?.total === 0) result = evaluateSecurityException({ audits });
    else {
      const policy = readSecurityPolicy(root), e = approvedException(policy);
      const patch = patchIdentity(root, policy);
      for (const [file, expected] of [['advisory', e.advisorySha256], ['dependency-graph', e.dependencyGraphSha256], ['audit-mapping', e.auditMappingSha256]]) {
        if (objectDigest(readJson(join(root, `vendor/security/braces/${file}-baseline.json`))) !== expected) throw new Error('Approved baseline changed');
      }
      const advisory = fetchPublicJson(`https://api.github.com/advisories/${ADVISORY}`);
      const latest = fetchPublicJson('https://registry.npmjs.org/braces/latest');
      writeFileSync(join(evidence, 'live-advisory.json'), JSON.stringify(advisory, null, 2));
      writeFileSync(join(evidence, 'registry-latest.json'), JSON.stringify(latest, null, 2));
      const security = runSecuritySuite(root, evidence);
      const git = readGit(root), sourceSha256 = sourceDigest(root);
      const fresh = runFreshSecurityValidation(root, policy, evidence);
      result = evaluateSecurityException({ policy, audits, patch, advisory, latestVersion: latest.version, security, fresh, git, sourceSha256, versions: readVersions(root), project: projectIdentity(root) });
      if (JSON.stringify(readGit(root)) !== JSON.stringify(git) || sourceDigest(root) !== sourceSha256) throw new Error('Source/Git drift during exception verification');
    }
  } catch (error) { result = { ok: false, governanceResult: 'FAIL CLOSED', errors: [error.message], securityException: { applied: false } }; }
  result.evidenceDirectory = evidence;
  writeFileSync(join(evidence, 'RESULT.json'), JSON.stringify(result, null, 2));
  return result;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (process.argv.length !== 2) throw new Error('No bypass/receipt/override CLI options accepted');
  const result = checkSecurityExceptions();
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = result.ok ? 0 : 1;
}

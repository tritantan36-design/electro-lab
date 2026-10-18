import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { readVersions, readGit, sourceDigest, findAapt } from './release-metadata.mjs';
import { validateReleaseTarget } from './check-release-target.mjs';
import { signingPolicy, validateSigningPolicy } from './release-signing-policy.mjs';
import { readSecurityPolicy, approvedException, patchIdentity } from './security-exception-policy.mjs';
import { loadVerifiedStableArchives } from './stable-artifact.mjs';
import { inspectReleaseSignature } from './release-rotation.mjs';
import { parseFrozenOptions, verifyFrozenArtifact } from './verify-frozen-artifact.mjs';

export const RELEASE_PROFILES = ['development', 'new-candidate', 'frozen-artifact', 'promotion-preparation'];
export function validateProfileIntent(profile, actual, expected, previous, git) {
  if (!RELEASE_PROFILES.includes(profile)) return ['Explicit supported task profile required'];
  if (profile !== 'new-candidate') return [];
  const errors = validateReleaseTarget(actual, expected, previous, true);
  if (!git.gitAvailable || git.gitDirty) errors.push('New candidate requires clean known source');
  return errors;
}

// Inventory/diagnostics only. No workspace helper (mkdir), package install,
// build, signing, deletion, authority/index publication or promotion mutation.
export function releaseDoctor(root, options) {
  const checks = [], errors = [];
  const check = (name, block, fn) => {
    try { const detail = fn(); checks.push({ name, ok: true, blocks: block, detail }); return detail; }
    catch (error) { checks.push({ name, ok: false, blocks: block, error: error.message }); if (block) errors.push(name + ': ' + error.message); return null; }
  };
  const profile = options.profile;
  if (!RELEASE_PROFILES.includes(profile)) return { ok: false, errors: ['Explicit supported task profile required'] };
  const candidate = profile === 'new-candidate', frozen = ['frozen-artifact', 'promotion-preparation'].includes(profile);
  const versions = readVersions(root), git = readGit(root), sourceSha256 = sourceDigest(root);
  const authority = check('authority-reference', candidate, () => JSON.parse(readFileSync(join(root, 'docs/LOCAL_STABLE_AUTHORITY.json'), 'utf8')));
  errors.push(...validateProfileIntent(profile, versions, options.expected, authority, git));
  const aapt = check('Android SDK/aapt', candidate || frozen, () => findAapt(root));
  check('JDK', candidate || frozen, () => {
    const result = spawnSync('java', ['-version'], { cwd: root, encoding: 'utf8', timeout: 15000 });
    if (result.status !== 0) throw Error(result.error?.message ?? result.stderr);
    return { javaHome: process.env.JAVA_HOME ?? null, version: result.stderr.trim() };
  });
  check('project-browser', candidate, () => {
    const file = join(root, 'node_modules/playwright/package.json');
    const installed = JSON.parse(readFileSync(file, 'utf8'));
    const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
    if (installed.version !== pkg.devDependencies.playwright || !existsSync(join(root, '.release-work/browsers'))) throw Error('Locked project browser unavailable; run browser:install and browser:check');
    return { version: installed.version, root: join(root, '.release-work/browsers'), launchVerified: false };
  });
  check('signing-reference', candidate || frozen, () => { const policy = signingPolicy(root); const invalid = validateSigningPolicy(policy); if (invalid.length) throw Error(invalid.join('; ')); return { mode: policy.activeSigningMode, certificateSha256: policy.approvedLegacyCertificateSha256, privateKeyReadiness: 'NOT CHECKED / SEPARATE SIGNING GATE' }; });
  check('current-security-identity', candidate, () => { const policy = readSecurityPolicy(root); approvedException(policy); return { patch: patchIdentity(root, policy), liveAudit: 'NOT RUN', freshInstall: 'NOT RUN' }; });
  check('trusted-Stable-archives', candidate, () => {
    const result = loadVerifiedStableArchives(root, aapt, inspectReleaseSignature);
    return [...result.archives.values()].map(item => ({ sha256: item.apk.sha256, directory: item.directory }));
  });
  let artifact = null;
  if (frozen) {
    if (!options.material) errors.push('Frozen/promotion preparation requires explicit hash-pinned material');
    else { artifact = verifyFrozenArtifact(root, options.material); if (!artifact.ok) errors.push(...artifact.errors.map(error => error.stage + ': ' + error.message)); }
  }
  return { ok: errors.length === 0, profile, versions, expected: options.expected ?? null, git, sourceSha256, checks, artifact, errors,
    authorizationGranted: false, releaseCertified: false, promotionReady: false, offlineRecovery: 'PENDING / NOT VERIFIED' };
}

export function parseDoctorOptions(args) {
  const options = {}, materialArgs = [];
  const names = { '--profile': 'profile', '--version': 'appVersion', '--version-code': 'versionCode' };
  for (let i = 0; i < args.length; i += 2) {
    const flag = args[i], value = args[i+1];
    if (!value || value.startsWith('--')) throw Error('Missing doctor option value');
    if (names[flag]) { if (Object.hasOwn(options, names[flag])) throw Error('Duplicate doctor option'); options[names[flag]] = value; }
    else materialArgs.push(flag, value);
  }
  return { profile: options.profile, expected: options.appVersion || options.versionCode ? { appVersion: options.appVersion, versionCode: Number(options.versionCode) } : undefined,
    material: materialArgs.length ? parseFrozenOptions(materialArgs) : undefined };
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try { const result = releaseDoctor(process.cwd(), parseDoctorOptions(process.argv.slice(2))); console.log(JSON.stringify(result, null, 2)); process.exitCode = result.ok ? 0 : 1; }
  catch (error) { console.error(String(error)); process.exitCode = 1; }
}

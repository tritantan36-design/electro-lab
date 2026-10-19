import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { objectDigest, readSecurityPolicy, approvedException, patchIdentity, validateStandingScope, projectIdentity, validateSecuritySnapshot } from './security-exception-policy.mjs';

export const PATCH_IDENTITY_KEYS = ['basePackage', 'baseIntegrity', 'patchSpecSha256', 'patchScriptSha256', 'installedPostimageSetSha256', 'securitySuiteSha256', 'advisorySha256', 'dependencyGraphSha256'];
// Current audits must cover every dependency of the frozen build, not a newer
// graph that happened to remove/replace vulnerable old packages. Extra dev-only
// verifier tools are allowed; production dependency changes require review.
export function validatePromotionCoverageFacts({ manifest, originalLocks, currentLocks, policy, patch, project }) {
  for (const [name, old] of Object.entries(originalLocks)) {
    const now = currentLocks[name];
    if (!old?.packages?.[''] || !now?.packages?.[''] || old.lockfileVersion !== now.lockfileVersion) throw Error('Frozen/current lock schema unavailable');
    const before = old.packages[''], after = now.packages[''];
    if (objectDigest(before.dependencies ?? {}) !== objectDigest(after.dependencies ?? {})) throw Error('Frozen production dependency coverage changed');
    for (const [key, value] of Object.entries(before.devDependencies ?? {})) if (after.devDependencies?.[key] !== value) throw Error('Frozen development dependency removed/replaced');
    for (const [path, entry] of Object.entries(old.packages)) if (path && (!Object.hasOwn(now.packages, path) || objectDigest(entry) !== objectDigest(now.packages[path]))) throw Error('Frozen lock entry removed/changed: ' + path);
    for (const [path, entry] of Object.entries(now.packages)) if (path && !Object.hasOwn(old.packages, path) && entry.dev !== true) throw Error('Extra production dependency not covered by frozen artifact');
  }
  const exception = manifest.securityException;
  if (exception?.applied === false) {
    const invalid = validateSecuritySnapshot(manifest, () => { throw Error('Clean frozen receipt must not borrow a current exception'); }, true);
    if (invalid.length) throw Error(invalid.join('; '));
  } else if (exception?.applied === true) {
    const approved = approvedException(policy); validateStandingScope(approved, manifest, project);
    if (!patch || PATCH_IDENTITY_KEYS.some(key => exception[key] !== patch[key])) throw Error('Frozen/current security identity differs; review required');
  } else throw Error('Frozen security evidence missing');
  return { covered: true, policyFileHashIsNotArtifactIdentity: true };
}
export function assertFrozenPromotionSecurity(root, manifest) {
  if (!/^[a-f0-9]{40,64}$/.test(manifest.gitCommit ?? '')) throw Error('Original frozen build commit required');
  const originalLocks = {}, currentLocks = {};
  for (const path of ['package-lock.json', 'tools/drizzle/package-lock.json']) {
    originalLocks[path] = JSON.parse(execFileSync('git', ['show', `${manifest.gitCommit}:${path}`], { cwd: root, maxBuffer: 8 * 1024 * 1024 }).toString());
    currentLocks[path] = JSON.parse(readFileSync(join(root, path), 'utf8'));
  }
  const policy = manifest.securityException?.applied ? readSecurityPolicy(root) : null;
  const patch = policy ? patchIdentity(root, policy) : null;
  return validatePromotionCoverageFacts({ manifest, originalLocks, currentLocks, policy, patch, project: policy ? projectIdentity(root) : null });
}

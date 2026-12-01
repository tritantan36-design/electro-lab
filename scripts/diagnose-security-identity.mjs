import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { approvedException, dependencyGraph, digest, objectDigest, patchIdentity, readJson, readSecurityPolicy } from './security-exception-policy.mjs';

// Offline diagnostics describe eligibility. Live audits alone certify safety.
export function diagnoseSecurityIdentity(root) {
  const policy = readSecurityPolicy(root), approval = approvedException(policy);
  for (const [path, expected] of [
    ['vendor/security/braces/patch.json', approval.patchSpecSha256],
    ['scripts/patch-braces-security.mjs', approval.patchScriptSha256],
    ['src/tests/bracesSecurityPatch.test.ts', approval.securitySuiteSha256],
  ]) {
    if (digest(readFileSync(join(root, path))) !== expected) throw Error('Approved security source changed: ' + path);
  }
  const graph = dependencyGraph(root);
  for (const [path, entry] of Object.entries(graph.entries)) {
    const installed = readJson(join(root, path, 'package.json'));
    if (installed.version !== entry.version || installed.name !== path.split('node_modules/').at(-1) ||
        objectDigest(installed.dependencies ?? {}) !== objectDigest(entry.dependencies ?? {})) throw Error('Installed dependency identity mismatch: ' + path);
  }
  const spec = readJson(join(root, 'vendor/security/braces/patch.json'));
  for (const file of spec.files) {
    if (digest(readFileSync(join(root, 'node_modules/braces', file.path))) !== file.afterSha256) throw Error('Installed security patch changed: ' + file.path);
  }
  const applicable = objectDigest(graph) === approval.dependencyGraphSha256;
  return {
    policyIntegrity: 'VERIFIED', installedTree: 'VERIFIED',
    exceptionApplicable: applicable,
    exceptionStatus: applicable ? 'ELIGIBLE / LIVE VALIDATION REQUIRED' : 'NOT APPLICABLE / APPROVED GRAPH DIFFERS',
    patch: applicable ? patchIdentity(root, policy) : null,
    liveAudit: 'NOT RUN', freshInstall: 'NOT RUN', securityCertified: false,
  };
}

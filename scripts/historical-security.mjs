import { execFileSync } from 'node:child_process';
import { approvedException, objectDigest, digest, dependencyGraphFrom, validateSecuritySnapshot, canonical } from './security-exception-policy.mjs';

// The caller must first authenticate the original manifest bytes (authority or
// explicit owner hash). No Git code is executed: only original blobs are read.
export function historicalSecurityContext(root, manifest, readBlob = (path) => execFileSync('git', ['show', `${manifest.gitCommit}:${path}`], { cwd: root, maxBuffer: 8 * 1024 * 1024 })) {
  if (!/^[a-f0-9]{40,64}$/.test(manifest.gitCommit ?? '')) throw Error('Historical build commit missing');
  const sources = [];
  const bytes = (path) => { const value = Buffer.from(readBlob(path)); sources.push({ origin: 'original-build-git-blob', commit: manifest.gitCommit, path, sha256: digest(value) }); return value; };
  const json = path => JSON.parse(bytes(path).toString('utf8'));
  const policy = json('scripts/security-exceptions.json');
  if (objectDigest(policy) !== manifest.securityException?.policySha256) throw Error('Original historical policy hash mismatch');
  const original = policy.exceptions?.[0];
  // v1 is the explicitly frozen first Stable policy, not a new exception.
  let normalized = policy;
  if (policy.policyVersion === 1) {
    if (policy.exceptions.length !== 1 || manifest.appVersion !== '1.0.59' || manifest.versionCode !== 60 ||
        canonical(original.releaseLine) !== canonical({ appVersion: manifest.appVersion, versionCode: manifest.versionCode })) throw Error('Unsupported historical v1 scope');
    const fields = { ...original }; delete fields.releaseLine;
    normalized = { ...policy, policyVersion: 2, exceptions: [{ ...fields, governanceMode: 'standing-security-identity', versionBinding: 'security-identity-only',
      projectScope: { project: 'electrocatalysis-lab', packageName: 'electrocatalysis-lab-pwa', applicationId: 'cn.minc.electrocatalysislab', majorVersion: 1 } }] };
  }
  const approved = approvedException(normalized);
  const spec = json('vendor/security/braces/patch.json');
  if (sources.at(-1).sha256 !== original.patchSpecSha256 || digest(bytes('scripts/patch-braces-security.mjs')) !== original.patchScriptSha256 ||
      digest(bytes('src/tests/bracesSecurityPatch.test.ts')) !== original.securitySuiteSha256) throw Error('Historical patch/spec/suite hash mismatch');
  const baseline = json('vendor/security/braces/audit-mapping-baseline.json');
  const graph = dependencyGraphFrom(json('package.json'), json('package-lock.json'));
  const files = spec.files.map(file => ({ path: file.path, sha256: file.afterSha256 })).sort((a,b) => a.path.localeCompare(b.path));
  if (spec.packageName !== 'braces' || spec.packageVersion !== '3.0.3' || spec.files.length !== 5 ||
      objectDigest(files) !== original.installedPostimageSetSha256 || objectDigest(baseline) !== original.auditMappingSha256 || objectDigest(graph) !== original.dependencyGraphSha256) throw Error('Historical graph/postimage/mapping mismatch');
  const braces = Object.entries(graph.entries).filter(([path]) => path.endsWith('node_modules/braces'));
  if (braces.length !== 1) throw Error('Historical base package ambiguous');
  const project = { project: 'electrocatalysis-lab', packageName: json('package.json').name, applicationId: json('capacitor.config.json').appId };
  const expected = { basePackage: 'braces@3.0.3', baseIntegrity: braces[0][1].integrity, policySha256: objectDigest(policy),
    ...Object.fromEntries(['patchSpecSha256', 'patchScriptSha256', 'installedPostimageSetSha256', 'securitySuiteSha256', 'advisorySha256', 'dependencyGraphSha256'].map(key => [key, original[key]])) };
  return { approved, expected, baseline, project, historicalProof: true, sources };
}

export function validateHistoricalSecurityManifest(manifest, root) {
  return validateSecuritySnapshot(manifest, () => historicalSecurityContext(root, manifest));
}

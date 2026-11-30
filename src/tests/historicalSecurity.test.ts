import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { historicalSecurityContext } from '../../scripts/historical-security.mjs';
import { readSecurityPolicy, patchIdentity, objectDigest, ADVISORY, validateSecuritySnapshot, validateSecurityManifest } from '../../scripts/security-exception-policy.mjs';

import { registerApprovedExceptionFixture } from './helpers/approvedExceptionFixture';

const root = process.cwd();
const approvedFixture = registerApprovedExceptionFixture(root);
function fixture() {
  const policy = structuredClone(readSecurityPolicy(root)); policy.exceptions[0].approvedAt = '2026-10-05';
  const approved = policy.exceptions[0];
  const patch = { ...patchIdentity(approvedFixture()), policySha256: objectDigest(policy) };
  const baseline = JSON.parse(readFileSync('vendor/security/braces/audit-mapping-baseline.json', 'utf8'));
  const zero = { info: 0, low: 0, moderate: 0, high: 0, critical: 0, total: 0 };
  const empty = { exitCode: 0, counts: zero, advisories: [], highAffectedEntries: 0, affectedPackages: [] };
  const manifest = { appVersion: '1.0.61', versionCode: 62, gitCommit: 'a'.repeat(40), sourceSha256: 'b'.repeat(64),
    securityAudit: { rootFull: { exitCode: 1, counts: { ...zero, high: 8, total: 8 }, advisories: [ADVISORY], highAffectedEntries: 8, affectedPackages: Object.keys(baseline).sort() }, rootOmitDev: empty, toolingFull: empty, toolingOmitDev: empty },
    securityException: { ...patch, applied: true, id: ADVISORY, type: approved.type, ownerApproved: true, temporary: true, governanceMode: approved.governanceMode, versionBinding: approved.versionBinding, projectScope: approved.projectScope, verifiedAt: '2026-10-06T00:00:00Z',
      freshInstall: { ok: true, testsPassed: 32, installExitCode: 0, verifiedAt: '2026-10-06T00:00:00Z', gitCommit: 'a'.repeat(40), sourceSha256: 'b'.repeat(64), installedPostimageSetSha256: patch.installedPostimageSetSha256 } } };
  const blobs = new Map<string, Buffer>();
  for (const path of ['scripts/security-exceptions.json', 'vendor/security/braces/patch.json', 'scripts/patch-braces-security.mjs', 'src/tests/bracesSecurityPatch.test.ts', 'vendor/security/braces/audit-mapping-baseline.json', 'package.json', 'package-lock.json', 'capacitor.config.json']) blobs.set(path, readFileSync(join(approvedFixture(), path)));
  blobs.set('scripts/security-exceptions.json', Buffer.from(JSON.stringify(policy)));
  const load = () => historicalSecurityContext(root, manifest, path => { const bytes = blobs.get(path); if (!bytes) throw Error('Missing original blob'); return Buffer.from(bytes); });
  return { policy, manifest, blobs, load };
}
describe('Historical security facts are not current release certification', () => {
  it('keeps two approved but distinct policy snapshots independent', () => {
    const f = fixture(); expect(validateSecuritySnapshot(f.manifest, f.load)).toEqual([]);
    expect(f.load().sources.every(item => item.origin === 'original-build-git-blob')).toBe(true);
    expect(validateSecurityManifest(f.manifest, approvedFixture(), true)).toContain('Manifest patch identity policySha256 mismatch');
  });
  it.each(['policy-hash', 'revoked', 'patch', 'suite', 'graph', 'mapping', 'missing', 'receipt'])('rejects forged/missing historical %s', mode => {
    const f = fixture();
    if (mode === 'policy-hash') f.manifest.securityException.policySha256 = 'c'.repeat(64);
    if (mode === 'revoked') { f.policy.exceptions[0].ownerApproved = false; f.blobs.set('scripts/security-exceptions.json', Buffer.from(JSON.stringify(f.policy))); f.manifest.securityException.policySha256 = objectDigest(f.policy); }
    const paths = { patch: 'scripts/patch-braces-security.mjs', suite: 'src/tests/bracesSecurityPatch.test.ts', graph: 'package-lock.json', mapping: 'vendor/security/braces/audit-mapping-baseline.json' };
    if (mode in paths) f.blobs.set(paths[mode as keyof typeof paths], Buffer.from('{}'));
    if (mode === 'missing') f.blobs.delete('scripts/security-exceptions.json');
    if (mode === 'receipt') f.manifest.securityException.freshInstall.sourceSha256 = 'c'.repeat(64);
    expect(validateSecuritySnapshot(f.manifest, f.load)).not.toEqual([]);
  });
  it('does not let a current Release borrow old fresh-install PASS after source changes', () => {
    const f = fixture(); f.manifest.sourceSha256 = 'c'.repeat(64);
    expect(validateSecuritySnapshot(f.manifest, f.load)).toContain('Manifest fresh identity mismatch');
    expect(validateSecurityManifest(f.manifest, approvedFixture(), true)).not.toEqual([]);
  });
});

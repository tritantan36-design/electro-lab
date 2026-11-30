import { describe, expect, it } from 'vitest';
import { readSecurityPolicy, patchIdentity, projectIdentity, AUDIT_NAMES } from '../../scripts/security-exception-policy.mjs';
import { validatePromotionCoverageFacts } from '../../scripts/frozen-promotion-security.mjs';
import { readVersions } from '../../scripts/release-metadata.mjs';
import { registerApprovedExceptionFixture } from './helpers/approvedExceptionFixture';

const approvedFixture = registerApprovedExceptionFixture(process.cwd());

function facts() {
  const policy = readSecurityPolicy(), patch = patchIdentity(approvedFixture(), policy);
  const lock = { lockfileVersion: 3, packages: { '': { dependencies: { runtime: '1' }, devDependencies: { builder: '1' } },
    'node_modules/runtime': { version: '1', integrity: 'fixed-prod' }, 'node_modules/builder': { version: '1', dev: true } } };
  const originalLocks = { root: structuredClone(lock), tooling: structuredClone(lock) }, currentLocks = structuredClone(originalLocks);
  const manifest = { ...readVersions(), applicationId: projectIdentity().applicationId, securityException: { ...patch, applied: true } };
  return { policy, patch, project: projectIdentity(), originalLocks, currentLocks, manifest };
}
describe('Frozen promotion current-security coverage, not current policy-file identity', () => {
  it('accepts separately authenticated older policy hash with identical current approved backport facts', () => {
    const f = facts(); f.manifest.securityException.policySha256 = '1'.repeat(64);
    f.policy.exceptions[0].approvedAt = '2026-10-06';
    expect(validatePromotionCoverageFacts(f).covered).toBe(true);
  });
  it('permits extra audited dev verifier tools without replacing any frozen dependency', () => {
    const f = facts(); Object.assign(f.currentLocks.root.packages, { 'node_modules/new-verifier': { version: '1', dev: true } });
    Object.assign(f.currentLocks.root.packages[''].devDependencies, { 'new-verifier': '1' });
    expect(validatePromotionCoverageFacts(f).covered).toBe(true);
  });
  it.each(['owner', 'patch', 'suite', 'advisory', 'graph', 'production', 'replaced', 'removed', 'extra-production', 'schema'])('rejects actual changed/revoked security fact %s', mode => {
    const f = facts();
    if (mode === 'owner') f.policy.exceptions[0].ownerApproved = false;
    const fields = { patch: 'patchScriptSha256', suite: 'securitySuiteSha256', advisory: 'advisorySha256', graph: 'dependencyGraphSha256' };
    if (mode in fields) Object.assign(f.manifest.securityException, { [fields[mode as keyof typeof fields]]: '0'.repeat(64) });
    if (mode === 'production') f.currentLocks.root.packages[''].dependencies.runtime = '2';
    if (mode === 'replaced') f.currentLocks.root.packages['node_modules/runtime'].integrity = 'changed';
    if (mode === 'removed') Reflect.deleteProperty(f.currentLocks.root.packages, 'node_modules/runtime');
    if (mode === 'extra-production') Object.assign(f.currentLocks.root.packages, { 'node_modules/new-prod': { version: '1' } });
    if (mode === 'schema') f.currentLocks.root.lockfileVersion = 99;
    expect(() => validatePromotionCoverageFacts(f)).toThrow();
  });
  it('permits truthful clean frozen audit metadata, but no missing/false clean receipt', () => {
    const f = facts();
    const clean = { exitCode: 0, advisories: [], highAffectedEntries: 0, affectedPackages: [], counts: { info: 0, low: 0, moderate: 0, high: 0, critical: 0, total: 0 } };
    const manifest = { ...f.manifest, securityException: { applied: false }, securityAudit: Object.fromEntries(AUDIT_NAMES.map(name => [name, structuredClone(clean)])) };
    expect(validatePromotionCoverageFacts({ ...f, manifest }).covered).toBe(true);
    expect(() => validatePromotionCoverageFacts({ ...f, manifest: { ...manifest, securityAudit: undefined } })).toThrow();
    manifest.securityAudit.rootFull.counts.total = 1;
    expect(() => validatePromotionCoverageFacts({ ...f, manifest })).toThrow();
  });
});

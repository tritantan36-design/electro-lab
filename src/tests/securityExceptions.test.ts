import { describe, expect, it } from 'vitest';
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ADVISORY, approvedException, readSecurityPolicy, readJson, patchIdentity, evaluateSecurityException, validateSecurityManifest, auditSummary, dependencyGraph, projectIdentity, objectDigest } from '../../scripts/security-exception-policy.mjs';
import { registerApprovedExceptionFixture } from './helpers/approvedExceptionFixture';
import { createProjectScratch, removeProjectScratch } from '../../scripts/project-workspace.mjs';

const root = process.cwd(), policy = readSecurityPolicy(root), e = approvedException(policy);
const mapping = readJson(join(root, 'vendor/security/braces/audit-mapping-baseline.json'));
const counts = { info: 0, low: 0, moderate: 0, high: 8, critical: 0, total: 8 };
const zero = { info: 0, low: 0, moderate: 0, high: 0, critical: 0, total: 0 };
const jsonClone = <T,>(value: T): T => JSON.parse(JSON.stringify(value));
const emptyAudit = () => ({ exitCode: 0, audit: { auditReportVersion: 2, vulnerabilities: {}, metadata: { vulnerabilities: { ...zero } } } });
const approvedFixture = registerApprovedExceptionFixture(root);

function context() {
  const patch = patchIdentity(approvedFixture(), policy);
  return {
    policy: jsonClone(policy), versions: { appVersion: '1.0.59', versionCode: 60 }, project: projectIdentity(root),
    audits: {
      rootFull: { exitCode: 1, audit: { auditReportVersion: 2, vulnerabilities: jsonClone(mapping), metadata: { vulnerabilities: { ...counts } } } },
      rootOmitDev: emptyAudit(), toolingFull: emptyAudit(), toolingOmitDev: emptyAudit(),
    },
    patch, advisory: readJson(join(root, 'vendor/security/braces/advisory-baseline.json')), latestVersion: '3.0.3',
    security: { exitCode: 0, testsPassed: 32, suiteSha256: e.securitySuiteSha256 },
    git: { gitCommit: 'a'.repeat(40) }, sourceSha256: 'b'.repeat(64),
    fresh: { ok: true, gitCommit: 'a'.repeat(40), sourceSha256: 'b'.repeat(64), installedPostimageSetSha256: patch.installedPostimageSetSha256, testsPassed: 32, installExitCode: 0, verifiedAt: '2026-10-03T06:00:00Z' },
  };
}
describe('Standing revocable security-identity governance (unit fixtures, not real install proof)', () => {
  it.each([['1.0.59', 60], ['1.0.60', 61], ['1.0.61', 62], ['1.1.0', 70]])('revalidates unchanged security facts across %s/vc%s', (appVersion, versionCode) => {
    const c = context(); c.versions = { appVersion: String(appVersion), versionCode: Number(versionCode) };
    const r = evaluateSecurityException(c);
    expect(r.governanceResult).toBe('CONDITIONAL PASS');
    expect(r.securityException).toMatchObject({ governanceMode: 'standing-security-identity', versionBinding: 'security-identity-only', projectScope: { majorVersion: 1 } });
    expect(r.securityException).not.toHaveProperty('releaseLine');
    const manifest = { ...c.versions, gitCommit: c.git.gitCommit, sourceSha256: c.sourceSha256, securityAudit: r.securityAudit, securityException: r.securityException };
    expect(validateSecurityManifest(manifest, approvedFixture(), true)).toEqual([]);
  });
  it.each(['2.0.0', '0.9.0', '1.0.60-beta.1', '01.0.60', 'bad'])('requires review for unsupported family/context %s', (appVersion) => {
    const c = context(); c.versions.appVersion = appVersion;
    expect(evaluateSecurityException(c).ok).toBe(false);
  });
  it.each([0, -1, 1.5, 2100000001])('rejects invalid versionCode %s as context', (versionCode) => {
    const c = context(); c.versions.versionCode = versionCode;
    expect(evaluateSecurityException(c).ok).toBe(false);
  });
  it.each(['project', 'packageName', 'applicationId'])('rejects another project identity: %s', (field) => {
    const c = context(); c.project[field as keyof typeof c.project] = 'other';
    expect(evaluateSecurityException(c).ok).toBe(false);
  });
  it('cannot broaden the single project/major policy or reinstate releaseLine', () => {
    for (const patch of [{ projectScope: { ...e.projectScope, majorVersion: 2 } }, { projectScope: { ...e.projectScope, project: 'other' } }, { releaseLine: { appVersion: '1.0.60', versionCode: 61 } }, { governanceMode: 'allow-high' }, { versionBinding: 'any-version' }]) {
      expect(() => approvedException({ ...policy, exceptions: [{ ...e, ...patch }] })).toThrow();
    }
    expect(objectDigest(policy)).not.toBe('fe8274b795434382d1ffc220de41fb130ce92352c7961ae21c82e5c9f18baabc');
  });
  it('only exact advisory is eligible; keeps exit 1 and raw input unchanged', () => {
    const c = context(), before = JSON.stringify(c.audits);
    const result = evaluateSecurityException(c);
    expect(result.ok).toBe(true); expect(result.governanceResult).toBe('CONDITIONAL PASS');
    expect(result.securityAudit.rootFull).toMatchObject({ exitCode: 1, advisories: [ADVISORY], highAffectedEntries: 8 });
    expect(result.securityException).toMatchObject({ applied: true, id: ADVISORY, ownerApproved: true });
    expect(JSON.stringify(c.audits)).toBe(before);
  });
  it('audit exit 0 and all zero findings need no exception', () => {
    const c = context(); c.audits.rootFull = emptyAudit();
    const r = evaluateSecurityException(c);
    expect(r.ok).toBe(true); expect(r.governanceResult).toBe('NORMAL PASS'); expect(r.securityException.applied).toBe(false);
    expect(validateSecurityManifest({ securityAudit: r.securityAudit, securityException: r.securityException }, root, true)).toEqual([]);
  });
  it('requires reapproval for a live dependency graph that differs from the approved snapshot', () => {
    const graphMatches = objectDigest(dependencyGraph(root)) === e.dependencyGraphSha256;
    const c = context(), r = evaluateSecurityException(c);
    const manifest = { ...c.versions, gitCommit: c.git.gitCommit, sourceSha256: c.sourceSha256, securityAudit: r.securityAudit, securityException: r.securityException };
    if (graphMatches) {
      expect(patchIdentity(root, policy)).toEqual(c.patch);
      expect(validateSecurityManifest(manifest, root, true)).toEqual([]);
    } else {
      expect(() => patchIdentity(root, policy)).toThrow('Patch identity/dependency graph changed');
      expect(validateSecurityManifest(manifest, root, true)).toEqual(['Patch identity/dependency graph changed']);
    }
  });
  it.each(['extra-high', 'different-advisory', 'unrelated-chain', 'critical', 'low', 'moderate', 'wrong-version', 'cross-major', 'patch-hash', 'spec-hash', 'suite-hash', 'policy-hash', 'integrity', 'postimage-set', 'advisory-hash', 'advisory-changed', 'range-changed', 'severity-changed', 'official-release', 'first-patched-version', 'graph-changed', 'tests-failed', 'fresh-failed', 'old-receipt', 'old-source-receipt', 'fresh-install-failed', 'production-nonzero', 'tooling-nonzero', 'tooling-production-nonzero', 'revoked'])('rejects / expires: %s', kind => {
    const c = context();
    const addFinding = (severity: string) => {
      c.audits.rootFull.audit.vulnerabilities.unrelated = { ...jsonClone(mapping.braces), name: 'unrelated', severity, via: [{ ...mapping.braces.via[0], url: 'https://github.com/advisories/GHSA-aaaa-bbbb-cccc' }] };
      c.audits.rootFull.audit.metadata.vulnerabilities.total++;
      c.audits.rootFull.audit.metadata.vulnerabilities[severity as keyof typeof counts]++;
    };
    if (kind === 'extra-high') addFinding('high');
    if (kind === 'critical') addFinding('critical');
    if (kind === 'low') addFinding('low');
    if (kind === 'moderate') addFinding('moderate');
    if (kind === 'different-advisory') c.audits.rootFull.audit.vulnerabilities.braces.via[0].url = 'https://github.com/advisories/GHSA-aaaa-bbbb-cccc';
    if (kind === 'unrelated-chain') c.audits.rootFull.audit.vulnerabilities.vinext.via = ['unrelated'];
    if (kind === 'wrong-version') c.patch.basePackage = 'braces@3.0.4';
    if (kind === 'cross-major') c.versions = { appVersion: '2.0.0', versionCode: 61 };
    if (kind === 'patch-hash') c.patch.patchScriptSha256 = 'f'.repeat(64);
    if (kind === 'spec-hash') c.patch.patchSpecSha256 = 'f'.repeat(64);
    if (kind === 'suite-hash') c.patch.securitySuiteSha256 = 'f'.repeat(64);
    if (kind === 'policy-hash') c.patch.policySha256 = 'f'.repeat(64);
    if (kind === 'integrity') c.patch.baseIntegrity = 'unknown';
    if (kind === 'advisory-hash') c.patch.advisorySha256 = 'f'.repeat(64);
    if (kind === 'postimage-set') c.patch.installedPostimageSetSha256 = 'f'.repeat(64);
    if (kind === 'advisory-changed') c.advisory.description += 'changed';
    if (kind === 'range-changed') c.advisory.vulnerabilities[0].vulnerable_version_range = '<=3.0.4';
    if (kind === 'severity-changed') c.advisory.severity = 'critical';
    if (kind === 'official-release') c.latestVersion = '3.0.4';
    if (kind === 'first-patched-version') c.advisory.vulnerabilities[0].first_patched_version = '3.0.4';
    if (kind === 'graph-changed') c.patch.dependencyGraphSha256 = 'f'.repeat(64);
    if (kind === 'tests-failed') c.security.exitCode = 1;
    if (kind === 'fresh-failed') c.fresh.ok = false;
    if (kind === 'old-receipt') c.fresh.gitCommit = 'f'.repeat(40);
    if (kind === 'old-source-receipt') c.fresh.sourceSha256 = 'f'.repeat(64);
    if (kind === 'fresh-install-failed') c.fresh.installExitCode = 1;
    if (kind === 'production-nonzero') c.audits.rootOmitDev = jsonClone(c.audits.rootFull);
    if (kind === 'tooling-nonzero') c.audits.toolingFull = jsonClone(c.audits.rootFull);
    if (kind === 'tooling-production-nonzero') c.audits.toolingOmitDev = jsonClone(c.audits.rootFull);
    if (kind === 'revoked') c.policy.exceptions[0].ownerApproved = false;
    expect(evaluateSecurityException(c).ok).toBe(false);
  });
  it('rejects malformed/error/nonzero/false-clean audit outputs', () => {
    expect(() => auditSummary({ exitCode: 1, audit: { error: 'network' } })).toThrow();
    const c = context(); c.audits.rootFull.exitCode = 2;
    expect(evaluateSecurityException(c).ok).toBe(false);
    c.audits.rootFull.exitCode = 0;
    expect(evaluateSecurityException(c).ok).toBe(false);
  });
  it.each(['preimage', 'postimage', 'missing', 'partial', 'script', 'spec', 'suite', 'graph', 'integrity', 'package-version'])('actual filesystem identity rejects %s', kind => {
    const scratch = createProjectScratch('exception-identity', root);
    try {
      cpSync(approvedFixture(), scratch, { recursive: true });
      expect(patchIdentity(scratch)).toEqual(patchIdentity(approvedFixture()));
      const target = join(scratch, 'node_modules/braces/lib/parse.js');
      if (kind === 'preimage' || kind === 'partial') {
        const spec = readJson(join(root, 'vendor/security/braces/patch.json'));
        const file = spec.files.find((f: { path: string }) => f.path === 'lib/parse.js');
        let source = readFileSync(target, 'utf8');
        for (const r of [...file.replacements].reverse()) source = source.replace(r.after, r.before);
        writeFileSync(target, source);
      }
      if (kind === 'postimage') writeFileSync(target, 'unknown');
      if (kind === 'missing') rmSync(target);
      for (const [check, path] of [['script', 'scripts/patch-braces-security.mjs'], ['spec', 'vendor/security/braces/patch.json'], ['suite', 'src/tests/bracesSecurityPatch.test.ts']]) if (kind === check) writeFileSync(join(scratch, path), 'tampered');
      if (kind === 'graph' || kind === 'integrity') {
        const lock = readJson(join(scratch, 'package-lock.json'));
        lock.packages['node_modules/braces'][kind === 'graph' ? 'version' : 'integrity'] = 'unknown'; writeFileSync(join(scratch, 'package-lock.json'), JSON.stringify(lock));
      }
      if (kind === 'package-version') {
        const pkg = readJson(join(scratch, 'node_modules/braces/package.json')); pkg.version = '3.0.4'; writeFileSync(join(scratch, 'node_modules/braces/package.json'), JSON.stringify(pkg));
      }
      expect(() => patchIdentity(scratch)).toThrow();
    } finally { removeProjectScratch(scratch); }
  });
  it('future manifest preserves exit 1 / applied true and binds current source/patch identity', () => {
    const c = context(), r = evaluateSecurityException(c);
    const manifest = { appVersion: '1.0.59', versionCode: 60, gitCommit: c.git.gitCommit, sourceSha256: c.sourceSha256, securityAudit: r.securityAudit, securityException: r.securityException };
    expect(validateSecurityManifest(manifest, approvedFixture(), true)).toEqual([]);
    const forged = jsonClone(manifest); forged.securityAudit.rootFull.exitCode = 0;
    expect(validateSecurityManifest(forged, approvedFixture(), true)).not.toEqual([]);
    const tampered = jsonClone(manifest); tampered.securityException.patchScriptSha256 = 'f'.repeat(64);
    expect(validateSecurityManifest(tampered, approvedFixture(), true)).not.toEqual([]);
    const hidden = jsonClone(manifest); hidden.securityException.applied = false;
    expect(validateSecurityManifest(hidden, approvedFixture(), true)).not.toEqual([]);
    expect(validateSecurityManifest({}, root, true)).not.toEqual([]);
    expect(validateSecurityManifest({}, root, false)).toEqual([]); // old manifests not rewritten
  });
  it('reads legacy version-bound metadata only as historical, not a current standing approval', () => {
    const c = context(), r = evaluateSecurityException(c);
    const legacy = { ...r.securityException, releaseLine: { appVersion: '1.0.59', versionCode: 60 }, policySha256: 'fe8274b795434382d1ffc220de41fb130ce92352c7961ae21c82e5c9f18baabc' };
    delete legacy.governanceMode; delete legacy.versionBinding; delete legacy.projectScope;
    const m = { ...c.versions, gitCommit: c.git.gitCommit, sourceSha256: c.sourceSha256, securityAudit: r.securityAudit, securityException: legacy };
    expect(validateSecurityManifest(m, approvedFixture(), false)).toEqual([]);
    expect(validateSecurityManifest(m, approvedFixture(), true)).not.toEqual([]);
    expect(validateSecurityManifest({ ...m, appVersion: '1.0.60', versionCode: 61 }, approvedFixture(), false)).not.toEqual([]);
  });
  it.each(['governanceMode', 'versionBinding', 'projectScope', 'policySha256', 'sourceSha256'])('current manifest fails standing identity drift: %s', (field) => {
    const c = context(), r = evaluateSecurityException(c);
    const m = { ...c.versions, gitCommit: c.git.gitCommit, sourceSha256: c.sourceSha256, securityAudit: r.securityAudit, securityException: jsonClone(r.securityException) };
    if (field === 'sourceSha256') m.sourceSha256 = 'f'.repeat(64);
    else delete m.securityException[field as keyof typeof m.securityException];
    expect(validateSecurityManifest(m, approvedFixture(), true)).not.toEqual([]);
  });
  it('preflight and generator execute live validator, not a receipt-file bypass', () => {
    const preflight = readFileSync('scripts/release-preflight.mjs', 'utf8'), generator = readFileSync('scripts/release-manifest.mjs', 'utf8');
    expect(preflight).toContain('checkSecurityExceptions(root, audits)');
    expect(preflight).toContain('validateSecurityManifest(manifest, root, true)');
    expect(generator).toContain('checkSecurityExceptions(root)');
    expect(generator).toContain('release.securityAudit = security.securityAudit');
    expect(readFileSync('scripts/check-security-exceptions.mjs', 'utf8')).toContain('No bypass/receipt/override CLI options accepted');
  });
});

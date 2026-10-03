import { describe, expect, it } from 'vitest';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { ADVISORY, approvedException, readSecurityPolicy, readJson, patchIdentity, evaluateSecurityException, validateSecurityManifest, auditSummary, dependencyGraph } from '../../scripts/security-exception-policy.mjs';

const root = process.cwd(), policy = readSecurityPolicy(root), e = approvedException(policy);
const mapping = readJson(join(root, 'vendor/security/braces/audit-mapping-baseline.json'));
const counts = { info: 0, low: 0, moderate: 0, high: 8, critical: 0, total: 8 };
const zero = { info: 0, low: 0, moderate: 0, high: 0, critical: 0, total: 0 };
const jsonClone = <T,>(value: T): T => JSON.parse(JSON.stringify(value));
function context() {
  const patch = patchIdentity(root, policy);
  const emptyAudit = () => ({ exitCode: 0, audit: { auditReportVersion: 2, vulnerabilities: {}, metadata: { vulnerabilities: { ...zero } } } });
  return {
    policy: jsonClone(policy), versions: { appVersion: '1.0.59', versionCode: 60 },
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
describe('Exact revocable patched-dependency governance (unit fixtures, not real install proof)', () => {
  it('only exact advisory is eligible; keeps exit 1 and raw input unchanged', () => {
    const c = context(), before = JSON.stringify(c.audits);
    const result = evaluateSecurityException(c);
    expect(result.ok).toBe(true); expect(result.governanceResult).toBe('CONDITIONAL PASS');
    expect(result.securityAudit.rootFull).toMatchObject({ exitCode: 1, advisories: [ADVISORY], highAffectedEntries: 8 });
    expect(result.securityException).toMatchObject({ applied: true, id: ADVISORY, ownerApproved: true });
    expect(JSON.stringify(c.audits)).toBe(before);
  });
  it('audit exit 0 and all zero findings need no exception', () => {
    const c = context(); c.audits.rootFull = { exitCode: 0, audit: { auditReportVersion: 2, vulnerabilities: {}, metadata: { vulnerabilities: { ...zero } } } };
    const r = evaluateSecurityException(c);
    expect(r.ok).toBe(true); expect(r.governanceResult).toBe('NORMAL PASS'); expect(r.securityException.applied).toBe(false);
  });
  it.each(['extra-high', 'different-advisory', 'unrelated-chain', 'critical', 'low', 'wrong-version', 'future-release', 'patch-hash', 'postimage-set', 'advisory-changed', 'range-changed', 'severity-changed', 'official-release', 'first-patched-version', 'graph-changed', 'tests-failed', 'fresh-failed', 'old-receipt', 'production-nonzero', 'tooling-nonzero', 'revoked'])('rejects / expires: %s', kind => {
    const c = context();
    const addFinding = (severity: string) => {
      c.audits.rootFull.audit.vulnerabilities.unrelated = { ...jsonClone(mapping.braces), name: 'unrelated', severity, via: [{ ...mapping.braces.via[0], url: 'https://github.com/advisories/GHSA-aaaa-bbbb-cccc' }] };
      c.audits.rootFull.audit.metadata.vulnerabilities.total++;
      c.audits.rootFull.audit.metadata.vulnerabilities[severity as keyof typeof counts]++;
    };
    if (kind === 'extra-high') addFinding('high');
    if (kind === 'critical') addFinding('critical');
    if (kind === 'low') addFinding('low');
    if (kind === 'different-advisory') c.audits.rootFull.audit.vulnerabilities.braces.via[0].url = 'https://github.com/advisories/GHSA-aaaa-bbbb-cccc';
    if (kind === 'unrelated-chain') c.audits.rootFull.audit.vulnerabilities.vinext.via = ['unrelated'];
    if (kind === 'wrong-version') c.patch.basePackage = 'braces@3.0.4';
    if (kind === 'future-release') c.versions = { appVersion: '1.0.60', versionCode: 61 };
    if (kind === 'patch-hash') c.patch.patchScriptSha256 = 'f'.repeat(64);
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
    if (kind === 'production-nonzero') c.audits.rootOmitDev = jsonClone(c.audits.rootFull);
    if (kind === 'tooling-nonzero') c.audits.toolingFull = jsonClone(c.audits.rootFull);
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
    const scratch = mkdtempSync(resolve(root, '.release-work/exception-identity-'));
    try {
      for (const file of ['package.json', 'package-lock.json', 'scripts/security-exceptions.json', 'scripts/patch-braces-security.mjs', 'src/tests/bracesSecurityPatch.test.ts', 'vendor/security/braces/patch.json']) {
        mkdirSync(dirname(join(scratch, file)), { recursive: true }); cpSync(join(root, file), join(scratch, file));
      }
      for (const path of Object.keys(dependencyGraph(root).entries)) {
        mkdirSync(join(scratch, path), { recursive: true }); cpSync(join(root, path, 'package.json'), join(scratch, path, 'package.json'));
      }
      cpSync(join(root, 'node_modules/braces/lib'), join(scratch, 'node_modules/braces/lib'), { recursive: true });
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
    } finally { rmSync(scratch, { recursive: true, force: true }); }
  });
  it('future manifest preserves exit 1 / applied true and binds current source/patch identity', () => {
    const c = context(), r = evaluateSecurityException(c);
    const manifest = { appVersion: '1.0.59', versionCode: 60, gitCommit: c.git.gitCommit, sourceSha256: c.sourceSha256, securityAudit: r.securityAudit, securityException: r.securityException };
    expect(validateSecurityManifest(manifest, root, true)).toEqual([]);
    const forged = jsonClone(manifest); forged.securityAudit.rootFull.exitCode = 0;
    expect(validateSecurityManifest(forged, root, true)).not.toEqual([]);
    const tampered = jsonClone(manifest); tampered.securityException.patchScriptSha256 = 'f'.repeat(64);
    expect(validateSecurityManifest(tampered, root, true)).not.toEqual([]);
    const hidden = jsonClone(manifest); hidden.securityException.applied = false;
    expect(validateSecurityManifest(hidden, root, true)).not.toEqual([]);
    expect(validateSecurityManifest({}, root, true)).not.toEqual([]);
    expect(validateSecurityManifest({}, root, false)).toEqual([]); // old manifests not rewritten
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

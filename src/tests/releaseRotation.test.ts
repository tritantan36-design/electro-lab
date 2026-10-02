import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseLineage, signingPolicy, validateRotationCertificates, validateFirstStableDecision, firstStableDecision, validateReleaseLineage, verifiedTargetCertificate } from '../../scripts/release-rotation.mjs';
import { makeBuildIdentity, makeManifest, readSchemas, readVersions, validateManifest, checkStable } from '../../scripts/release-metadata.mjs';
import { runPreflight } from '../../scripts/release-preflight.mjs';

const root = process.cwd(), policy = signingPolicy(root), approved = firstStableDecision(root);
const certificates = [
  { certificateSha256: policy.legacyCertificateSha256, installedData: true, rollback: false },
  { certificateSha256: policy.newRotationCertificateSha256, installedData: true, rollback: false },
];
const identity = makeBuildIdentity({ appVersion: '1.0.59', versionCode: 60, formulaVersion: 'electrocatalysis-core-v1' }, { gitCommit: 'a'.repeat(40), gitDirty: false, gitAvailable: true }, 'b'.repeat(64), '2026-10-02T00:00:00Z', 'mobile');
const release = {
  ...makeManifest(identity, { path: '/fixture.apk', appVersion: '1.0.59', versionCode: 60, debuggable: false, sha256: 'c'.repeat(64), size: 100, applicationId: 'cn.minc.electrocatalysislab' }, readSchemas(root), 'release'),
  signatureVerified: true, signingMode: 'legacy-continuity', rotationStatus: 'deferred', certificateSha256: policy.certificateSha256, signingSdkVersion: 36, rotationMinSdkVersion: null,
  signingLineage: [], firstStable: true, ownerApproved: true, previousStable: null, firstStableDecisionSha256: approved.sha256,
};

describe('Owner-approved first Stable and data-preserving signing rotation', () => {
  it('rejects rotated SDK ranges and the inactive new identity for current Release', () => {
    const output = `Number of signers: 1\nSigner (minSdkVersion=33, maxSdkVersion=2147483647) certificate SHA-256 digest: ${policy.newRotationCertificateSha256}\nSigner (minSdkVersion=24, maxSdkVersion=32) certificate SHA-256 digest: ${policy.legacyCertificateSha256}\n`;
    expect(() => verifiedTargetCertificate(output, policy)).toThrow();
    expect(() => verifiedTargetCertificate(`Number of signers: 1\nSigner #1 certificate SHA-256 digest: ${policy.newRotationCertificateSha256}\n`, policy)).toThrow();
    expect(() => verifiedTargetCertificate(output.replace('maxSdkVersion=32', 'maxSdkVersion=36'), policy)).toThrow();
    expect(() => verifiedTargetCertificate(output.replace(policy.certificateSha256, policy.legacyCertificateSha256), policy)).toThrow();
    expect(() => verifiedTargetCertificate(output.replace('minSdkVersion=33', 'minSdkVersion=37'), policy)).toThrow();
    expect(() => verifiedTargetCertificate(output.replace('Number of signers: 1', 'Number of signers: 2'), policy)).toThrow();
    expect(() => verifiedTargetCertificate(output.replace(policy.legacyCertificateSha256, 'f'.repeat(64)), policy)).toThrow();
    expect(verifiedTargetCertificate(`Number of signers: 1\nSigner #1 certificate SHA-256 digest: ${policy.certificateSha256}\n`, policy)).toBe(policy.certificateSha256);
  });
  it('parses ordered certificates and data/rollback capabilities from public SDK output', () => {
    const text = certificates.map((cert, i) => `Signer #${i + 1} in lineage certificate DN: CN=Fixture\nSigner #${i + 1} in lineage certificate SHA-256 digest: ${cert.certificateSha256}\nHas installed data capability: true\nHas rollback capability      : false`).join('\n');
    expect(parseLineage(text)).toEqual(certificates);
    expect(validateRotationCertificates(parseLineage(text), policy)).toEqual([]);
  });
  it.each(['reverse', 'lost-data', 'rollback', 'debug-as-new', 'missing'])('rejects unsafe rotation %s', (mode) => {
    const altered = certificates.map((cert) => ({ ...cert }));
    if (mode === 'reverse') altered.reverse();
    if (mode === 'lost-data') altered[0].installedData = false;
    if (mode === 'rollback') altered[0].rollback = true;
    if (mode === 'debug-as-new') altered[1].certificateSha256 = policy.legacyCertificateSha256;
    if (mode === 'missing') altered.pop();
    expect(validateRotationCertificates(altered, policy).length).toBeGreaterThan(0);
  });
  it('requires explicit matching owner approval, never a first-release CLI bypass', () => {
    expect(validateFirstStableDecision(approved.decision)).toEqual([]);
    expect(validateFirstStableDecision({ ...approved.decision, status: 'DRAFT' }).length).toBeGreaterThan(0);
    expect(validateFirstStableDecision({ ...approved.decision, baseline: { appVersion: '1.0.58', versionCode: 58 } }).length).toBeGreaterThan(0);
    expect(validateFirstStableDecision(null).length).toBeGreaterThan(0);
    expect(validateFirstStableDecision({ ...approved.decision, ownerApproved: false }).length).toBeGreaterThan(0);
    expect(validateReleaseLineage(release, root, true, null)).toEqual([]);
    expect(validateReleaseLineage({ ...release, firstStableDecisionSha256: 'd'.repeat(64) }, root, true, null).length).toBeGreaterThan(0);
  });
  it('allows only the approved target and refuses Debug as previous Stable', () => {
    expect(validateReleaseLineage({ ...release, versionCode: 61 }, root, true, null).length).toBeGreaterThan(0);
    expect(validateReleaseLineage(release, root, true, release).length).toBeGreaterThan(0);
    const previous = { ...release, buildType: 'debug' };
    expect(validateReleaseLineage({ ...release, firstStable: false, previousStable: previous }, root, false, previous).length).toBeGreaterThan(0);
    expect(checkStable({ versions: approved.decision.target, git: identity, previous: approved.decision.baseline })).toEqual([]);
    expect(checkStable({ versions: approved.decision.baseline, git: identity, previous: approved.decision.baseline }).length).toBeGreaterThan(0);
  });
  it('validates release extensions while preserving old Debug manifest compatibility', () => {
    expect(validateManifest(release)).toEqual([]);
    const debug = JSON.parse(readFileSync('docs/PHASE_7F_DEBUG_BUILD_MANIFEST.json', 'utf8'));
    expect(validateManifest(debug)).toEqual([]);
    expect(validateManifest({ ...release, certificateSha256: null }).length).toBeGreaterThan(0);
    expect(validateManifest({ ...release, ownerApproved: false }).length).toBeGreaterThan(0);
    expect(validateManifest({ ...release, signingLineage: certificates }).length).toBeGreaterThan(0);
    expect(validateManifest({ ...release, certificateSha256: policy.newRotationCertificateSha256 }).length).toBeGreaterThan(0);
    expect(validateManifest({ ...release, signingMode: 'debug' }).length).toBeGreaterThan(0);
    expect(validateManifest({ ...release, rotationStatus: 'active' }).length).toBeGreaterThan(0);
    expect(validateManifest({ ...release, apkDebuggable: true }).length).toBeGreaterThan(0);
    expect(validateManifest({ ...release, signatureVerified: false }).length).toBeGreaterThan(0);
  });
  it('keeps Stable blocked without an artifact, and pre-bump versions blocked even after approval', () => {
    const result = runPreflight(['--stable', '--full', '--first-stable'], root);
    expect(result.ok).toBe(false);
    expect(result.gates).toEqual([]);
    const current = readVersions(root);
    expect(result.errors.includes('Stable blocked: version and versionCode must both increase')).toBe(current.versionCode <= approved.decision.baseline.versionCode);
    expect(checkStable({ versions: approved.decision.baseline, git: identity, previous: approved.decision.baseline })).toContain('Stable blocked: version and versionCode must both increase');
    expect(result.errors).toContain('Stable requires --manifest');
  });
  it('guarded signing rejects Debug and overwrite; credentials never appear inline', () => {
    const script = readFileSync('scripts/sign-rotated-release.mjs', 'utf8');
    expect(script).toContain('apk.debuggable');
    expect(script).toContain("rotationStatus === 'deferred'");
    expect(script).toContain('COPYFILE_EXCL');
    expect(script).toContain('env:ELECTRO_RELEASE_STORE_PASSWORD');
    expect(script).toContain("'--debuggable-apk-permitted', 'false'");
    const provision = readFileSync('scripts/provision-release-identity.ps1', 'utf8');
    const protection = readFileSync('scripts/local-signing-credentials.psm1', 'utf8');
    expect(protection).toContain('SetAccessRuleProtection($true, $false)');
    expect(provision).toContain('Protect-LocalSigningCredential');
    expect(protection).toContain('DataProtectionScope]::LocalMachine');
    expect(provision).toContain('never regenerate or overwrite');
  });
});

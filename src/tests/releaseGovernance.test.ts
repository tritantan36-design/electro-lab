import { describe, expect, it } from 'vitest';
import { readFileSync, mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { makeBuildIdentity, readGit, readVersions, readSchemas, checkVersions, checkStable, makeManifest, validateManifest, sourceDigest, QUALITY_GATES, SOURCE_DIGEST_FORMAT, validateSourceDigestFormat } from '../../scripts/release-metadata.mjs';
import { runPreflight } from '../../scripts/release-preflight.mjs';
import { checkReleaseTarget, validateReleaseTarget } from '../../scripts/check-release-target.mjs';

const root = process.cwd();
const versions = readVersions(root);
const git = { gitCommit: 'a'.repeat(40), gitDirty: false, gitAvailable: true };
const identity = makeBuildIdentity(versions, git, 'b'.repeat(64), '2026-10-01T09:00:00.000Z', 'mobile');
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
const aligned = `versionName "${versions.appVersion}"\nversionCode ${versions.versionCode}`;
const apk = { appVersion: versions.appVersion, versionCode: versions.versionCode, path: '/test.apk', size: 100, debuggable: true, sha256: 'c'.repeat(64), applicationId: 'cn.minc.electrocatalysislab' };

describe('Phase 7F release governance', () => {
  it.each(['mobile', 'web'])('new %s identity serializes the canonical source digest format', (platform) => {
    const value = makeBuildIdentity(versions, git, 'b'.repeat(64), identity.buildTime, platform);
    const embedded = JSON.parse(JSON.stringify({ ...value, ...readSchemas(root) }));
    expect(embedded.sourceDigestFormat).toBe(SOURCE_DIGEST_FORMAT);
    expect(validateSourceDigestFormat(embedded, true)).toEqual([]);
    expect(makeManifest(value, apk, readSchemas(root)).sourceDigestFormat).toBe(SOURCE_DIGEST_FORMAT);
  });
  it.each([undefined, null, '', 'electrocatalysis-source-v1'])('new Release format validation rejects %s even if the sidecar is valid', (format) => {
    expect(validateSourceDigestFormat({ ...identity, sourceDigestFormat: format }, true)).toEqual(['Missing/unsupported sourceDigestFormat']);
    expect(validateSourceDigestFormat(identity, true)).toEqual([]);
  });
  it('historical missing format stays readable, but cannot certify a new Release', () => {
    const old: Record<string, unknown> = makeManifest(identity, apk, readSchemas(root));
    delete old.sourceDigestFormat;
    expect(validateManifest(old)).toEqual([]);
    expect(validateSourceDigestFormat(old, true)).not.toEqual([]);
    expect(validateManifest({ ...old, sourceDigestFormat: 'forged' })).toContain('Missing/unsupported sourceDigestFormat');
  });
  it('official Release generator and artifact preflight require embedded format, not sidecar-only metadata', () => {
    const generator = readFileSync('scripts/release-manifest.mjs', 'utf8');
    const preflight = readFileSync('scripts/release-preflight.mjs', 'utf8');
    expect(generator).toContain('validateSourceDigestFormat(identity, true)');
    expect(preflight).toContain('validateSourceDigestFormat(embedded, stable)');
    expect(preflight).toContain('manifest.sourceDigestFormat !== embedded.sourceDigestFormat');
  });
  it('canonical appMeta, real Android source reference and package/lock metadata align', () => {
    expect(checkVersions(versions, readFileSync('android/app/build.gradle', 'utf8'), pkg, lock)).toEqual([]);
    expect(pkg.version).toBe('0.1.0');
    expect(pkg.electrocatalysisRelease.versionSource).toBe('src/config/appMeta.ts');
  });
  it('independently reads two successive authorized fixture versions without a real-project current-version literal', () => {
    mkdirSync(join(root, '.release-work'), { recursive: true });
    const fixture = mkdtempSync(join(root, '.release-work/target-contract-'));
    try {
      mkdirSync(join(fixture, 'src/config'), { recursive: true });
      mkdirSync(join(fixture, 'docs'));
      writeFileSync(join(fixture, 'docs/LOCAL_STABLE_AUTHORITY.json'), JSON.stringify({ appVersion: '2.4.6', versionCode: 120 }));
      for (const [version, code] of [['2.4.7', 121], ['2.4.8', 122]] as const) {
        writeFileSync(join(fixture, 'src/config/appMeta.ts'), `export const APP_VERSION = "${version}";\nexport const APP_VERSION_CODE = ${code};\nexport const FORMULA_VERSION = "fixture-v1";\n`);
        const result = checkReleaseTarget(fixture, ['--version', version, '--version-code', String(code), '--candidate']);
        expect(result).toMatchObject({ ok: true, actual: { appVersion: version, versionCode: code }, authorizationGranted: false, artifactCertified: false });
        expect(checkReleaseTarget(fixture, ['--version', '2.4.9', '--version-code', String(code), '--candidate']).errors).toContain('Canonical version differs from explicit expected target');
        expect(checkVersions(readVersions(fixture), `versionName "${version}"\nversionCode ${code + 1}`, pkg, lock)).toContain('Android versionCode mismatch');
        writeFileSync(join(fixture, 'docs/LOCAL_STABLE_AUTHORITY.json'), JSON.stringify({ appVersion: version, versionCode: code }));
      }
      expect(() => checkReleaseTarget(fixture, ['--version', '2.4.8', '--version', '2.4.8'])).toThrow('duplicate');
      expect(() => checkReleaseTarget(fixture, ['--version'])).toThrow('Missing');
      expect(checkReleaseTarget(fixture, []).ok).toBe(false);
    } finally { rmSync(fixture, { recursive: true, force: true }); }
  });
  it('allows unchanged development versions but rejects non-increasing candidates and wrong independent intent', () => {
    const previous = { appVersion: '2.4.6', versionCode: 120 };
    expect(validateReleaseTarget(previous, { appVersion: '2.4.6', versionCode: 120 }, previous)).toEqual([]);
    for (const actual of [{ appVersion: '2.4.6', versionCode: 121 }, { appVersion: '2.4.7', versionCode: 120 }, { appVersion: '2.4.5', versionCode: 119 }]) {
      expect(validateReleaseTarget(actual, { ...actual }, previous, true)).toContain('Stable blocked: version and versionCode must both increase');
    }
    expect(validateReleaseTarget(previous, { appVersion: '2.4.7', versionCode: 121 }, previous)).toContain('Canonical version differs from explicit expected target');
    expect(validateReleaseTarget(previous, { appVersion: '2.4.6', versionCode: NaN }, previous)).not.toEqual([]);
  });
  it.each([false, true])('build identity exposes clean/dirty=%s and source state', (dirty) => {
    const value = makeBuildIdentity(versions, { ...git, gitDirty: dirty }, 'b'.repeat(64), identity.buildTime, 'mobile');
    expect(value.buildId).toContain(dirty ? '-dirty-' : '-clean-');
    expect(value.buildId).toContain('bbbbbbbbbbbbbbbb');
    expect(value.buildId).toContain(`vc${versions.versionCode}`);
  });
  it('missing Git is unknown-dirty and cannot certify Stable', () => {
    const unknown = readGit(root, () => { throw new Error('no git'); });
    expect(unknown).toEqual({ gitCommit: 'unknown', gitDirty: true, gitAvailable: false });
    expect(makeBuildIdentity(versions, unknown, 'b'.repeat(64), identity.buildTime, 'mobile').buildId).toContain('unknown-dirty');
    expect(checkStable({ versions, git: unknown })).not.toEqual([]);
  });
  it('different dirty source or timestamp creates a different Build ID', () => {
    expect(makeBuildIdentity(versions, git, 'c'.repeat(64), identity.buildTime, 'mobile').buildId).not.toBe(identity.buildId);
    expect(makeBuildIdentity(versions, git, 'b'.repeat(64), '2026-10-01T09:00:00.001Z', 'mobile').buildId).not.toBe(identity.buildId);
    expect(sourceDigest(root)).toMatch(/^[a-f0-9]{64}$/);
  });
  it('manifest includes actual schema identities, APK hash and source identity', () => {
    const m = makeManifest(identity, apk, readSchemas(root));
    expect(m).toMatchObject({ databaseVersion: 6, backupSchemaVersion: 2, backupVersion: 1, recordSchemaVersion: 1, calculationVersion: { ammonia: 'ammonia-v1', oxime: 'oxime-v1' }, apkSha256: apk.sha256, buildId: identity.buildId });
    expect(validateManifest(m)).toEqual([]);
  });
  it.each(['appVersion', 'versionCode', 'buildId', 'apkSha256', 'sourceSha256', 'databaseVersion', 'backupSchemaVersion', 'calculationVersion'])('missing manifest %s fails closed', (key) => {
    const m: Record<string, unknown> = makeManifest(identity, apk, readSchemas(root));
    delete m[key];
    expect(validateManifest(m)).not.toEqual([]);
  });
  it('manifest rejects APK version mismatch, forged identity and dirty release', () => {
    expect(() => makeManifest(identity, { ...apk, versionCode: versions.versionCode + 1 }, readSchemas(root))).toThrow('mismatch');
    expect(validateManifest({ ...makeManifest(identity, apk, readSchemas(root)), buildId: 'forged' })).toContain('Build ID mismatch');
    const dirty = makeBuildIdentity(versions, { ...git, gitDirty: true }, 'b'.repeat(64), identity.buildTime, 'mobile');
    expect(validateManifest(makeManifest(dirty, apk, readSchemas(root), 'release'))).toContain('Dirty/unknown release forbidden');
  });
  it('dirty Stable blocked; clean known aligned source policy passes', () => {
    expect(checkStable({ versions, git: { ...git, gitDirty: true } })).not.toEqual([]);
    expect(checkStable({ versions, git, previous: { appVersion: '1.0.57', versionCode: 58 } })).toEqual([]);
    expect(checkVersions(versions, aligned, pkg, lock)).toEqual([]);
  });
  it('same versionCode or same SemVer cannot become a second Stable', () => {
    expect(checkStable({ versions, git, previous: versions })).not.toEqual([]);
    expect(checkStable({ versions, git, previous: { appVersion: '1.0.57', versionCode: versions.versionCode } })).not.toEqual([]);
  });
  it('Android SemVer and versionCode mismatch each fail', () => {
    expect(checkVersions(versions, 'versionName "1.0.57"\nversionCode 59', pkg, lock)).toContain('Android version mismatch');
    expect(checkVersions(versions, 'versionName "1.0.58"\nversionCode 58', pkg, lock)).toContain('Android versionCode mismatch');
    expect(checkVersions(versions, aligned, { ...pkg, electrocatalysisRelease: {} }, lock)).toContain('Package release metadata mismatch');
  });
  it('actual read-only preflight records dirty debug and blocks Stable before expensive gates', () => {
    expect(runPreflight([], root).ok).toBe(true);
    const stable = runPreflight(['--stable'], root);
    expect(stable.ok).toBe(false);
    expect(stable.gates).toEqual([]);
    expect(stable.errors).toContain('Stable requires --manifest');
    expect(QUALITY_GATES).toContain('android:debug');
  });
});

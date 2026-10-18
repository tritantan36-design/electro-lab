import { describe, expect, it } from 'vitest';
import { categoryFor, deliveryLocation, assertDebugSource, signerCertificateForSdk } from '../../scripts/apk-delivery.mjs';

const apk = { applicationId: 'cn.minc.electrocatalysislab', debuggable: true, appVersion: '1.0.59', versionCode: 60, sha256: 'a'.repeat(64) };
const git = { gitCommit: 'b'.repeat(40), gitDirty: true, gitAvailable: true };
const embedded = { ...git, appVersion: apk.appVersion, versionCode: apk.versionCode, platform: 'mobile', sourceDigestFormat: 'electrocatalysis-source-v2-lf', sourceSha256: 'c'.repeat(64), buildId: '1.0.59-vc60-fixture-mobile' };
const current = { git, sourceSha256: embedded.sourceSha256, versions: { appVersion: apk.appVersion, versionCode: apk.versionCode } };

describe('APK delivery boundary', () => {
  it('only references the exact accepted non-Debug artifact as Stable', () => {
    const STABLE_SHA = 'f'.repeat(64), accepted = new Set([STABLE_SHA]);
    expect(categoryFor(apk)).toBe('debug');
    expect(categoryFor({ ...apk, debuggable: false })).toBe('release-history');
    expect(categoryFor({ ...apk, debuggable: false, sha256: STABLE_SHA }, accepted)).toBe('stable-reference');
    expect(categoryFor({ ...apk, sha256: STABLE_SHA }, accepted)).toBe('debug');
    expect(categoryFor({ ...apk, debuggable: false, sha256: STABLE_SHA })).toBe('release-history');
  });
  it('separates same-version builds by hash and identifies missing historical provenance', () => {
    expect(deliveryLocation(apk, embedded).directory).not.toBe(deliveryLocation({ ...apk, sha256: 'd'.repeat(64) }, embedded).directory);
    expect(deliveryLocation(apk, null).directory).toContain('legacy-no-provenance');
    expect(deliveryLocation(apk, embedded).filename).toContain('-debug-');
  });
  it.each(['../escape', 'bad/id', 'bad\\id', 'bad id'])('rejects unsafe embedded path %s', (buildId) => {
    expect(() => deliveryLocation(apk, { buildId })).toThrow('Unsafe');
  });
  it.each([{ appVersion: '../escape' }, { appVersion: '1.2.3/other' }, { versionCode: -1 }, { versionCode: 1.5 }])('rejects unsafe APK filename identity %j', (patch) => {
    expect(() => deliveryLocation({ ...apk, ...patch }, embedded)).toThrow('Unsafe APK version');
  });
  it('accepts matching current mobile Debug identity', () => {
    expect(() => assertDebugSource(apk, embedded, current)).not.toThrow();
  });
  it.each([
    { sourceSha256: 'd'.repeat(64) }, { gitCommit: 'e'.repeat(40) }, { gitDirty: false },
    { gitAvailable: false }, { platform: 'web' }, { sourceDigestFormat: undefined },
    { appVersion: '1.0.58' }, { versionCode: 59 },
  ])('fails closed on source/provenance mismatch %j', (patch) => {
    expect(() => assertDebugSource(apk, { ...embedded, ...patch }, current)).toThrow('identity mismatch');
  });
  it('rejects missing provenance, wrong package and Release through Debug delivery', () => {
    expect(() => assertDebugSource(apk, null, current)).toThrow();
    expect(() => assertDebugSource({ ...apk, applicationId: 'other' }, embedded, current)).toThrow();
    expect(() => assertDebugSource({ ...apk, debuggable: false }, embedded, current)).toThrow();
  });
  it('reads ordinary and SDK-scoped rotation certificates without approving a new key', () => {
    const legacy = 'a'.repeat(64), rotated = 'b'.repeat(64);
    expect(signerCertificateForSdk(`Signer #1 certificate SHA-256 digest: ${legacy}\n`)).toBe(legacy);
    const output = `Signer (minSdkVersion=33, maxSdkVersion=2147483647) certificate SHA-256 digest: ${rotated}\nSigner (minSdkVersion=24, maxSdkVersion=32) certificate SHA-256 digest: ${legacy}\n`;
    expect(signerCertificateForSdk(output, 36)).toBe(rotated);
    expect(signerCertificateForSdk(output, 30)).toBe(legacy);
    expect(() => signerCertificateForSdk(output, 23)).toThrow();
  });
  it('rejects absent or ambiguous signer evidence', () => {
    expect(() => signerCertificateForSdk('')).toThrow();
    expect(() => signerCertificateForSdk(`Signer #1 certificate SHA-256 digest: ${'a'.repeat(64)}\nSigner #2 certificate SHA-256 digest: ${'b'.repeat(64)}\n`)).toThrow();
  });
});

import { describe, expect, it } from 'vitest';
import { classifyPromotedReceipt } from '../../scripts/apk-history-audit.mjs';

function fixture() {
  const manifest = { appVersion: 'fixture-only', versionCode: 7, applicationId: 'fixture.app', apkSha256: 'a'.repeat(64),
    apkSize: 123, certificateSha256: 'b'.repeat(64), gitCommit: 'c'.repeat(40), sourceSha256: 'd'.repeat(64) };
  return { manifest, receipt: { ...manifest, artifactRole: 'release-history', signatureVerified: true, apkDebuggable: false, deviceAcceptance: 'NOT CLAIMED' } };
}

describe('Original RC receipt after exact bytes are independently promoted', () => {
  it.each(['NOT CLAIMED', 'PENDING / NOT VERIFIED'])('preserves original unverified acceptance and role: %s', acceptance => {
    const { manifest, receipt } = fixture(); receipt.deviceAcceptance = acceptance;
    const before = structuredClone(receipt);
    expect(classifyPromotedReceipt(receipt, manifest, 'fixture')).toEqual({ sha256: manifest.apkSha256,
      status: 'ORIGINAL RELEASE-HISTORY RECEIPT / SAME VERIFIED STABLE BYTES / NOT A STABLE NOMINATION' });
    expect(receipt).toEqual(before);
  });
  it('accepts the separate stable-reference receipt without rewriting it', () => {
    const { manifest, receipt } = fixture(); receipt.artifactRole = 'stable-reference';
    receipt.deviceAcceptance = 'DEVICE ACCEPTANCE PASS (original exact-artifact evidence only)';
    expect(classifyPromotedReceipt(receipt, manifest, 'fixture').status).toBe('VERIFIED CANONICAL STABLE');
  });
  it('rejects a Debug or unknown role even for the same SHA', () => {
    const { manifest, receipt } = fixture(); receipt.artifactRole = 'debug';
    expect(() => classifyPromotedReceipt(receipt, manifest, 'fixture')).toThrow('role');
  });
  it('rejects changed native signing identity', () => {
    const { manifest, receipt } = fixture(); receipt.certificateSha256 = 'e'.repeat(64);
    expect(() => classifyPromotedReceipt(receipt, manifest, 'fixture')).toThrow('certificateSha256');
  });
  it('rejects invented RC device acceptance and unverified stable-reference acceptance', () => {
    const { manifest, receipt } = fixture(); receipt.deviceAcceptance = 'DEVICE ACCEPTANCE PASS';
    expect(() => classifyPromotedReceipt(receipt, manifest, 'fixture')).toThrow('deviceAcceptance');
    receipt.artifactRole = 'stable-reference'; receipt.deviceAcceptance = 'NOT CLAIMED';
    expect(() => classifyPromotedReceipt(receipt, manifest, 'fixture')).toThrow('deviceAcceptance');
  });
});

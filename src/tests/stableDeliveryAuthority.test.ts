import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync, unlinkSync, existsSync } from 'node:fs';
import { join } from 'node:path';

// Native Android tools are mocked, not the collector or its filesystem writes.
// The legacy sentinel lets the pre-fix production hardcode run on a tiny fixture.
const legacy = '18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc';
vi.mock('../../scripts/release-metadata.mjs', async (original) => {
  const actual = await original<typeof import('../../scripts/release-metadata.mjs')>();
  const hash = (bytes: Buffer) => bytes.toString() === 'legacy-apk' ? '18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc' : actual.sha256(bytes);
  return { ...actual, sha256: hash, findAapt: () => 'fixture-aapt', validateManifest: () => [],
    sourceDigest: () => 'd'.repeat(64), readGit: () => ({ gitCommit: 'e'.repeat(40), gitAvailable: true, gitDirty: false }),
    readVersions: () => ({ appVersion: '9.0.0', versionCode: 900 }),
    inspectApk: (path: string) => {
      const bytes = readFileSync(path), text = bytes.toString();
      return { path, applicationId: 'cn.minc.electrocatalysislab', appVersion: text === 'legacy-apk' ? '1.0.59' : text === 'debug-apk' ? '9.0.0' : '1.0.61', versionCode: text === 'legacy-apk' ? 60 : text === 'debug-apk' ? 900 : 62, debuggable: text === 'debug-apk', size: bytes.length, sha256: hash(bytes) };
    } };
});
vi.mock('../../scripts/release-rotation.mjs', () => ({
  inspectReleaseSignature: () => ({ certificateSha256: 'a'.repeat(64) }),
  runSigner: () => ({ status: 0, stdout: `Signer #1 certificate SHA-256 digest: ${'a'.repeat(64)}\n` }),
}));
vi.mock('node:child_process', () => ({ execFileSync: (_tool: string, args: string[]) => {
  const bytes = readFileSync(args[1], 'utf8');
  if (bytes !== 'debug-apk' && bytes !== 'superseded-rc') throw Error('No fixture embedded snapshot');
  return Buffer.from(JSON.stringify({ appVersion: bytes === 'debug-apk' ? '9.0.0' : '1.0.61', versionCode: bytes === 'debug-apk' ? 900 : 62,
    gitCommit: 'e'.repeat(40), gitAvailable: true, gitDirty: false, platform: 'mobile', sourceDigestFormat: 'electrocatalysis-source-v2-lf',
    sourceSha256: 'd'.repeat(64), buildTime: '2099-01-01T00:00:00Z', buildId: bytes + '-future' }));
} }));

import { collectApks } from '../../scripts/apk-delivery.mjs';
import { sha256 } from '../../scripts/release-metadata.mjs';
import { resolvePreviousStableArtifact } from '../../scripts/stable-artifact.mjs';
import { inspectReleaseSignature } from '../../scripts/release-rotation.mjs';
import { planApkRetention } from '../../scripts/apk-retention-plan.mjs';

const roots: string[] = [];
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }); });
function put(path: string, value: string | object) {
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, typeof value === 'string' ? value : JSON.stringify(value));
}
function fixture() {
  const scratch = join(process.cwd(), '.release-work'); mkdirSync(scratch, { recursive: true });
  const root = mkdtempSync(join(scratch, 'stable-delivery-')); roots.push(root);
  const destination = join(root, 'outputs/apk');
  const oldDir = join(root, 'outputs/releases/1.0.59-vc60-2026-10-03-local-stable-18a53e3a');
  const dir = join(root, 'outputs/releases/current');
  function archive(directory: string, name: string, bytes: string, version: string, code: number) {
    const apkFile = join(directory, name), manifestFile = join(directory, 'RELEASE_MANIFEST.json');
    put(apkFile, bytes);
    const apkSha256 = sha256(Buffer.from(bytes));
    put(manifestFile, { manifestVersion: 1, appVersion: version, versionCode: code, applicationId: 'cn.minc.electrocatalysislab', apkSha256, apkSize: bytes.length, apkDebuggable: false, buildType: 'release', certificateSha256: 'a'.repeat(64), gitCommit: 'b'.repeat(40), sourceSha256: 'c'.repeat(64), sourceDigestFormat: 'electrocatalysis-source-v2-lf' });
    const manifestSha256 = sha256(readFileSync(manifestFile));
    put(join(directory, 'ARCHIVE_INDEX.json'), { ok: true, localArchiveOnly: true, archiveApk: { path: apkFile, sha256: apkSha256 }, stableAuthoritySha256: apkSha256, manifestSha256, deviceAcceptance: { status: 'DEVICE ACCEPTANCE PASS', artifactSha256: apkSha256 } });
    return { apkFile, apkSha256, apkSize: bytes.length, manifestFile, manifestSha256, archivePath: directory, archiveIndexSha256: sha256(readFileSync(join(directory, 'ARCHIVE_INDEX.json'))) };
  }
  const historicalStable = { ...archive(oldDir, 'ElectrocatalysisLab-1.0.59-vc60-release.apk', 'legacy-apk', '1.0.59', 60), appVersion: '1.0.59', versionCode: 60 };
  const stable = archive(dir, 'stable.apk', 'current-apk', '1.0.61', 62);
  const rc = join(root, 'outputs/device-tests/newer-rc.apk'); put(rc, 'superseded-rc');
  put(join(root, 'android/app/build/outputs/apk/debug/app-debug.apk'), 'debug-apk');
  const authority = { authorityVersion: 1, appVersion: '1.0.61', versionCode: 62, applicationId: 'cn.minc.electrocatalysislab', ...stable, apkDebuggable: false, deviceAcceptance: 'PASS — OWNER CONFIRMED', certificateSha256: 'a'.repeat(64), buildCommit: 'b'.repeat(40), executableSourceCommit: 'b'.repeat(40), sourceSha256: 'c'.repeat(64), sourceDigestFormat: 'electrocatalysis-source-v2-lf', supersededReleaseCandidate: { apkSha256: sha256(Buffer.from('superseded-rc')), status: 'Superseded Release Candidate / PRESERVED / NOT PROMOTED' } };
  Object.assign(authority, { historicalStable });
  const authorityPath = join(root, 'docs/LOCAL_STABLE_AUTHORITY.json'); put(authorityPath, authority);
  for (const name of ['INDEX.md', 'CATALOG.json', 'LATEST_STABLE.json', 'LATEST_DEBUG.json']) put(join(destination, name), `prior-${name}`);
  const prior = () => ['INDEX.md', 'CATALOG.json', 'LATEST_STABLE.json', 'LATEST_DEBUG.json'].map(name => readFileSync(join(destination, name), 'utf8'));
  return { root, destination, authority: { ...authority, historicalStable }, authorityPath, prior, rc };
}

describe('canonical Stable collector regression (isolated filesystem)', () => {
  function retiredFixture() {
    const f = fixture(); collectApks(f.root);
    const old = f.authority.historicalStable;
    const catalog = JSON.parse(readFileSync(join(f.destination, 'CATALOG.json'), 'utf8'));
    const record = catalog.artifacts.find((r: { apkSha256: string }) => r.apkSha256 === old.apkSha256);
    // A genuine production receipt retains embedded provenance. Our native
    // fixture has no embedded legacy ZIP, so supply that frozen identity here.
    const manifest = JSON.parse(readFileSync(old.manifestFile, 'utf8'));
    put(record.deliveryRecord, { ...JSON.parse(readFileSync(record.deliveryRecord, 'utf8')), gitCommit: manifest.gitCommit, sourceSha256: manifest.sourceSha256 });
    const receipt = readFileSync(record.deliveryRecord);
    const ref = { apkSha256: old.apkSha256, archivePath: old.archivePath,
      archiveIndexSha256: old.archiveIndexSha256, manifestSha256: old.manifestSha256,
      deliveryRecord: record.deliveryRecord, receiptSha256: sha256(receipt) };
    const next = { ...f.authority, historicalStable: undefined as typeof old | undefined, retiredStable: [ref] };
    put(f.authorityPath, next); unlinkSync(old.apkFile);
    return { ...f, old, record, receipt, ref, next };
  }
  it('preserves explicitly pinned accepted Stable metadata after owner-authorized binary retirement, without granting current authority', () => {
    const f = retiredFixture(); collectApks(f.root); collectApks(f.root);
    const catalog = JSON.parse(readFileSync(join(f.destination, 'CATALOG.json'), 'utf8'));
    expect(catalog.stableAuthoritySha256).toBe(f.authority.apkSha256);
    expect(catalog.historicalStable).toEqual([]);
    expect(catalog.artifacts.some((r: { apkSha256: string }) => r.apkSha256 === f.old.apkSha256)).toBe(false);
    expect(catalog.unavailableHistoricalRecords).toContainEqual(expect.objectContaining({ apkSha256: f.old.apkSha256,
      artifactAvailable: false, historicalDeviceAcceptance: 'DEVICE ACCEPTANCE PASS (historical evidence only)',
      stableStatus: 'RETIRED HISTORICAL STABLE / BINARY ABSENT / NOT REVERIFIED' }));
    expect(readFileSync(f.record.deliveryRecord)).toEqual(f.receipt);
    expect(existsSync(f.old.apkFile)).toBe(false);
  });
  it.each(['unanchored', 'receipt', 'index', 'manifest', 'identity', 'acceptance', 'inventory', 'duplicate', 'current', 'previous', 'escape'])
    ('rejects retired metadata damage before publishing: %s', (damage) => {
      const f = retiredFixture(), before = f.prior();
      if (damage === 'unanchored') f.next.retiredStable = [];
      if (damage === 'receipt') put(f.record.deliveryRecord, { ...JSON.parse(f.receipt.toString()), deviceAcceptance: 'PASS' });
      if (damage === 'index') put(join(f.old.archivePath, 'ARCHIVE_INDEX.json'), '{}');
      if (damage === 'manifest') put(f.old.manifestFile, '{}');
      if (damage === 'identity') {
        put(f.record.deliveryRecord, { ...JSON.parse(f.receipt.toString()), certificateSha256: 'f'.repeat(64) });
        f.ref.receiptSha256 = sha256(readFileSync(f.record.deliveryRecord));
      }
      if (damage === 'acceptance' || damage === 'inventory') {
        const file = join(f.old.archivePath, 'ARCHIVE_INDEX.json'), index = JSON.parse(readFileSync(file, 'utf8'));
        if (damage === 'acceptance') index.deviceAcceptance.artifactSha256 = 'f'.repeat(64);
        else index.copiedFiles = [{ file: 'evidence.json', sha256: 'f'.repeat(64) }];
        put(file, index); f.ref.archiveIndexSha256 = sha256(readFileSync(file));
      }
      if (damage === 'duplicate') f.next.retiredStable.push(f.ref);
      if (damage === 'current') { f.next.apkSha256 = f.ref.apkSha256; }
      if (damage === 'previous') { f.next.historicalStable = f.old; }
      if (damage === 'escape') f.ref.archivePath = join(f.root, '..');
      put(f.authorityPath, f.next);
      expect(() => collectApks(f.root)).toThrow();
      expect(f.prior()).toEqual(before);
    });
  it('accepts known historical unverified wording without rewriting frozen receipt bytes', () => {
    const f = fixture(); collectApks(f.root);
    const catalog = JSON.parse(readFileSync(join(f.destination, 'CATALOG.json'), 'utf8'));
    const debug = catalog.artifacts.find((r: { apkDebuggable: boolean }) => r.apkDebuggable);
    const receipt = JSON.parse(readFileSync(debug.deliveryRecord, 'utf8'));
    receipt.deviceAcceptance = 'PENDING / NOT VERIFIED';
    receipt.gitDirty = true; receipt.stableStatus = 'NOT STABLE';
    put(debug.deliveryRecord, receipt);
    const frozen = readFileSync(debug.deliveryRecord);
    expect(() => collectApks(f.root)).not.toThrow();
    expect(readFileSync(debug.deliveryRecord)).toEqual(frozen);
  });
  it.each(['PASS', 'DEVICE ACCEPTANCE PASS', 'unknown'])('does not normalize unproven acceptance %s', (status) => {
    const f = fixture(); collectApks(f.root);
    const catalog = JSON.parse(readFileSync(join(f.destination, 'CATALOG.json'), 'utf8'));
    const debug = catalog.artifacts.find((r: { apkDebuggable: boolean }) => r.apkDebuggable);
    put(debug.deliveryRecord, { ...JSON.parse(readFileSync(debug.deliveryRecord, 'utf8')), deviceAcceptance: status });
    const before = f.prior();
    expect(() => collectApks(f.root)).toThrow(/deviceAcceptance/);
    expect(f.prior()).toEqual(before);
  });
  it('uses the verified retained original even with a missing or tampered legacy manifest path', () => {
    const f = fixture();
    const previous = JSON.parse(readFileSync(f.authority.manifestFile, 'utf8'));
    // Freeze the original manifest's stale apkFile; do not rewrite it in resolver.
    previous.apkFile = join(f.root, '.release-work/old-frozen/stale.apk');
    put(f.authority.manifestFile, previous);
    f.authority.manifestSha256 = sha256(readFileSync(f.authority.manifestFile));
    const indexPath = join(f.authority.archivePath, 'ARCHIVE_INDEX.json');
    const index = JSON.parse(readFileSync(indexPath, 'utf8'));
    index.manifestSha256 = f.authority.manifestSha256; put(indexPath, index);
    f.authority.archiveIndexSha256 = sha256(readFileSync(indexPath)); put(f.authorityPath, f.authority);
    const before = readFileSync(f.authority.manifestFile);
    expect(resolvePreviousStableArtifact(f.root, previous, 'fixture-aapt', inspectReleaseSignature)).toBe(f.authority.apkFile);
    put(previous.apkFile, 'tampered alias');
    expect(resolvePreviousStableArtifact(f.root, previous, 'fixture-aapt', inspectReleaseSignature)).toBe(f.authority.apkFile);
    expect(readFileSync(f.authority.manifestFile)).toEqual(before);
    expect(() => resolvePreviousStableArtifact(f.root, { ...previous, sourceSha256: 'f'.repeat(64) }, 'fixture-aapt', inspectReleaseSignature)).toThrow('manifest');
    expect(() => resolvePreviousStableArtifact(f.root, { ...previous, apkSha256: 'f'.repeat(64) }, 'fixture-aapt', inspectReleaseSignature)).toThrow('manifest');
  });
  it('does not recreate Stable APK mirrors and does not fall back after canonical archive damage', () => {
    const f = fixture(); collectApks(f.root);
    const catalog = JSON.parse(readFileSync(join(f.destination, 'CATALOG.json'), 'utf8'));
    expect(catalog.artifacts.find((r: { apkSha256: string }) => r.apkSha256 === f.authority.apkSha256).apkFile).toBe(f.authority.apkFile);
    const previous = JSON.parse(readFileSync(f.authority.manifestFile, 'utf8'));
    unlinkSync(f.authority.apkFile);
    expect(() => resolvePreviousStableArtifact(f.root, previous, 'fixture-aapt', inspectReleaseSignature)).toThrow();
  });
  it('can collect Release artifacts without a current Debug build; Debug mode remains strict', () => {
    const f = fixture(); unlinkSync(join(f.root, 'android/app/build/outputs/apk/debug/app-debug.apk'));
    expect(() => collectApks(f.root)).not.toThrow();
    const catalog = JSON.parse(readFileSync(join(f.destination, 'CATALOG.json'), 'utf8'));
    expect(catalog.latestAvailableDebugSha256).toBeNull();
    expect(JSON.parse(readFileSync(join(f.destination, 'LATEST_DEBUG.json'), 'utf8')).available).toBe(false);
    expect(() => collectApks(f.root, '--debug')).toThrow();
  });
  it('preserves metadata-only history explicitly as unavailable rather than resurrecting an old Debug pointer', () => {
    const f = fixture(); collectApks(f.root);
    const catalog = JSON.parse(readFileSync(join(f.destination, 'CATALOG.json'), 'utf8'));
    const debug = catalog.artifacts.find((r: { apkDebuggable: boolean }) => r.apkDebuggable);
    const frozen = readFileSync(debug.deliveryRecord);
    unlinkSync(debug.apkFile); unlinkSync(join(f.root, 'android/app/build/outputs/apk/debug/app-debug.apk'));
    collectApks(f.root);
    const next = JSON.parse(readFileSync(join(f.destination, 'CATALOG.json'), 'utf8'));
    expect(next.latestAvailableDebugSha256).toBeNull();
    expect(next.unavailableHistoricalRecords).toContainEqual(expect.objectContaining({ apkSha256: debug.apkSha256, artifactAvailable: false, status: 'BINARY ABSENT / NOT REVERIFIED' }));
    expect(readFileSync(debug.deliveryRecord)).toEqual(frozen);
    expect(existsSync(debug.apkFile)).toBe(false);
  });
  it('validates all old receipts before copying any new artifact or replacing indexes', () => {
    const f = fixture(); collectApks(f.root);
    const catalog = JSON.parse(readFileSync(join(f.destination, 'CATALOG.json'), 'utf8'));
    const last = catalog.artifacts.find((r: { apkDebuggable: boolean }) => r.apkDebuggable);
    put(last.deliveryRecord, { ...JSON.parse(readFileSync(last.deliveryRecord, 'utf8')), sourceSha256: 'f'.repeat(64) });
    const before = f.prior();
    // A new same-package Release input sorts before the pre-existing Debug input.
    put(join(f.root, 'outputs/device-tests/aaa-new.apk'), 'new-release');
    expect(() => collectApks(f.root)).toThrow(/sourceSha256/);
    expect(f.prior()).toEqual(before);
    const newHash = sha256(Buffer.from('new-release'));
    expect(existsSync(join(f.destination, 'release-history', `1.0.61-vc62-legacy-no-provenance--${newHash.slice(0, 12)}`))).toBe(false);
  });
  it('retention planning protects original Stable, referenced RC and evidence; no deletion occurs', () => {
    const f = fixture(); collectApks(f.root);
    const duplicate = join(f.root, '.release-work/duplicate.apk'); put(duplicate, 'current-apk');
    put(join(f.root, 'outputs/device-tests/RELEASE_MANIFEST.json'), { apkFile: f.rc, apkSha256: sha256(readFileSync(f.rc)) });
    const plans = planApkRetention(f.root, [f.authority.apkFile, duplicate, f.rc], 'fixture-aapt', inspectReleaseSignature);
    expect(plans.map((p: { status: string }) => p.status)).toEqual(['BLOCKED', 'DUPLICATE PLAN ONLY', 'BLOCKED']);
    expect(plans.every((p: { deletionPerformed: boolean; path: string }) => !p.deletionPerformed && existsSync(p.path))).toBe(true);
    expect(() => planApkRetention(f.root, [f.authority.manifestFile], 'fixture-aapt', inspectReleaseSignature)).toThrow('explicit APK');
    expect(() => planApkRetention(f.root, [join(f.root, '../escape.apk')], 'fixture-aapt', inspectReleaseSignature)).toThrow('outside');
  });
  it('retention follows inventoried sidecars and relative APK references, not only familiar filenames', () => {
    const f = fixture(); collectApks(f.root);
    const directory = join(f.root, 'outputs/support');
    const duplicate = join(directory, 'duplicate.apk'); put(duplicate, 'current-apk');
    put(join(directory, 'custom-evidence.json'), { apkFile: 'duplicate.apk' });
    put(join(directory, 'ARCHIVE_INDEX.json'), { copiedFiles: [{ filename: 'custom-evidence.json' }] });
    expect(planApkRetention(f.root, [duplicate], 'fixture-aapt', inspectReleaseSignature)[0]).toMatchObject({ status: 'BLOCKED', deletionPerformed: false });
    expect(existsSync(duplicate)).toBe(true);
  });
  it('does not interpret corrupt independent scratch repositories as project authority, but rejects corrupt retained evidence', () => {
    const f = fixture(); collectApks(f.root);
    put(join(f.root, '.release-work/old-fixture/docs/LOCAL_STABLE_AUTHORITY.json'), '{');
    expect(planApkRetention(f.root, [f.authority.apkFile], 'fixture-aapt', inspectReleaseSignature)[0].status).toBe('BLOCKED');
    const file = join(f.root, 'outputs/support/RELEASE_MANIFEST.json'); put(file, '{');
    expect(() => planApkRetention(f.root, [f.authority.apkFile], 'fixture-aapt', inspectReleaseSignature)).toThrow('Invalid retained evidence: ' + file);
  });
  it.each(['--collect', '--debug'])('real collector %s never rolls current 1.0.61 back to historical 1.0.59, newer Debug or same-version RC', (mode) => {
    const f = fixture(); collectApks(f.root, mode);
    const catalog = JSON.parse(readFileSync(join(f.destination, 'CATALOG.json'), 'utf8'));
    expect(catalog.stableAuthoritySha256).toBe(f.authority.apkSha256);
    expect(catalog.currentLocalStable.appVersion).toBe('1.0.61');
    const index = readFileSync(join(f.destination, 'INDEX.md'), 'utf8');
    expect(index.split('最新已生成Debug')[0]).toContain(f.authority.apkSha256);
    expect(catalog.artifacts.find((r: { apkSha256: string }) => r.apkSha256 === legacy).stableStatus).toBe('HISTORICAL STABLE / NOT CURRENT');
    expect(catalog.artifacts.find((r: { apkDebuggable: boolean }) => r.apkDebuggable).stableStatus).toBe('NOT STABLE');
    expect(catalog.artifacts.find((r: { apkSha256: string }) => r.apkSha256 === f.authority.supersededReleaseCandidate.apkSha256).stableStatus).toContain('NOT PROMOTED');
    expect(readFileSync(join(f.destination, 'LATEST_STABLE.json'))).toEqual(readFileSync(f.authorityPath));
    // Repeat refresh exercises immutable evidence and cannot change authority.
    collectApks(f.root);
    expect(JSON.parse(readFileSync(join(f.destination, 'CATALOG.json'), 'utf8')).stableAuthoritySha256).toBe(f.authority.apkSha256);
  });
  it.each(['missing', 'malformed', 'schema', 'apk-missing', 'apk-hash', 'manifest-missing', 'manifest-hash', 'archive-missing', 'archive-hash', 'debuggable', 'acceptance', 'package', 'version', 'escape', 'manifest-schema', 'manifest-role', 'signature', 'provenance', 'inventory', 'archive-acceptance'])('fails closed, preserving all prior outputs: %s', (damage) => {
    const f = fixture(), before = f.prior();
    if (damage === 'missing') unlinkSync(f.authorityPath);
    else if (damage === 'malformed') put(f.authorityPath, '{');
    else if (damage === 'apk-missing') unlinkSync(f.authority.apkFile);
    else if (damage === 'apk-hash') put(f.authority.apkFile, 'tampered');
    else if (damage === 'manifest-missing') unlinkSync(f.authority.manifestFile);
    else if (damage === 'manifest-hash') put(f.authority.manifestFile, '{}');
    else if (damage === 'archive-missing') unlinkSync(join(f.authority.archivePath, 'ARCHIVE_INDEX.json'));
    else if (damage === 'archive-hash') put(join(f.authority.archivePath, 'ARCHIVE_INDEX.json'), '{}');
    else if (['manifest-schema', 'manifest-role', 'signature', 'provenance', 'inventory', 'archive-acceptance'].includes(damage)) {
      const manifest = JSON.parse(readFileSync(f.authority.manifestFile, 'utf8'));
      Object.assign(manifest, damage === 'manifest-schema' ? { manifestVersion: 2 } : damage === 'manifest-role' ? { buildType: 'debug' } : damage === 'signature' ? { certificateSha256: 'f'.repeat(64) } : damage === 'provenance' ? { sourceSha256: 'f'.repeat(64) } : {});
      put(f.authority.manifestFile, manifest); f.authority.manifestSha256 = sha256(readFileSync(f.authority.manifestFile));
      const archivePath = join(f.authority.archivePath, 'ARCHIVE_INDEX.json');
      const archive = JSON.parse(readFileSync(archivePath, 'utf8')); archive.manifestSha256 = f.authority.manifestSha256;
      if (damage === 'inventory') archive.copiedFiles = [{ filename: 'stable.apk', sha256: 'f'.repeat(64) }];
      if (damage === 'archive-acceptance') archive.deviceAcceptance.status = 'PENDING';
      put(archivePath, archive); f.authority.archiveIndexSha256 = sha256(readFileSync(archivePath));
      put(f.authorityPath, f.authority);
    } else put(f.authorityPath, { ...f.authority, ...(damage === 'schema' ? { authorityVersion: 2 } : damage === 'debuggable' ? { apkDebuggable: true } : damage === 'acceptance' ? { deviceAcceptance: 'PENDING' } : damage === 'package' ? { applicationId: 'other' } : damage === 'version' ? { versionCode: 63 } : { archivePath: join(f.root, '..') }) });
    expect(() => collectApks(f.root)).toThrow();
    expect(f.prior()).toEqual(before);
    expect(() => collectApks(f.root, '--debug')).toThrow();
    expect(f.prior()).toEqual(before);
  });
});

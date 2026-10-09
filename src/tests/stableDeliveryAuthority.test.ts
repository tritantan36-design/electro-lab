import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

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

const roots: string[] = [];
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }); });
function put(path: string, value: string | object) {
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, typeof value === 'string' ? value : JSON.stringify(value));
}
function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'stable-delivery-')); roots.push(root);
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
  archive(oldDir, 'ElectrocatalysisLab-1.0.59-vc60-release.apk', 'legacy-apk', '1.0.59', 60);
  const stable = archive(dir, 'stable.apk', 'current-apk', '1.0.61', 62);
  const rc = join(root, 'outputs/device-tests/newer-rc.apk'); put(rc, 'superseded-rc');
  put(join(root, 'android/app/build/outputs/apk/debug/app-debug.apk'), 'debug-apk');
  const authority = { authorityVersion: 1, appVersion: '1.0.61', versionCode: 62, applicationId: 'cn.minc.electrocatalysislab', ...stable, apkDebuggable: false, deviceAcceptance: 'PASS — OWNER CONFIRMED', certificateSha256: 'a'.repeat(64), buildCommit: 'b'.repeat(40), executableSourceCommit: 'b'.repeat(40), sourceSha256: 'c'.repeat(64), sourceDigestFormat: 'electrocatalysis-source-v2-lf', supersededReleaseCandidate: { apkSha256: sha256(Buffer.from('superseded-rc')), status: 'Superseded Release Candidate / PRESERVED / NOT PROMOTED' } };
  const authorityPath = join(root, 'docs/LOCAL_STABLE_AUTHORITY.json'); put(authorityPath, authority);
  for (const name of ['INDEX.md', 'CATALOG.json', 'LATEST_STABLE.json', 'LATEST_DEBUG.json']) put(join(destination, name), `prior-${name}`);
  const prior = () => ['INDEX.md', 'CATALOG.json', 'LATEST_STABLE.json', 'LATEST_DEBUG.json'].map(name => readFileSync(join(destination, name), 'utf8'));
  return { root, destination, authority, authorityPath, prior, rc };
}

describe('canonical Stable collector regression (isolated filesystem)', () => {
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

import { afterEach, describe, expect, it } from 'vitest';
import { mkdirSync, writeFileSync, readFileSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { createProjectScratch, removeProjectScratch } from '../../scripts/project-workspace.mjs';
import { makeBuildIdentity, makeManifest, readSchemas, sha256 } from '../../scripts/release-metadata.mjs';
import { firstStableDecision, signingPolicy } from '../../scripts/release-rotation.mjs';
import { verifyFrozenArtifact, containedFile } from '../../scripts/verify-frozen-artifact.mjs';
import { runPreflight } from '../../scripts/release-preflight.mjs';

const root = process.cwd(), owned: string[] = [];
afterEach(() => { for (const path of owned.splice(0)) removeProjectScratch(path); });
function fixture() {
  const directory = createProjectScratch('frozen-fixture'); owned.push(directory);
  const apkFile = join(directory, 'exact.apk'); writeFileSync(apkFile, 'fixture-release-bytes');
  const identity = makeBuildIdentity({ appVersion: '1.0.59', versionCode: 60, formulaVersion: 'fixture' }, { gitAvailable: true, gitDirty: false, gitCommit: 'a'.repeat(40) }, 'b'.repeat(64), '2026-10-03T00:00:00Z', 'mobile');
  const certificate = signingPolicy(root).approvedLegacyCertificateSha256;
  const manifest = { ...makeManifest(identity, { path: 'old/now-absent.apk', appVersion: identity.appVersion, versionCode: identity.versionCode, debuggable: false, sha256: sha256(readFileSync(apkFile)), size: readFileSync(apkFile).length, applicationId: 'cn.minc.electrocatalysislab' }, readSchemas(root), 'release'),
    signatureVerified: true, certificateSha256: certificate, signingMode: 'legacy-continuity', rotationStatus: 'deferred', signingSdkVersion: 36, rotationMinSdkVersion: null, signingLineage: [],
    firstStable: true, ownerApproved: true, previousStable: null, firstStableDecisionSha256: firstStableDecision(root).sha256 };
  const manifestFile = join(directory, 'RELEASE_MANIFEST.json'); writeFileSync(manifestFile, JSON.stringify(manifest));
  const inventory = { ok: true, localArchiveOnly: true, stableAuthoritySha256: manifest.apkSha256, archiveApk: { path: 'old/exact.apk' }, manifestSha256: sha256(readFileSync(manifestFile)), copiedFiles: ['exact.apk', 'RELEASE_MANIFEST.json'].map(filename => ({ filename, sha256: sha256(readFileSync(join(directory, filename))), bytes: readFileSync(join(directory, filename)).length })) };
  const inventoryFile = join(directory, 'ARCHIVE_INDEX.json'); writeFileSync(inventoryFile, JSON.stringify(inventory));
  const material = { directory, apkSha256: manifest.apkSha256, manifestSha256: inventory.manifestSha256, inventorySha256: sha256(readFileSync(inventoryFile)) };
  const execute = (tool: string) => ({ status: 0, stderr: '', stdout: tool === 'fixture-aapt' ? `package: name='${manifest.applicationId}' versionCode='60' versionName='1.0.59'` : tool === 'tar' ? JSON.stringify({ ...identity, ...readSchemas(root) }) : `Number of signers: 1\nSigner #1 certificate SHA-256 digest: ${certificate}\n` });
  return { directory, manifest, manifestFile, inventory, inventoryFile, material, execute, apkFile };
}
describe('Exact frozen artifact verification / native output fixtures', () => {
  it('passes relocated frozen bytes without demanding current source/commit or old apkFile path', () => {
    const f = fixture(), before = readFileSync(f.manifestFile);
    const result = verifyFrozenArtifact(root, f.material, { execute: f.execute, aapt: 'fixture-aapt' });
    expect(result.ok, JSON.stringify(result.errors)).toBe(true);
    expect(result.original?.gitCommit).toBe('a'.repeat(40));
    expect(result.verifier.gitCommit).not.toBe(result.original?.gitCommit);
    expect(result.releaseAuthorized).toBe(false); expect(result.stablePromoted).toBe(false);
    expect(readFileSync(f.manifestFile)).toEqual(before);
    expect(result.commands).toHaveLength(3);
  });
  it.each(['apk', 'manifest', 'inventory', 'missing', 'same-version-other-sha', 'outside', 'escape-item'])('fails closed before native tools on %s', mode => {
    const f = fixture(); let calls = 0;
    if (mode === 'apk') writeFileSync(f.apkFile, 'tampered');
    if (mode === 'manifest') writeFileSync(f.manifestFile, '{}');
    if (mode === 'inventory') writeFileSync(f.inventoryFile, '{}');
    if (mode === 'missing') unlinkSync(f.apkFile);
    if (mode === 'same-version-other-sha') f.material.apkSha256 = 'f'.repeat(64);
    if (mode === 'outside') f.material.directory = join(root, '..');
    if (mode === 'escape-item') { f.inventory.copiedFiles.push({ filename: '../outside', bytes: 1, sha256: 'a'.repeat(64) }); writeFileSync(f.inventoryFile, JSON.stringify(f.inventory)); f.material.inventorySha256 = sha256(readFileSync(f.inventoryFile)); }
    const result = verifyFrozenArtifact(root, f.material, { aapt: 'fixture-aapt', execute: (tool: string) => { calls++; return f.execute(tool); } });
    expect(result.ok).toBe(false); expect(calls).toBe(0); expect(result.errors[0].stage).toBe('input');
  });
  it('requires all three independent material pins', () => {
    const f = fixture(); const result = verifyFrozenArtifact(root, { ...f.material, manifestSha256: undefined });
    expect(result.ok).toBe(false); expect(result.commands).toHaveLength(0);
  });
  it('supports the explicit frozen RC inventory without granting Stable authority', () => {
    const f = fixture();
    const rc = { role: 'RELEASE CANDIDATE SUPPORT INVENTORY / NOT STABLE AUTHORITY', apkSha256: f.manifest.apkSha256, manifestSha256: f.material.manifestSha256,
      frozenBuildCommit: f.manifest.gitCommit, sourceSha256: f.manifest.sourceSha256, files: f.inventory.copiedFiles.map(item => ({ name: item.filename, bytes: item.bytes, sha256: item.sha256 })) };
    writeFileSync(f.inventoryFile, JSON.stringify(rc));
    const material = { ...f.material, inventorySha256: sha256(readFileSync(f.inventoryFile)), apkFile: 'exact.apk' };
    expect(verifyFrozenArtifact(root, material, { execute: f.execute, aapt: 'fixture-aapt' }).ok).toBe(true);
    rc.frozenBuildCommit = 'c'.repeat(40); writeFileSync(f.inventoryFile, JSON.stringify(rc)); material.inventorySha256 = sha256(readFileSync(f.inventoryFile));
    const result = verifyFrozenArtifact(root, material, { execute: f.execute, aapt: 'fixture-aapt' });
    expect(result.ok).toBe(false); expect(result.commands).toHaveLength(0);
  });
  it.each(['provenance', 'signature', 'native-failure'])('retains stdout/stderr/status and rejects %s', mode => {
    const f = fixture();
    const result = verifyFrozenArtifact(root, f.material, { aapt: 'fixture-aapt', execute: (tool: string) => {
      if (mode === 'native-failure') return { status: 17, stdout: 'raw-out', stderr: 'raw-error' };
      const r = f.execute(tool);
      if (mode === 'provenance' && tool === 'tar') r.stdout = JSON.stringify({ ...f.manifest, sourceSha256: 'c'.repeat(64) });
      if (mode === 'signature' && tool === 'java') r.stdout = r.stdout.replace(f.manifest.certificateSha256, 'f'.repeat(64));
      return r;
    } });
    expect(result.ok).toBe(false); expect(result.errors[0].stage).toBe('native-verification');
    if (mode === 'native-failure') expect(result.commands[0]).toMatchObject({ exitCode: 17, stdout: 'raw-out', stderr: 'raw-error' });
  });
  it('requires explicit project-contained material even when a matching version exists', () => {
    const f = fixture(); mkdirSync(join(f.directory, 'empty'));
    expect(verifyFrozenArtifact(root, { ...f.material, directory: join(f.directory, 'empty') }).ok).toBe(false);
    expect(() => containedFile(root, join(root, '..'))).toThrow();
  });
  it('new-build preflight reports a missing APK without invoking tar first', () => {
    const f = fixture();
    const result = runPreflight(['--manifest', f.manifestFile], root);
    expect(result.ok).toBe(false);
    expect(result.errors).toContain('Manifest APK missing');
    expect(result.errors).toContain('Manifest/current Git state mismatch');
    expect(result.errors).toContain('Manifest/source digest mismatch');
    expect(result.gates).toEqual([]);
  });
});

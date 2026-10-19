import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdirSync, writeFileSync, readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
vi.mock('../../scripts/release-metadata.mjs', async original => {
  const actual = await original<typeof import('../../scripts/release-metadata.mjs')>();
  return { ...actual, readGit: () => ({ gitCommit: 'e'.repeat(40), gitDirty: false, gitAvailable: true }), sourceDigest: () => 'f'.repeat(64), readVersions: () => ({ appVersion: '1.4.0', versionCode: 40 }), findAapt: () => 'fixture-aapt',
    inspectApk: (path: string) => { const value = JSON.parse(readFileSync(path, 'utf8')); return { ...value, path, size: readFileSync(path).length, sha256: actual.sha256(readFileSync(path)) }; } };
});
vi.mock('../../scripts/release-rotation.mjs', () => ({ inspectReleaseSignature: (_root: string, path: string) => {
  if (JSON.parse(readFileSync(path, 'utf8')).badSignature) throw Error('native signature failed');
  return { certificateSha256: 'a'.repeat(64) };
} }));
vi.mock('../../scripts/apk-delivery.mjs', async original => {
  const actual = await original<typeof import('../../scripts/apk-delivery.mjs')>();
  return { ...actual, embeddedSnapshot: (path: string) => { const value = JSON.parse(readFileSync(path, 'utf8')).embedded; return { value, bytes: Buffer.from(JSON.stringify(value)) }; } };
});
vi.mock('../../scripts/stable-artifact.mjs', async original => {
  const actual = await original<typeof import('../../scripts/stable-artifact.mjs')>();
  return { ...actual, loadVerifiedStableArchives: (root: string) => {
    const authority = JSON.parse(readFileSync(join(root, 'docs/LOCAL_STABLE_AUTHORITY.json'), 'utf8'));
    return { authority, archives: new Map() };
  } };
});
import { collectTarget } from '../../scripts/apk-target.mjs';
import { auditDeliveryHistory } from '../../scripts/apk-history-audit.mjs';
import { publishDelivery, readDeliveryGeneration } from '../../scripts/delivery-publication.mjs';
import { createProjectScratch, removeProjectScratch } from '../../scripts/project-workspace.mjs';
import { sha256 } from '../../scripts/release-metadata.mjs';

const roots: string[] = [];
afterEach(() => { for (const root of roots.splice(0)) removeProjectScratch(root); });
function fixture() {
  const root = createProjectScratch('targeted'); roots.push(root);
  const put = (file: string, bytes: string) => { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, bytes); };
  const authority = { apkSha256: 'b'.repeat(64), appVersion: '1.3.0', versionCode: 39, applicationId: 'cn.minc.electrocatalysislab' };
  const authorityBytes = Buffer.from(JSON.stringify(authority)); put(join(root, 'docs/LOCAL_STABLE_AUTHORITY.json'), authorityBytes.toString());
  const oldEntry = { apkSha256: 'c'.repeat(64), artifactRole: 'debug', arbitraryHistoricalField: 'do not normalize' };
  const catalog = { stableAuthoritySha256: authority.apkSha256, artifacts: [oldEntry], unavailableHistoricalRecords: [{ old: true }] };
  publishDelivery(root, [], new Map([['CATALOG.json', Buffer.from(JSON.stringify(catalog))], ['LATEST_STABLE.json', authorityBytes], ['LATEST_DEBUG.json', Buffer.from('{}')], ['INDEX.md', Buffer.from('original')]]));
  const apkFile = join(root, 'android/app/build/outputs/apk/debug/app-debug.apk');
  const apk = { appVersion: '1.4.0', versionCode: 40, debuggable: true, applicationId: authority.applicationId,
    embedded: { appVersion: '1.4.0', versionCode: 40, gitCommit: 'e'.repeat(40), gitDirty: false, gitAvailable: true, sourceSha256: 'f'.repeat(64), sourceDigestFormat: 'electrocatalysis-source-v2-lf', platform: 'mobile', buildId: 'fixture-current', buildTime: '2026-10-19T00:00:00Z' } };
  put(apkFile, JSON.stringify(apk));
  const badReceipt = join(root, 'outputs/apk/debug/unrelated-history/DELIVERY_RECORD.json'); put(badReceipt, '{invalid historical JSON');
  put(join(root, '.release-work/unrelated/corrupt.apk'), 'not-an-apk');
  return { root, put, apk, apkFile, badReceipt, oldEntry, authorityBytes };
}
describe('Targeted collection versus independent history audit', () => {
  it('dry-run performs no writes and does not inspect unrelated broken history', () => {
    const f = fixture(), before = readFileSync(join(f.root, 'outputs/apk/CURRENT_DELIVERY.json')), listing = readdirSync(join(f.root, 'outputs/apk/debug'));
    expect(collectTarget(f.root, { kind: 'debug' }).dryRun).toBe(true);
    expect(readFileSync(join(f.root, 'outputs/apk/CURRENT_DELIVERY.json'))).toEqual(before); expect(readdirSync(join(f.root, 'outputs/apk/debug'))).toEqual(listing);
  });
  it('collects only the valid target, preserves old entry/receipt bytes and reports partial scope honestly', () => {
    const f = fixture(), history = readFileSync(f.badReceipt);
    const result = collectTarget(f.root, { kind: 'debug' }, true);
    expect(result).toMatchObject({ ok: true, historyReverified: false, stablePromoted: false });
    const generation = readDeliveryGeneration(f.root), catalog = JSON.parse(generation.files.get('CATALOG.json')!.toString());
    expect(catalog.artifacts.find((r: { apkSha256: string }) => r.apkSha256 === f.oldEntry.apkSha256)).toEqual(f.oldEntry);
    expect(catalog.unavailableHistoricalRecords).toEqual([{ old: true }]);
    expect(readFileSync(f.badReceipt)).toEqual(history); expect(generation.files.get('LATEST_STABLE.json')).toEqual(f.authorityBytes);
    expect(sha256(readFileSync(result.target!.apkFile))).toBe(sha256(readFileSync(f.apkFile)));
    expect(collectTarget(f.root, { kind: 'debug' }, true).ok).toBe(true);
  });
  it('independent history audit reports a corrupt receipt but does not mutate it or block targeted development', () => {
    const f = fixture(), before = readFileSync(f.badReceipt);
    const audit = auditDeliveryHistory(f.root);
    expect(audit.ok).toBe(false); expect(audit.rows.some(row => row.path === f.badReceipt && !row.ok)).toBe(true);
    expect(audit.affectsTargetedDevelopment).toBe(false); expect(readFileSync(f.badReceipt)).toEqual(before);
    expect(collectTarget(f.root, { kind: 'debug' }).ok).toBe(true);
  });
  it.each(['signature', 'source', 'version', 'promoted', 'missing', 'type'])('blocks invalid target %s before publication', mode => {
    const f = fixture(), before = readFileSync(join(f.root, 'outputs/apk/CURRENT_DELIVERY.json'));
    if (mode === 'signature') f.put(f.apkFile, JSON.stringify({ ...f.apk, badSignature: true }));
    if (mode === 'source') f.put(f.apkFile, JSON.stringify({ ...f.apk, embedded: { ...f.apk.embedded, sourceSha256: '0'.repeat(64) } }));
    if (mode === 'version') f.put(f.apkFile, JSON.stringify({ ...f.apk, versionCode: 41 }));
    if (mode === 'promoted') f.put(join(f.root, 'docs/LOCAL_STABLE_AUTHORITY.json'), JSON.stringify({ apkSha256: sha256(readFileSync(f.apkFile)) }));
    if (mode === 'missing') f.put(f.apkFile, '{}');
    expect(() => collectTarget(f.root, { kind: mode === 'type' ? 'scan-all' : 'debug' }, true)).toThrow();
    expect(readFileSync(join(f.root, 'outputs/apk/CURRENT_DELIVERY.json'))).toEqual(before);
    expect(existsSync(f.badReceipt)).toBe(true);
  });
});

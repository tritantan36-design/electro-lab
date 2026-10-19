import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdirSync, readFileSync, writeFileSync, existsSync, renameSync, readdirSync, symlinkSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { spawnSync, execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

// Only native/archive certification and live network security boundaries are
// fixture adapters. Real plan/guard/authorization/WAL/locks/files/rollback run.
const hooks = vi.hoisted(() => ({ rejectLive: false, liveCalls: 0, dirty: false, source: 'f'.repeat(64) }));
vi.mock('../../scripts/release-metadata.mjs', async original => {
  const actual = await original<typeof import('../../scripts/release-metadata.mjs')>();
  const a = await import('./helpers/lifecycleFixtureAdapters.mjs');
  return { ...actual, readGit: () => ({ ...a.fixtureReadGit(), gitDirty: hooks.dirty }), sourceDigest: () => hooks.source, findAapt: a.fixtureAapt };
});
vi.mock('../../scripts/security-exception-policy.mjs', async original => {
  const actual = await original<typeof import('../../scripts/security-exception-policy.mjs')>();
  return { ...actual, validateSecurityManifest: (m: { rejectSecurity?: boolean }) => m.rejectSecurity ? ['policy rejected'] : [] };
});
vi.mock('../../scripts/check-security-exceptions.mjs', () => ({ checkSecurityExceptions: () => { hooks.liveCalls++; return { ok: !hooks.rejectLive, errors: hooks.rejectLive ? ['new advisory'] : [], securityException: { freshInstall: { testsPassed: 32 } } }; } }));
vi.mock('../../scripts/frozen-promotion-security.mjs', async () => ({ assertFrozenPromotionSecurity: (await import('./helpers/lifecycleFixtureAdapters.mjs')).fixturePromotionSecurity }));
vi.mock('../../scripts/release-rotation.mjs', () => ({ inspectReleaseSignature: () => ({ certificateSha256: 'a'.repeat(64) }) }));
vi.mock('../../scripts/verify-frozen-artifact.mjs', async original => {
  const actual = await original<typeof import('../../scripts/verify-frozen-artifact.mjs')>();
  const a = await import('./helpers/lifecycleFixtureAdapters.mjs');
  return { ...actual, verifyFrozenArtifact: a.fixtureFrozen };
});
vi.mock('../../scripts/stable-artifact.mjs', async original => {
  const actual = await original<typeof import('../../scripts/stable-artifact.mjs')>();
  const a = await import('./helpers/lifecycleFixtureAdapters.mjs');
  return { ...actual, loadVerifiedStableArchives: a.fixtureLoadStable };
});

import { prepareLifecycle, planLifecycle, applyLifecycle, recoverLifecycle } from '../../scripts/release-lifecycle.mjs';
import { createProjectScratch, removeProjectScratch } from '../../scripts/project-workspace.mjs';
import { publishDelivery, readDeliveryGeneration, recoverDeliveryPublication } from '../../scripts/delivery-publication.mjs';
import { makeBuildIdentity, makeManifest, sha256, readSchemas } from '../../scripts/release-metadata.mjs';
import { objectDigest } from '../../scripts/security-exception-policy.mjs';

const roots: string[] = [];
afterEach(() => { hooks.rejectLive = false; hooks.liveCalls = 0; hooks.dirty = false; hooks.source = 'f'.repeat(64); for (const root of roots.splice(0)) removeProjectScratch(root); });
function put(file: string, value: object | string) { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, typeof value === 'string' ? value : JSON.stringify(value)); }
function fixture() {
  const root = createProjectScratch('lifecycle'); roots.push(root);
  // Actual signing policy is read by structural validation; copy public policy.
  put(join(root, 'scripts/release-signing-policy.json'), readFileSync('scripts/release-signing-policy.json', 'utf8'));
  const schemas = readSchemas(process.cwd());
  function archive(name: string, version: string, code: number, previous: object | null = null) {
    const directory = join(root, 'outputs/releases', name), apkFile = join(directory, 'exact.apk'); put(apkFile, version);
    const identity = makeBuildIdentity({ appVersion: version, versionCode: code, formulaVersion: 'fixture' }, { gitCommit: 'b'.repeat(40), gitAvailable: true, gitDirty: false }, 'c'.repeat(64), '2026-10-01T00:00:00Z', 'mobile');
    const m = { ...makeManifest(identity, { path: apkFile, sha256: sha256(Buffer.from(version)), size: version.length, appVersion: version, versionCode: code, applicationId: 'cn.minc.electrocatalysislab', debuggable: false }, schemas, 'release'),
      signatureVerified: true, signingMode: 'legacy-continuity', rotationStatus: 'deferred', signingSdkVersion: 36, rotationMinSdkVersion: null, signingLineage: [], certificateSha256: JSON.parse(readFileSync('scripts/release-signing-policy.json', 'utf8')).approvedLegacyCertificateSha256,
      firstStable: false, previousStable: previous ?? { fixture: true } };
    const manifestFile = join(directory, 'RELEASE_MANIFEST.json'); put(manifestFile, m);
    const manifestSha256 = sha256(readFileSync(manifestFile));
    const index = { ok: true, localArchiveOnly: true, manifestSha256, stableAuthoritySha256: m.apkSha256, archiveApk: { path: apkFile, sha256: m.apkSha256 }, deviceAcceptance: { status: 'DEVICE ACCEPTANCE PASS', artifactSha256: m.apkSha256 }, copiedFiles: ['exact.apk', 'RELEASE_MANIFEST.json'].map(filename => ({ filename, sha256: sha256(readFileSync(join(directory, filename))), bytes: readFileSync(join(directory, filename)).length })) };
    put(join(directory, 'ARCHIVE_INDEX.json'), index);
    const receiptFile = join(root, 'outputs/apk/stable-reference', name, 'DELIVERY_RECORD.json');
    put(receiptFile, { ...m, recordVersion: 1, artifactRole: 'stable-reference', deviceAcceptance: 'DEVICE ACCEPTANCE PASS (original exact-artifact evidence only)' });
    return { m, directory, apkFile, manifestFile, manifestSha256, archivePath: directory, archiveIndexSha256: sha256(readFileSync(join(directory, 'ARCHIVE_INDEX.json'))), appVersion: version, versionCode: code, apkSha256: m.apkSha256, receiptFile };
  }
  const retired = archive('retired', '1.2.0', 20), prior = archive('previous', '1.2.1', 21), current = archive('current', '1.2.2', 22);
  const authority = { authorityVersion: 1, ...current, m: undefined, directory: undefined, receiptFile: undefined, buildCommit: current.m.gitCommit, executableSourceCommit: current.m.gitCommit, sourceSha256: current.m.sourceSha256,
    historicalStable: prior, retiredStable: [{ ...retired, deliveryRecord: retired.receiptFile, receiptSha256: sha256(readFileSync(retired.receiptFile)) }] };
  const authorityFile = join(root, 'docs/LOCAL_STABLE_AUTHORITY.json'); put(authorityFile, authority);
  const catalog = { stableAuthoritySha256: current.apkSha256, artifacts: [current, prior, retired].map(a => ({ apkSha256: a.apkSha256, artifactRole: 'stable-reference', deliveryRecord: a.receiptFile })), unavailableHistoricalRecords: [] };
  publishDelivery(root, [], new Map([['CATALOG.json', Buffer.from(JSON.stringify(catalog))], ['LATEST_STABLE.json', readFileSync(authorityFile)], ['LATEST_DEBUG.json', Buffer.from('{}')], ['INDEX.md', Buffer.from('original-index')]]));
  const target = archive('target', '1.2.3', 23, { apkSha256: current.apkSha256, appVersion: current.appVersion, versionCode: current.versionCode, gitCommit: current.m.gitCommit });
  const acceptanceFile = join(root, 'outputs/approval/acceptance.json'); put(acceptanceFile, { status: 'DEVICE ACCEPTANCE PASS', artifactSha256: target.apkSha256, appVersion: target.appVersion, versionCode: target.versionCode });
  const acceptance = { path: acceptanceFile, sha256: sha256(readFileSync(acceptanceFile)) };
  const authorizationFile = join(root, 'outputs/approval/owner.json');
  const owner = { ownerApproved: true, operation: 'promote', expectedAuthoritySha256: sha256(readFileSync(authorityFile)), apkSha256: target.apkSha256, manifestSha256: target.manifestSha256, acceptanceSha256: acceptance.sha256, approvalEvidence: 'UNIT FIXTURE ONLY / NOT OWNER AUTHORIZATION' };
  put(authorizationFile, owner);
  const request = { operation: 'promote', authorization: { path: authorizationFile, sha256: sha256(readFileSync(authorizationFile)) }, acceptance, material: { directory: target.directory, apkSha256: target.apkSha256, manifestSha256: target.manifestSha256, inventorySha256: target.archiveIndexSha256 } };
  const snapshot = () => [authorityFile, ...['CURRENT_DELIVERY.json', 'CATALOG.json', 'LATEST_STABLE.json', 'LATEST_DEBUG.json', 'INDEX.md'].map(name => join(root, 'outputs/apk', name))].map(file => readFileSync(file));
  const retireRequest = () => {
    put(authorizationFile, { ...owner, operation: 'retire', apkFile: retired.apkFile, apkSha256: retired.apkSha256 });
    return { operation: 'retire', apkFile: retired.apkFile, authorization: { path: authorizationFile, sha256: sha256(readFileSync(authorizationFile)) } };
  };
  return { root, current, prior, retired, target, authority, authorityFile, request, snapshot, owner, authorizationFile, acceptanceFile, retireRequest };
}
function dieDuringApply(root: string, id: string, checkpoint: string) {
  const engine = pathToFileURL(resolve('scripts/release-lifecycle.mjs')).href;
  const helper = pathToFileURL(resolve('src/tests/helpers/lifecycleFixtureAdapters.mjs')).href;
  const adapters = {
    'release-metadata.mjs': { readGit: 'fixtureReadGit', sourceDigest: 'fixtureSourceDigest', findAapt: 'fixtureAapt' },
    'security-exception-policy.mjs': { validateSecurityManifest: 'fixtureSecurityManifest' },
    'check-security-exceptions.mjs': { checkSecurityExceptions: 'fixtureLiveSecurity' },
    'frozen-promotion-security.mjs': { assertFrozenPromotionSecurity: 'fixturePromotionSecurity' },
    'release-rotation.mjs': { inspectReleaseSignature: 'fixtureSignature' },
    'stable-artifact.mjs': { loadVerifiedStableArchives: 'fixtureLoadStable' },
    'verify-frozen-artifact.mjs': { verifyFrozenArtifact: 'fixtureFrozen' },
  };
  const loader = `const adapters=${JSON.stringify(adapters)};export async function load(url,ctx,next){const r=await next(url,ctx),a=adapters[url.split('/').at(-1)];if(!a)return r;let s=String(r.source);for(const[name,fn]of Object.entries(a)){s=s.replace('export function '+name+'(','export function fixtureOriginal'+name+'(');s+=String.fromCharCode(10)+'export {'+fn+' as '+name+'} from '+${JSON.stringify(JSON.stringify(helper))}+';';}return{...r,source:s};}`;
  const code = `import{register}from'node:module';register('data:text/javascript,'+encodeURIComponent(${JSON.stringify(loader)}),import.meta.url);const{applyLifecycle}=await import(${JSON.stringify(engine)});applyLifecycle(${JSON.stringify(root)},${JSON.stringify(id)},step=>{if(step===${JSON.stringify(checkpoint)})process.exit(71);});`;
  return spawnSync(process.execPath, ['--input-type=module', '-e', code], { cwd: root, encoding: 'utf8', timeout: 30000 });
}
describe('Lifecycle plan / genuine files, controlled native/security boundaries', () => {
  it('planning is read-only and typed/sealed; prepare does not publish or run security', () => {
    const f = fixture(), before = f.snapshot(), listing = readdirSync(join(f.root, 'outputs'));
    const plan = planLifecycle(f.root, f.request);
    expect(plan.operation).toBe('promote'); expect(plan.id).toMatch(/^[a-f0-9]{64}$/); expect(plan.writes).toHaveLength(11);
    expect(plan.subjects).toMatchObject({ current: { apkSha256: f.current.apkSha256 }, previous: { apkSha256: f.prior.apkSha256 }, target: { role: 'target', apkSha256: f.target.apkSha256 } });
    expect(plan.files).toContainEqual(expect.objectContaining({ path: f.target.apkFile, role: 'target-evidence', action: 'verify-only' }));
    expect(f.snapshot()).toEqual(before); expect(readdirSync(join(f.root, 'outputs'))).toEqual(listing);
    const p = prepareLifecycle(f.root, f.request); expect(prepareLifecycle(f.root, f.request).id).toBe(p.id);
    expect(f.snapshot()).toEqual(before); expect(hooks.liveCalls).toBe(0);
  });
  it('publishes authority and coherent mirrors without mutating original evidence; repeat is idempotent', () => {
    const f = fixture(), before = readFileSync(f.current.manifestFile), p = prepareLifecycle(f.root, f.request);
    expect(applyLifecycle(f.root, p.id)).toMatchObject({ status: 'DONE' }); expect(hooks.liveCalls).toBe(1);
    const next = JSON.parse(readFileSync(f.authorityFile, 'utf8'));
    expect(next.apkSha256).toBe(f.target.apkSha256); expect(next.historicalStable.apkSha256).toBe(f.current.apkSha256);
    expect(next.retiredStable.map((ref: { apkSha256: string }) => ref.apkSha256)).toContain(f.prior.apkSha256);
    expect(readDeliveryGeneration(f.root).files.get('LATEST_STABLE.json')).toEqual(readFileSync(f.authorityFile));
    expect(readFileSync(f.current.manifestFile)).toEqual(before); expect(existsSync(f.prior.apkFile)).toBe(true);
    expect(applyLifecycle(f.root, p.id)).toMatchObject({ alreadyApplied: true });
  });
  it.each(['started', ...Array.from({ length: 11 }, (_, i) => 'write:' + i)])('rolls back exact snapshots on ordinary failure at %s, then retries', step => {
    const f = fixture(), before = f.snapshot(), p = prepareLifecycle(f.root, f.request);
    expect(() => applyLifecycle(f.root, p.id, at => { if (at === step) throw Error('injected'); })).toThrow('injected');
    expect(f.snapshot()).toEqual(before); expect(existsSync(join(f.root, 'outputs/apk/.delivery.lock'))).toBe(false);
    expect(applyLifecycle(f.root, p.id).status).toBe('DONE');
  });
  it.each(['target', 'current', 'previous'])('critical %s corruption blocks prepare with no publication', role => {
    const f = fixture(), before = f.snapshot(); const item = role === 'target' ? f.target : role === 'current' ? f.current : f.prior;
    writeFileSync(item.apkFile, 'corrupt'); expect(() => prepareLifecycle(f.root, f.request)).toThrow(); expect(f.snapshot()).toEqual(before);
  });
  it.each(['owner', 'acceptance', 'stale-index', 'replaced-binary', 'policy', 'live', 'lock', 'tampered-plan'])('fails closed on %s', mode => {
    const f = fixture(), p = prepareLifecycle(f.root, f.request), before = f.snapshot();
    if (mode === 'owner') put(f.authorizationFile, { ...f.owner, ownerApproved: false });
    if (mode === 'acceptance') put(f.acceptanceFile, { status: 'PASS', artifactSha256: '0'.repeat(64) });
    if (mode === 'stale-index') writeFileSync(join(f.root, 'outputs/apk/INDEX.md'), 'outside change');
    if (mode === 'replaced-binary') { const bytes = readFileSync(f.target.apkFile); renameSync(f.target.apkFile, f.target.apkFile + '.preserved'); writeFileSync(f.target.apkFile, bytes); }
    if (mode === 'policy') { const m = JSON.parse(readFileSync(f.target.manifestFile, 'utf8')); m.rejectSecurity = true; put(f.target.manifestFile, m); }
    if (mode === 'live') hooks.rejectLive = true;
    if (mode === 'lock') put(join(f.root, 'outputs/apk/.delivery.lock'), { pid: process.pid, lifecycleVersion: 1, planId: p.id });
    if (mode === 'tampered-plan') { const j = JSON.parse(readFileSync(p.journal, 'utf8')); j.plan.writes[0].after = Buffer.from('forged').toString('base64'); put(p.journal, j); }
    expect(() => applyLifecycle(f.root, p.id)).toThrow();
    expect(readFileSync(f.authorityFile)).toEqual(before[0]);
  });
  it('rejects pointer/authority disagreement during transition instead of exposing false Stable', () => {
    const f = fixture(), p = prepareLifecycle(f.root, f.request);
    applyLifecycle(f.root, p.id, step => { if (step === 'write:9') expect(() => readDeliveryGeneration(f.root)).toThrow('contradicts'); });
  });
  it('retirement is separate exact authorization, protected Stable cannot be selected', () => {
    const f = fixture(), request = f.retireRequest(), before = f.snapshot(), receipt = readFileSync(f.retired.receiptFile);
    const p = prepareLifecycle(f.root, request); expect(existsSync(f.retired.apkFile)).toBe(true);
    expect(() => applyLifecycle(f.root, p.id, at => { if (at === 'retirement-staged') throw Error('retire failure'); })).toThrow();
    expect(readFileSync(f.retired.apkFile, 'utf8')).toBe(f.retired.appVersion);
    expect(applyLifecycle(f.root, p.id).status).toBe('DONE'); expect(existsSync(f.retired.apkFile)).toBe(false);
    expect(readFileSync(f.authorityFile)).toEqual(before[0]); expect(readFileSync(f.retired.receiptFile)).toEqual(receipt);
    const catalog = JSON.parse(readDeliveryGeneration(f.root).files.get('CATALOG.json')!.toString());
    expect(catalog.artifacts.some((r: { apkSha256: string }) => r.apkSha256 === f.retired.apkSha256)).toBe(false);
    expect(catalog.unavailableHistoricalRecords[0]).toMatchObject({ artifactAvailable: false, status: 'BINARY ABSENT / NOT REVERIFIED' });
    expect(applyLifecycle(f.root, p.id)).toMatchObject({ alreadyApplied: true });
  });
  it.each(['current', 'previous', 'evidence', 'wrong-path'])('never retires %s', mode => {
    const f = fixture(), request = f.retireRequest();
    request.apkFile = mode === 'current' ? f.current.apkFile : mode === 'previous' ? f.prior.apkFile : mode === 'evidence' ? f.retired.manifestFile : join(f.root, 'copy.apk');
    if (mode === 'wrong-path') writeFileSync(request.apkFile, readFileSync(f.retired.apkFile));
    put(f.authorizationFile, { ...f.owner, operation: 'retire', apkFile: request.apkFile, apkSha256: sha256(readFileSync(request.apkFile)) }); request.authorization.sha256 = sha256(readFileSync(f.authorizationFile));
    expect(() => prepareLifecycle(f.root, request)).toThrow(); expect(existsSync(f.current.apkFile)).toBe(true); expect(existsSync(f.prior.apkFile)).toBe(true);
  });
  it('does not recover a live owner and keeps legacy recovery out of lifecycle journal', () => {
    const f = fixture(), p = prepareLifecycle(f.root, f.request);
    put(join(f.root, 'outputs/apk/.delivery.lock'), { lifecycleVersion: 1, pid: process.pid, planId: p.id, journal: p.journal });
    expect(() => recoverLifecycle(f.root, p.id)).toThrow('still running');
    expect(() => recoverDeliveryPublication(f.root)).toThrow('Lifecycle journal');
  });
  it('completed recovery never reports success over corrupted mirrors', () => {
    const f = fixture(), p = prepareLifecycle(f.root, f.request); applyLifecycle(f.root, p.id);
    writeFileSync(join(f.root, 'outputs/apk/INDEX.md'), 'externally modified');
    expect(() => recoverLifecycle(f.root, p.id)).toThrow('Completed state changed');
  });
  it.each([false, true])('distinguishes intended tracked authority edits from unrelated Git edits: unrelated=%s', unrelated => {
    const f = fixture();
    writeFileSync(join(f.root, '.gitignore'), 'outputs/\nscripts/\n');
    const git = (args: string[]) => execFileSync('git', ['-c', 'user.name=Lifecycle Fixture', '-c', 'user.email=fixture@example.invalid', '-c', 'core.hooksPath=' + join(f.root, 'absent-hooks'), ...args], { cwd: f.root, encoding: 'utf8', stdio: 'pipe' });
    git(['init', '-q']); git(['add', '--', '.gitignore', 'docs/LOCAL_STABLE_AUTHORITY.json']); git(['commit', '-qm', 'fixture']);
    const p = prepareLifecycle(f.root, f.request), before = f.snapshot();
    const run = () => applyLifecycle(f.root, p.id, step => { if (step === 'write:10') { hooks.dirty = true; if (unrelated) writeFileSync(join(f.root, 'unrelated.txt'), 'preserve this edit'); } });
    if (unrelated) { expect(run).toThrow('unrelated'); expect(f.snapshot()).toEqual(before); expect(readFileSync(join(f.root, 'unrelated.txt'), 'utf8')).toBe('preserve this edit'); }
    else expect(run().status).toBe('DONE');
  });
  it('rolls back metadata if executable source changes during the transaction', () => {
    const f = fixture(), p = prepareLifecycle(f.root, f.request), before = f.snapshot();
    expect(() => applyLifecycle(f.root, p.id, step => { if (step === 'write:3') hooks.source = '0'.repeat(64); })).toThrow('source baseline');
    expect(f.snapshot()).toEqual(before);
  });
  it.each(Array.from({ length: 9 }, (_, i) => 'write:' + i))('retirement rolls back binary and metadata at %s', step => {
    const f = fixture(), before = f.snapshot(), p = prepareLifecycle(f.root, f.retireRequest());
    expect(() => applyLifecycle(f.root, p.id, at => { if (at === step) throw Error('injected'); })).toThrow('injected');
    expect(f.snapshot()).toEqual(before); expect(readFileSync(f.retired.apkFile, 'utf8')).toBe(f.retired.appVersion);
  });
  it('rejects symlinked journal/material paths without deleting target data', () => {
    const f = fixture(); const outside = createProjectScratch('lifecycle-target'); roots.push(outside);
    mkdirSync(join(f.root, 'outputs/lifecycle')); symlinkSync(outside, join(f.root, 'outputs/lifecycle/link'), process.platform === 'win32' ? 'junction' : 'dir');
    expect(() => recoverLifecycle(f.root, 'link')).toThrow(); expect(readdirSync(outside)).toEqual([]);
  });
  it('journal backup tampering fails even if plan id is recomputed; unsupported write paths are rejected', () => {
    const f = fixture(), p = prepareLifecycle(f.root, f.request), j = JSON.parse(readFileSync(p.journal, 'utf8'));
    j.plan.writes[0].path = join(f.root, 'src/config/appMeta.ts');
    const body = { ...j.plan }; delete body.id; j.plan.id = objectDigest(body);
    const other = join(f.root, 'outputs/lifecycle', j.plan.id, 'JOURNAL.json'); put(other, j);
    expect(() => applyLifecycle(f.root, j.plan.id)).toThrow('Unsupported');
  });
});

// Genuine apply engine in a separate terminated Node process. The same native
// and network fixture adapters as above are loaded through Node module hooks;
// no journal/status/write is manually synthesized to imitate a crash.
describe('Lifecycle dead-process recovery', () => {
  it.each(['started', ...Array.from({ length: 11 }, (_, i) => 'write:' + i), 'committed'])('recovers promotion process death at %s', step => {
    const f = fixture(), before = f.snapshot(), p = prepareLifecycle(f.root, f.request);
    const child = dieDuringApply(f.root, p.id, step); expect(child.status, child.stderr).toBe(71);
    const committed = step === 'write:10' || step === 'committed';
    expect(recoverLifecycle(f.root, p.id)).toMatchObject({ recovered: true, committed });
    if (committed) expect(JSON.parse(readFileSync(f.authorityFile, 'utf8')).apkSha256).toBe(f.target.apkSha256);
    else expect(f.snapshot()).toEqual(before);
    expect(recoverLifecycle(f.root, p.id).recovered).toBe(false);
    expect(readDeliveryGeneration(f.root).files.get('LATEST_STABLE.json')).toEqual(readFileSync(f.authorityFile));
  });
  it.each(['before-commit', 'after-commit'])('recovers %s retirement idempotently', phase => {
    const f = fixture(), p = prepareLifecycle(f.root, f.retireRequest());
    const journal = JSON.parse(readFileSync(p.journal, 'utf8')), q = join(dirname(p.journal), 'retired.apk');
    const child = dieDuringApply(f.root, p.id, phase === 'after-commit' ? 'committed' : 'retirement-staged'); expect(child.status, child.stderr).toBe(71);
    expect(recoverLifecycle(f.root, p.id)).toMatchObject({ recovered: true, committed: phase === 'after-commit' });
    expect(existsSync(f.retired.apkFile)).toBe(phase === 'before-commit'); expect(existsSync(q)).toBe(false);
    expect(recoverLifecycle(f.root, p.id).recovered).toBe(false);
    expect(readFileSync(f.retired.manifestFile)).toBeDefined(); expect(journal.plan.id).toBe(p.id);
  });
  it.each(Array.from({ length: 9 }, (_, i) => 'write:' + i))('restores retirement binary/metadata after process death at %s', step => {
    const f = fixture(), before = f.snapshot(), p = prepareLifecycle(f.root, f.retireRequest());
    const child = dieDuringApply(f.root, p.id, step); expect(child.status, child.stderr).toBe(71);
    expect(recoverLifecycle(f.root, p.id)).toMatchObject({ committed: false, recovered: true });
    expect(f.snapshot()).toEqual(before); expect(readFileSync(f.retired.apkFile, 'utf8')).toBe(f.retired.appVersion);
  });
});

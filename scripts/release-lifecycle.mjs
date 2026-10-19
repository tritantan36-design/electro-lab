import { readFileSync, writeFileSync, existsSync, lstatSync, renameSync, unlinkSync, openSync, closeSync, fsyncSync } from 'node:fs';
import { join, resolve, dirname, relative, basename } from 'node:path';
import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { sha256, readGit, sourceDigest, findAapt, checkStable } from './release-metadata.mjs';
import { objectDigest } from './security-exception-policy.mjs';
import { assertFrozenPromotionSecurity } from './frozen-promotion-security.mjs';
import { checkSecurityExceptions } from './check-security-exceptions.mjs';
import { loadVerifiedStableArchives, archiveContained, verifyRetiredStableReceipt } from './stable-artifact.mjs';
import { inspectReleaseSignature } from './release-rotation.mjs';
import { readDeliveryGeneration, projectPath, validateDeliveryReceipt } from './delivery-publication.mjs';
import { projectDirectory } from './project-workspace.mjs';
import { containedFile, verifyFrozenArtifact } from './verify-frozen-artifact.mjs';

/** @typedef {{path:string, sha256:string, size:number, dev:string, ino:string}} Guard */
/** @typedef {{path:string, before:string|null, after:string, beforeSha256:string|null, afterSha256:string}} Mutation */
/** @typedef {{planVersion:1, root:string, operation:'promote'|'retire', request:object, subjects:object, files:object[], context:{gitCommit:string,gitDirty:boolean,gitAvailable:boolean,sourceSha256:string}, guards:Guard[], writes:Mutation[], retirement:(Guard & {receiptSha256:string,reason:string})|null, id:string}} LifecyclePlan */
const AUTHORITY = 'docs/LOCAL_STABLE_AUTHORITY.json';
const NAMES = ['CATALOG.json', 'LATEST_DEBUG.json', 'LATEST_STABLE.json', 'INDEX.md'];
const jsonBytes = value => Buffer.from(JSON.stringify(value, null, 2) + '\n');
const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
const lockPath = root => projectPath(root, join(root, 'outputs/apk/.delivery.lock'));
function planDigest(plan) { const body = { ...plan }; delete body.id; return objectDigest(body); }
function context(root) {
  const git = readGit(root);
  if (!git.gitAvailable || git.gitDirty) throw Error('Lifecycle requires clean known source');
  return { ...git, sourceSha256: sourceDigest(root) };
}
function guard(root, path) {
  path = containedFile(root, path); const stat = lstatSync(path, { bigint: true });
  return { path, sha256: sha256(readFileSync(path)), size: Number(stat.size), dev: String(stat.dev), ino: String(stat.ino) };
}
function checkGuards(root, guards, excluded = new Set()) {
  for (const expected of guards) {
    if (excluded.has(expected.path)) continue;
    if (objectDigest(guard(root, expected.path)) !== objectDigest(expected)) throw Error('Lifecycle material replaced/changed: ' + expected.path);
  }
}
function pinnedJson(root, ref) {
  if (!ref || !/^[a-f0-9]{64}$/.test(ref.sha256 ?? '')) throw Error('Explicit evidence hash required');
  const file = containedFile(root, ref.path), bytes = readFileSync(file);
  if (sha256(bytes) !== ref.sha256) throw Error('Evidence hash mismatch');
  return { file, bytes, value: JSON.parse(bytes) };
}
function mutation(root, path, after) {
  path = projectPath(root, resolve(root, path)); const before = existsSync(path) ? readFileSync(containedFile(root, path)) : null;
  return { path, before: before?.toString('base64') ?? null, beforeSha256: before === null ? null : sha256(before), after: after.toString('base64'), afterSha256: sha256(after) };
}
function matches(path, encoded) { return encoded === null ? !existsSync(path) : existsSync(path) && readFileSync(path).equals(Buffer.from(encoded, 'base64')); }
function checkOld(plan) { for (const item of plan.writes) if (!matches(item.path, item.before)) throw Error('Stale lifecycle plan/index conflict: ' + item.path); }
function archiveGuards(root, archive) {
  const paths = [archive.apk.path, join(archive.directory, 'ARCHIVE_INDEX.json'), join(archive.directory, 'RELEASE_MANIFEST.json')];
  for (const item of [...(archive.archive.copiedFiles ?? []), ...(archive.archive.supportingGeneratedFiles ?? [])]) paths.push(containedFile(archive.directory, item.filename ?? item.file));
  return [...new Set(paths)].map(path => guard(root, path));
}
function stableRef(a) {
  return Object.fromEntries(['appVersion', 'versionCode', 'archivePath', 'apkFile', 'apkSha256', 'manifestSha256', 'archiveIndexSha256'].map(key => [key, a[key]]));
}
function publicationMutations(root, request, baseline, authorityBytes, indexes) {
  const generationName = 'g-' + objectDigest({ request, baseline, authoritySha256: sha256(authorityBytes) }).slice(0, 24), pointer = { publicationVersion: 1, generation: generationName, files: {} }, writes = [];
  for (const [name, bytes] of indexes) { if (!NAMES.includes(name)) throw Error('Unsupported index'); pointer.files[name] = sha256(bytes); writes.push(mutation(root, join(root, 'outputs/apk/.index-generations', generationName, name), bytes)); }
  for (const [name, bytes] of indexes) writes.push(mutation(root, join(root, 'outputs/apk', name), bytes));
  writes.push(mutation(root, join(root, 'outputs/apk/CURRENT_DELIVERY.json'), jsonBytes(pointer)));
  return writes;
}

// Planning is read-only. No wildcard scans, mkdir, build/sign, deletion, live
// security receipt creation or publication takes place here.
/** @returns {LifecyclePlan} */
export function planLifecycle(root, request) {
  root = resolve(root);
  if (!['promote', 'retire'].includes(request.operation)) throw Error('Explicit promote or retire operation required');
  const baseline = context(root), authorityFile = containedFile(root, AUTHORITY), authorityBytes = readFileSync(authorityFile);
  const stable = loadVerifiedStableArchives(root, findAapt(root), inspectReleaseSignature);
  const generation = readDeliveryGeneration(root), catalog = JSON.parse(generation.files.get('CATALOG.json'));
  const approval = pinnedJson(root, request.authorization), owner = approval.value;
  if (owner.ownerApproved !== true || owner.operation !== request.operation || owner.expectedAuthoritySha256 !== sha256(authorityBytes) || typeof owner.approvalEvidence !== 'string' || !owner.approvalEvidence.trim()) throw Error('Exact owner authorization missing/conflicting');
  const guards = [...stable.archives.values()].flatMap(a => archiveGuards(root, a));
  guards.push(guard(root, approval.file));
  let writes = [], retirement = null, targetSubject = null;
  if (request.operation === 'promote') {
    const verified = verifyFrozenArtifact(root, request.material);
    if (!verified.ok) throw Error('Critical target verification failed: ' + JSON.stringify(verified.errors));
    const directory = archiveContained(join(root, 'outputs/releases'), resolve(root, request.material.directory));
    const manifestFile = containedFile(directory, 'RELEASE_MANIFEST.json'), indexFile = containedFile(directory, 'ARCHIVE_INDEX.json');
    const manifestBytes = readFileSync(manifestFile), m = JSON.parse(manifestBytes), index = readJson(indexFile);
    if (sha256(manifestBytes) !== request.material.manifestSha256 || sha256(readFileSync(indexFile)) !== request.material.inventorySha256 || index.ok !== true || index.localArchiveOnly !== true || index.deviceAcceptance?.status !== 'DEVICE ACCEPTANCE PASS' || index.deviceAcceptance.artifactSha256 !== m.apkSha256) throw Error('Accepted immutable target archive required');
    const acceptance = pinnedJson(root, request.acceptance), device = acceptance.value;
    if (device.status !== 'DEVICE ACCEPTANCE PASS' || device.artifactSha256 !== m.apkSha256 || device.appVersion !== m.appVersion || device.versionCode !== m.versionCode || owner.apkSha256 !== m.apkSha256 || owner.manifestSha256 !== request.material.manifestSha256 || owner.acceptanceSha256 !== request.acceptance.sha256) throw Error('Owner/device acceptance not for this exact artifact');
    const increase = checkStable({ versions: m, previous: stable.authority, git: baseline });
    if (increase.length || m.previousStable?.apkSha256 !== stable.authority.apkSha256) throw Error('Target must increment from exact current Stable: ' + increase.join('; '));
    assertFrozenPromotionSecurity(root, m);
    const apkFile = containedFile(directory, request.material.apkFile ?? basename(String(index.archiveApk.path).replaceAll('\\', '/')));
    if (sha256(readFileSync(apkFile)) !== m.apkSha256) throw Error('Target binary identity mismatch');
    guards.push(...archiveGuards(root, { directory, apk: { path: apkFile }, archive: index }), guard(root, acceptance.file));
    targetSubject = { role: 'target', directory, apkFile, apkSha256: m.apkSha256, appVersion: m.appVersion, versionCode: m.versionCode, manifestSha256: request.material.manifestSha256, reason: 'Exact owner-accepted frozen artifact; not rebuilt or relabeled' };
    const retired = [...(stable.authority.retiredStable ?? [])];
    const prior = stable.authority.historicalStable;
    if (prior) {
      const rows = catalog.artifacts.filter(row => row.apkSha256 === prior.apkSha256 && row.artifactRole === 'stable-reference');
      if (rows.length !== 1) throw Error('Previous Stable retirement receipt must be unambiguous');
      const receiptFile = containedFile(root, rows[0].deliveryRecord), receiptBytes = readFileSync(receiptFile);
      const ref = { ...stableRef(prior), deliveryRecord: receiptFile, receiptSha256: sha256(receiptBytes) };
      if (retired.some(item => item.apkSha256 === ref.apkSha256)) throw Error('Duplicate retired identity');
      retired.push(ref); guards.push(guard(root, receiptFile));
      verifyRetiredStableReceipt(root, { ...stable.authority, historicalStable: null, retiredStable: retired }, receiptFile, receiptBytes, JSON.parse(receiptBytes));
    }
    const next = { authorityVersion: 1, scope: 'Current Local Stable only; no public distribution or offline recovery certification', status: `STABLE PROMOTION ${m.appVersion} / vc${m.versionCode} PASS`,
      ...Object.fromEntries(['appVersion', 'versionCode', 'applicationId', 'apkSha256', 'apkSize', 'apkDebuggable', 'sourceSha256', 'sourceDigestFormat', 'certificateSha256'].map(key => [key, m[key]])),
      archivePath: directory, apkFile, manifestFile, manifestSha256: request.material.manifestSha256, archiveIndexSha256: request.material.inventorySha256,
      buildCommit: m.gitCommit, executableSourceCommit: m.gitCommit, deviceAcceptance: 'PASS — OWNER CONFIRMED', deviceAcceptanceReport: acceptance.file,
      historicalStable: stableRef(stable.authority), retiredStable: retired, approvalEvidence: approval.file, offlineRecovery: 'PENDING / NOT VERIFIED', publicDistributionReady: false, immutableStableDistributionReady: false, rebuilt: false, resigned: false, tagged: false, pushed: false, published: false };
    const indexes = new Map(generation.files), artifacts = catalog.artifacts.filter(row => row.apkSha256 !== m.apkSha256).map(row => ({ ...row, stableStatus: row.apkSha256 === stable.authority.apkSha256 ? 'HISTORICAL STABLE / NOT CURRENT' : retired.some(ref => ref.apkSha256 === row.apkSha256) ? 'RETIRED HISTORICAL STABLE / BINARY RETAINED / NOT CURRENT' : row.stableStatus }));
    const receiptFile = projectPath(root, join(root, 'outputs/apk/stable-reference', `${m.buildId}--${m.apkSha256.slice(0, 12)}`, 'DELIVERY_RECORD.json'));
    const record = { recordVersion: 1, artifactRole: 'stable-reference', apkFile, ...Object.fromEntries(['apkSha256', 'apkSize', 'appVersion', 'versionCode', 'apkDebuggable', 'applicationId', 'signatureVerified', 'certificateSha256', 'buildId', 'buildTime', 'sourceSha256', 'gitCommit'].map(key => [key, m[key]])), validationSdk: 36,
      deviceAcceptance: 'DEVICE ACCEPTANCE PASS (original exact-artifact evidence only)', stableAuthorityDirectory: directory, publicDistributionReady: false, offlineRecovery: 'PENDING / NOT VERIFIED' };
    let receiptBytes = jsonBytes(record);
    if (existsSync(receiptFile)) { receiptBytes = readFileSync(containedFile(root, receiptFile)); validateDeliveryReceipt(JSON.parse(receiptBytes), record, receiptFile); }
    writes.push(mutation(root, receiptFile, receiptBytes));
    artifacts.push({ ...record, deliveryRecord: receiptFile, stableStatus: 'CURRENT LOCAL STABLE', originalManifestFile: manifestFile });
    indexes.set('CATALOG.json', jsonBytes({ ...catalog, artifacts, uniqueArtifactCount: artifacts.length, stableAuthoritySha256: m.apkSha256, stableAuthorityDirectory: directory, currentLocalStable: next, historicalStable: [next.historicalStable], lifecycleManaged: true }));
    indexes.set('LATEST_STABLE.json', jsonBytes(next));
    indexes.set('INDEX.md', Buffer.from(`# APK交付入口\n\nCurrent Local Stable：${m.appVersion}/vc${m.versionCode}\n\n[APK](${apkFile.replaceAll('\\', '/')})\n\nSHA256：${m.apkSha256}\n\n唯一权威：docs/LOCAL_STABLE_AUTHORITY.json。完整历史见CATALOG.json；历史receipt原字节保留。\n\noffline recovery PENDING / NOT VERIFIED；非public/immutable readiness。\n`));
    writes.push(...publicationMutations(root, request, baseline, authorityBytes, indexes));
    // Authority is the sole promotion commit point. During the small multi-file
    // transition readers reject any pointer/authority disagreement, not certify it.
    writes.push(mutation(root, authorityFile, jsonBytes(next)));
  } else {
    const file = containedFile(root, request.apkFile);
    if (!file.toLowerCase().endsWith('.apk') || containedFile(root, owner.apkFile) !== file || owner.apkSha256 !== sha256(readFileSync(file))) throw Error('Retirement requires exact path and hash authorization');
    if ([...stable.archives.values()].some(a => a.apk.path === file || a.apk.sha256 === owner.apkSha256)) throw Error('Current/previous Stable protected');
    const refs = (stable.authority.retiredStable ?? []).filter(ref => ref.apkSha256 === owner.apkSha256);
    if (refs.length !== 1) throw Error('Explicit retired authority required');
    const ref = refs[0], directory = archiveContained(join(root, 'outputs/releases'), resolve(root, ref.archivePath));
    const indexFile = containedFile(directory, 'ARCHIVE_INDEX.json'), manifestFile = containedFile(directory, 'RELEASE_MANIFEST.json');
    if (sha256(readFileSync(indexFile)) !== ref.archiveIndexSha256 || sha256(readFileSync(manifestFile)) !== ref.manifestSha256) throw Error('Retirement archive hash mismatch');
    if (file !== join(directory, basename(String(readJson(indexFile).archiveApk.path).replaceAll('\\', '/')))) throw Error('Not the exact originally inventoried binary');
    const receiptFile = containedFile(root, ref.deliveryRecord), receiptBytes = readFileSync(receiptFile);
    verifyRetiredStableReceipt(root, stable.authority, receiptFile, receiptBytes, JSON.parse(receiptBytes));
    guards.push(...archiveGuards(root, { directory, apk: { path: file }, archive: readJson(indexFile) }).filter(item => item.path !== file), guard(root, receiptFile));
    const binary = guard(root, file); retirement = { ...binary, receiptSha256: ref.receiptSha256, reason: owner.approvalEvidence };
    targetSubject = { role: 'retired-binary', directory, apkFile: file, apkSha256: binary.sha256, reason: owner.approvalEvidence };
    const row = { apkSha256: ref.apkSha256, deliveryRecord: receiptFile, receiptSha256: ref.receiptSha256, artifactAvailable: false, status: 'BINARY ABSENT / NOT REVERIFIED', historicalDeviceAcceptance: 'DEVICE ACCEPTANCE PASS (historical evidence only)' };
    const indexes = new Map(generation.files);
    indexes.set('CATALOG.json', jsonBytes({ ...catalog, artifacts: catalog.artifacts.filter(item => item.apkSha256 !== ref.apkSha256),
      uniqueArtifactCount: catalog.artifacts.filter(item => item.apkSha256 !== ref.apkSha256).length,
      unavailableHistoricalRecords: [...(catalog.unavailableHistoricalRecords ?? []).filter(item => item.apkSha256 !== ref.apkSha256), row] }));
    indexes.set('INDEX.md', Buffer.from(`# APK交付入口\n\nCurrent Local Stable：${stable.authority.appVersion}/vc${stable.authority.versionCode}\n\nSHA256：${stable.authority.apkSha256}\n\n已退役二进制：${ref.apkSha256} — BINARY ABSENT / NOT REVERIFIED。原始验收/manifest/签名/归档证据保留。\n\n完整目录见CATALOG.json；唯一Stable权威：docs/LOCAL_STABLE_AUTHORITY.json。offline recovery PENDING / NOT VERIFIED。\n`));
    writes = publicationMutations(root, request, baseline, authorityBytes, indexes);
    guards.push(guard(root, authorityFile));
  }
  const uniqueGuards = [...new Map(guards.map(item => [item.path, item])).values()];
  const subjects = { target: targetSubject, current: { role: 'current', ...stableRef(stable.authority) }, previous: stable.authority.historicalStable ? { role: 'previous', ...stableRef(stable.authority.historicalStable) } : null, retired: (stable.authority.retiredStable ?? []).map(ref => ({ role: 'retired-reference', ...ref })) };
  const inside = (path, directory) => directory && (path.startsWith(directory + '/') || path.startsWith(directory + '\\'));
  const files = uniqueGuards.map(item => ({ path: item.path, sha256: item.sha256, bytes: item.size, role: item.path === approval.file ? 'owner-authorization' : inside(item.path, targetSubject.directory) ? 'target-evidence' : inside(item.path, stable.current.directory) ? 'current-evidence' : inside(item.path, stable.authority.historicalStable?.archivePath) ? 'previous-evidence' : 'retained-evidence', action: 'verify-only', reason: 'Identity and bytes must remain unchanged' }));
  files.push(...writes.map(item => ({ path: item.path, sha256: item.afterSha256, bytes: Buffer.from(item.after, 'base64').length, role: item.path === authorityFile ? 'canonical-authority' : 'receipt-or-derived-index', action: 'journaled-replace', reason: 'Publish only the sealed after-state; restore exact before-state on precommit failure' })));
  if (retirement) files.push({ path: retirement.path, sha256: retirement.sha256, bytes: retirement.size, role: 'retired-binary', action: 'quarantine-then-exact-unlink-after-commit', reason: retirement.reason });
  const body = { planVersion: 1, root, operation: request.operation, request, subjects, files, context: baseline, guards: uniqueGuards, writes, retirement };
  return { ...body, id: objectDigest(body) };
}

function atomic(root, file, bytes) {
  file = projectPath(root, file); projectDirectory(root, dirname(file));
  const temporary = projectPath(root, file + '.lifecycle-' + randomUUID() + '.tmp');
  const fd = openSync(temporary, 'wx');
  try { writeFileSync(fd, bytes); fsyncSync(fd); } finally { closeSync(fd); }
  try { renameSync(temporary, file); } finally { if (existsSync(temporary)) unlinkSync(temporary); }
}
function journalFile(root, id) { if (!/^[a-f0-9]{64}$/.test(id ?? '')) throw Error('Explicit plan id required'); return projectPath(root, join(root, 'outputs/lifecycle', id, 'JOURNAL.json')); }
function saveJournal(root, journal) { atomic(root, journalFile(root, journal.plan.id), jsonBytes(journal)); }
function validatePlan(root, plan) {
  if (plan.planVersion !== 1 || plan.root !== resolve(root) || planDigest(plan) !== plan.id || !['promote', 'retire'].includes(plan.operation)) throw Error('Invalid/tampered lifecycle plan');
  const mutable = new Set([AUTHORITY, ...NAMES.map(name => 'outputs/apk/' + name), 'outputs/apk/CURRENT_DELIVERY.json']);
  for (const item of plan.writes) {
    const part = relative(root, projectPath(root, item.path)).replaceAll('\\', '/');
    if (!mutable.has(part) && !/^outputs\/apk\/\.index-generations\/g-[a-f0-9]{24}\/(CATALOG.json|LATEST_DEBUG.json|LATEST_STABLE.json|INDEX.md)$/.test(part) && !(plan.operation === 'promote' && /^outputs\/apk\/stable-reference\/[a-zA-Z0-9._-]+--[a-f0-9]{12}\/DELIVERY_RECORD.json$/.test(part))) throw Error('Unsupported lifecycle mutation path');
    if (sha256(Buffer.from(item.after, 'base64')) !== item.afterSha256 || (item.before === null ? item.beforeSha256 !== null : sha256(Buffer.from(item.before, 'base64')) !== item.beforeSha256)) throw Error('Lifecycle snapshot hash mismatch');
  }
  if (plan.operation === 'retire' && (plan.writes.some(item => item.path === resolve(root, AUTHORITY)) || !plan.retirement?.path.endsWith('.apk'))) throw Error('Invalid retirement plan');
}
export function prepareLifecycle(root, request) {
  const plan = planLifecycle(root, request), file = journalFile(root, plan.id);
  if (existsSync(file)) { const old = readJson(containedFile(root, file)); if (planDigest(old.plan) !== plan.id) throw Error('Existing journal conflict'); return { id: plan.id, status: old.status, journal: file }; }
  saveJournal(root, { lifecycleVersion: 1, plan, status: 'PREPARED' });
  return { id: plan.id, status: 'PREPARED', journal: file };
}
function readJournal(root, id) { const value = readJson(containedFile(root, journalFile(root, id))); validatePlan(root, value.plan); if (value.plan.id !== id || value.lifecycleVersion !== 1 || !['PREPARED', 'APPLYING', 'COMMITTED', 'ROLLED_BACK', 'DONE'].includes(value.status)) throw Error('Invalid lifecycle journal'); return value; }
function sameContext(root, plan) {
  const git = readGit(root);
  if (!git.gitAvailable || git.gitCommit !== plan.context.gitCommit || sourceDigest(root) !== plan.context.sourceSha256) throw Error('Lifecycle source baseline changed');
  if (git.gitDirty) {
    const status = execFileSync('git', ['status', '--porcelain=v1', '-z', '-uall'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);
    const authority = plan.writes.find(item => item.path === resolve(root, AUTHORITY));
    if (!authority || status.length !== 1 || status[0] !== ' M ' + AUTHORITY || (!matches(authority.path, authority.before) && !matches(authority.path, authority.after))) throw Error('Lifecycle unrelated working edits/source drift');
  }
}
function quarantine(root, plan) { return projectPath(root, join(dirname(journalFile(root, plan.id)), 'retired.apk')); }
function validateQuarantine(root, plan) {
  const expected = { ...plan.retirement, path: quarantine(root, plan) }; delete expected.receiptSha256; delete expected.reason;
  if (objectDigest(guard(root, expected.path)) !== objectDigest(expected)) throw Error('Retirement quarantine replaced/changed');
}
function rollback(root, plan) {
  for (const item of [...plan.writes].reverse()) {
    if (!matches(item.path, item.before) && !matches(item.path, item.after)) throw Error('Recovery refuses externally modified state: ' + item.path);
  }
  if (plan.retirement && existsSync(quarantine(root, plan))) {
    validateQuarantine(root, plan); if (existsSync(plan.retirement.path)) throw Error('Retirement original path replaced; preserve quarantine');
    projectPath(root, plan.retirement.path); renameSync(quarantine(root, plan), plan.retirement.path);
  }
  for (const item of [...plan.writes].reverse()) {
    if (item.before === null) { if (existsSync(projectPath(root, item.path))) unlinkSync(item.path); }
    else atomic(root, item.path, Buffer.from(item.before, 'base64'));
  }
}
function finish(root, journal) {
  const plan = journal.plan;
  checkGuards(root, plan.guards);
  for (const item of plan.writes) if (!matches(item.path, item.after)) {
    if (!matches(item.path, item.before)) throw Error('Committed state externally changed; recovery refused');
    atomic(root, item.path, Buffer.from(item.after, 'base64'));
  }
  if (plan.retirement) {
    if (existsSync(plan.retirement.path)) throw Error('Committed retired path replaced; never delete replacement');
    const file = quarantine(root, plan); if (existsSync(file)) { validateQuarantine(root, plan); unlinkSync(file); }
  }
  journal.status = 'DONE'; saveJournal(root, journal);
}
function checkCompleted(root, plan) {
  checkGuards(root, plan.guards);
  for (const item of plan.writes) if (!matches(item.path, item.after)) throw Error('Completed state changed');
  if (plan.retirement && existsSync(plan.retirement.path)) throw Error('Retired path reappeared');
}
/** @param {(step:string)=>void} checkpoint */
export function applyLifecycle(root, id, checkpoint = () => {}) {
  root = resolve(root); const journal = readJournal(root, id), plan = journal.plan;
  if (journal.status === 'DONE') { checkCompleted(root, plan); return { id, status: 'DONE', alreadyApplied: true }; }
  if (!['PREPARED', 'ROLLED_BACK'].includes(journal.status)) throw Error('Incomplete lifecycle transaction; explicit recover required');
  sameContext(root, plan); checkGuards(root, plan.guards); checkOld(plan);
  const rebuilt = planLifecycle(root, plan.request); if (rebuilt.id !== id) throw Error('Stale/tampered lifecycle request');
  if (existsSync(lockPath(root))) throw Error('Another delivery/lifecycle operation is active; explicit recovery may be required');
  // Real current live/fresh security is mandatory on actual promotion. Planning
  // never converts an archived PASS or a caller-supplied receipt into this gate.
  let security;
  if (plan.operation === 'promote') {
    security = checkSecurityExceptions(root); if (!security.ok) throw Error('Current live/fresh security blocked promotion: ' + JSON.stringify(security.errors));
    const m = readJson(containedFile(resolve(root, plan.request.material.directory), 'RELEASE_MANIFEST.json'));
    assertFrozenPromotionSecurity(root, m);
    if (security.securityException?.applied && m.securityException?.applied !== true) throw Error('Frozen build lacks currently required backport proof');
  }
  sameContext(root, plan);
  const lock = lockPath(root); writeFileSync(lock, jsonBytes({ lifecycleVersion: 1, pid: process.pid, planId: id, journal: journalFile(root, id) }), { flag: 'wx' });
  let safeRelease = false;
  try {
    checkGuards(root, plan.guards); checkOld(plan);
    journal.status = 'APPLYING'; if (security) journal.currentSecurity = security; saveJournal(root, journal); checkpoint('started');
    if (plan.retirement) {
      const expected = { ...plan.retirement }; delete expected.reason; delete expected.receiptSha256;
      if (objectDigest(guard(root, expected.path)) !== objectDigest(expected)) throw Error('Retirement binary replaced/changed');
      renameSync(plan.retirement.path, quarantine(root, plan)); checkpoint('retirement-staged');
    }
    for (const [index, item] of plan.writes.entries()) { atomic(root, item.path, Buffer.from(item.after, 'base64')); checkpoint('write:' + index); }
    checkGuards(root, plan.guards);
    sameContext(root, plan);
    // Authority replacement is recoverable as committed even if the process
    // dies before this journal update; ordinary exceptions before it roll back.
    journal.status = 'COMMITTED'; saveJournal(root, journal); checkpoint('committed');
    finish(root, journal); safeRelease = true;
    return { id, status: 'DONE', operation: plan.operation, releaseRebuilt: false };
  } catch (error) {
    if (['PREPARED', 'ROLLED_BACK'].includes(journal.status)) safeRelease = true; // No write phase was entered; never roll back another publisher's change.
    else if (journal.status !== 'COMMITTED' && journal.status !== 'DONE') { rollback(root, plan); journal.status = 'ROLLED_BACK'; saveJournal(root, journal); safeRelease = true; }
    throw error;
  } finally { if (safeRelease) unlinkSync(lock); }
}
export function recoverLifecycle(root, id) {
  root = resolve(root); const file = lockPath(root), journal = readJournal(root, id), plan = journal.plan;
  if (!existsSync(file)) {
    if (journal.status === 'DONE') checkCompleted(root, plan);
    if (['DONE', 'ROLLED_BACK', 'PREPARED'].includes(journal.status)) return { id, status: journal.status, recovered: false };
    throw Error('Unowned incomplete lifecycle journal; preserve for investigation');
  }
  const owner = readJson(containedFile(root, file));
  if (owner.lifecycleVersion !== 1 || owner.planId !== id || owner.journal !== journalFile(root, id) || !Number.isSafeInteger(owner.pid) || owner.pid <= 0) throw Error('Cross-plan/invalid lifecycle lock');
  try { process.kill(owner.pid, 0); throw Error('Lifecycle owner still running; recovery refused'); } catch (error) { if (error.code !== 'ESRCH') throw error; }
  sameContext(root, plan); checkGuards(root, plan.guards);
  const authorityWrite = plan.writes.find(item => item.path === resolve(root, AUTHORITY));
  if (authorityWrite && !matches(authorityWrite.path, authorityWrite.before) && !matches(authorityWrite.path, authorityWrite.after)) throw Error('Canonical authority externally changed; recovery refused');
  const committed = authorityWrite ? matches(authorityWrite.path, authorityWrite.after) : ['COMMITTED', 'DONE'].includes(journal.status);
  if (committed) finish(root, journal);
  else { rollback(root, plan); journal.status = 'ROLLED_BACK'; saveJournal(root, journal); }
  unlinkSync(file); return { id, status: journal.status, recovered: true, committed };
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [mode, value, pin, ...extra] = process.argv.slice(2); if (extra.length) throw Error('Unexpected lifecycle options');
  let result;
  if (['plan', 'prepare'].includes(mode) && /^[a-f0-9]{64}$/.test(pin ?? '')) {
    const bytes = readFileSync(containedFile(process.cwd(), value)); if (sha256(bytes) !== pin) throw Error('Request SHA256 mismatch');
    result = mode === 'plan' ? planLifecycle(process.cwd(), JSON.parse(bytes)) : prepareLifecycle(process.cwd(), JSON.parse(bytes));
  } else if (['apply', 'recover'].includes(mode) && pin === undefined) result = mode === 'apply' ? applyLifecycle(process.cwd(), value) : recoverLifecycle(process.cwd(), value);
  else throw Error('Use plan|prepare PROJECT_REQUEST SHA256, or apply|recover PLAN_ID; no implicit mutation');
  console.log(JSON.stringify(result, null, 2));
}

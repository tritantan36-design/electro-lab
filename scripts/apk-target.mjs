import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { inspectApk, findAapt, sha256, readGit, readVersions, sourceDigest } from './release-metadata.mjs';
import { inspectReleaseSignature } from './release-rotation.mjs';
import { assertDebugSource, embeddedSnapshot, deliveryLocation } from './apk-delivery.mjs';
import { readDeliveryGeneration, publishDelivery, validateDeliveryReceipt } from './delivery-publication.mjs';
import { containedFile, verifyFrozenArtifact } from './verify-frozen-artifact.mjs';

// Targets only one explicit build/material. Old catalog entries are carried as
// historical index data, never re-certified, scanned, normalized or rewritten.
export function planTargetCollection(root, request) {
  root = resolve(root);
  const { files } = readDeliveryGeneration(root);
  const pointerBytes = readFileSync(containedFile(root, 'outputs/apk/CURRENT_DELIVERY.json'));
  const authorityBytes = readFileSync(containedFile(root, 'docs/LOCAL_STABLE_AUTHORITY.json'));
  const authority = JSON.parse(authorityBytes), catalog = JSON.parse(files.get('CATALOG.json'));
  if (catalog.stableAuthoritySha256 !== authority.apkSha256 || !Array.isArray(catalog.artifacts)) throw Error('Catalog authority/schema mismatch');
  let path;
  if (request.kind === 'debug') path = containedFile(root, 'android/app/build/outputs/apk/debug/app-debug.apk');
  else if (request.kind === 'release') {
    const result = verifyFrozenArtifact(root, request.material);
    if (!result.ok) throw Error('Exact release material failed: ' + JSON.stringify(result.errors));
    path = containedFile(root, request.apkFile);
    if (sha256(readFileSync(path)) !== request.material.apkSha256) throw Error('Target APK differs from verified material');
  } else throw Error('Explicit debug or release target required');
  const apk = inspectApk(path, findAapt(root)), embedded = embeddedSnapshot(path);
  if (request.kind === 'debug') assertDebugSource(apk, embedded.value, { sourceSha256: sourceDigest(root), git: readGit(root), versions: readVersions(root) });
  else if (apk.debuggable) throw Error('Release target is Debug');
  const signed = inspectReleaseSignature(root, path);
  if (apk.applicationId !== authority.applicationId || !embedded.bytes) throw Error('Target package/provenance missing');
  if ([authority.apkSha256, authority.historicalStable?.apkSha256, ...(authority.retiredStable ?? []).map(ref => ref.apkSha256)].includes(apk.sha256)) throw Error('Targeted collection never reclassifies promoted/retired Stable');
  const location = deliveryLocation(apk, embedded.value), role = apk.debuggable ? 'debug' : 'release-history';
  const directory = join(root, 'outputs/apk', role, location.directory), target = join(directory, location.filename), receiptFile = join(directory, 'DELIVERY_RECORD.json');
  const record = { recordVersion: 1, artifactRole: role, apkFile: target, apkSha256: apk.sha256, apkSize: apk.size, appVersion: apk.appVersion, versionCode: apk.versionCode,
    apkDebuggable: apk.debuggable, applicationId: apk.applicationId, signatureVerified: true, certificateSha256: signed.certificateSha256, validationSdk: 36,
    buildId: embedded.value.buildId, buildTime: embedded.value.buildTime, sourceSha256: embedded.value.sourceSha256, gitCommit: embedded.value.gitCommit,
    deviceAcceptance: 'NOT CLAIMED', stableAuthorityDirectory: null, publicDistributionReady: false, offlineRecovery: 'PENDING / NOT VERIFIED' };
  let receiptBytes = Buffer.from(JSON.stringify(record, null, 2) + '\n');
  if (existsSync(receiptFile)) { receiptBytes = readFileSync(containedFile(root, receiptFile)); validateDeliveryReceipt(JSON.parse(receiptBytes), record, receiptFile); }
  const entry = { ...record, deliveryRecord: receiptFile, stableStatus: apk.debuggable ? 'NOT STABLE' : 'RELEASE HISTORY / NOT PROMOTED', originalPaths: [path] };
  const old = catalog.artifacts.filter(item => item.apkSha256 !== apk.sha256);
  const next = { ...catalog, artifacts: [...old, entry], uniqueArtifactCount: old.length + 1, targetedCollection: { apkSha256: apk.sha256, historicalEntriesReverified: false }, rebuiltByCollector: false, deletionPerformed: false };
  const indexes = new Map(files);
  indexes.set('CATALOG.json', Buffer.from(JSON.stringify(next, null, 2) + '\n'));
  if (apk.debuggable) indexes.set('LATEST_DEBUG.json', Buffer.from(JSON.stringify(entry, null, 2) + '\n'));
  indexes.set('INDEX.md', Buffer.from(`# APK交付入口\n\nCurrent Local Stable：${authority.appVersion}/vc${authority.versionCode}\n\nSHA256：${authority.apkSha256}\n\n本次指定目标：${apk.appVersion}/vc${apk.versionCode} — ${role} / NOT PROMOTED\n\n[APK](${target.replaceAll('\\', '/')})\n\nSHA256：${apk.sha256}\n\n完整目录：CATALOG.json。历史项仅保留，未由本次重新核验；历史审计独立运行。\n\n唯一Stable权威：docs/LOCAL_STABLE_AUTHORITY.json。offline recovery PENDING / NOT VERIFIED；无public/immutable readiness。\n`));
  const artifacts = [{ path: target, bytes: readFileSync(path) }, { path: receiptFile, bytes: receiptBytes }, { path: join(directory, 'BUILD_PROVENANCE.json'), bytes: embedded.bytes }];
  if (sha256(artifacts[0].bytes) !== apk.sha256) throw Error('Target bytes changed during planning');
  for (const item of artifacts) if (existsSync(item.path) && !readFileSync(containedFile(root, item.path)).equals(item.bytes)) throw Error('Refuse overwrite existing target evidence');
  return { root, authorityBytes, pointerBytes, artifacts, indexes, target: entry, inputPath: path, inputSha256: apk.sha256 };
}
export function collectTarget(root, request, apply = false) {
  const plan = planTargetCollection(root, request);
  if (!apply) return { ok: true, dryRun: true, target: plan.target, artifactWrites: plan.artifacts.map(item => ({ path: item.path, sha256: sha256(item.bytes) })), historyReverified: false, stablePromoted: false };
  const publication = publishDelivery(root, plan.artifacts, plan.indexes, () => {
    if (!readFileSync(join(root, 'docs/LOCAL_STABLE_AUTHORITY.json')).equals(plan.authorityBytes) || !readFileSync(join(root, 'outputs/apk/CURRENT_DELIVERY.json')).equals(plan.pointerBytes) || sha256(readFileSync(containedFile(root, plan.inputPath))) !== plan.inputSha256) throw Error('Target/authority/generation changed during collection');
    if (request.kind === 'debug') assertDebugSource({ ...plan.target, debuggable: plan.target.apkDebuggable }, JSON.parse(plan.artifacts[2].bytes), { sourceSha256: sourceDigest(root), git: readGit(root), versions: readVersions(root) });
  });
  return { ok: true, ...publication, target: plan.target, historyReverified: false, stablePromoted: false };
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2), apply = args.at(-1) === '--apply';
  if (apply) args.pop();
  let request;
  if (args.length === 1 && args[0] === '--debug') request = { kind: 'debug' };
  else if (args.length === 3 && args[0] === '--request' && /^[a-f0-9]{64}$/.test(args[2])) {
    const bytes = readFileSync(containedFile(process.cwd(), args[1])); if (sha256(bytes) !== args[2]) throw Error('Request hash mismatch'); request = JSON.parse(bytes);
  } else throw Error('Use --debug or --request PROJECT_FILE SHA256; optional --apply; default dry-run');
  console.log(JSON.stringify(collectTarget(process.cwd(), request, apply), null, 2));
}

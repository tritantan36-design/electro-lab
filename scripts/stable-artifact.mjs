import { readFileSync, realpathSync, existsSync } from 'node:fs';
import { resolve, join, relative, basename, isAbsolute, sep } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { inspectApk, sha256, validateManifest } from './release-metadata.mjs';
import { validateHistoricalSecurityManifest } from './historical-security.mjs';

// Shared location/identity boundary. Signing is supplied by the caller to avoid
// a dependency cycle between archive discovery, delivery and release rotation.
export function archiveContained(base, path) {
  const part = relative(realpathSync(base), realpathSync(path));
  if (!part || part === '..' || part.startsWith('..' + sep) || isAbsolute(part)) throw Error('Stable authority path outside archive boundary');
  return realpathSync(path);
}

function verifiedArchive(root, directory, aapt, inspectSignature, expected) {
  directory = archiveContained(join(root, 'outputs/releases'), directory);
  const indexFile = archiveContained(directory, join(directory, 'ARCHIVE_INDEX.json'));
  const indexBytes = readFileSync(indexFile), archive = JSON.parse(indexBytes.toString('utf8'));
  if (expected.archiveIndexSha256 && sha256(indexBytes) !== expected.archiveIndexSha256) throw Error('Stable archive index hash mismatch');
  const apkFile = archiveContained(directory, expected.apkFile ?? join(directory, basename(archive.archiveApk?.path ?? '')));
  const manifestFile = archiveContained(directory, expected.manifestFile ?? join(directory, 'RELEASE_MANIFEST.json'));
  const manifestBytes = readFileSync(manifestFile), manifest = JSON.parse(manifestBytes.toString('utf8'));
  // Authenticate bytes before resolving their original build security blobs.
  if (sha256(manifestBytes) !== expected.manifestSha256) throw Error('Stable manifest hash mismatch');
  const errors = validateManifest(manifest, root, validateHistoricalSecurityManifest);
  if (errors.length || manifest.manifestVersion !== 1 || manifest.buildType !== 'release' || manifest.apkDebuggable !== false) throw Error('Invalid Stable manifest: ' + errors.join('; '));
  const apk = inspectApk(apkFile, aapt), signed = inspectSignature(root, apkFile);
  if (archive.ok !== true || archive.localArchiveOnly !== true || apk.debuggable || apk.applicationId !== 'cn.minc.electrocatalysislab'
      || apk.sha256 !== archive.stableAuthoritySha256 || apk.sha256 !== archive.archiveApk?.sha256 || apk.sha256 !== manifest.apkSha256 || apk.size !== manifest.apkSize
      || apk.appVersion !== manifest.appVersion || apk.versionCode !== manifest.versionCode || apk.applicationId !== manifest.applicationId
      || sha256(manifestBytes) !== archive.manifestSha256 || signed.certificateSha256 !== manifest.certificateSha256
      || archive.deviceAcceptance?.status !== 'DEVICE ACCEPTANCE PASS' || archive.deviceAcceptance?.artifactSha256 !== apk.sha256) throw Error('Stable archive artifact/acceptance mismatch');
  if (apk.sha256 !== expected.apkSha256 || apk.appVersion !== expected.appVersion || apk.versionCode !== expected.versionCode
      || sha256(manifestBytes) !== expected.manifestSha256
      || expected.apkSize !== undefined && apk.size !== expected.apkSize
      || expected.applicationId !== undefined && apk.applicationId !== expected.applicationId
      || expected.certificateSha256 !== undefined && signed.certificateSha256 !== expected.certificateSha256) throw Error('Canonical Stable authority/artifact mismatch');
  if (expected.buildCommit && (manifest.gitCommit !== expected.buildCommit || manifest.gitCommit !== expected.executableSourceCommit
      || manifest.sourceSha256 !== expected.sourceSha256 || manifest.sourceDigestFormat !== expected.sourceDigestFormat)) throw Error('Canonical Stable provenance mismatch');
  for (const item of [...(archive.copiedFiles ?? []), ...(archive.supportingGeneratedFiles ?? [])]) {
    const file = archiveContained(directory, join(directory, item.filename ?? item.file));
    const bytes = readFileSync(file);
    if (sha256(bytes) !== item.sha256 || item.bytes !== undefined && bytes.length !== item.bytes) throw Error('Stable archive inventory mismatch');
  }
  return { directory, apk, manifest, archive };
}

export function loadVerifiedStableArchives(root, aapt, inspectSignature) {
  const bytes = readFileSync(join(root, 'docs/LOCAL_STABLE_AUTHORITY.json'));
  const authority = JSON.parse(bytes.toString('utf8'));
  if (authority.authorityVersion !== 1 || !/^\d+\.\d+\.\d+$/.test(authority.appVersion ?? '')
      || !Number.isSafeInteger(authority.versionCode) || authority.versionCode <= 0
      || authority.applicationId !== 'cn.minc.electrocatalysislab' || authority.apkDebuggable !== false
      || authority.deviceAcceptance !== 'PASS — OWNER CONFIRMED'
      || !/^[a-f0-9]{40,64}$/.test(authority.buildCommit ?? '') || authority.executableSourceCommit !== authority.buildCommit
      || !/^[a-f0-9]{64}$/.test(authority.sourceSha256 ?? '') || authority.sourceDigestFormat !== 'electrocatalysis-source-v2-lf'
      || !['apkSha256', 'manifestSha256', 'archiveIndexSha256', 'certificateSha256'].every(k => /^[a-f0-9]{64}$/.test(authority[k] ?? ''))
      || !['archivePath', 'apkFile', 'manifestFile'].every(k => typeof authority[k] === 'string' && authority[k])) throw Error('Invalid/unsupported canonical Stable authority');
  const current = verifiedArchive(root, resolve(root, authority.archivePath), aapt, inspectSignature, authority);
  const archives = new Map([[current.apk.sha256, current]]);
  // Only explicit authority references can nominate historical Stable. Stray
  // archive-looking folders/acceptance strings never grant promotion authority.
  if (authority.historicalStable) {
    const historical = authority.historicalStable;
    if (!/^\d+\.\d+\.\d+$/.test(historical.appVersion ?? '') || !Number.isSafeInteger(historical.versionCode)
        || !['apkSha256', 'manifestSha256'].every(k => /^[a-f0-9]{64}$/.test(historical[k] ?? ''))
        || typeof historical.archivePath !== 'string' || !historical.archivePath) throw Error('Invalid historical Stable authority');
    const archive = verifiedArchive(root, resolve(root, historical.archivePath), aapt, inspectSignature, historical);
    if (archives.has(archive.apk.sha256)) throw Error('Duplicate Stable archive identity');
    archives.set(archive.apk.sha256, archive);
  }
  return { authority, bytes, current, archives };
}

export function resolvePreviousStableArtifact(root, previous, aapt, inspectSignature) {
  const stable = loadVerifiedStableArchives(root, aapt, inspectSignature);
  const archive = stable.archives.get(previous?.apkSha256);
  // Never trust an arbitrary existing legacy path, or a same-version/newer APK.
  // The supplied original manifest must equal the hash-verified archive manifest.
  if (!archive || !isDeepStrictEqual(previous, archive.manifest)) throw Error('Previous Stable does not match verified canonical archive manifest');
  return archive.apk.path;
}

// Metadata-only history is not a verified APK or a nomination for Stable.
// Trust only explicit, hash-pinned owner authority, never a receipt's PASS text.
export function verifyRetiredStableReceipt(root, authority, file, bytes, receipt) {
  const refs = authority.retiredStable ?? [];
  if (!Array.isArray(refs)) throw Error('Invalid retired Stable authority');
  const matches = refs.filter(r => r.apkSha256 === receipt.apkSha256);
  const ref = matches[0];
  if (matches.length !== 1 || ref.apkSha256 === authority.apkSha256 || ref.apkSha256 === authority.historicalStable?.apkSha256
      || !['apkSha256', 'receiptSha256', 'archiveIndexSha256', 'manifestSha256'].every(k => /^[a-f0-9]{64}$/.test(ref[k] ?? '')))
    throw Error('Missing/invalid retired Stable authority');
  const receiptFile = archiveContained(join(root, 'outputs/apk'), resolve(root, ref.deliveryRecord));
  if (receiptFile !== realpathSync(file) || sha256(bytes) !== ref.receiptSha256) throw Error('Retired Stable receipt hash/path mismatch');
  const directory = archiveContained(join(root, 'outputs/releases'), resolve(root, ref.archivePath));
  const indexBytes = readFileSync(archiveContained(directory, join(directory, 'ARCHIVE_INDEX.json')));
  const manifestBytes = readFileSync(archiveContained(directory, join(directory, 'RELEASE_MANIFEST.json')));
  if (sha256(indexBytes) !== ref.archiveIndexSha256 || sha256(manifestBytes) !== ref.manifestSha256) throw Error('Retired Stable evidence hash mismatch');
  const archive = JSON.parse(indexBytes), manifest = JSON.parse(manifestBytes);
  if (validateManifest(manifest, root, validateHistoricalSecurityManifest).length || manifest.manifestVersion !== 1 || manifest.buildType !== 'release'
      || receipt.artifactRole !== 'stable-reference' || receipt.apkDebuggable !== false || receipt.signatureVerified !== true
      || receipt.deviceAcceptance !== 'DEVICE ACCEPTANCE PASS (original exact-artifact evidence only)'
      || archive.ok !== true || archive.localArchiveOnly !== true || archive.stableAuthoritySha256 !== ref.apkSha256
      || archive.archiveApk?.sha256 !== ref.apkSha256 || archive.manifestSha256 !== ref.manifestSha256
      || archive.deviceAcceptance?.status !== 'DEVICE ACCEPTANCE PASS' || archive.deviceAcceptance?.artifactSha256 !== ref.apkSha256
      || !['apkSha256', 'apkSize', 'appVersion', 'versionCode', 'applicationId', 'certificateSha256', 'gitCommit', 'sourceSha256', 'apkDebuggable']
        .every(k => manifest[k] !== undefined && manifest[k] === receipt[k])) throw Error('Retired Stable identity/acceptance mismatch');
  for (const item of [...(archive.copiedFiles ?? []), ...(archive.supportingGeneratedFiles ?? [])]) {
    const name = item.filename ?? item.file;
    // Only the exact originally inventoried binary may be absent. Other APKs
    // and all acceptance/signing/provenance evidence remain hash-checked.
    if (name === basename(archive.archiveApk.path) && item.sha256 === ref.apkSha256) continue;
    const data = readFileSync(archiveContained(directory, join(directory, name)));
    if (sha256(data) !== item.sha256 || item.bytes !== undefined && data.length !== item.bytes) throw Error('Retired Stable inventory mismatch');
  }
  const binary = join(directory, basename(archive.archiveApk.path));
  const retained = existsSync(binary);
  if (retained && sha256(readFileSync(archiveContained(directory, binary))) !== ref.apkSha256) throw Error('Retired retained binary hash mismatch');
  return { historicalDeviceAcceptance: 'DEVICE ACCEPTANCE PASS (historical evidence only)',
    stableStatus: retained ? 'RETIRED HISTORICAL STABLE / BINARY RETAINED / NOT CURRENT' : 'RETIRED HISTORICAL STABLE / BINARY ABSENT / NOT REVERIFIED', archivePath: directory };
}

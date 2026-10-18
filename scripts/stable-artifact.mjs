import { readFileSync, realpathSync } from 'node:fs';
import { resolve, join, relative, basename, isAbsolute, sep } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { inspectApk, sha256, validateManifest } from './release-metadata.mjs';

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
  const errors = validateManifest(manifest, root);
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

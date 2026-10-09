import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync, copyFileSync, realpathSync, constants } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, join, relative, basename, isAbsolute, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { inspectApk, findAapt, sha256, sourceDigest, readGit, readVersions, validateManifest } from './release-metadata.mjs';
import { runSigner, inspectReleaseSignature } from './release-rotation.mjs';

export function categoryFor(apk, verifiedStableHashes = new Set()) {
  return !apk.debuggable && verifiedStableHashes.has(apk.sha256) ? 'stable-reference' : apk.debuggable ? 'debug' : 'release-history';
}

function contained(base, path) {
  const part = relative(realpathSync(base), realpathSync(path));
  if (!part || part === '..' || part.startsWith('..' + sep) || isAbsolute(part)) throw Error('Stable authority path outside archive boundary');
  return realpathSync(path);
}

function verifiedArchive(root, directory, aapt, expected) {
  directory = contained(join(root, 'outputs/releases'), directory);
  const indexFile = contained(directory, join(directory, 'ARCHIVE_INDEX.json'));
  const indexBytes = readFileSync(indexFile), archive = JSON.parse(indexBytes.toString('utf8'));
  if (expected && sha256(indexBytes) !== expected.archiveIndexSha256) throw Error('Stable archive index hash mismatch');
  const apkFile = contained(directory, expected ? expected.apkFile : join(directory, basename(archive.archiveApk?.path ?? '')));
  const manifestFile = contained(directory, expected ? expected.manifestFile : join(directory, 'RELEASE_MANIFEST.json'));
  const manifestBytes = readFileSync(manifestFile), manifest = JSON.parse(manifestBytes.toString('utf8'));
  const errors = validateManifest(manifest, root);
  if (errors.length || manifest.manifestVersion !== 1 || manifest.buildType !== 'release' || manifest.apkDebuggable !== false) throw Error('Invalid Stable manifest: ' + errors.join('; '));
  const apk = inspectApk(apkFile, aapt), signed = inspectReleaseSignature(root, apkFile);
  if (archive.ok !== true || archive.localArchiveOnly !== true || apk.debuggable || apk.applicationId !== 'cn.minc.electrocatalysislab'
      || apk.sha256 !== archive.stableAuthoritySha256 || apk.sha256 !== manifest.apkSha256 || apk.size !== manifest.apkSize
      || apk.appVersion !== manifest.appVersion || apk.versionCode !== manifest.versionCode || apk.applicationId !== manifest.applicationId
      || sha256(manifestBytes) !== archive.manifestSha256 || signed.certificateSha256 !== manifest.certificateSha256
      || archive.deviceAcceptance?.status !== 'DEVICE ACCEPTANCE PASS' || archive.deviceAcceptance?.artifactSha256 !== apk.sha256) throw Error('Stable archive artifact/acceptance mismatch');
  if (expected && (apk.sha256 !== expected.apkSha256 || apk.size !== expected.apkSize || apk.appVersion !== expected.appVersion
      || apk.versionCode !== expected.versionCode || apk.applicationId !== expected.applicationId || sha256(manifestBytes) !== expected.manifestSha256
      || signed.certificateSha256 !== expected.certificateSha256)) throw Error('Canonical Stable authority/artifact mismatch');
  if (expected && (manifest.gitCommit !== expected.buildCommit || manifest.gitCommit !== expected.executableSourceCommit
      || manifest.sourceSha256 !== expected.sourceSha256 || manifest.sourceDigestFormat !== expected.sourceDigestFormat)) throw Error('Canonical Stable provenance mismatch');
  for (const item of [...(archive.copiedFiles ?? []), ...(archive.supportingGeneratedFiles ?? [])]) {
    const file = contained(directory, join(directory, item.filename ?? item.file));
    const bytes = readFileSync(file);
    if (sha256(bytes) !== item.sha256 || item.bytes !== undefined && bytes.length !== item.bytes) throw Error('Stable archive inventory mismatch');
  }
  return { directory, apk, manifest, archive };
}

export function loadCanonicalStableAuthority(root, aapt = findAapt(root)) {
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
  const current = verifiedArchive(root, resolve(root, authority.archivePath), aapt, authority);
  // Discover promoted archives, never infer promotion from version, filename or mtime.
  const archives = new Map([[current.apk.sha256, current]]);
  for (const entry of readdirSync(join(root, 'outputs/releases'), { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.isSymbolicLink()) continue;
    const directory = join(root, 'outputs/releases', entry.name);
    if (realpathSync(directory) === current.directory || !existsSync(join(directory, 'ARCHIVE_INDEX.json'))) continue;
    const archive = verifiedArchive(root, directory, aapt);
    if (archives.has(archive.apk.sha256)) throw Error('Duplicate Stable archive identity');
    archives.set(archive.apk.sha256, archive);
  }
  return { authority, bytes, current, archives };
}

export function assertDebugSource(apk, embedded, current) {
  if (!apk.debuggable || apk.applicationId !== 'cn.minc.electrocatalysislab') throw Error('Expected application Debug APK');
  if (!embedded || embedded.platform !== 'mobile' || embedded.sourceDigestFormat !== 'electrocatalysis-source-v2-lf' || embedded.sourceSha256 !== current.sourceSha256 || embedded.gitCommit !== current.git.gitCommit || embedded.gitDirty !== current.git.gitDirty || embedded.gitAvailable !== current.git.gitAvailable || embedded.appVersion !== current.versions.appVersion || embedded.versionCode !== current.versions.versionCode || apk.appVersion !== embedded.appVersion || apk.versionCode !== embedded.versionCode) throw Error('Debug APK/current source identity mismatch; rebuild first');
}

export function deliveryLocation(apk, embedded) {
  const hash = apk.sha256.slice(0, 12);
  const identity = embedded?.buildId ?? `${apk.appVersion}-vc${apk.versionCode}-legacy-no-provenance`;
  if (!/^[a-zA-Z0-9._-]+$/.test(identity)) throw Error('Unsafe embedded build identity');
  return { directory: `${identity}--${hash}`, filename: `ElectrocatalysisLab-${apk.appVersion}-vc${apk.versionCode}-${apk.debuggable ? 'debug' : 'release'}-${hash}.apk` };
}

function scan(dir, files) {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isSymbolicLink()) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) scan(path, files);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.apk')) files.push(path);
  }
}

function embeddedSnapshot(path) {
  try {
    const bytes = execFileSync('tar', ['-xOf', path, 'assets/public/build-provenance.json'], { stdio: ['ignore', 'pipe', 'pipe'] });
    return { bytes, value: JSON.parse(bytes.toString('utf8')) };
  } catch { return { bytes: null, value: null }; }
}

export function signerCertificateForSdk(output, sdk = 36) {
  const ordinary = [...output.matchAll(/^Signer #\d+ certificate SHA-256 digest:\s*([a-f0-9]{64})\s*$/gmi)].map((m) => m[1].toLowerCase());
  const rotated = [...output.matchAll(/^Signer \(minSdkVersion=(\d+), maxSdkVersion=(\d+)\) certificate SHA-256 digest:\s*([a-f0-9]{64})\s*$/gmi)]
    .filter((m) => Number(m[1]) <= sdk && sdk <= Number(m[2])).map((m) => m[3].toLowerCase());
  const certificates = [...ordinary, ...rotated];
  if (certificates.length !== 1) throw Error('Unexpected APK signer count for target SDK');
  return certificates[0];
}

function signature(root, path) {
  const result = runSigner(root, ['verify', '--verbose', '--print-certs', '--min-sdk-version', '36', '--max-sdk-version', '36', path]);
  if (result.status !== 0) throw Error('APK signature verification failed: ' + path);
  return { signatureVerified: true, certificateSha256: signerCertificateForSdk(result.stdout), validationSdk: 36 };
}

function immutableBytes(path, bytes) {
  if (existsSync(path)) {
    if (sha256(readFileSync(path)) !== sha256(bytes)) throw Error('Refuse to overwrite existing artifact evidence: ' + path);
  } else writeFileSync(path, bytes, { flag: 'wx' });
}

export function collectApks(root = process.cwd(), mode = '--collect') {
  if (!['--collect', '--debug'].includes(mode)) throw Error('Use --collect or --debug only; no Stable promotion option');
  root = resolve(root);
  const destination = join(root, 'outputs/apk');
  const aapt = findAapt(root);
  // Complete authority validation before creating or replacing any delivery output.
  const stable = loadCanonicalStableAuthority(root, aapt);
  const stableDirectory = stable.current.directory, stableSha = stable.authority.apkSha256;
  const mutableDebug = join(root, 'android/app/build/outputs/apk/debug/app-debug.apk');
  if (mode === '--debug') {
    const apk = inspectApk(mutableDebug, aapt), embedded = embeddedSnapshot(mutableDebug).value;
    assertDebugSource(apk, embedded, { sourceSha256: sourceDigest(root), git: readGit(root), versions: readVersions(root) });
    inspectReleaseSignature(root, mutableDebug); // Approved legacy identity; does not classify Debug as Release.
  }
  const files = [];
  for (const path of ['outputs/releases', 'outputs/device-tests', '.release-work', 'android/app/build/outputs/apk']) scan(join(root, path), files);
  // Include previous canonical deliveries so a later rebuild cannot remove a prior index entry.
  scan(destination, files);
  const groups = new Map();
  for (const path of [...new Set(files)].sort()) {
    const apk = inspectApk(path, aapt);
    if (apk.applicationId !== 'cn.minc.electrocatalysislab') throw Error('Unexpected package: ' + path);
    const sources = groups.get(apk.sha256) ?? [];
    sources.push(apk);
    groups.set(apk.sha256, sources);
  }
  mkdirSync(destination, { recursive: true });
  const records = [];
  let newlyCopiedBytes = 0;
  for (const sources of groups.values()) {
    const apk = sources[0], embedded = embeddedSnapshot(apk.path), signed = signature(root, apk.path);
    const promoted = stable.archives.get(apk.sha256);
    const category = categoryFor(apk, stable.archives), location = deliveryLocation(apk, embedded.value);
    const directory = join(destination, category, location.directory);
    mkdirSync(directory, { recursive: true });
    const target = join(directory, location.filename);
    if (existsSync(target)) {
      if (sha256(readFileSync(target)) !== apk.sha256) throw Error('Existing delivery bytes changed: ' + target);
    } else {
      copyFileSync(apk.path, target, constants.COPYFILE_EXCL);
      if (sha256(readFileSync(target)) !== apk.sha256) throw Error('APK copy hash mismatch');
      newlyCopiedBytes += apk.size;
    }
    const manifestFile = join(directory, 'DELIVERY_RECORD.json');
    const record = { recordVersion: 1, artifactRole: category, apkFile: target, apkSha256: apk.sha256, apkSize: apk.size,
      appVersion: apk.appVersion, versionCode: apk.versionCode, apkDebuggable: apk.debuggable, applicationId: apk.applicationId,
      ...signed, buildId: embedded.value?.buildId ?? null, buildTime: embedded.value?.buildTime ?? null,
      sourceSha256: embedded.value?.sourceSha256 ?? null, gitCommit: embedded.value?.gitCommit ?? null,
      deviceAcceptance: category === 'stable-reference' ? 'DEVICE ACCEPTANCE PASS (original exact-artifact evidence only)' : 'NOT CLAIMED',
      stableAuthorityDirectory: category === 'stable-reference' ? promoted.directory : null,
      publicDistributionReady: false, offlineRecovery: 'PENDING / NOT VERIFIED' };
    if (existsSync(manifestFile)) {
      // Frozen delivery evidence retains original locations after a sandbox/archive
      // copy. Validate identity, but never rewrite its historical absolute paths.
      const original = JSON.parse(readFileSync(manifestFile, 'utf8'));
      for (const key of Object.keys(record).filter(k => !['apkFile', 'stableAuthorityDirectory'].includes(k))) {
        if (JSON.stringify(original[key]) !== JSON.stringify(record[key])) throw Error('Existing delivery identity changed: ' + manifestFile);
      }
    } else immutableBytes(manifestFile, Buffer.from(JSON.stringify(record, null, 2) + '\n'));
    if (embedded.bytes) immutableBytes(join(directory, 'BUILD_PROVENANCE.json'), embedded.bytes);
    if (category === 'stable-reference') {
      immutableBytes(join(directory, 'ORIGINAL_RELEASE_MANIFEST.json'), readFileSync(join(promoted.directory, 'RELEASE_MANIFEST.json')));
      immutableBytes(join(directory, 'ORIGINAL_ARCHIVE_INDEX.json'), readFileSync(join(promoted.directory, 'ARCHIVE_INDEX.json')));
    }
    const stableStatus = apk.debuggable ? 'NOT STABLE' : apk.sha256 === stableSha ? 'CURRENT LOCAL STABLE'
      : promoted ? 'HISTORICAL STABLE / NOT CURRENT' : apk.sha256 === stable.authority.supersededReleaseCandidate?.apkSha256
        ? 'SUPERSEDED RELEASE CANDIDATE / NOT PROMOTED' : 'RELEASE HISTORY / NOT PROMOTED';
    records.push({ ...record, stableStatus, deliveryRecord: manifestFile, originalPaths: sources.map((s) => s.path).filter((p) => !p.startsWith(destination + '/')).filter((p) => !p.startsWith(destination + '\\')) });
  }
  records.sort((a, b) => (b.buildTime ?? '').localeCompare(a.buildTime ?? '') || a.apkSha256.localeCompare(b.apkSha256));
  const current = records.find((r) => r.apkDebuggable && r.originalPaths.includes(mutableDebug));
  if (!current) throw Error('Current Debug build missing from catalog');
  const catalog = { generatedAt: new Date().toISOString(), importedOnly: mode === '--collect', rebuiltByCollector: false,
    uniqueArtifactCount: records.length, inputPathCount: files.length, newlyCopiedBytes, deletionPerformed: false,
    stableAuthorityDirectory: stableDirectory, stableAuthoritySha256: stableSha, currentLocalStable: stable.authority,
    historicalStable: [...stable.archives.values()].filter(a => a.apk.sha256 !== stableSha).map(a => ({ archivePath: a.directory, apkSha256: a.apk.sha256, appVersion: a.apk.appVersion, versionCode: a.apk.versionCode, status: 'HISTORICAL STABLE / NOT CURRENT' })),
    latestAvailableDebugSha256: current.apkSha256, artifacts: records };
  // Only indexes are replaceable; versioned APK/evidence files are immutable.
  writeFileSync(join(destination, 'CATALOG.json'), JSON.stringify(catalog, null, 2) + '\n');
  writeFileSync(join(destination, 'LATEST_DEBUG.json'), JSON.stringify(current, null, 2) + '\n');
  writeFileSync(join(destination, 'LATEST_STABLE.json'), stable.bytes);
  const link = (p) => relative(destination, p).replaceAll('\\', '/');
  writeFileSync(join(destination, 'INDEX.md'), `# APK统一交付入口\n\nCurrent Local Stable：${stable.authority.appVersion} / vc${stable.authority.versionCode} · [APK](${link(stable.current.apk.path)}) · [原归档](${link(stableDirectory)})\n\nSHA256：${stableSha}\n\nAuthority：docs/LOCAL_STABLE_AUTHORITY.json；镜像 LATEST_STABLE.json。offline recovery PENDING / NOT VERIFIED；不是public/immutable distribution readiness。\n\n最新已生成Debug验收包（不等于当前工作区已重建）：[APK](${link(current.apkFile)}) · [校验记录](${link(current.deliveryRecord)})\n\nSHA256：${current.apkSha256}\n\nstable-reference仅镜像已验证归档，不是新Stable发布；历史Stable不等于Current Stable。\n\n历史包和不同签名请勿当成最新验收包安装。无删除；同hash在此入口只保留一份。\n\n|版本|类型/状态|Build ID|SHA256|文件|\n|---|---|---|---|---|\n${records.map((r) => `|${r.appVersion}/vc${r.versionCode}|${r.artifactRole} / ${r.stableStatus}|${r.buildId ?? 'unknown (historical)'}|${r.apkSha256}|[APK](${link(r.apkFile)})|`).join('\n')}\n`);
  return { destination, uniqueArtifactCount: records.length, inputPathCount: files.length, newlyCopiedBytes, latestDebug: current.apkFile, latestDebugSha256: current.apkSha256, stableAuthoritySha256: stableSha, deletionPerformed: false };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (process.argv.length !== 3) throw Error('Exactly one explicit --collect or --debug argument required');
  console.log(JSON.stringify(collectApks(process.cwd(), process.argv[2]), null, 2));
}

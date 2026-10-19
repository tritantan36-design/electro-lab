import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { inspectApk, findAapt, sha256, sourceDigest, readGit, readVersions } from './release-metadata.mjs';
import { runSigner, inspectReleaseSignature } from './release-rotation.mjs';
import { loadVerifiedStableArchives, verifyRetiredStableReceipt } from './stable-artifact.mjs';
import { publishDelivery, validateDeliveryReceipt } from './delivery-publication.mjs';

export function categoryFor(apk, verifiedStableHashes = new Set()) {
  return !apk.debuggable && verifiedStableHashes.has(apk.sha256) ? 'stable-reference' : apk.debuggable ? 'debug' : 'release-history';
}

export function loadCanonicalStableAuthority(root, aapt = findAapt(root)) {
  return loadVerifiedStableArchives(root, aapt, inspectReleaseSignature);
}

export function assertDebugSource(apk, embedded, current) {
  if (!apk.debuggable || apk.applicationId !== 'cn.minc.electrocatalysislab') throw Error('Expected application Debug APK');
  if (!embedded || embedded.platform !== 'mobile' || embedded.sourceDigestFormat !== 'electrocatalysis-source-v2-lf' || embedded.sourceSha256 !== current.sourceSha256 || embedded.gitCommit !== current.git.gitCommit || embedded.gitDirty !== current.git.gitDirty || embedded.gitAvailable !== current.git.gitAvailable || embedded.appVersion !== current.versions.appVersion || embedded.versionCode !== current.versions.versionCode || apk.appVersion !== embedded.appVersion || apk.versionCode !== embedded.versionCode) throw Error('Debug APK/current source identity mismatch; rebuild first');
}

export function deliveryLocation(apk, embedded) {
  if (!/^\d+\.\d+\.\d+$/.test(apk.appVersion ?? '') || !Number.isSafeInteger(apk.versionCode) || apk.versionCode <= 0) throw Error('Unsafe APK version identity');
  const hash = apk.sha256.slice(0, 12);
  const identity = embedded?.buildId ?? `${apk.appVersion}-vc${apk.versionCode}-legacy-no-provenance`;
  if (!/^[a-zA-Z0-9._-]+$/.test(identity)) throw Error('Unsafe embedded build identity');
  return { directory: `${identity}--${hash}`, filename: `ElectrocatalysisLab-${apk.appVersion}-vc${apk.versionCode}-${apk.debuggable ? 'debug' : 'release'}-${hash}.apk` };
}

function scan(dir, files, ending = '.apk') {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isSymbolicLink()) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) scan(path, files, ending);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith(ending.toLowerCase())) files.push(path);
  }
}

export function embeddedSnapshot(path) {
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
  const records = [];
  const planned = new Map();
  const immutableBytes = (path, bytes) => {
    if (existsSync(path) && !readFileSync(path).equals(bytes)) throw Error('Refuse to overwrite existing artifact evidence: ' + path);
    if (planned.has(path) && !planned.get(path).equals(bytes)) throw Error('Conflicting artifact plan: ' + path);
    planned.set(path, bytes);
  };
  let newlyCopiedBytes = 0;
  for (const sources of groups.values()) {
    const apk = sources[0], embedded = embeddedSnapshot(apk.path), signed = signature(root, apk.path);
    const promoted = stable.archives.get(apk.sha256);
    const category = categoryFor(apk, stable.archives), location = deliveryLocation(apk, embedded.value);
    const directory = join(destination, category, location.directory);
    // Promoted originals are the retained canonical APKs; never recreate a
    // permanent Stable binary mirror after retention cleanup.
    const target = promoted ? promoted.apk.path : join(directory, location.filename);
    const apkBytes = readFileSync(apk.path);
    if (sha256(apkBytes) !== apk.sha256) throw Error('APK changed during collection');
    if (existsSync(target)) {
      if (sha256(readFileSync(target)) !== apk.sha256) throw Error('Existing delivery bytes changed: ' + target);
    } else {
      newlyCopiedBytes += apk.size;
    }
    immutableBytes(target, apkBytes);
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
      validateDeliveryReceipt(original, record, manifestFile);
      immutableBytes(manifestFile, readFileSync(manifestFile));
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
  const receiptFiles = [];
  scan(destination, receiptFiles, 'DELIVERY_RECORD.json');
  const unavailableHistoricalRecords = receiptFiles.flatMap(file => {
    const bytes = readFileSync(file), receipt = JSON.parse(bytes.toString('utf8'));
    if (groups.has(receipt.apkSha256)) return [];
    if (receipt.recordVersion !== 1 || !/^[a-f0-9]{64}$/.test(receipt.apkSha256 ?? '')
        || receipt.applicationId !== 'cn.minc.electrocatalysislab') throw Error('Unsupported unavailable historical receipt: ' + file);
    const retired = ['NOT CLAIMED', 'PENDING / NOT VERIFIED'].includes(receipt.deviceAcceptance) ? {}
      : verifyRetiredStableReceipt(root, stable.authority, file, bytes, receipt);
    return [{ apkSha256: receipt.apkSha256, appVersion: receipt.appVersion, versionCode: receipt.versionCode,
      deliveryRecord: file, receiptSha256: sha256(bytes), artifactAvailable: false, status: 'BINARY ABSENT / NOT REVERIFIED', ...retired }];
  });
  const current = records.find((r) => r.apkDebuggable && r.originalPaths.includes(mutableDebug));
  if (!current && mode === '--debug') throw Error('Current Debug build missing from catalog');
  const catalog = { generatedAt: new Date().toISOString(), importedOnly: mode === '--collect', rebuiltByCollector: false,
    uniqueArtifactCount: records.length, inputPathCount: files.length, newlyCopiedBytes, deletionPerformed: false,
    stableAuthorityDirectory: stableDirectory, stableAuthoritySha256: stableSha, currentLocalStable: stable.authority,
    historicalStable: [...stable.archives.values()].filter(a => a.apk.sha256 !== stableSha).map(a => ({ archivePath: a.directory, apkSha256: a.apk.sha256, appVersion: a.apk.appVersion, versionCode: a.apk.versionCode, status: 'HISTORICAL STABLE / NOT CURRENT' })),
    latestAvailableDebugSha256: current?.apkSha256 ?? null, artifacts: records, unavailableHistoricalRecords };
  const indexes = new Map([
    ['CATALOG.json', Buffer.from(JSON.stringify(catalog, null, 2) + '\n')],
    ['LATEST_DEBUG.json', Buffer.from(JSON.stringify(current ?? { available: false, reason: 'Current Gradle Debug APK absent; historical Debug is not current' }, null, 2) + '\n')],
    ['LATEST_STABLE.json', stable.bytes],
  ]);
  const link = (p) => relative(destination, p).replaceAll('\\', '/');
  const debugText = current ? `最新已生成Debug验收包（不等于当前工作区已重建）：[APK](${link(current.apkFile)}) · [校验记录](${link(current.deliveryRecord)})\n\nSHA256：${current.apkSha256}` : '当前 Gradle Debug APK 不存在；不以历史 Debug 冒充当前包。';
  indexes.set('INDEX.md', Buffer.from(`# APK统一交付入口\n\nCurrent Local Stable：${stable.authority.appVersion} / vc${stable.authority.versionCode} · [APK](${link(stable.current.apk.path)}) · [原归档](${link(stableDirectory)})\n\nSHA256：${stableSha}\n\nAuthority：docs/LOCAL_STABLE_AUTHORITY.json；镜像 LATEST_STABLE.json。offline recovery PENDING / NOT VERIFIED；不是public/immutable distribution readiness。\n\n${debugText}\n\nstable-reference引用已验证原归档，不复制Stable APK，不是新Stable发布；历史Stable不等于Current Stable。\n\n程序读取一致快照：CURRENT_DELIVERY.json → .index-generations；根目录文件为兼容镜像。\n\n历史包和不同签名请勿当成最新验收包安装。无删除；同hash在此入口只保留一份。\n\n|版本|类型/状态|Build ID|SHA256|文件|\n|---|---|---|---|---|\n${records.map((r) => `|${r.appVersion}/vc${r.versionCode}|${r.artifactRole} / ${r.stableStatus}|${r.buildId ?? 'unknown (historical)'}|${r.apkSha256}|[APK](${link(r.apkFile)})|`).join('\n')}\n`));
  const publication = publishDelivery(root, [...planned].map(([path, bytes]) => ({ path, bytes })), indexes, () => {
    if (!readFileSync(join(root, 'docs/LOCAL_STABLE_AUTHORITY.json')).equals(stable.bytes)) throw Error('Stable authority changed during delivery planning/publication');
  });
  return { destination, ...publication, uniqueArtifactCount: records.length, inputPathCount: files.length, newlyCopiedBytes, latestDebug: current?.apkFile ?? null, latestDebugSha256: current?.apkSha256 ?? null, stableAuthoritySha256: stableSha, deletionPerformed: false };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (process.argv.length !== 3) throw Error('Exactly one explicit --collect or --debug argument required');
  console.log(JSON.stringify(collectApks(process.cwd(), process.argv[2]), null, 2));
}

import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync, copyFileSync, constants } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { inspectApk, findAapt, sha256, sourceDigest, readGit, readVersions } from './release-metadata.mjs';
import { runSigner, inspectReleaseSignature } from './release-rotation.mjs';

export const STABLE_SHA = '18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc';
const stableRelative = 'outputs/releases/1.0.59-vc60-2026-10-03-local-stable-18a53e3a';

export function categoryFor(apk) {
  return apk.sha256 === STABLE_SHA && !apk.debuggable ? 'stable-reference' : apk.debuggable ? 'debug' : 'release-history';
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
  const stableDirectory = join(root, stableRelative);
  const stableApk = join(stableDirectory, 'ElectrocatalysisLab-1.0.59-vc60-release.apk');
  const archive = JSON.parse(readFileSync(join(stableDirectory, 'ARCHIVE_INDEX.json'), 'utf8'));
  if (sha256(readFileSync(stableApk)) !== STABLE_SHA || archive.stableAuthoritySha256 !== STABLE_SHA || archive.deviceAcceptance?.status !== 'DEVICE ACCEPTANCE PASS' || archive.deviceAcceptance?.artifactSha256 !== STABLE_SHA) throw Error('Frozen Stable authority/acceptance mismatch');
  if (sha256(readFileSync(join(stableDirectory, 'RELEASE_MANIFEST.json'))) !== archive.manifestSha256) throw Error('Original Stable manifest changed');
  inspectReleaseSignature(root, stableApk);
  const aapt = findAapt(root);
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
    const category = categoryFor(apk), location = deliveryLocation(apk, embedded.value);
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
      stableAuthorityDirectory: category === 'stable-reference' ? stableDirectory : null,
      publicDistributionReady: false, offlineRecovery: 'PENDING / NOT VERIFIED' };
    immutableBytes(manifestFile, Buffer.from(JSON.stringify(record, null, 2) + '\n'));
    if (embedded.bytes) immutableBytes(join(directory, 'BUILD_PROVENANCE.json'), embedded.bytes);
    if (category === 'stable-reference') {
      immutableBytes(join(directory, 'ORIGINAL_RELEASE_MANIFEST.json'), readFileSync(join(stableDirectory, 'RELEASE_MANIFEST.json')));
      immutableBytes(join(directory, 'ORIGINAL_ARCHIVE_INDEX.json'), readFileSync(join(stableDirectory, 'ARCHIVE_INDEX.json')));
    }
    records.push({ ...record, deliveryRecord: manifestFile, originalPaths: sources.map((s) => s.path).filter((p) => !p.startsWith(destination + '/')).filter((p) => !p.startsWith(destination + '\\')) });
  }
  records.sort((a, b) => (b.buildTime ?? '').localeCompare(a.buildTime ?? '') || a.apkSha256.localeCompare(b.apkSha256));
  const current = records.find((r) => r.apkDebuggable && r.originalPaths.includes(mutableDebug));
  if (!current) throw Error('Current Debug build missing from catalog');
  const catalog = { generatedAt: new Date().toISOString(), importedOnly: mode === '--collect', rebuiltByCollector: false,
    uniqueArtifactCount: records.length, inputPathCount: files.length, newlyCopiedBytes, deletionPerformed: false,
    stableAuthorityDirectory: stableDirectory, stableAuthoritySha256: STABLE_SHA, latestAvailableDebugSha256: current.apkSha256, artifacts: records };
  // Only indexes are replaceable; versioned APK/evidence files are immutable.
  writeFileSync(join(destination, 'CATALOG.json'), JSON.stringify(catalog, null, 2) + '\n');
  writeFileSync(join(destination, 'LATEST_DEBUG.json'), JSON.stringify(current, null, 2) + '\n');
  const link = (p) => relative(destination, p).replaceAll('\\', '/');
  writeFileSync(join(destination, 'INDEX.md'), `# APK统一交付入口\n\n最新已生成Debug验收包（不等于当前工作区已重建）：[APK](${link(current.apkFile)}) · [校验记录](${link(current.deliveryRecord)})\n\nSHA256：${current.apkSha256}\n\n原Stable authority：[原归档](${link(stableDirectory)})，SHA256 ${STABLE_SHA}。stable-reference仅镜像引用，不是新Stable发布。\n\n历史包和不同签名请勿当成最新验收包安装。无删除；同hash在此入口只保留一份。\n\n|版本|类型|Build ID|SHA256|文件|\n|---|---|---|---|---|\n${records.map((r) => `|${r.appVersion}/vc${r.versionCode}|${r.artifactRole}|${r.buildId ?? 'unknown (historical)'}|${r.apkSha256}|[APK](${link(r.apkFile)})|`).join('\n')}\n`);
  return { destination, uniqueArtifactCount: records.length, inputPathCount: files.length, newlyCopiedBytes, latestDebug: current.apkFile, latestDebugSha256: current.apkSha256, stableAuthoritySha256: STABLE_SHA, deletionPerformed: false };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (process.argv.length !== 3) throw Error('Exactly one explicit --collect or --debug argument required');
  console.log(JSON.stringify(collectApks(process.cwd(), process.argv[2]), null, 2));
}

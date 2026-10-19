import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync, existsSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { signingPolicy, validateLegacySignatureMetadata } from './release-signing-policy.mjs';
import { validateSecurityManifest } from './security-exception-policy.mjs';

export const VERSION_SOURCE = 'src/config/appMeta.ts';
export const QUALITY_GATES = ['test', 'lint', 'typecheck', 'build', 'build:mobile', 'android:debug'];
export const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
export const SOURCE_DIGEST_FORMAT = 'electrocatalysis-source-v2-lf';

// Normalize only valid UTF-8 text. Preserve NUL-containing/invalid UTF-8 binary
// inputs exactly; never trim whitespace or hash HEAD instead of working bytes.
function canonicalSourceBytes(bytes) {
  if (bytes.includes(0)) return bytes;
  const text = bytes.toString('utf8');
  if (!Buffer.from(text, 'utf8').equals(bytes)) return bytes;
  return Buffer.from(text.replace(/\r\n/g, '\n'), 'utf8');
}

export function readVersions(root = process.cwd()) {
  const text = readFileSync(join(root, VERSION_SOURCE), 'utf8');
  const appVersion = text.match(/APP_VERSION\s*=\s*"(\d+\.\d+\.\d+)"/)?.[1];
  const versionCode = Number(text.match(/APP_VERSION_CODE\s*=\s*(\d+)/)?.[1]);
  const formulaVersion = text.match(/FORMULA_VERSION\s*=\s*"([^"]+)"/)?.[1];
  if (!appVersion || !Number.isSafeInteger(versionCode) || versionCode <= 0 || versionCode > 2100000000 || !formulaVersion) throw new Error('Invalid canonical appMeta version');
  return { appVersion, versionCode, formulaVersion };
}

export function readGit(root = process.cwd(), run = execFileSync) {
  try {
    const gitCommit = run('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
    const status = run('git', ['status', '--porcelain=v1', '-uall'], { cwd: root, encoding: 'utf8' }).trim();
    if (!/^[a-f0-9]{40,64}$/.test(gitCommit)) throw new Error('Invalid commit');
    return { gitCommit, gitDirty: Boolean(status), gitAvailable: true };
  } catch { return { gitCommit: 'unknown', gitDirty: true, gitAvailable: false }; }
}

/** Documentation and generated artifacts do not change the executable source digest.
 * Git dirty still covers documentation. Includes tracked and nonignored untracked source.
 * v2 canonicalizes UTF-8 CRLF to LF without ignoring real edits or binary changes.
 */
export function sourceDigest(root = process.cwd()) {
  const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).split('\0');
  const source = [...new Set(files)].filter((p) => p && !p.startsWith('docs/') && !p.startsWith('outputs/') && !p.endsWith('.apk')).sort();
  const hash = createHash('sha256');
  hash.update(SOURCE_DIGEST_FORMAT).update('\0');
  for (const path of source) {
    const full = resolve(root, path);
    hash.update(path).update('\0');
    if (existsSync(full) && statSync(full).isFile()) hash.update(canonicalSourceBytes(readFileSync(full)));
    else hash.update('<deleted>');
    hash.update('\0');
  }
  return hash.digest('hex');
}

export function makeBuildIdentity(versions, git, sourceSha256, buildTime, platform) {
  if (!/^[a-f0-9]{64}$/.test(sourceSha256) || !Number.isFinite(Date.parse(buildTime)) || !['web', 'mobile'].includes(platform)) throw new Error('Invalid build identity input');
  const state = git.gitAvailable ? (git.gitDirty ? 'dirty' : 'clean') : 'unknown-dirty';
  const buildId = `${versions.appVersion}-vc${versions.versionCode}-${git.gitCommit.slice(0, 12)}-${state}-${sourceSha256.slice(0, 16)}-${platform}-${buildTime.replace(/[^0-9]/g, '')}`;
  return { ...versions, ...git, sourceSha256, sourceDigestFormat: SOURCE_DIGEST_FORMAT, buildTime, platform, buildId };
}

// Historical manifests may omit the format; newly certified Release snapshots
// must identify the actual digest algorithm inside the APK, not only a sidecar.
export function validateSourceDigestFormat(value, required = false) {
  if (!required && value?.sourceDigestFormat === undefined) return [];
  return value?.sourceDigestFormat === SOURCE_DIGEST_FORMAT ? [] : ['Missing/unsupported sourceDigestFormat'];
}

export function currentBuildIdentity(root, platform) {
  const git = readGit(root);
  // Git failure is conservative: debug may build, Stable is never allowed.
  const digest = git.gitAvailable ? sourceDigest(root) : sha256(readFileSync(join(root, VERSION_SOURCE)));
  return makeBuildIdentity(readVersions(root), git, digest, new Date().toISOString(), platform);
}

export function checkVersions(versions, android, pkg, lock) {
  const errors = [];
  const canonicalGradle = android.includes('appMetaVersionCode') && android.includes('appMetaVersionName') && android.includes('../../src/config/appMeta.ts') && /versionCode\s+appMetaVersionCode/.test(android) && /versionName\s+appMetaVersionName/.test(android);
  const name = android.match(/versionName\s+"([^"]+)"/)?.[1];
  const code = Number(android.match(/versionCode\s+(\d+)/)?.[1]);
  if (!canonicalGradle && name !== versions.appVersion) errors.push('Android version mismatch');
  if (!canonicalGradle && code !== versions.versionCode) errors.push('Android versionCode mismatch');
  if (pkg.electrocatalysisRelease?.versionSource !== VERSION_SOURCE || pkg.electrocatalysisRelease?.packageVersionRole !== 'private-tooling' || pkg.private !== true) errors.push('Package release metadata mismatch');
  // package.version is the existing private scaffolding version, not the app SemVer.
  if (lock.version !== pkg.version || lock.packages?.['']?.version !== pkg.version) errors.push('Package/lock tooling version mismatch');
  return errors;
}

/** @param {{versions: {appVersion: string, versionCode: number}, git: {gitAvailable: boolean, gitDirty: boolean}, previous?: {appVersion: string, versionCode: number}}} input */
export function checkStable({ versions, git, previous }) {
  const errors = [];
  if (!git.gitAvailable || git.gitDirty) errors.push('Stable blocked: clean known Git commit required');
  if (previous) {
    const numeric = (v) => v.split('.').map(Number);
    const now = numeric(versions.appVersion), old = numeric(previous.appVersion);
    const greater = now[0] > old[0] || (now[0] === old[0] && (now[1] > old[1] || (now[1] === old[1] && now[2] > old[2])));
    if (!greater || versions.versionCode <= previous.versionCode) errors.push('Stable blocked: version and versionCode must both increase');
  }
  return errors;
}

export function readSchemas(root) {
  const read = (path) => readFileSync(join(root, path), 'utf8');
  const constant = (text, name) => {
    const value = text.match(new RegExp(`${name}\\s*=\\s*(?:"([^"]+)"|(\\d+))`));
    if (!value) throw new Error(`Missing schema/version ${name}`);
    return value[1] ?? Number(value[2]);
  };
  const db = [...read('src/database/db.ts').matchAll(/this\.version\((\d+)\)/g)].map((x) => Number(x[1]));
  if (!db.length) throw new Error('Missing database version');
  const backup = read('src/features/backup/backup.ts'), provenance = read('src/versioning/provenance.ts');
  if (constant(backup, 'DATABASE_VERSION') !== Math.max(...db)) throw new Error('Dexie/backup database version mismatch');
  return { databaseVersion: Math.max(...db), backupSchemaVersion: constant(backup, 'BACKUP_SCHEMA_VERSION'), backupVersion: constant(backup, 'BACKUP_VERSION'), recordSchemaVersion: constant(provenance, 'EXPERIMENT_RECORD_SCHEMA_VERSION'), calculationVersion: { ammonia: constant(provenance, 'AMMONIA_CALCULATION_VERSION'), oxime: constant(provenance, 'OXIME_CALCULATION_VERSION') } };
}

export function makeManifest(identity, apk, schemas, buildType = 'debug') {
  if (apk.appVersion !== identity.appVersion || apk.versionCode !== identity.versionCode) throw new Error('APK/embedded identity version mismatch');
  return { manifestVersion: 1, ...identity, ...schemas, buildType, apkFile: apk.path, apkSize: apk.size, apkSha256: apk.sha256, applicationId: apk.applicationId, apkDebuggable: apk.debuggable };
}

export function validateManifest(m, root = process.cwd(), securityValidator = validateSecurityManifest) {
  const errors = [];
  if (!m || typeof m !== 'object') return ['Missing manifest'];
  errors.push(...validateSourceDigestFormat(m));
  for (const field of ['appVersion', 'buildId', 'gitCommit', 'buildTime', 'apkFile', 'applicationId', 'formulaVersion']) if (typeof m[field] !== 'string' || !m[field]) errors.push(`Missing ${field}`);
  for (const field of ['versionCode', 'databaseVersion', 'backupSchemaVersion', 'backupVersion', 'recordSchemaVersion', 'apkSize']) if (!Number.isSafeInteger(m[field]) || m[field] <= 0) errors.push(`Invalid ${field}`);
  for (const field of ['apkSha256', 'sourceSha256']) if (!/^[a-f0-9]{64}$/.test(m[field] ?? '')) errors.push(`Invalid ${field}`);
  if (typeof m.gitDirty !== 'boolean' || typeof m.gitAvailable !== 'boolean') errors.push('Missing Git state');
  if (!['debug', 'release'].includes(m.buildType)) errors.push('Invalid buildType');
  if (m.platform !== 'mobile') errors.push('APK requires mobile identity');
  if (!m.calculationVersion?.ammonia || !m.calculationVersion?.oxime) errors.push('Missing calculationVersion');
  if (m.appVersion && !/^\d+\.\d+\.\d+$/.test(m.appVersion)) errors.push('Invalid SemVer');
  if (!Number.isFinite(Date.parse(m.buildTime))) errors.push('Invalid buildTime');
  if (m.gitAvailable && !/^[a-f0-9]{40,64}$/.test(m.gitCommit)) errors.push('Invalid Git commit');
  if (!m.gitAvailable && (!m.gitDirty || m.gitCommit !== 'unknown')) errors.push('Unsafe unknown Git state');
  try {
    if (m.buildId !== makeBuildIdentity(m, m, m.sourceSha256 ?? '', m.buildTime ?? '', m.platform).buildId) errors.push('Build ID mismatch');
  } catch { errors.push('Invalid build identity'); }
  if (m.buildType === 'release' && (m.gitDirty || !m.gitAvailable)) errors.push('Dirty/unknown release forbidden');
  if (m.buildType === 'release' && m.apkDebuggable !== false) errors.push('Debuggable/unknown APK cannot be Stable');
  if (m.buildType === 'release') {
    errors.push(...validateLegacySignatureMetadata(m, signingPolicy()));
    if (m.firstStable === true && m.ownerApproved !== true) errors.push('Explicit first Stable owner approval required');
    if (typeof m.firstStable !== 'boolean' || m.firstStable && (m.previousStable !== null || !/^[a-f0-9]{64}$/.test(m.firstStableDecisionSha256 ?? '')) || m.firstStable === false && !m.previousStable) errors.push('Explicit Stable release lineage required');
    errors.push(...securityValidator(m, root));
  }
  return errors;
}

export function findAapt(root = process.cwd()) {
  const local = readFileSync(join(root, 'android/local.properties'), 'utf8');
  const sdk = local.match(/^sdk.dir=(.+)$/m)?.[1].trim().replace(/\\:/g, ':').replace(/\\\\/g, '\\');
  if (!sdk) throw new Error('Android SDK path unavailable');
  const tools = join(sdk, 'build-tools');
  const versions = readdirSync(tools).filter((v) => /^\d+\.\d+\.\d+$/.test(v)).sort((a,b) => a.localeCompare(b, undefined, {numeric:true}));
  const aapt = versions.reverse().map((v) => join(tools, v, process.platform === 'win32' ? 'aapt.exe' : 'aapt')).find((p) => existsSync(p));
  if (!aapt) throw new Error('aapt unavailable');
  return aapt;
}

export function inspectApk(path, aapt, run = execFileSync) {
  const text = run(aapt, ['dump', 'badging', path], { encoding: 'utf8' });
  const p = text.match(/package: name='([^']+)' versionCode='(\d+)' versionName='([^']+)'/);
  if (!p) throw new Error(`Cannot inspect APK: ${path}`);
  return { path: resolve(path), applicationId: p[1], versionCode: Number(p[2]), appVersion: p[3], debuggable: text.includes('application-debuggable'), size: statSync(path).size, sha256: sha256(readFileSync(path)) };
}

import { readFileSync, lstatSync, realpathSync } from 'node:fs';
import { resolve, join, dirname, basename, relative, sep, isAbsolute } from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { sha256, readGit, sourceDigest, validateManifest, inspectApk, findAapt, checkStable } from './release-metadata.mjs';
import { historicalSecurityContext, validateHistoricalSecurityManifest } from './historical-security.mjs';
import { inspectReleaseSignature, validateReleaseLineage } from './release-rotation.mjs';

// Read-only containment, including every ancestor. Unlike workspace creation,
// missing material is an error and nothing is mkdir'd or borrowed elsewhere.
export function containedFile(root, path, directory = false) {
  root = resolve(root); path = resolve(root, path);
  if (realpathSync(root) !== root || lstatSync(root).isSymbolicLink()) throw Error('Linked project/material root forbidden');
  const part = relative(root, path);
  if (!part || part === '..' || part.startsWith('..' + sep) || isAbsolute(part)) throw Error('Material path outside project boundary');
  let cursor = root;
  for (const name of part.split(sep)) {
    cursor = join(cursor, name);
    const stat = lstatSync(cursor);
    if (stat.isSymbolicLink()) throw Error('Linked/reparse material path forbidden');
  }
  // Canonical resolution walks all ancestors itself. Repeating that walk for
  // every prefix adds quadratic path work; retain each lstat/link check above
  // and resolve the full endpoint once. Never cache across verification calls.
  if (realpathSync(path) !== path) throw Error('Linked/reparse material path forbidden');
  const stat = lstatSync(path);
  if (directory ? !stat.isDirectory() : !stat.isFile()) throw Error('Material file/directory type mismatch');
  return path;
}

export function verifyFrozenArtifact(root, material, dependencies = {}) {
  const errors = [], commands = [];
  let stage = 'input', original, historicalSecurity;
  const verifier = { ...readGit(root), sourceSha256: sourceDigest(root) };
  const execute = dependencies.execute ?? ((tool, args) => spawnSync(tool, args, { cwd: root, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024, timeout: 120000 }));
  const run = (tool, args) => {
    const result = execute(tool, args);
    commands.push({ tool, args, exitCode: result.status, stdout: String(result.stdout ?? ''), stderr: String(result.stderr ?? ''), error: result.error?.message ?? null });
    if (result.status !== 0 || result.error) throw Error('Native verification failed: ' + tool);
    return String(result.stdout);
  };
  try {
    if (!['apkSha256', 'manifestSha256', 'inventorySha256'].every(key => /^[a-f0-9]{64}$/.test(material[key] ?? ''))) throw Error('Explicit APK/manifest/inventory SHA256 pins required');
    const directory = containedFile(root, material.directory, true);
    const inventoryFile = containedFile(directory, material.inventoryFile ?? 'ARCHIVE_INDEX.json');
    const manifestFile = containedFile(directory, 'RELEASE_MANIFEST.json');
    const manifestBytes = readFileSync(manifestFile), inventoryBytes = readFileSync(inventoryFile);
    if (sha256(manifestBytes) !== material.manifestSha256 || sha256(inventoryBytes) !== material.inventorySha256) throw Error('Frozen manifest/inventory hash mismatch');
    const manifest = JSON.parse(manifestBytes), inventory = JSON.parse(inventoryBytes);
    original = { gitCommit: manifest.gitCommit, sourceSha256: manifest.sourceSha256, buildId: manifest.buildId, sourceDigestFormat: manifest.sourceDigestFormat, manifestSha256: material.manifestSha256 };
    const stable = inventory.ok === true && inventory.localArchiveOnly === true;
    if (!stable && inventory.role !== 'RELEASE CANDIDATE SUPPORT INVENTORY / NOT STABLE AUTHORITY') throw Error('Unsupported frozen inventory');
    if (!stable && (inventory.frozenBuildCommit !== manifest.gitCommit || inventory.sourceSha256 !== manifest.sourceSha256)) throw Error('Frozen RC inventory provenance mismatch');
    if (inventory.manifestSha256 !== material.manifestSha256 || (stable ? inventory.stableAuthoritySha256 : inventory.apkSha256) !== material.apkSha256 || manifest.apkSha256 !== material.apkSha256) throw Error('Frozen inventory identity mismatch');
    const apkFile = containedFile(directory, material.apkFile ?? basename(String(stable ? inventory.archiveApk.path : manifest.apkFile).replaceAll('\\', '/')));
    const items = stable ? [...(inventory.copiedFiles ?? []), ...(inventory.supportingGeneratedFiles ?? [])] : inventory.files;
    if (!Array.isArray(items) || !items.length) throw Error('Frozen inventory empty');
    const seen = new Set();
    for (const item of items) {
      const name = item.filename ?? item.file ?? item.name;
      const file = containedFile(directory, name);
      if (seen.has(file)) throw Error('Duplicate inventory path');
      seen.add(file);
      const bytes = readFileSync(file);
      if (sha256(bytes) !== item.sha256 || item.bytes !== undefined && bytes.length !== item.bytes) throw Error('Frozen inventory file hash/size mismatch: ' + name);
    }
    if (!seen.has(apkFile) || !seen.has(manifestFile)) throw Error('APK/manifest absent from frozen inventory');
    if (sha256(readFileSync(apkFile)) !== material.apkSha256) throw Error('Exact APK SHA256 mismatch');
    stage = 'historical-security';
    const invalid = validateManifest(manifest, root, validateHistoricalSecurityManifest);
    if (invalid.length || manifest.buildType !== 'release') throw Error('Invalid frozen Release manifest: ' + invalid.join('; '));
    historicalSecurity = manifest.securityException?.applied ? historicalSecurityContext(root, manifest) : null;
    stage = 'native-verification';
    const aapt = dependencies.aapt ?? findAapt(root);
    const apk = inspectApk(apkFile, aapt, run);
    if (apk.sha256 !== material.apkSha256 || apk.size !== manifest.apkSize || apk.applicationId !== manifest.applicationId || apk.appVersion !== manifest.appVersion || apk.versionCode !== manifest.versionCode || apk.debuggable !== false) throw Error('Native APK metadata mismatch');
    const embedded = JSON.parse(run('tar', ['-xOf', apkFile, 'assets/public/build-provenance.json']));
    for (const key of ['appVersion', 'versionCode', 'buildId', 'gitCommit', 'gitDirty', 'gitAvailable', 'buildTime', 'sourceSha256', 'sourceDigestFormat', 'platform', 'databaseVersion', 'backupSchemaVersion', 'backupVersion', 'recordSchemaVersion', 'formulaVersion', 'calculationVersion']) {
      if (!isDeepStrictEqual(manifest[key], embedded[key])) throw Error('Frozen embedded provenance mismatch: ' + key);
    }
    const signature = inspectReleaseSignature(root, apkFile, (_root, args) => ({ status: 0, stdout: run('java', ['-jar', join(dirname(aapt), 'lib/apksigner.jar'), ...args]) }));
    for (const key of Object.keys(signature)) if (!isDeepStrictEqual(signature[key], manifest[key])) throw Error('Frozen verified signature mismatch: ' + key);
    stage = 'lineage';
    let previous = null;
    if (!manifest.firstStable) {
      const authorityFile = containedFile(root, material.authorityFile ?? 'docs/LOCAL_STABLE_AUTHORITY.json');
      const authorityBytes = readFileSync(authorityFile);
      if (material.authorityFile && sha256(authorityBytes) !== material.authoritySha256) throw Error('Relocated authority hash pin required/mismatch');
      const authority = JSON.parse(authorityBytes);
      const ref = [authority, authority.historicalStable, ...(authority.retiredStable ?? [])].find(ref => ref?.apkSha256 === manifest.previousStable?.apkSha256);
      if (!ref || !/^[a-f0-9]{64}$/.test(ref.manifestSha256 ?? '') || !/^[a-f0-9]{64}$/.test(ref.archiveIndexSha256 ?? '')) throw Error('Previous Stable trust anchor missing');
      // Explicit relocation changes only the resolver location; original
      // authority bytes and their manifest/index pins are never rewritten.
      const previousDir = containedFile(root, material.previousDirectory ?? ref.archivePath, true);
      const previousBytes = readFileSync(containedFile(previousDir, 'RELEASE_MANIFEST.json'));
      if (sha256(previousBytes) !== ref.manifestSha256 || sha256(readFileSync(containedFile(previousDir, 'ARCHIVE_INDEX.json'))) !== ref.archiveIndexSha256) throw Error('Previous Stable evidence hash mismatch');
      previous = JSON.parse(previousBytes);
      if (previous.apkSha256 !== ref.apkSha256) throw Error('Previous Stable identity mismatch');
      const increase = checkStable({ versions: manifest, previous, git: { gitAvailable: true, gitDirty: false } });
      if (increase.length) throw Error(increase.join('; '));
    }
    const lineage = validateReleaseLineage(manifest, root, manifest.firstStable, previous);
    if (lineage.length) throw Error(lineage.join('; '));
    if (sha256(readFileSync(apkFile)) !== material.apkSha256 || sha256(readFileSync(manifestFile)) !== material.manifestSha256 || sha256(readFileSync(inventoryFile)) !== material.inventorySha256) throw Error('Frozen inputs changed during verification');
    if (!isDeepStrictEqual(readGit(root), { gitCommit: verifier.gitCommit, gitDirty: verifier.gitDirty, gitAvailable: verifier.gitAvailable }) || sourceDigest(root) !== verifier.sourceSha256) throw Error('Verifier source changed during verification');
    stage = 'complete';
  } catch (error) { errors.push({ stage, message: error.message }); }
  return { ok: errors.length === 0, profile: 'frozen-artifact', original, verifier, artifactSha256: material.apkSha256,
    historicalSecurity: historicalSecurity ? { status: 'ORIGINAL BUILD SECURITY METADATA VERIFIED / NOT A CURRENT LIVE AUDIT', sources: historicalSecurity.sources } : null,
    currentInstallationRecommendation: 'NOT ASSESSED / CURRENT REVOCATION AND LIVE AUDIT REVIEW REQUIRED',
    releaseAuthorized: false, stablePromoted: false, commands, errors };
}

export function parseFrozenOptions(args) {
  const mapping = { '--directory': 'directory', '--sha256': 'apkSha256', '--manifest-sha256': 'manifestSha256', '--inventory-sha256': 'inventorySha256', '--inventory-file': 'inventoryFile', '--apk-file': 'apkFile', '--authority-file': 'authorityFile', '--authority-sha256': 'authoritySha256', '--previous-directory': 'previousDirectory' };
  const result = {};
  for (let i = 0; i < args.length; i++) {
    const key = mapping[args[i]], value = args[++i];
    if (!key || Object.hasOwn(result, key) || !value || value.startsWith('--')) throw Error('Unknown/duplicate/missing frozen option');
    result[key] = value;
  }
  if (!result.directory) throw Error('Explicit material directory required');
  return result;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try { const result = verifyFrozenArtifact(process.cwd(), parseFrozenOptions(process.argv.slice(2))); console.log(JSON.stringify(result, null, 2)); process.exitCode = result.ok ? 0 : 1; }
  catch (error) { console.error(String(error)); process.exitCode = 1; }
}

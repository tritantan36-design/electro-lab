import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve, join, basename, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { findAapt, sha256 } from './release-metadata.mjs';
import { inspectReleaseSignature } from './release-rotation.mjs';
import { loadVerifiedStableArchives, resolvePreviousStableArtifact } from './stable-artifact.mjs';
import { projectPath } from './delivery-publication.mjs';

const EVIDENCE_NAMES = new Set(['RELEASE_MANIFEST.json', 'ARCHIVE_INDEX.json', 'LOCAL_STABLE_AUTHORITY.json', 'DELIVERY_RECORD.json', 'CATALOG.json', 'LATEST_DEBUG.json', 'LATEST_STABLE.json']);

function retainedReferences(root) {
  const references = [];
  const visited = new Set();
  function add(file) {
    if (visited.has(file)) return;
    visited.add(file);
    let value;
    try { value = JSON.parse(readFileSync(file, 'utf8')); }
    catch (error) { throw Error('Invalid retained evidence: ' + file, { cause: error }); }
    references.push({ file, value });
    // Follow explicitly inventoried JSON sidecars as well as standard names.
    for (const item of [...(value.copiedFiles ?? []), ...(value.supportingGeneratedFiles ?? [])]) {
      const name = item.filename ?? item.file;
      if (typeof name !== 'string' || !name.endsWith('.json')) continue;
      const target = projectPath(root, resolve(dirname(file), name));
      if (existsSync(target)) add(target);
    }
    for (const name of [value.manifestFile, value.releaseManifestFile]) {
      if (typeof name !== 'string' || !name.endsWith('.json')) continue;
      const target = projectPath(root, resolve(dirname(file), name));
      if (existsSync(target)) add(target);
    }
  }
  function walk(directory) {
    if (!existsSync(directory)) return;
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = projectPath(root, join(directory, entry.name));
      if (entry.isSymbolicLink()) throw Error('Retention review encountered reparse point: ' + path);
      if (entry.isDirectory()) {
        if (!['node_modules', '.git', '.npm-cache', '.gradle', '.index-generations'].includes(entry.name)) walk(path);
      } else if (entry.isFile() && EVIDENCE_NAMES.has(entry.name)) {
        add(path);
      }
    }
  }
  // Verification scratch may contain deliberately corrupt independent repos.
  // They are not this project's authority. Follow scratch sidecars only when
  // explicitly referenced by retained project evidence, never by folder names.
  for (const name of ['docs', 'outputs']) walk(join(root, name));
  return references;
}

function containsPath(value, candidate, root, directory) {
  const key = path => process.platform === 'win32' ? path.toLowerCase() : path;
  if (typeof value === 'string') return /\.apk$/i.test(value) && [root, directory].some(base => key(resolve(base, value)) === key(candidate));
  if (!value || typeof value !== 'object') return false;
  return Object.values(value).some(item => containsPath(item, candidate, root, directory));
}

// Read-only planning, never deletion. A same-hash duplicate is NOT sufficient:
// all retained direct references must resolve to a verified retained original.
export function planApkRetention(root, candidates, aapt = findAapt(root), inspectSignature = inspectReleaseSignature) {
  root = resolve(root);
  const stable = loadVerifiedStableArchives(root, aapt, inspectSignature);
  const protectedFiles = new Set([...stable.archives.values()].map(archive => resolve(archive.apk.path)));
  const evidence = retainedReferences(root);
  return candidates.map(input => {
    const path = projectPath(root, resolve(root, input));
    if (!/\.apk$/i.test(path)) throw Error('Retention candidates must be explicit APK files; evidence cannot be deleted');
    const bytes = readFileSync(path), hash = sha256(bytes);
    const references = evidence.filter(item => containsPath(item.value, path, root, dirname(item.file)));
    let status = 'OWNER REVIEW REQUIRED', reason = 'Not an approved disposable duplicate; pending RC/Debug is not automatically deleted';
    if (protectedFiles.has(path)) { status = 'BLOCKED'; reason = 'Verified promoted Stable original is protected'; }
    else if (references.length) {
      const unresolved = references.filter(item => {
        if (basename(item.file) !== 'RELEASE_MANIFEST.json') return true;
        try { return resolvePreviousStableArtifact(root, item.value, aapt, inspectSignature) === path; }
        catch { return true; }
      });
      if (unresolved.length) { status = 'BLOCKED'; reason = 'Retained evidence has no verified replacement for this referenced APK path'; }
      else { status = 'DUPLICATE PLAN ONLY'; reason = 'Every direct manifest reference resolves to an independently verified retained original'; }
    } else if (stable.archives.has(hash)) {
      status = 'DUPLICATE PLAN ONLY'; reason = 'Verified retained promoted original exists; no direct retained evidence depends on candidate';
    }
    return { path, sha256: hash, bytes: bytes.length, status, reason, references: references.map(item => item.file), deletionPerformed: false };
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (process.argv.length < 3) throw Error('Supply explicit APK candidates; read-only plan, no deletion option');
  console.log(JSON.stringify(planApkRetention(process.cwd(), process.argv.slice(2)), null, 2));
}

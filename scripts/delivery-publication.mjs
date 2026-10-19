import { readFileSync, writeFileSync, existsSync, mkdirSync, mkdtempSync, renameSync, unlinkSync, lstatSync, realpathSync } from 'node:fs';
import { resolve, join, relative, dirname, isAbsolute, sep } from 'node:path';
import { sha256 } from './release-metadata.mjs';
import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const INDEX_NAMES = ['CATALOG.json', 'LATEST_DEBUG.json', 'LATEST_STABLE.json', 'INDEX.md'];
const UNVERIFIED = new Set(['NOT CLAIMED', 'PENDING / NOT VERIFIED']);

export function validateDeliveryReceipt(original, expected, file) {
  for (const key of Object.keys(expected).filter(k => !['apkFile', 'stableAuthorityDirectory'].includes(k))) {
    if (key === 'deviceAcceptance' && expected.artifactRole !== 'stable-reference'
        && UNVERIFIED.has(original[key]) && UNVERIFIED.has(expected[key])) continue;
    if (JSON.stringify(original[key]) !== JSON.stringify(expected[key])) {
      throw Error(`Existing delivery identity changed: ${file}; field=${key}; stored=${JSON.stringify(original[key])}; expected=${JSON.stringify(expected[key])}`);
    }
  }
}

// No writes through symlinks/junctions, including not-yet-created descendants.
export function projectPath(root, path) {
  root = realpathSync(root); path = resolve(path);
  const part = relative(root, path);
  if (!part || part === '..' || part.startsWith('..' + sep) || isAbsolute(part)) throw Error('Delivery path outside project');
  let cursor = root;
  for (const name of part.split(sep)) {
    cursor = join(cursor, name);
    if (existsSync(cursor) && lstatSync(cursor).isSymbolicLink()) throw Error('Delivery reparse/symlink path rejected');
  }
  return path;
}

function replaceFile(file, bytes) {
  const temporary = file + '.delivery-' + randomUUID() + '.tmp';
  writeFileSync(temporary, bytes, { flag: 'wx' });
  try { renameSync(temporary, file); }
  finally { if (existsSync(temporary)) unlinkSync(temporary); }
}

function generationAt(root, pointer) {
  if (pointer?.publicationVersion !== 1 || !/^g-[a-zA-Z0-9]+$/.test(pointer.generation ?? '')) throw Error('Invalid delivery generation pointer');
  const base = projectPath(root, join(root, 'outputs/apk/.index-generations', pointer.generation));
  const files = new Map();
  for (const name of INDEX_NAMES) {
    const bytes = readFileSync(projectPath(root, join(base, name)));
    if (sha256(bytes) !== pointer.files?.[name]) throw Error('Delivery generation hash mismatch: ' + name);
    files.set(name, bytes);
  }
  return files;
}

// Readers needing a coherent multi-file snapshot read this pointer ONCE, then
// immutable generation files. Root files are compatibility mirrors, not a
// multi-file atomic filesystem operation.
export function readDeliveryGeneration(root) {
  const pointer = JSON.parse(readFileSync(join(root, 'outputs/apk/CURRENT_DELIVERY.json'), 'utf8'));
  const files = generationAt(root, pointer);
  const authority = join(root, 'docs/LOCAL_STABLE_AUTHORITY.json');
  if (existsSync(authority) && !readFileSync(authority).equals(files.get('LATEST_STABLE.json'))) throw Error('Delivery generation contradicts canonical Stable authority; recovery required');
  return { pointer, files };
}

export function recoverDeliveryPublication(root) {
  const destination = projectPath(root, join(root, 'outputs/apk'));
  const lock = projectPath(root, join(destination, '.delivery.lock'));
  if (!existsSync(lock)) return { recovered: false };
  const owner = JSON.parse(readFileSync(lock, 'utf8'));
  if (owner.lifecycleVersion) throw Error('Lifecycle journal present; use release:lifecycle recover, not legacy publication recovery');
  if (!Number.isSafeInteger(owner.pid) || owner.pid <= 0) throw Error('Invalid publication lock; preserve for investigation');
  try { process.kill(owner.pid, 0); throw Error('Delivery publisher still running; recovery refused'); }
  catch (error) { if (error.code !== 'ESRCH') throw error; }
  if (!/^g-[a-zA-Z0-9]+$/.test(owner.generation ?? '')) throw Error('Incomplete publication lock; preserve for investigation');
  const base = projectPath(root, join(destination, '.index-generations', owner.generation));
  const journal = JSON.parse(readFileSync(projectPath(root, join(base, 'JOURNAL.json')), 'utf8'));
  const current = join(destination, 'CURRENT_DELIVERY.json');
  const committed = existsSync(current) && JSON.parse(readFileSync(current, 'utf8')).generation === owner.generation;
  const authority = join(root, 'docs/LOCAL_STABLE_AUTHORITY.json');
  if (existsSync(authority)) {
    const stableBytes = committed ? readDeliveryGeneration(root).files.get('LATEST_STABLE.json')
      : journal.backups?.['LATEST_STABLE.json']?.bytes;
    const expected = committed ? stableBytes : typeof stableBytes === 'string' ? Buffer.from(stableBytes, 'base64') : null;
    if (!expected || !readFileSync(authority).equals(expected)) throw Error('Recovery would contradict current Stable authority; preserve journal');
  }
  if (committed) {
    const { files } = readDeliveryGeneration(root);
    for (const [name, bytes] of files) replaceFile(projectPath(root, join(destination, name)), bytes);
  } else {
    if (journal.publicationVersion !== 1 || journal.generation !== owner.generation) throw Error('Invalid publication recovery journal');
    for (const name of INDEX_NAMES) {
      const old = journal.backups?.[name];
      if (!old || !(old.bytes === null || typeof old.bytes === 'string')) throw Error('Invalid publication backup');
      const bytes = old.bytes === null ? null : Buffer.from(old.bytes, 'base64');
      if (bytes !== null && sha256(bytes) !== old.sha256) throw Error('Publication backup hash mismatch');
    }
    for (const name of INDEX_NAMES) {
      const path = projectPath(root, join(destination, name)), old = journal.backups[name];
      if (old.bytes === null) { if (existsSync(path)) unlinkSync(path); }
      else replaceFile(path, Buffer.from(old.bytes, 'base64'));
    }
    // A crashed process's uncommitted artifacts are preserved as evidence, never
    // guessed/deleted by recovery. They are not in the committed generation.
  }
  unlinkSync(lock);
  return { recovered: true, committed, generation: owner.generation };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (process.argv.length !== 3 || process.argv[2] !== '--recover') throw Error('Only explicit --recover is supported; never promote Stable');
  console.log(JSON.stringify(recoverDeliveryPublication(process.cwd()), null, 2));
}

/** @param {(step: string) => void} checkpoint */
export function publishDelivery(root, artifacts, indexes, checkpoint = () => {}) {
  const destination = projectPath(root, join(root, 'outputs/apk'));
  for (const name of INDEX_NAMES) if (!indexes.has(name)) throw Error('Missing delivery index: ' + name);
  for (const item of artifacts) {
    projectPath(root, item.path);
    if (existsSync(item.path) && !readFileSync(item.path).equals(item.bytes)) throw Error('Refuse to overwrite artifact evidence: ' + item.path);
  }
  mkdirSync(destination, { recursive: true });
  const lock = projectPath(root, join(destination, '.delivery.lock'));
  writeFileSync(lock, JSON.stringify({ pid: process.pid, generation: null }), { flag: 'wx' });
  let generation, journal, committed = false, rolledBack = false;
  const created = [];
  try {
    const generations = projectPath(root, join(destination, '.index-generations'));
    mkdirSync(generations, { recursive: true });
    const base = mkdtempSync(join(generations, 'g-')); generation = relative(generations, base);
    const backups = Object.fromEntries(INDEX_NAMES.map(name => {
      const path = projectPath(root, join(destination, name));
      const bytes = existsSync(path) ? readFileSync(path) : null;
      return [name, { bytes: bytes?.toString('base64') ?? null, sha256: bytes === null ? null : sha256(bytes) }];
    }));
    journal = { publicationVersion: 1, generation, backups };
    writeFileSync(join(base, 'JOURNAL.json'), JSON.stringify(journal, null, 2) + '\n', { flag: 'wx' });
    replaceFile(lock, Buffer.from(JSON.stringify({ pid: process.pid, generation })));
    const pointer = { publicationVersion: 1, generation, files: {} };
    for (const [name, bytes] of indexes) {
      if (!INDEX_NAMES.includes(name)) throw Error('Unsupported delivery index');
      writeFileSync(projectPath(root, join(base, name)), bytes, { flag: 'wx' });
      pointer.files[name] = sha256(bytes);
    }
    checkpoint('staged');
    for (const item of artifacts) {
      if (existsSync(item.path)) {
        if (!readFileSync(item.path).equals(item.bytes)) throw Error('Artifact changed during publication: ' + item.path);
        continue;
      }
      mkdirSync(dirname(projectPath(root, item.path)), { recursive: true });
      writeFileSync(item.path, item.bytes, { flag: 'wx' }); created.push(item);
      if (sha256(readFileSync(item.path)) !== sha256(item.bytes)) throw Error('Artifact publication hash mismatch');
    }
    checkpoint('artifacts');
    for (const [name, bytes] of indexes) {
      replaceFile(projectPath(root, join(destination, name)), bytes);
      checkpoint('mirror:' + name);
    }
    // The sole commit point. An old pointer continues to reference an entire
    // old generation even while compatibility mirrors are being refreshed.
    replaceFile(projectPath(root, join(destination, 'CURRENT_DELIVERY.json')), Buffer.from(JSON.stringify(pointer, null, 2) + '\n'));
    committed = true;
    return { generation };
  } catch (error) {
    if (journal && !committed) {
      for (const name of INDEX_NAMES) {
        const file = projectPath(root, join(destination, name)), old = journal.backups[name];
        if (old.bytes === null) { if (existsSync(file)) unlinkSync(file); }
        else replaceFile(file, Buffer.from(old.bytes, 'base64'));
      }
      for (const item of created.reverse()) {
        const path = projectPath(root, item.path);
        if (!readFileSync(path).equals(item.bytes)) throw Error('Rollback refused changed artifact; publication lock retained');
        unlinkSync(path);
      }
    }
    rolledBack = true;
    throw error;
  } finally {
    // If rollback itself fails, preserve the lock/journal for explicit recovery.
    // A successful commit may always release its own lock.
    if (committed || rolledBack) unlinkSync(lock);
  }
}

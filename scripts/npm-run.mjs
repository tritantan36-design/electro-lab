import { spawn, spawnSync } from 'node:child_process';
import { constants, lstatSync, realpathSync, mkdtempSync, readFileSync, writeFileSync, readdirSync, openSync, closeSync, rmSync, existsSync } from 'node:fs';
import { resolve, join, relative, dirname, sep, delimiter, isAbsolute } from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { projectDirectory, projectEnvironment } from './project-workspace.mjs';

const owned = new Map();
const moduleRoot = realpathSync(resolve(dirname(fileURLToPath(import.meta.url)), '..'));
const hash = b => createHash('sha256').update(b).digest('hex');
const json = x => Buffer.from(JSON.stringify(x, null, 2) + '\n');
function projectRoot(root) {
  root = realpathSync(root); const part = relative(moduleRoot, root);
  if (part === '..' || part.startsWith('..' + sep) || isAbsolute(part)) throw Error('Npm run root outside owning project');
  return root;
}
function identity(path) {
  const s = lstatSync(path, { bigint: true });
  if (!s.isDirectory() || s.isSymbolicLink() || realpathSync(path) !== resolve(path)) throw Error('Unsafe/replaced npm log directory');
  return `${s.dev}:${s.ino}`;
}
function contained(root, path) {
  path = resolve(path); const part = relative(root, path);
  if (!part || part === '..' || part.startsWith('..' + sep) || resolve(root, part) !== path) throw Error('Npm log path outside project');
  let cursor = root; identity(cursor);
  for (const name of part.split(sep)) { cursor = join(cursor, name); const s = lstatSync(cursor); if (s.isSymbolicLink() || realpathSync(cursor) !== cursor) throw Error('Npm log reparse path rejected'); }
  return path;
}
function record(run) {
  const r = owned.get(run);
  if (!r) throw Error('Npm run not owned by this process');
  for (const [p, id] of r.identities) if (identity(p) !== id) throw Error('Npm run directory replaced; preserve for review');
  return r;
}
function files(root, directory, prefix = '') {
  contained(root, directory);
  return readdirSync(directory).sort().flatMap(name => {
    const path = contained(root, join(directory, name)), s = lstatSync(path), key = prefix + name;
    if (s.isDirectory()) return files(root, path, key + '/');
    if (!s.isFile()) throw Error('Npm log is not a regular file');
    return [{ path, relative: key, size: s.size, mtimeMs: s.mtimeMs, ino: s.ino }];
  });
}
export function resolveNpmCli(env = process.env) {
  const bases = [dirname(process.execPath), ...String(env.PATH ?? env.Path ?? '').split(delimiter).filter(Boolean)];
  const candidates = [env.npm_execpath, ...bases.flatMap(p => [join(p, 'node_modules/npm/bin/npm-cli.js'), resolve(p, '../lib/node_modules/npm/bin/npm-cli.js')])];
  const path = candidates.find(p => p && /npm-cli\.js$/.test(p) && existsSync(p) && lstatSync(p).isFile());
  if (!path) throw Error('Installed npm CLI not found; supply a standard Node/npm installation');
  return realpathSync(path);
}
export function createNpmRun(root = process.cwd(), base = process.env) {
  root = projectRoot(root);
  const parent = projectDirectory(root, '.release-work/npm-logs');
  const archiveParent = projectDirectory(root, 'outputs/npm-logs');
  const path = mkdtempSync(join(parent, 'run-')), logs = projectDirectory(root, relative(root, join(path, 'logs')));
  const run = Object.freeze({ root, path, logs, id: path.slice(parent.length + 1) });
  const env = projectEnvironment(root, base);
  // npm opens/rotates logs BEFORE a package script can configure its environment.
  // Infinity is npm's Number config: length - Infinity never schedules deletion.
  // It also protects nested npm invocations sharing this one isolated run folder.
  for (const key of Object.keys(env)) if (/^npm_config_logs_(dir|max)$/i.test(key)) delete env[key];
  env.npm_config_logs_dir = logs; env.npm_config_logs_max = 'Infinity';
  const r = { env, archiveParent, finished: false, archive: null, identities: [root, parent, path, logs, archiveParent].map(p => [p, identity(p)]) };
  owned.set(run, r);
  writeFileSync(join(path, 'RUN.json'), json({ format: 1, id: run.id, ownerPid: process.pid, startedAt: new Date().toISOString(), logsMax: 'Infinity', purpose: 'isolated npm diagnostics; not release authority' }), { flag: 'wx' });
  return run;
}
export function verifyNpmArchive(root, directory, manifestSha256) {
  root = projectRoot(root); directory = contained(root, directory);
  const parent = join(root, 'outputs/npm-logs');
  if (!directory.startsWith(parent + sep)) throw Error('Archive outside npm evidence parent');
  const bytes = readFileSync(contained(root, join(directory, 'MANIFEST.json')));
  if (hash(bytes) !== manifestSha256) throw Error('Npm archive manifest hash mismatch');
  const m = JSON.parse(bytes); if (m.format !== 1 || !Array.isArray(m.files)) throw Error('Invalid npm archive');
  const actual = files(root, directory).filter(f => f.relative !== 'MANIFEST.json');
  if (actual.length !== m.files.length || new Set(m.files.map(f => f.path)).size !== m.files.length) throw Error('Npm archive inventory mismatch');
  for (const f of m.files) {
    const item = actual.find(a => a.relative === f.path);
    if (!item || item.size !== f.bytes || hash(readFileSync(item.path)) !== f.sha256) throw Error('Npm archive byte/hash mismatch');
  }
  return m;
}
export function archiveNpmRun(run) {
  const r = record(run);
  if (!r.finished) throw Error('Active/incomplete npm run cannot be archived as complete');
  if (r.archive) { verifyNpmArchive(run.root, r.archive.directory, r.archive.manifestSha256); return r.archive; }
  const source = files(run.root, run.path), directory = mkdtempSync(join(r.archiveParent, run.id + '-'));
  const entries = [];
  for (const f of source) {
    const bytes = readFileSync(f.path), dest = join(directory, f.relative);
    projectDirectory(run.root, relative(run.root, dirname(dest)));
    writeFileSync(dest, bytes, { flag: 'wx' });
    const now = lstatSync(f.path);
    if (now.size !== f.size || now.mtimeMs !== f.mtimeMs || now.ino !== f.ino || hash(readFileSync(f.path)) !== hash(bytes) || hash(readFileSync(dest)) !== hash(bytes)) throw Error('Npm source changed during archive; preserve raw/partial archive');
    entries.push({ path: f.relative, bytes: bytes.length, sha256: hash(bytes) });
  }
  const manifest = json({ format: 1, runId: run.id, archivedAt: new Date().toISOString(), status: r.result.status, exitCode: r.result.exitCode, files: entries, rawBytes: true, releaseCertified: false });
  writeFileSync(join(directory, 'MANIFEST.json'), manifest, { flag: 'wx' });
  const receipt = Object.freeze({ directory, manifestSha256: hash(manifest) });
  verifyNpmArchive(run.root, directory, receipt.manifestSha256);
  r.archive = receipt; return receipt;
}
// Not a CLI cleanup operation. Only this process's exact run, after verified
// archival, is eligible; unknown/failed/incomplete/replaced roots are preserved.
export function cleanupNpmRun(run, receipt) {
  const r = record(run);
  if (!r.finished || r.result.status !== 'COMPLETED' || !r.archive || receipt !== r.archive) throw Error('Verified successful owned archive required for cleanup');
  const manifest = verifyNpmArchive(run.root, receipt.directory, receipt.manifestSha256), raw = files(run.root, run.path);
  if (raw.length !== manifest.files.length || raw.some(f => !manifest.files.some(a => a.path === f.relative && a.bytes === f.size && a.sha256 === hash(readFileSync(f.path))))) throw Error('Raw npm run changed after archive; preserve for review');
  rmSync(run.path, { recursive: true, force: false }); owned.delete(run);
}
export async function runNpm(args, { root = process.cwd(), env = process.env, timeoutMs = 0, echo = true, onRun } = {}) {
  if (!args.length || args.some(a => /^--logs-(?:dir|max)(?:=|$)/i.test(a))) throw Error('Explicit npm command required; log overrides are forbidden');
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 0) throw Error('Invalid npm timeout');
  const cli = resolveNpmCli(env), run = createNpmRun(root, env), r = record(run);
  // npm/nopt also accepts abbreviated CLI option names. CLI beats env, so pin
  // our values last, before the script-argument separator, as well as rejecting
  // explicit overrides. Script args after -- are preserved unchanged.
  const separator = args.indexOf('--'), optionEnd = separator < 0 ? args.length : separator;
  const npmArgs = [...args.slice(0, optionEnd), `--logs-dir=${run.logs}`, '--logs-max=Infinity', ...args.slice(optionEnd)];
  const stdout = openSync(join(run.logs, 'stdout.log'), constants.O_CREAT | constants.O_EXCL | constants.O_WRONLY);
  const stderr = openSync(join(run.logs, 'stderr.log'), constants.O_CREAT | constants.O_EXCL | constants.O_WRONLY);
  let child, timer, interrupted = null, spawnError = null;
  const stop = reason => {
    if (!child || child.exitCode !== null || child.signalCode !== null || interrupted) return;
    interrupted = reason;
    if (process.platform === 'win32') {
      const killed = spawnSync(join(process.env.SystemRoot ?? 'C:/Windows', 'System32/taskkill.exe'), ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, encoding: 'utf8' });
      if (killed.status !== 0) child.kill('SIGTERM');
    } else { try { process.kill(-child.pid, 'SIGTERM'); } catch { child.kill('SIGTERM'); } }
  };
  const sigint = () => stop('SIGINT'), sigterm = () => stop('SIGTERM');
  process.on('SIGINT', sigint); process.on('SIGTERM', sigterm);
  try {
    onRun?.(run);
    const config = spawnSync(process.execPath, [cli, 'config', 'get', 'logs-max'], { cwd: run.root, env: r.env, timeout: 30000, windowsHide: true });
    writeFileSync(join(run.logs, 'config-check.stdout.log'), config.stdout ?? Buffer.alloc(0), { flag: 'wx' });
    writeFileSync(join(run.logs, 'config-check.stderr.log'), config.stderr ?? Buffer.alloc(0), { flag: 'wx' });
    if (config.status !== 0 || config.stdout?.toString().trim() !== 'Infinity') spawnError = 'Installed npm does not honor no-rotation Infinity config; command not started';
    else {
      child = spawn(process.execPath, [cli, ...npmArgs], { cwd: run.root, env: r.env, stdio: ['inherit', 'pipe', 'pipe'], detached: process.platform !== 'win32', windowsHide: true });
      // fd-based writeFileSync writes the whole Buffer (or fails), including
      // short-write handling; neither text decoding nor newline conversion.
      child.stdout.on('data', b => { writeFileSync(stdout, b); if (echo) process.stdout.write(b); });
      child.stderr.on('data', b => { writeFileSync(stderr, b); if (echo) process.stderr.write(b); });
      if (timeoutMs) timer = setTimeout(() => stop('TIMEOUT'), timeoutMs);
      await new Promise(done => { child.once('error', e => { spawnError = e.message; }); child.once('close', done); });
    }
  } finally {
    clearTimeout(timer); process.off('SIGINT', sigint); process.off('SIGTERM', sigterm); closeSync(stdout); closeSync(stderr);
  }
  const exitCode = interrupted === 'TIMEOUT' ? 124 : interrupted ? 130 : child?.exitCode ?? 1;
  r.finished = true; r.result = { status: interrupted ? 'INTERRUPTED' : exitCode ? 'FAILED' : 'COMPLETED', exitCode, nativeExitCode: child?.exitCode ?? null, signal: child?.signalCode ?? null, interrupted, spawnError, endedAt: new Date().toISOString(), cli, argumentsSha256: hash(json(args)) };
  writeFileSync(join(run.path, 'RESULT.json'), json(r.result), { flag: 'wx' });
  const archive = archiveNpmRun(run); // Failure is not success; leave raw and partial evidence.
  return { run, archive, ...r.result };
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const args = process.argv.slice(2); if (args[0] === '--') args.shift();
    const result = await runNpm(args); console.log('\nNpm raw-log archive: ' + result.archive.directory + '\nManifest SHA256: ' + result.archive.manifestSha256);
    process.exitCode = result.exitCode;
  } catch (e) { console.error(e.message + '; raw logs/partial archives retained, no automatic cleanup'); process.exitCode = 1; }
}

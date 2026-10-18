import { lstatSync, realpathSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { resolve, join, relative, isAbsolute, sep, dirname, basename } from 'node:path';

const owned = new Map();
function identity(path) {
  const value = lstatSync(path, { bigint: true });
  if (!value.isDirectory() || value.isSymbolicLink() || realpathSync(path) !== resolve(path)) throw Error('Unsafe workspace directory/reparse point');
  return { dev: value.dev, ino: value.ino };
}

export function projectDirectory(root, path) {
  root = resolve(root); identity(root); path = resolve(root, path);
  const part = relative(root, path);
  if (!part || part === '..' || part.startsWith('..' + sep) || isAbsolute(part)) throw Error('Workspace path outside project');
  let cursor = root;
  for (const name of part.split(sep)) {
    cursor = join(cursor, name);
    if (!lstatSync(cursor, { throwIfNoEntry: false })) mkdirSync(cursor);
    identity(cursor);
  }
  return path;
}

export function createProjectScratch(prefix, root = process.cwd()) {
  if (!/^[a-z][a-z0-9-]{0,48}$/.test(prefix)) throw Error('Unsafe scratch prefix');
  root = resolve(root);
  const parent = projectDirectory(root, '.release-work');
  const path = mkdtempSync(join(parent, 'test-' + prefix + '-'));
  owned.set(path, { root, parent, rootId: identity(root), parentId: identity(parent), id: identity(path) });
  return path;
}

export function removeProjectScratch(path) {
  path = resolve(path);
  const record = owned.get(path);
  if (!record || dirname(path) !== record.parent || !basename(path).startsWith('test-')) throw Error('Scratch is not owned by this process');
  for (const [directory, expected] of [[record.root, record.rootId], [record.parent, record.parentId], [path, record.id]]) {
    const actual = identity(directory);
    if (actual.dev !== expected.dev || actual.ino !== expected.ino) throw Error('Scratch directory replaced; preserve for review');
  }
  rmSync(path, { recursive: true, force: false }); owned.delete(path);
}

// Process-scoped only. No personal cache/SDK paths, global settings or downloads.
export function projectEnvironment(root = process.cwd(), base = process.env) {
  root = resolve(root);
  const temp = projectDirectory(root, '.release-work/runtime/tmp');
  const env = { ...base, TEMP: temp, TMP: temp, TMPDIR: temp,
    npm_config_cache: projectDirectory(root, '.npm-cache'),
    PLAYWRIGHT_BROWSERS_PATH: projectDirectory(root, '.release-work/browsers'),
    PLAYWRIGHT_SKIP_BROWSER_GC: '1',
    GRADLE_USER_HOME: projectDirectory(root, '.release-work/runtime/gradle'),
    ANDROID_USER_HOME: projectDirectory(root, '.release-work/runtime/android-user') };
  delete env.ANDROID_PREFS_ROOT; delete env.ANDROID_SDK_HOME;
  if (base.JAVA_HOME) env.PATH = join(base.JAVA_HOME, 'bin') + (process.platform === 'win32' ? ';' : ':') + (base.PATH ?? '');
  return env;
}

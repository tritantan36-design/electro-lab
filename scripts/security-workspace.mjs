import { lstatSync, mkdirSync, mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';

function directoryIdentity(path) {
  // Windows file IDs can exceed Number's exact integer range; compare full identities.
  const stat = lstatSync(path, { bigint: true });
  if (!stat.isDirectory() || stat.isSymbolicLink() || realpathSync(path) !== resolve(path)) throw Error('Unsafe fresh workspace directory/reparse point');
  return Object.freeze({ dev: stat.dev, ino: stat.ino });
}

function unchangedDirectory(path, expected) {
  const current = directoryIdentity(path);
  if (current.dev !== expected.dev || current.ino !== expected.ino) throw Error('Fresh workspace directory replaced; preserve for review');
}

export function validateFreshSecurityWorkspace(workspace) {
  const { root, parent, base, checkout } = workspace;
  if (resolve(root) !== root || parent !== join(root, '.release-work') || dirname(base) !== parent || !/^sf-[a-zA-Z0-9]+$/.test(basename(base)) || checkout !== join(base, 'checkout')) throw Error('Unsafe fresh workspace target');
  unchangedDirectory(root, workspace.rootIdentity);
  unchangedDirectory(parent, workspace.parentIdentity);
  unchangedDirectory(base, workspace.baseIdentity);
  if (lstatSync(checkout, { throwIfNoEntry: false })) directoryIdentity(checkout);
}

export function securityScratchRoot(root) {
  root = resolve(root);
  directoryIdentity(root);
  const parent = join(root, '.release-work');
  if (!lstatSync(parent, { throwIfNoEntry: false })) mkdirSync(parent);
  directoryIdentity(parent);
  return parent;
}

export function createFreshSecurityWorkspace(root) {
  root = resolve(root);
  const rootIdentity = directoryIdentity(root);
  const parent = securityScratchRoot(root), parentIdentity = directoryIdentity(parent);
  const base = mkdtempSync(join(parent, 'sf-'));
  const workspace = Object.freeze({ root, parent, base, checkout: join(base, 'checkout'),
    rootIdentity, parentIdentity, baseIdentity: directoryIdentity(base) });
  validateFreshSecurityWorkspace(workspace);
  return workspace;
}

export function removeFreshSecurityWorkspace(workspace) {
  validateFreshSecurityWorkspace(workspace);
  // Only Git may remove a checkout. Preserve unexpected/failed worktrees for review.
  if (lstatSync(workspace.checkout, { throwIfNoEntry: false })) throw Error('Fresh checkout remains; Git cleanup/review required');
  rmSync(workspace.base, { recursive: true, force: true });
}

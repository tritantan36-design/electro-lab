import { afterEach, describe, expect, it } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, relative, resolve } from 'node:path';
import { createFreshSecurityWorkspace, validateFreshSecurityWorkspace, removeFreshSecurityWorkspace } from '../../scripts/security-workspace.mjs';
import { checkSecurityExceptions, runFreshSecurityValidation } from '../../scripts/check-security-exceptions.mjs';

const fixtures: string[] = [];
function fixture() {
  const path = mkdtempSync(resolve('.release-work/security-path-test-'));
  fixtures.push(path);
  return path;
}
function link(target: string, path: string) { symlinkSync(target, path, process.platform === 'win32' ? 'junction' : 'dir'); }
afterEach(() => {
  for (const path of fixtures.splice(0)) {
    if (!relative(resolve('.release-work'), path).startsWith('security-path-test-')) throw Error('Unsafe test fixture cleanup');
    rmSync(path, { recursive: true, force: true });
  }
});

describe('Fresh security workspace containment (no security-policy bypass)', () => {
  it('creates only under the project .release-work and removes an empty private workspace', () => {
    const root = fixture(), workspace = createFreshSecurityWorkspace(root);
    expect(relative(root, workspace.base)).toMatch(/^\.release-work[\\/]sf-/);
    expect(workspace.checkout).toBe(join(workspace.base, 'checkout'));
    expect(() => validateFreshSecurityWorkspace(workspace)).not.toThrow();
    removeFreshSecurityWorkspace(workspace);
    expect(existsSync(workspace.base)).toBe(false);
    expect(existsSync(root)).toBe(true);
    expect(existsSync(workspace.parent)).toBe(true);
  });
  it('rejects a .release-work symlink/junction before allocating or touching its target', () => {
    const root = fixture(), outside = fixture();
    writeFileSync(join(outside, 'sentinel'), 'keep');
    link(outside, join(root, '.release-work'));
    expect(() => createFreshSecurityWorkspace(root)).toThrow(/Unsafe/);
    expect(readFileSync(join(outside, 'sentinel'), 'utf8')).toBe('keep');
  });
  it('rejects a non-directory scratch parent', () => {
    const root = fixture(); writeFileSync(join(root, '.release-work'), 'keep');
    expect(() => createFreshSecurityWorkspace(root)).toThrow(/Unsafe/);
    expect(readFileSync(join(root, '.release-work'), 'utf8')).toBe('keep');
  });
  it('rejects an escaping evidence parent before any audit or evidence write', () => {
    const root = fixture(), outside = fixture();
    writeFileSync(join(outside, 'sentinel'), 'keep'); link(outside, join(root, '.release-work'));
    expect(() => checkSecurityExceptions(root)).toThrow(/Unsafe/);
    expect(readFileSync(join(outside, 'sentinel'), 'utf8')).toBe('keep');
  });
  it('keeps the clean-source gate before allocating a fresh checkout', () => {
    const root = fixture();
    execFileSync('git', ['init', '--quiet'], { cwd: root, stdio: 'pipe' });
    execFileSync('git', ['-c', 'user.name=Security Path Test', '-c', 'user.email=security-path-test@example.invalid', 'commit', '--quiet', '--allow-empty', '-m', 'fixture'], { cwd: root, stdio: 'pipe' });
    writeFileSync(join(root, 'dirty.txt'), 'owner change');
    expect(() => runFreshSecurityValidation(root, undefined, root)).toThrow(/clean known source/);
    expect(existsSync(join(root, '.release-work'))).toBe(false);
  });
  it('preserves an unremoved checkout instead of recursively deleting it', () => {
    const workspace = createFreshSecurityWorkspace(fixture());
    mkdirSync(workspace.checkout); writeFileSync(join(workspace.checkout, 'sentinel'), 'keep');
    expect(() => removeFreshSecurityWorkspace(workspace)).toThrow(/Git cleanup/);
    expect(readFileSync(join(workspace.checkout, 'sentinel'), 'utf8')).toBe('keep');
  });
  it('rejects checkout reparse replacement and leaves the target unchanged', () => {
    const workspace = createFreshSecurityWorkspace(fixture()), outside = fixture();
    writeFileSync(join(outside, 'sentinel'), 'keep'); link(outside, workspace.checkout);
    expect(() => validateFreshSecurityWorkspace(workspace)).toThrow(/Unsafe/);
    expect(() => removeFreshSecurityWorkspace(workspace)).toThrow(/Unsafe/);
    expect(readFileSync(join(outside, 'sentinel'), 'utf8')).toBe('keep');
  });
  it('rejects a base directory swapped for a junction', () => {
    const workspace = createFreshSecurityWorkspace(fixture()), outside = fixture();
    renameSync(workspace.base, workspace.base + '-saved'); link(outside, workspace.base);
    expect(() => validateFreshSecurityWorkspace(workspace)).toThrow(/Unsafe/);
    expect(() => removeFreshSecurityWorkspace(workspace)).toThrow(/Unsafe/);
    unlinkSync(workspace.base);
    renameSync(workspace.base + '-saved', workspace.base);
    removeFreshSecurityWorkspace(workspace);
  });
  it('rejects a base directory swapped for another ordinary directory', () => {
    const workspace = createFreshSecurityWorkspace(fixture());
    renameSync(workspace.base, workspace.base + '-saved'); mkdirSync(workspace.base);
    writeFileSync(join(workspace.base, 'sentinel'), 'keep');
    expect(() => removeFreshSecurityWorkspace(workspace)).toThrow(/replaced/);
    expect(readFileSync(join(workspace.base, 'sentinel'), 'utf8')).toBe('keep');
  });
  it.each(['base', 'checkout', 'parent'])('rejects forged %s cleanup targets', (field) => {
    const workspace = createFreshSecurityWorkspace(fixture()), outside = fixture();
    writeFileSync(join(outside, 'sentinel'), 'keep');
    expect(() => removeFreshSecurityWorkspace({ ...workspace, [field]: outside })).toThrow(/Unsafe/);
    expect(readFileSync(join(outside, 'sentinel'), 'utf8')).toBe('keep');
  });
  it('uses Git for the actual detached checkout lifecycle and does not leave registrations', () => {
    const root = fixture();
    const git = (args: string[]) => execFileSync('git', ['-c', 'core.autocrlf=false', ...args], { cwd: root, encoding: 'utf8', stdio: 'pipe' });
    git(['init', '--quiet']);
    writeFileSync(join(root, '.gitignore'), '.release-work/\n');
    writeFileSync(join(root, 'input.txt'), 'unchanged\n');
    git(['add', '--', '.gitignore', 'input.txt']);
    git(['-c', 'user.name=Security Path Test', '-c', 'user.email=security-path-test@example.invalid', 'commit', '--quiet', '-m', 'fixture']);
    const workspace = createFreshSecurityWorkspace(root);
    git(['worktree', 'add', '--detach', workspace.checkout, 'HEAD']);
    try {
      validateFreshSecurityWorkspace(workspace);
      expect(readFileSync(join(workspace.checkout, 'input.txt'), 'utf8')).toBe('unchanged\n');
      expect(() => removeFreshSecurityWorkspace(workspace)).toThrow(/Git cleanup/);
    } finally { git(['worktree', 'remove', '--force', workspace.checkout]); }
    removeFreshSecurityWorkspace(workspace);
    expect(git(['worktree', 'list', '--porcelain'])).not.toContain(workspace.checkout);
    expect(git(['status', '--porcelain'])).toBe('');
  });
  it('retains mandatory install, source, patch, suite and cleanup checks without new CLI bypasses', () => {
    const source = readFileSync('scripts/check-security-exceptions.mjs', 'utf8');
    for (const check of ["retainedNpmCommand(checkout, ['ci', '--include=dev'", 'archiveRoot: root', 'if (added && !logsPreserved)', 'patchIdentity(checkout, policy)', 'runSecuritySuite(checkout, evidence, environment)', 'security.testsPassed !== 32', 'freshSource !== expectedSource', 'cleanupGit.gitDirty', "['worktree', 'remove', '--force'", 'No bypass/receipt/override CLI options accepted', 'environment, timeoutMs: 180000']) expect(source).toContain(check);
    expect(source).not.toContain('realpathSync(dirname(root))');
  });
});

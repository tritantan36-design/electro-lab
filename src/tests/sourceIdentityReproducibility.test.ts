import { afterEach, describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { readGit, sourceDigest, SOURCE_DIGEST_FORMAT } from '../../scripts/release-metadata.mjs';
import { createProjectScratch, removeProjectScratch } from '../../scripts/project-workspace.mjs';

const temporaryRoots: string[] = [];
function fixture() {
  const directory = createProjectScratch('source-identity');
  temporaryRoots.push(directory);
  const root = join(directory, 'repo');
  mkdirSync(root);
  const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });
  git('init', '--quiet');
  git('config', 'user.name', 'Source identity test');
  git('config', 'user.email', 'source-test@example.invalid');
  git('config', 'core.autocrlf', 'false');
  writeFileSync(join(root, '.gitattributes'), readFileSync('.gitattributes'));
  writeFileSync(join(root, '.gitignore'), '/scratch.mjs\n/android/.kotlin/\n');
  writeFileSync(join(root, 'source.ts'), 'export const value = 1;\n');
  git('add', '--', '.gitattributes', '.gitignore', 'source.ts');
  git('commit', '--quiet', '-m', 'identity fixture');
  return { directory, root, git };
}

afterEach(() => {
  for (const root of temporaryRoots.splice(0)) removeProjectScratch(root);
});

describe('Phase 8A-C reproducible source identity', () => {
  it('canonicalizes only UTF-8 CRLF and keeps a versioned hash format', () => {
    const { root } = fixture();
    const before = sourceDigest(root);
    writeFileSync(join(root, 'source.ts'), 'export const value = 1;\r\n');
    expect(sourceDigest(root)).toBe(before);
    expect(SOURCE_DIGEST_FORMAT).toBe('electrocatalysis-source-v2-lf');
  });
  it('detects real edits, added untracked source and deleted tracked source', () => {
    const { root } = fixture();
    const before = sourceDigest(root);
    writeFileSync(join(root, 'source.ts'), 'export const value = 2;\n');
    expect(sourceDigest(root)).not.toBe(before);
    expect(readGit(root).gitDirty).toBe(true);
    writeFileSync(join(root, 'source.ts'), 'export const value = 1;\n');
    writeFileSync(join(root, 'new.ts'), 'export const added = true;\n');
    expect(sourceDigest(root)).not.toBe(before);
    expect(readGit(root).gitDirty).toBe(true);
    rmSync(join(root, 'new.ts'));
    rmSync(join(root, 'source.ts'));
    expect(sourceDigest(root)).not.toBe(before);
    expect(readGit(root).gitDirty).toBe(true);
  });
  it.each([Buffer.from([0, 13, 10, 255]), Buffer.from([255, 13, 10])])('does not normalize binary or invalid UTF-8 bytes %s', (bytes) => {
    const { root } = fixture();
    writeFileSync(join(root, 'asset.bin'), bytes);
    const before = sourceDigest(root);
    writeFileSync(join(root, 'asset.bin'), Buffer.from([...bytes].filter((byte) => byte !== 13)));
    expect(sourceDigest(root)).not.toBe(before);
  });
  it('does not trim meaningful whitespace or normalize lone CR', () => {
    const { root } = fixture();
    const before = sourceDigest(root);
    writeFileSync(join(root, 'source.ts'), 'export const value = 1; \n');
    expect(sourceDigest(root)).not.toBe(before);
    writeFileSync(join(root, 'source.ts'), 'export const value = 1;\r');
    expect(sourceDigest(root)).not.toBe(before);
  });
  it('excludes only ignored local outputs and keeps dirty documentation visible', () => {
    const { root } = fixture();
    const before = sourceDigest(root);
    writeFileSync(join(root, 'scratch.mjs'), 'local scratch');
    mkdirSync(join(root, 'android', '.kotlin'), { recursive: true });
    writeFileSync(join(root, 'android', '.kotlin', 'session'), 'temporary build session');
    expect(sourceDigest(root)).toBe(before);
    expect(readGit(root).gitDirty).toBe(false);
    mkdirSync(join(root, 'docs'));
    writeFileSync(join(root, 'docs', 'report.md'), 'Uncommitted report\n');
    expect(sourceDigest(root)).toBe(before);
    expect(readGit(root).gitDirty).toBe(true);
  });
  it('restores an identical clean identity with autocrlf=true and survives LF sync writes', () => {
    const { directory, root } = fixture();
    const fresh = join(directory, 'fresh');
    execFileSync('git', ['-c', 'core.autocrlf=true', 'clone', '--quiet', '--local', '--no-hardlinks', root, fresh]);
    expect(readFileSync(join(fresh, 'source.ts'), 'utf8')).not.toContain('\r\n');
    expect(sourceDigest(fresh)).toBe(sourceDigest(root));
    expect(readGit(fresh)).toEqual(readGit(root));
    writeFileSync(join(fresh, 'source.ts'), 'export const value = 1;\n');
    expect(readGit(fresh).gitDirty).toBe(false);
    expect(sourceDigest(fresh)).toBe(sourceDigest(root));
  });
});

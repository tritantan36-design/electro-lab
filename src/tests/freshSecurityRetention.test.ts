import { describe, expect, it, vi } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createProjectScratch, removeProjectScratch } from '../../scripts/project-workspace.mjs';
import { retainedNpmCommand } from '../../scripts/retained-npm-command.mjs';
import { runFreshSecurityValidation } from '../../scripts/check-security-exceptions.mjs';

vi.mock('../../scripts/retained-npm-command.mjs', () => ({ retainedNpmCommand: vi.fn() }));

describe('Fresh cleanup requires a verified persistent npm archive', () => {
  it.each(['archive IO failure', 'archive hash mismatch'])('preserves registered checkout after %s', reason => {
    const root = createProjectScratch('fresh-retention');
    const git = (args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });
    try {
      writeFileSync(join(root, 'input.txt'), 'fixture');
      git(['init']); git(['add', '--', 'input.txt']);
      git(['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '-m', 'fixture']);
      const evidence = join(root, 'evidence'); mkdirSync(evidence);
      vi.mocked(retainedNpmCommand).mockImplementation(() => { throw Error(reason); });
      expect(() => runFreshSecurityValidation(root, {}, evidence)).toThrow('fresh workspace preserved');
      const registered = git(['worktree', 'list', '--porcelain']);
      const checkout = registered.split('\n').filter(line => line.startsWith('worktree ')).map(line => line.slice(9)).find(path => path.endsWith('/checkout'));
      expect(checkout).toBeDefined();
      expect(existsSync(checkout!)).toBe(true);
      expect(readFileSync(join(checkout!, 'input.txt'), 'utf8')).toBe('fixture');
      git(['worktree', 'remove', '--force', checkout!]);
    } finally { vi.mocked(retainedNpmCommand).mockReset(); removeProjectScratch(root); }
  });
});

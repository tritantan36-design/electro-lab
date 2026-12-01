import { describe, expect, it } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { retainedNpmCommand } from '../../scripts/retained-npm-command.mjs';
import { verifyNpmArchive } from '../../scripts/npm-run.mjs';
import { createProjectScratch, removeProjectScratch } from '../../scripts/project-workspace.mjs';

describe('Release npm commands retain verifiable original logs', () => {
  it('retains a real registry connection failure', () => {
    const result = retainedNpmCommand(process.cwd(), ['view', 'lodash', 'version', '--registry=http://127.0.0.1:9', '--fetch-retries=0', '--fetch-timeout=1000']);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(/ECONNREFUSED|fetch failed|request.*failed/i);
    expect(verifyNpmArchive(process.cwd(), result.archive.directory, result.archive.manifestSha256).rawBytes).toBe(true);
  });

  it('archives a handled timeout before returning control', () => {
    const root = createProjectScratch('retained-timeout');
    try {
      writeFileSync(join(root, 'package.json'), JSON.stringify({ private: true, scripts: { wait: 'node -e "setInterval(()=>{},1000)"' } }));
      const result = retainedNpmCommand(root, ['run', 'wait'], { timeoutMs: 700, archiveRoot: process.cwd() });
      expect(result.status).not.toBe(0);
      expect(verifyNpmArchive(process.cwd(), result.archive.directory, result.archive.manifestSha256).rawBytes).toBe(true);
    } finally { removeProjectScratch(root); }
  });

  it.each([0, 7])('preserves output and actual npm exit %s outside a disposable checkout', code => {
    const root = createProjectScratch('retained-command');
    try {
      writeFileSync(join(root, 'package.json'), JSON.stringify({ private: true, scripts: { probe: `node -e "console.log('probe');process.exit(${code})"` } }));
      const result = retainedNpmCommand(root, ['run', 'probe'], { archiveRoot: process.cwd() });
      expect(result.status).toBe(code);
      expect(result.stdout).toContain('probe');
      const manifest = verifyNpmArchive(process.cwd(), result.archive.directory, result.archive.manifestSha256);
      expect(manifest.rawBytes).toBe(true);
      expect(manifest.files.some((file: { path: string }) => /debug-\d+\.log$/.test(file.path))).toBe(true);
      const command = JSON.parse(readFileSync(result.archive.directory + '.command.json', 'utf8'));
      expect(command.exitCode).toBe(code);
      expect(command.command).toEqual(['npm', 'run', 'probe']);
    } finally { removeProjectScratch(root); }
  });
});

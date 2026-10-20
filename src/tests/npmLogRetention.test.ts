import { afterEach, describe, expect, it } from 'vitest';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, symlinkSync, renameSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { createProjectScratch, removeProjectScratch, projectDirectory, projectEnvironment } from '../../scripts/project-workspace.mjs';
import { createNpmRun, runNpm, verifyNpmArchive, cleanupNpmRun, archiveNpmRun, resolveNpmCli } from '../../scripts/npm-run.mjs';

const roots: string[] = [];
afterEach(() => { for (const path of roots.splice(0).reverse()) removeProjectScratch(path); });
const digest = (p: string) => createHash('sha256').update(readFileSync(p)).digest('hex');
function fixture() {
  const root = createProjectScratch('npm-log-retention'); roots.push(root);
  writeFileSync(join(root, '.npmrc'), readFileSync('.npmrc'));
  writeFileSync(join(root, 'package.json'), JSON.stringify({ private: true, scripts: {
    fail: 'node -e "process.stderr.write(\'failure diagnostic\\n\');process.exit(7)"',
    wait: 'node -e "console.log(\'ready\');setInterval(()=>{},1000)"',
    nested: 'node nested.cjs',
  } }));
  return root;
}
function command(root: string, args: string[], options = {}) { return runNpm(args, { root, echo: false, ...options }); }
function inventory(root: string, result: Awaited<ReturnType<typeof runNpm>>) {
  return verifyNpmArchive(root, result.archive.directory, result.archive.manifestSha256);
}

describe('isolated real npm diagnostics and immutable byte archives', () => {
  it('archives 13 consecutive real npm invocations without rotating any other run or old cache log', async () => {
    const root = fixture(), legacy = projectDirectory(root, '.npm-cache/_logs');
    for (let i = 0; i < 12; i++) writeFileSync(join(legacy, `${i}-debug-0.log`), `old evidence ${i}\r\n`);
    const before = readdirSync(legacy).map(name => [name, digest(join(legacy, name))]);
    const results = [];
    for (let i = 0; i < 13; i++) {
      const result = await command(root, ['config', 'get', i ? 'logs-dir' : 'logs-max']);
      expect(result.exitCode).toBe(0); expect(result.status).toBe('COMPLETED');
      expect(readFileSync(join(result.run.logs, 'stdout.log'), 'utf8').trim()).toBe(i ? result.run.logs : 'Infinity');
      expect(inventory(root, result).files.some((f: {path: string}) => f.path.endsWith('-debug-0.log'))).toBe(true);
      results.push(result);
      for (const previous of results) {
        inventory(root, previous);
        expect(readFileSync(join(previous.run.logs, 'stdout.log'))).toEqual(readFileSync(join(previous.archive.directory, 'logs/stdout.log')));
      }
    }
    expect(new Set(results.map(r => r.run.logs)).size).toBe(13);
    expect(readdirSync(legacy).map(name => [name, digest(join(legacy, name))])).toEqual(before);
  }, 30000);

  it('nested real npm calls inherit isolated Infinity config instead of deleting earlier same-run logs', async () => {
    const root = fixture(), cli = resolveNpmCli();
    writeFileSync(join(root, 'nested.cjs'), `const {execFileSync}=require('node:child_process');for(let i=0;i<12;i++)execFileSync(process.execPath,[${JSON.stringify(cli)},'config','get','logs-max'],{stdio:'pipe',env:process.env});`);
    const result = await command(root, ['run', 'nested']);
    expect(result.exitCode).toBe(0);
    const logs = inventory(root, result).files.filter((f: {path: string}) => f.path.endsWith('-debug-0.log'));
    expect(logs).toHaveLength(14); // config probe + outer npm + 12 nested calls
    expect(readdirSync(result.run.logs).filter(n => n.endsWith('-debug-0.log'))).toHaveLength(14);
  }, 30000);

  it('bare npm uses only non-evidence fallback, not historical cache logs; managed env overrides it before npm starts', async () => {
    const root = fixture(), old = projectDirectory(root, '.npm-cache/_logs'), sentinel = join(old, 'old.log'); writeFileSync(sentinel, 'permanent old bytes');
    const env: NodeJS.ProcessEnv = projectEnvironment(root);
    for (const key of Object.keys(env)) if (/^npm_config_logs_(dir|max)$/i.test(key)) delete env[key];
    const raw = spawnSync(process.execPath, [resolveNpmCli(), 'config', 'get', 'logs-dir'], { cwd: root, env, encoding: 'utf8' });
    expect(raw.status).toBe(0); expect(raw.stdout.trim()).toBe(join(root, '.release-work/npm-unmanaged-logs')); expect(readFileSync(sentinel, 'utf8')).toBe('permanent old bytes');
    const result = await command(root, ['config', 'get', 'logs-dir'], { env: { ...process.env, NPM_CONFIG_LOGS_DIR: old, npm_config_logs_max: '0' } });
    expect(readFileSync(join(result.run.logs, 'stdout.log'), 'utf8').trim()).toBe(result.run.logs);
    expect(readFileSync(sentinel, 'utf8')).toBe('permanent old bytes');
    const abbreviated = await command(root, [`--logs-d=${old}`, '--logs-ma=0', 'config', 'get', 'logs-dir']);
    expect(abbreviated.exitCode).toBe(0);
    expect(readFileSync(join(abbreviated.run.logs, 'stdout.log'), 'utf8').trim()).toBe(abbreviated.run.logs);
    expect(readFileSync(sentinel, 'utf8')).toBe('permanent old bytes');
  });

  it('preserves nonzero real npm status and archives raw stderr/debug logs; failed runs cannot be cleaned', async () => {
    const root = fixture(), result = await command(root, ['run', 'fail']);
    expect(result.exitCode).toBe(7); expect(result.status).toBe('FAILED'); inventory(root, result);
    expect(readFileSync(join(result.archive.directory, 'logs/stderr.log'), 'utf8')).toContain('failure diagnostic');
    expect(() => cleanupNpmRun(result.run, result.archive)).toThrow('successful');
    expect(existsSync(result.run.path)).toBe(true);
  });

  it('controlled interruption kills only the owned npm tree, preserves raw partial output and archives INTERRUPTED', async () => {
    const root = fixture(), result = await command(root, ['run', 'wait'], { timeoutMs: 1500 });
    expect(result.exitCode).toBe(124); expect(result.status).toBe('INTERRUPTED');
    expect(inventory(root, result).status).toBe('INTERRUPTED');
    expect(readFileSync(join(result.run.logs, 'stdout.log'), 'utf8')).toContain('ready');
    expect(() => cleanupNpmRun(result.run, result.archive)).toThrow('successful');
  }, 15000);

  it('rejects CLI log overrides before creating a run and cannot archive active or unknown runs', async () => {
    const root = fixture();
    await expect(command(root, ['--logs-dir=../outside', 'config', 'get', 'cache'])).rejects.toThrow('overrides');
    const run = createNpmRun(root);
    expect(() => archiveNpmRun(run)).toThrow('Active');
    expect(() => archiveNpmRun({ ...run })).toThrow('not owned');
    expect(() => cleanupNpmRun({ ...run, path: root }, null)).toThrow('not owned');
    expect(existsSync(run.path)).toBe(true);
    expect(() => createNpmRun(dirname(process.cwd()))).toThrow('outside owning project');
  });

  it('detects archive tamper/missing/extra bytes and refuses cleanup; never overwrites evidence', async () => {
    const root = fixture(), result = await command(root, ['config', 'get', 'logs-dir']);
    const file = join(result.archive.directory, 'logs/stdout.log');
    writeFileSync(file, 'tampered');
    expect(() => inventory(root, result)).toThrow('hash');
    expect(() => cleanupNpmRun(result.run, result.archive)).toThrow();
    expect(existsSync(result.run.path)).toBe(true);
    expect(() => verifyNpmArchive(root, result.archive.directory, '0'.repeat(64))).toThrow('manifest hash');
  });

  it('rejects replaced or junction directories and keeps the original raw run on archive failure', async () => {
    const root = fixture(), target = projectDirectory(root, 'foreign'); writeFileSync(join(target, 'keep.log'), 'do not touch');
    let raw = '';
    await expect(command(root, ['config', 'get', 'logs-dir'], { onRun: (run: { path: string; logs: string }) => {
      raw = run.path; symlinkSync(target, join(run.logs, 'foreign'), process.platform === 'win32' ? 'junction' : 'dir');
    } })).rejects.toThrow('reparse');
    expect(existsSync(raw)).toBe(true); expect(readFileSync(join(target, 'keep.log'), 'utf8')).toBe('do not touch');
    const run = createNpmRun(root); renameSync(run.path, run.path + '-original'); mkdirSync(run.path);
    expect(() => archiveNpmRun(run)).toThrow('replaced');
  });

  it('only cleans the exact successful transient run after re-verifying its owned archive', async () => {
    const root = fixture(), result = await command(root, ['config', 'get', 'logs-dir']);
    expect(() => cleanupNpmRun(result.run, { ...result.archive })).toThrow('owned');
    cleanupNpmRun(result.run, result.archive);
    expect(existsSync(result.run.path)).toBe(false); inventory(root, result);
    expect(() => cleanupNpmRun(result.run, result.archive)).toThrow('not owned');
  });

  it('will not delete new raw files added after a successful archive', async () => {
    const root = fixture(), result = await command(root, ['config', 'get', 'logs-dir']);
    writeFileSync(join(result.run.logs, 'later.log'), 'new unarchived evidence');
    expect(() => cleanupNpmRun(result.run, result.archive)).toThrow('changed after archive');
    expect(existsSync(result.run.path)).toBe(true); inventory(root, result);
  });

  it.each(['missing', 'extra', 'manifest'])('rejects %s archive corruption without raw cleanup', async damage => {
    const root = fixture(), result = await command(root, ['config', 'get', 'logs-dir']);
    if (damage === 'missing') renameSync(join(result.archive.directory, 'logs/stdout.log'), join(result.archive.directory, 'logs/moved.log'));
    if (damage === 'extra') writeFileSync(join(result.archive.directory, 'extra.log'), 'not inventoried');
    if (damage === 'manifest') writeFileSync(join(result.archive.directory, 'MANIFEST.json'), '{}');
    expect(() => inventory(root, result)).toThrow();
    expect(() => cleanupNpmRun(result.run, result.archive)).toThrow();
    expect(existsSync(result.run.path)).toBe(true);
  });
});

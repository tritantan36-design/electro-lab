import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { projectDirectory } from './project-workspace.mjs';
import { verifyNpmArchive } from './npm-run.mjs';

// Synchronous release callers retain their contract. The child owns npm signals and archiving.
export function retainedNpmCommand(root, args, { environment = process.env, timeoutMs = 60000, archiveRoot = root } = {}) {
  root = resolve(root); archiveRoot = resolve(archiveRoot);
  const startedAt = new Date().toISOString();
  const worker = `import {runNpm} from ${JSON.stringify(new URL('./npm-run.mjs', import.meta.url).href)};
    const r=await runNpm(JSON.parse(process.argv[1]),{root:process.cwd(),echo:false,timeoutMs:Number(process.argv[2])});
    console.log(JSON.stringify({exitCode:r.exitCode,status:r.status,archive:r.archive,spawnError:r.spawnError}));`;
  const processResult = spawnSync(process.execPath, ['--input-type=module', '-e', worker, JSON.stringify(args), String(timeoutMs)], {
    cwd: root, env: environment, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024, timeout: timeoutMs + 60000,
  });
  if (processResult.status !== 0 || processResult.error) throw Error('Npm archive incomplete; preserve workspace: ' + root);
  const result = JSON.parse(processResult.stdout);
  verifyNpmArchive(root, result.archive.directory, result.archive.manifestSha256);
  if (archiveRoot !== root) {
    const parent = projectDirectory(archiveRoot, 'outputs/npm-logs');
    const directory = mkdtempSync(join(parent, 'fresh-security-'));
    cpSync(result.archive.directory, directory, { recursive: true, errorOnExist: true, force: false });
    verifyNpmArchive(archiveRoot, directory, result.archive.manifestSha256);
    result.archive = { ...result.archive, directory };
  }
  const record = {
    startedAt, endedAt: new Date().toISOString(), workspace: relative(archiveRoot, root),
    command: ['npm', ...args], exitCode: result.exitCode, status: result.status,
    archive: result.archive, rawDebugLogs: verifyNpmArchive(archiveRoot, result.archive.directory, result.archive.manifestSha256).files
      .filter(file => /debug-\d+\.log$/.test(file.path)).map(file => file.path),
  };
  writeFileSync(result.archive.directory + '.command.json', JSON.stringify(record, null, 2) + '\n', { flag: 'wx' });
  return { status: result.exitCode, error: result.spawnError ? Error(result.spawnError) : undefined,
    stdout: readFileSync(join(result.archive.directory, 'logs/stdout.log'), 'utf8'),
    stderr: readFileSync(join(result.archive.directory, 'logs/stderr.log'), 'utf8'), archive: result.archive };
}

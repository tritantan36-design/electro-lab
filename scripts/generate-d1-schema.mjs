import { existsSync, readFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { checkDrizzleToolchain } from './check-drizzle-toolchain.mjs';

const root = process.cwd(), args = process.argv.slice(2);
try {
  const readiness = checkDrizzleToolchain(root);
  if (!readiness.ok) throw new Error(readiness.errors.join('; '));
  if (args.some((arg) => /^--config(?:=|$)/.test(arg))) throw new Error('Use the canonical drizzle.config.ts; alternative config requires a reviewed toolchain change');
  const outFlag = args.find((arg) => arg.startsWith('--out='));
  const outIndex = args.indexOf('--out');
  if (args.filter((arg) => arg === '--out' || arg.startsWith('--out=')).length > 1 || outFlag === '--out=') throw new Error('Ambiguous or empty output directory');
  if (outIndex >= 0 && !args[outIndex + 1]) throw new Error('Missing output directory');
  const output = resolve(root, outFlag ? outFlag.slice(6) : outIndex >= 0 ? args[outIndex + 1] : 'drizzle');
  const journal = join(output, 'meta/_journal.json');
  if (existsSync(journal)) {
    const legacy = JSON.parse(readFileSync(journal, 'utf8'));
    if (!Array.isArray(legacy.entries) || legacy.entries.length) throw new Error('Existing legacy migration history requires explicit compatibility review; no automatic conversion');
  }
  const result = spawnSync(process.execPath, [join(root, 'tools/drizzle/node_modules/drizzle-kit/bin.cjs'), 'generate', '--config=drizzle.config.ts', ...args], { cwd: root, stdio: 'inherit' });
  process.exitCode = result.status ?? 1;
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Generation prerequisite failed');
  process.exitCode = 1;
}

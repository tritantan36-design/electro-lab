import { readFileSync } from 'node:fs';
import { checkPerformanceBudget } from './performance-budget.mjs';

try {
  if (process.argv.length < 3) throw new Error('Usage: node scripts/check-performance-budget.mjs RUN_JSON...');
  let pass = true;
  for (const file of process.argv.slice(2)) {
    const result = checkPerformanceBudget(JSON.parse(readFileSync(file, 'utf8')));
    console.log(JSON.stringify({ file, ...result }, null, 2));
    pass &&= result.pass;
  }
  process.exitCode = pass ? 0 : 1;
} catch (error) { console.error(String(error)); process.exitCode = 2; }

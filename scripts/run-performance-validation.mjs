import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { checkPerformanceBudget } from './performance-budget.mjs';

const batch = process.argv[2] ?? new Date().toISOString().replace(/[^0-9]/g, '');
if (!/^[a-z0-9-]+$/.test(batch)) throw new Error('Invalid batch label');
const profile = process.argv.includes('--profile');
const count = profile ? 1 : 5;
mkdirSync('.release-work', { recursive: true });
const summaryFile = `.release-work/phase7i-${batch}-${profile ? 'profile' : 'suite'}.json`;
if (existsSync(summaryFile)) throw new Error('Refusing to overwrite suite evidence');
const suite = { batch, profile, startedAt: new Date().toISOString(), runs: [], noCodexHeavyParallelTasks: 'required by operator; runner launches only one benchmark child at a time' };
const runChild = (label, size) => new Promise((resolve, reject) => {
  const child = spawn(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', '--config', 'vitest.benchmark.config.ts'], {
    stdio: 'inherit', env: { ...process.env, PHASE_7I_RUN: label, PHASE_7I_SIZE: String(size), PHASE_7I_PROFILE: profile ? '1' : '0' },
  });
  child.on('error', reject);
  child.on('exit', code => code === 0 ? resolve() : reject(new Error(`Benchmark child ${label}: exit ${code}`)));
});

try {
  for (let i = 1; i <= count; i++) {
    const combined = { profile, run: i, sizes: [], processes: [] };
    for (const size of profile ? [10000] : [100, 1000, 10000]) {
      // New Vitest + new worker for EVERY size; 10000 never inherits smaller fixture heap.
      const label = `${batch}-${profile ? 'profile' : 'run-' + i}-${size}`;
      if (existsSync(`.release-work/phase7i-${label}.json`)) throw new Error('Child evidence already exists');
      console.log(`Cooling down 5s before fresh process ${label}`);
      await new Promise(resolve => setTimeout(resolve, 5000));
      await runChild(label, size);
      const evidence = JSON.parse(readFileSync(`.release-work/phase7i-${label}.json`, 'utf8'));
      combined.sizes.push(...evidence.sizes);
      combined.processes.push({ size, start: evidence.startEnvironment, end: evidence.endEnvironment, gc: evidence.gc, cleanup: evidence.databaseCleanup });
    }
    if (!profile) combined.budget = checkPerformanceBudget(combined);
    const file = `.release-work/phase7i-${batch}-${profile ? 'profile-combined' : 'run-' + i}.json`;
    writeFileSync(file, JSON.stringify(combined, null, 2), { flag: 'wx' });
    suite.runs.push({ run: i, file, ...(profile ? {} : { budget: combined.budget }) });
    console.log(`RUN ${i}: ${profile ? 'DIAGNOSTIC ONLY' : combined.budget.pass ? 'BUDGET PASS' : 'BUDGET FAIL'}; all slow samples retained`);
  }
  suite.finishedAt = new Date().toISOString();
  suite.allBudgetsPass = profile ? null : suite.runs.every(run => run.budget.pass);
  writeFileSync(summaryFile, JSON.stringify(suite, null, 2), { flag: 'wx' });
  console.log(summaryFile);
  // This launcher DOES explicitly assert budgets. CLI checker independently reads JSON.
  process.exitCode = profile || suite.allBudgetsPass ? 0 : 1;
} catch (error) {
  suite.error = String(error);
  writeFileSync(summaryFile, JSON.stringify(suite, null, 2), { flag: 'wx' });
  console.error(String(error)); process.exitCode = 2;
}

import { readFileSync, writeFileSync } from 'node:fs';
import { checkPerformanceBudget, summarizeSamples } from './performance-budget.mjs';

const batch = process.argv[2];
if (!/^[a-z0-9-]+$/.test(batch ?? '')) throw new Error('Usage: node scripts/analyze-performance-validation.mjs BATCH');
const suite = JSON.parse(readFileSync(`.release-work/phase7i-${batch}-suite.json`, 'utf8'));
const correlation = (a, b) => {
  const am = summarizeSamples(a).meanMs, bm = summarizeSamples(b).meanMs;
  const numerator = a.reduce((s, x, i) => s + (x - am) * (b[i] - bm), 0);
  const denominator = Math.sqrt(a.reduce((s, x) => s + (x - am) ** 2, 0) * b.reduce((s, x) => s + (x - bm) ** 2, 0));
  return denominator ? numerator / denominator : null;
};
const output = { batch, note: 'Post-process complete observer timeline: original raw files/sample-end preliminary GC tags are not overwritten. Correlation is not causation.', runs: [] };
for (const run of suite.runs) {
  const combined = JSON.parse(readFileSync(run.file, 'utf8'));
  const evidence = JSON.parse(readFileSync(`.release-work/phase7i-${batch}-run-${run.run}-10000.json`, 'utf8'));
  const start = evidence.startEnvironment, end = evidence.endEnvironment;
  const sumTimes = state => state.systemCpuTimes.reduce((acc, c) => ({ idle: acc.idle + c.idle, total: acc.total + c.user + c.nice + c.sys + c.idle + c.irq }), { total: 0, idle: 0 });
  const first = sumTimes(start), last = sumTimes(end);
  const operations = {};
  for (const [name, measured] of Object.entries(evidence.sizes[0].measurements)) {
    const gc = measured.raw.map(sample => evidence.gc.entries.filter(entry => entry.startTime < sample.endTime && entry.startTime + entry.duration > sample.startTime)
      .reduce((s, entry) => s + Math.min(sample.endTime, entry.startTime + entry.duration) - Math.max(sample.startTime, entry.startTime), 0));
    operations[name] = { medianMs: measured.medianMs, p95Ms: measured.p95Ms, firstFiveMedian: measured.firstFive.medianMs, lastFiveMedian: measured.lastFive.medianMs,
      gcOverlapMs: summarizeSamples(gc), gcTimingCorrelation: correlation(measured.samples, gc), gcOverlapBySample: gc };
  }
  output.runs.push({ run: run.run, budget: checkPerformanceBudget(combined), fixtureSha256: evidence.sizes[0].fixtureSha256,
    fingerprints: evidence.sizes[0].fingerprints, environment: { start, end, userCpuSeconds: (end.cpuUsage.user - start.cpuUsage.user) / 1e6,
      systemCpuSeconds: (end.cpuUsage.system - start.cpuUsage.system) / 1e6, systemCpuBusyPercent: (1 - (last.idle - first.idle) / (last.total - first.total)) * 100,
      gcCount: evidence.gc.entries.length, gcDurationMs: evidence.gc.entries.reduce((s, g) => s + g.duration, 0), gcKinds: [...new Set(evidence.gc.entries.map(g => g.kind))] }, operations });
}
const path = `.release-work/phase7i-${batch}-analysis.json`;
writeFileSync(path, JSON.stringify(output, null, 2), { flag: 'wx' });
console.log(path);

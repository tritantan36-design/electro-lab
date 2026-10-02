// Phase 7G budgets, unchanged. Shared by reporting/checker; no production imports.
export const PERFORMANCE_BUDGETS = Object.freeze({
  100: Object.freeze(Object.fromEntries(['recordsLoad', 'recordsFilter', 'insightsSingle', 'insightsAll', 'electrolyteComparison', 'parallelGroups', 'detail', 'backupSnapshotAndJson', 'csvPreparation'].map(name => [name, 20]))),
  1000: Object.freeze(Object.fromEntries(['recordsLoad', 'recordsFilter', 'insightsSingle', 'insightsAll', 'electrolyteComparison', 'parallelGroups', 'detail', 'backupSnapshotAndJson', 'csvPreparation'].map(name => [name, 120]))),
  10000: Object.freeze({ recordsLoad: 250, recordsFilter: 650, insightsSingle: 100, insightsAll: 600, electrolyteComparison: 20, parallelGroups: 50, detail: 5, backupSnapshotAndJson: 250, csvPreparation: 60 }),
});

export function summarizeSamples(samples) {
  if (!Array.isArray(samples) || !samples.length || samples.some(x => !Number.isFinite(x) || x < 0)) throw new Error('Invalid timing samples');
  const sorted = [...samples].sort((a, b) => a - b);
  const percentile = p => sorted[Math.ceil(p * sorted.length) - 1];
  const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
  const mid = Math.floor(sorted.length / 2);
  return { count: samples.length, minMs: sorted[0], medianMs: sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2,
    p90Ms: percentile(.9), p95Ms: percentile(.95), maxMs: sorted.at(-1), meanMs: mean,
    stddevMs: Math.sqrt(samples.reduce((sum, x) => sum + (x - mean) ** 2, 0) / samples.length) };
}

export function checkPerformanceBudget(evidence) {
  if (!Array.isArray(evidence?.sizes) || evidence.profile === true) throw new Error('Missing evidence / instrumented timings cannot certify budget');
  const rows = [];
  for (const [size, budgets] of Object.entries(PERFORMANCE_BUDGETS)) {
    const entries = evidence.sizes.filter(item => item.size === Number(size));
    if (entries.length !== 1) throw new Error(`Missing/duplicate size ${size}`);
    for (const [operation, budget] of Object.entries(budgets)) {
      const actual = entries[0].measurements?.[operation]?.p95Ms;
      if (!Number.isFinite(actual) || actual < 0) throw new Error(`Missing/invalid p95 ${size}/${operation}`);
      const samples = entries[0].measurements?.[operation]?.samples;
      if (samples && Math.abs(summarizeSamples(samples).p95Ms - actual) > 1e-6) throw new Error(`Reported/raw p95 mismatch ${size}/${operation}`);
      rows.push({ size: Number(size), operation, actualP95Ms: actual, budgetMs: budget, deltaMs: actual - budget, pass: actual <= budget });
    }
  }
  return { pass: rows.every(row => row.pass), rows };
}

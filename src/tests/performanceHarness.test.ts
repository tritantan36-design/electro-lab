import { describe, expect, it } from "vitest";
import { PERFORMANCE_BUDGETS, summarizeSamples, checkPerformanceBudget } from "../../scripts/performance-budget.mjs";
import { matchGc } from "../benchmarks/capacityMeasurements";
import { benchmarkProfilePlugin } from "../../scripts/benchmark-profile-plugin.mjs";

describe("Phase 7I diagnostic measurement, never production optimization", () => {
  it("nearest rank p95 includes slow samples, median/p90/max and population diagnostic SD are exact", () => {
    const samples = Array.from({ length: 20 }, (_, i) => i + 1);
    samples[19] = 100;
    expect(summarizeSamples(samples)).toMatchObject({ count: 20, minMs: 1, medianMs: 10.5, p90Ms: 18, p95Ms: 19, maxMs: 100, meanMs: 14.5 });
    expect(samples[19]).toBe(100);
  });
  it("rejects empty, nonfinite and negative samples", () => {
    for (const samples of [[], [NaN], [Infinity], [-1]]) expect(() => summarizeSamples(samples)).toThrow();
  });
  const fixture = () => ({ sizes: Object.entries(PERFORMANCE_BUDGETS).map(([size, budgets]) => ({ size: Number(size), measurements: Object.fromEntries(Object.entries(budgets).map(([op, value]) => [op, { p95Ms: value }])) })) });
  it("all original budgets and equality pass; small overrun fails with accurate delta", () => {
    const value = fixture();
    expect(checkPerformanceBudget(value).pass).toBe(true);
    value.sizes[2].measurements.recordsFilter.p95Ms += 1;
    expect(checkPerformanceBudget(value).rows.find(row => row.size === 10000 && row.operation === "recordsFilter")).toMatchObject({ pass: false, budgetMs: 650, deltaMs: 1 });
    expect(checkPerformanceBudget(value).pass).toBe(false);
  });
  it("missing sizes/operations, NaN, duplicate sizes or profiler runs fail closed", () => {
    expect(() => checkPerformanceBudget({ sizes: [] })).toThrow();
    const value = fixture();
    value.sizes[2].measurements.recordsLoad.p95Ms = NaN;
    expect(() => checkPerformanceBudget(value)).toThrow();
    expect(() => checkPerformanceBudget({ ...fixture(), profile: true })).toThrow();
    const duplicate = fixture(); duplicate.sizes.push(duplicate.sizes[0]);
    expect(() => checkPerformanceBudget(duplicate)).toThrow();
  });
  it("reported p95 cannot contradict the complete raw samples", () => {
    const value = fixture();
    Object.assign(value.sizes[0].measurements.recordsLoad, { samples: Array(20).fill(1) });
    expect(() => checkPerformanceBudget(value)).toThrow("Reported/raw p95 mismatch");
  });
  it("late delivered GC correlates by timestamps, clips overlap, excludes boundary-only events", () => {
    expect(matchGc([{ startTime: 5, duration: 10, kind: 1 }, { startTime: 20, duration: 2, kind: 4 }], 10, 20)).toEqual({ gcCount: 1, gcDurationMs: 5, gcKinds: [1] });
  });
  it("profiling transform targets only diagnostic modules and retains filter predicates/sort", () => {
    const plugin = benchmarkProfilePlugin();
    const transform = plugin.transform as (code: string, id: string) => { code: string } | null;
    expect(transform("export const value=1", "/src/ui/pages/CalculatePage.tsx")).toBeNull();
    const code = "export function applyRecordFilters(records: number[]) { return records.filter(x=>x>0).sort((a,b)=>a-b); }";
    const result = transform(code, "/src/features/experiments/filters.ts")!;
    expect(result.code).toContain("record filter predicates");
    expect(result.code).toContain("applyRecordFilters sort");
    expect(result.code).toContain("finally{__phase7iFinish();}");
  });
});

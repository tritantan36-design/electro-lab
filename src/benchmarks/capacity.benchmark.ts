import "fake-indexeddb/auto";
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { cpus, platform, release } from "node:os";
import { performance } from "node:perf_hooks";
import { expect, it } from "vitest";
import { db, getActiveRecords } from "@/src/database/db";
import { calculateExperiment } from "@/src/calculations";
import { defaultTemplates, defaultStandardCurves } from "@/src/features/templates/templates";
import { buildRecordsViewModel } from "@/src/viewmodels/recordsViewModel";
import { buildInsightsViewModel } from "@/src/viewmodels/insightsViewModel";
import { buildRecordDetailViewModel } from "@/src/viewmodels/recordDetailViewModel";
import { calculateParallelGroups } from "@/src/features/insights/parallel";
import { buildElectrolyteComparisonInsight } from "@/src/features/insights/electrolyteComparison";
import { readDatabaseSnapshot } from "@/src/features/backup/databaseSnapshot";
import { createBackupPayload } from "@/src/features/backup/backup";
import { recordsToFlatCsv } from "@/src/features/export/recordsExport";
import type { ExperimentInput, ExperimentRecord } from "@/src/types/domain";
import { environmentSnapshot, matchGc, measureStable, observeGc } from "./capacityMeasurements";
import { createProfileCollector } from "./capacityProfile";

// Fixed, synthetic and process-local fake IndexedDB only. Never opens browser/user data.
function fixture(size: number): ExperimentRecord[] {
  return Array.from({ length: size }, (_, i) => {
    const group = Math.floor(i / 3);
    const template = defaultTemplates[group % defaultTemplates.length];
    const standardCurve = defaultStandardCurves.find((curve) => curve.id === template.standardCurveId)!;
    const createdAt = new Date(Date.UTC(2026, 0, 1 + group % 28, 8, i % 3)).toISOString();
    const input: ExperimentInput = {
      reactionTemplateId: template.id, catalystName: `Material-${Math.floor(group / 4) % 20}`,
      potentialV: -0.6 - (Math.floor(group / 320) % 6) / 10,
      durationSeconds: 3600, chargeC: 300, signalValue: template.product === "oxime" ? 0.05 + i % 3 * 0.002 : 0.3 + i % 3 * 0.002,
      testMode: Math.floor(group / 80) % 2 ? "constant_charge" : "constant_time",
      experimentalConditions: { electrolyte: ["1 M KOH + 0.1 M KNO3", "0.1 M KOH + 0.01 M KNO3", "PBS + 0.1 M NaNO3", "1 M NaOH + 0.1 M NaNO2 + 60 μL CYC"][Math.floor(group / 80) % 4] },
    };
    const resultSnapshot = calculateExperiment({ input, template, standardCurve });
    if (!resultSnapshot) throw new Error("Invalid synthetic fixture");
    return {
      id: `synthetic-${i}`, reactionTemplateId: template.id, reactionTemplateName: template.name,
      catalystName: input.catalystName, potentialV: input.potentialV!, durationSeconds: 3600, chargeC: 300,
      signalValue: input.signalValue!, signalType: template.signalType, inputSnapshot: input,
      testMode: input.testMode, experimentalConditions: input.experimentalConditions,
      createdAt, updatedAt: createdAt, status: resultSnapshot.anomalyFlags.length ? "needsReview" : "normal",
      anomalyFlags: resultSnapshot.anomalyFlags, deletedAt: null,
      parameterSnapshot: { template, standardCurve }, resultSnapshot, revisionCount: 0,
      parallelGroupId: `group-${group}`, parallelIndex: i % 3 + 1,
    };
  });
}

it("records deterministic host-side capacity evidence without file delivery", async () => {
  const stable = Boolean(process.env.PHASE_7I_RUN);
  const profile = process.env.PHASE_7I_PROFILE === "1";
  const gc = stable ? observeGc() : null;
  const startEnvironment = stable ? environmentSnapshot() : null;
  const profiler = profile ? createProfileCollector() : null;
  if (profiler) globalThis.__phase7iProfile = profiler;
  const originalClone = globalThis.structuredClone;
  if (profiler) globalThis.structuredClone = <T>(value: T, options?: StructuredSerializeOptions): T => profiler.stage("structuredClone", () => originalClone(value, options));
  const evidence: Record<string, unknown> = { environment: { node: process.version, os: `${platform()} ${release()}`, cpu: cpus()[0]?.model, logicalCpus: cpus().length }, methodology: "one first-call cold sample, one untimed warmup, five warm samples; p95 nearest-rank. Cold is not fresh process/cache cold. No UI rendering/download; fake-indexeddb clone/query cost is host-only.", sizes: [] };
  if (stable) Object.assign(evidence, { profile, startEnvironment, methodology: "fresh process and DB; 3 warmups, 20 measured samples; full raw samples, nearest-rank p95; GC observer flush and environment sampling outside timer; profiler timings diagnostic only" });
  const sizes: unknown[] = [];
  try {
    if (stable) { await db.delete(); await db.open(); }
    const selectedSizes = stable ? [Number(process.env.PHASE_7I_SIZE)] : [100, 1000, 10000];
    if (selectedSizes.some(size => ![100, 1000, 10000].includes(size))) throw new Error("Invalid benchmark size");
    for (const size of selectedSizes) {
      const records = fixture(size);
      expect(new Set(records.map((record) => record.reactionTemplateId)).size).toBe(4);
      await db.transaction("rw", db.tables, async () => {
        for (const table of db.tables) await table.clear();
        await db.reactionTemplates.bulkPut(defaultTemplates);
        await db.standardCurves.bulkPut(defaultStandardCurves);
        await db.experimentRecords.bulkPut(records);
      });
      const filters = { reactionTemplateId: defaultTemplates[0].id, catalystName: "Material-0", timeRange: "all" as const, customStart: "", customEnd: "" };
      const now = new Date("2026-10-01T00:00:00Z");
      const operations: Record<string, () => unknown | Promise<unknown>> = {
        recordsLoad: () => getActiveRecords(),
        recordsFilter: () => buildRecordsViewModel({ records, templates: defaultTemplates, filters: { query: "", materialName: "", reactionTemplateId: "all", timeFilter: "all", customStart: "", customEnd: "", sort: "createdDesc", quickFilter: "all", showTrash: false } }),
        insightsSingle: () => buildInsightsViewModel({ records, templates: defaultTemplates, filters, now }),
        insightsAll: () => buildInsightsViewModel({ records, templates: defaultTemplates, filters: { ...filters, catalystName: "" }, now }),
        electrolyteComparison: () => buildElectrolyteComparisonInsight(records.filter((record) => record.reactionTemplateId === "no2-to-oxime" && record.catalystName === "Material-0")),
        parallelGroups: () => calculateParallelGroups(records),
        detail: () => buildRecordDetailViewModel(records[0], records),
        backupSnapshotAndJson: async () => {
          const snapshot = profiler ? await profiler.stageAsync("five-table snapshot read (includes clone)", () => readDatabaseSnapshot()) : await readDatabaseSnapshot();
          const payload = createBackupPayload({ ...snapshot, appVersion: "synthetic", versionCode: 1, buildId: "benchmark", settings: {}, createdAt: "2026-01-01T00:00:00Z" });
          return profiler ? profiler.stage("backup JSON serialization", () => JSON.stringify(payload)) : JSON.stringify(payload);
        },
        csvPreparation: () => recordsToFlatCsv(records),
      };
      const measurements: Record<string, unknown> = {};
      const fingerprints: Record<string, string> = {};
      for (const [name, operation] of Object.entries(operations)) {
        fingerprints[name] = createHash("sha256").update(JSON.stringify(await operation())).digest("hex");
      }
      for (const [name, operation] of Object.entries(operations)) {
        if (stable) {
          if (profile && profiler) {
            profiler.reset();
            const start = performance.now();
            const output = await operation();
            const elapsedMs = performance.now() - start;
            expect(createHash("sha256").update(JSON.stringify(output)).digest("hex")).toBe(fingerprints[name]);
            measurements[name] = { elapsedMs, spans: profiler.snapshot(), instrumented: true };
          } else measurements[name] = await measureStable(operation, gc!.entries);
          continue;
        }
        const once = async () => { const start = performance.now(); const result = await operation(); expect(result).toBeDefined(); return performance.now() - start; };
        const coldMs = await once();
        await once();
        const samples = [];
        for (let n = 0; n < 5; n++) samples.push(await once());
        const sorted = [...samples].sort((a, b) => a - b);
        measurements[name] = { coldMs, samples, medianMs: sorted[2], p95Ms: sorted[4] };
      }
      if (stable) {
        const baseline = JSON.parse(readFileSync(".release-work/phase7g-benchmark-after.json", "utf8"));
        const expected = baseline.sizes.find((item: { size: number }) => item.size === size);
        expect(fingerprints).toEqual(expected.fingerprints);
      }
      sizes.push({ size, recordCount: records.length, fixtureSha256: createHash("sha256").update(JSON.stringify(records)).digest("hex"), measurements, fingerprints });
    }
  } finally {
    db.close();
    if (stable) {
      await db.delete();
      await new Promise<void>(resolve => setImmediate(resolve));
      await new Promise<void>(resolve => setImmediate(resolve));
      // Observer delivery can lag a sample. Reconcile only after the complete GC timeline.
      for (const item of sizes as Array<{ measurements: Record<string, { raw?: Array<{ startTime: number; endTime: number }> }> }>) {
        for (const measurement of Object.values(item.measurements)) for (const sample of measurement.raw ?? []) Object.assign(sample, matchGc(gc!.entries, sample.startTime, sample.endTime));
      }
      Object.assign(evidence, { endEnvironment: environmentSnapshot(), gc: { availability: gc!.availability, entries: gc!.entries }, databaseCleanup: "closed and deleted; process-local fake-indexeddb" });
      gc!.stop();
      globalThis.__phase7iProfile = undefined;
      globalThis.structuredClone = originalClone;
    }
  }
  evidence.sizes = sizes;
  if (stable) {
    const label = process.env.PHASE_7I_RUN!;
    if (!/^[a-z0-9-]+$/.test(label)) throw new Error("Invalid evidence label");
    mkdirSync(".release-work", { recursive: true });
    const target = `.release-work/phase7i-${label}.json`;
    if (existsSync(target)) throw new Error("Refusing to overwrite benchmark evidence");
    writeFileSync(target, JSON.stringify(evidence, null, 2), { flag: "wx" });
    console.log(`${target}: exact 7G fingerprints PASS; ${profile ? "diagnostic profiling only" : "20 raw samples per operation; budget checked separately"}`);
    return;
  }
  if (process.env.PHASE_7G_BENCH_LABEL === "after") {
    const before = JSON.parse(readFileSync(".release-work/phase7g-benchmark-before.json", "utf8"));
    expect(sizes.map((item) => (item as { fingerprints: unknown }).fingerprints)).toEqual(before.sizes.map((item: { fingerprints: unknown }) => item.fingerprints));
  }
  const label = process.env.PHASE_7G_BENCH_LABEL ?? "baseline";
  if (!/^[a-z0-9-]+$/.test(label)) throw new Error("Invalid evidence label");
  mkdirSync(".release-work", { recursive: true });
  writeFileSync(`.release-work/phase7g-benchmark-${label}.json`, JSON.stringify(evidence, null, 2));
  console.log(JSON.stringify(evidence, null, 2));
});

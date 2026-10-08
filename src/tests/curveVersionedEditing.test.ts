import "fake-indexeddb/auto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/src/database/db";
import { saveStandardCurveCommand, setDefaultStandardCurveCommand } from "@/src/application/standardCurves/standardCurveCommands";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import { buildStandardCurveSnapshot, resolveCalculationCurve } from "@/src/features/standardCurves/curves";
import { buildFittedStandardCurve } from "@/src/features/standardCurves/lifecycle";
import { createBackupPayload, validateBackup } from "@/src/features/backup/backup";
import { replaceDatabaseFromBackup } from "@/src/features/backup/restore";
import { insightFixture } from "./fixtures/phase7eData";
import type { StandardCurve } from "@/src/types/domain";
import { calculateExperimentReplicates } from "@/src/calculations/replicates";

const base = defaultStandardCurves.find((item) => item.type === "ammonia")!;
function derived(id: string, source = base, patch: Partial<StandardCurve> = {}): StandardCurve {
  return { ...structuredClone(source), id, parentCurveId: source.id, slope: source.slope + .01, isDefault: true, createdAt: "2026-10-08T00:00:00.000Z", ...patch };
}
describe("immutable versioned curve persistence", () => {
  beforeAll(async () => { await db.delete(); await db.open(); });
  beforeEach(async () => { await db.standardCurves.clear(); await db.experimentRecords.clear(); await db.standardCurves.bulkPut(structuredClone(defaultStandardCurves)); });
  afterAll(async () => { db.close(); await db.delete(); });

  it("current v2 derives v3 with a new ID; only the old current marker changes", async () => {
    const v2 = { ...base, version: 2 }; await db.standardCurves.put(v2);
    expect((await saveStandardCurveCommand(derived("v3", v2), true)).ok).toBe(true);
    expect(await db.standardCurves.get(base.id)).toEqual({ ...v2, isDefault: false });
    expect(await db.standardCurves.get("v3")).toMatchObject({ id: "v3", version: 3, parentCurveId: base.id, isDefault: true });
  });
  it("historical derivation retains the source byte-for-byte and retains previous current parameters", async () => {
    const historical = { ...base, id: "v1-history", isDefault: false };
    await db.standardCurves.put(historical);
    await saveStandardCurveCommand(derived("from-history", historical), true);
    expect(await db.standardCurves.get(historical.id)).toEqual(historical);
    expect(await db.standardCurves.get(base.id)).toEqual({ ...base, isDefault: false });
    expect((await db.standardCurves.get("from-history"))?.parentCurveId).toBe(historical.id);
  });
  it("rejects overwrites and repeat submissions without duplicate versions", async () => {
    const old = await db.standardCurves.get(base.id);
    expect((await saveStandardCurveCommand({ ...base, slope: 99 }, true)).ok).toBe(false);
    expect(await db.standardCurves.get(base.id)).toEqual(old);
    const candidate = derived("retry");
    const results = await Promise.all([saveStandardCurveCommand(candidate, true), saveStandardCurveCommand(candidate, true)]);
    expect(results.filter((item) => item.ok)).toHaveLength(1);
    expect((await db.standardCurves.toArray()).filter((item) => item.id === "retry")).toHaveLength(1);
  });
  it("allocates unique versions for concurrent new IDs inside the existing transaction", async () => {
    await Promise.all([saveStandardCurveCommand(derived("parallel-a"), true), saveStandardCurveCommand(derived("parallel-b"), true)]);
    const items = (await db.standardCurves.toArray()).filter((item) => item.type === "ammonia");
    expect(new Set(items.map((item) => item.version)).size).toBe(items.length);
    expect(items.filter((item) => item.isDefault)).toHaveLength(1);
  });
  it("rolls back demotion when insertion fails midway through the real Dexie transaction", async () => {
    const before = await db.standardCurves.toArray();
    const fail = (_key: string | number, item: StandardCurve) => { if (item.id === "injected-failure") throw new Error("injected insert failure"); };
    db.standardCurves.hook("creating").subscribe(fail);
    try { await expect(saveStandardCurveCommand(derived("injected-failure"), true)).rejects.toThrow("injected insert failure"); }
    finally { db.standardCurves.hook("creating").unsubscribe(fail); }
    expect(await db.standardCurves.toArray()).toEqual(before);
  });
  it("invalid, missing-source and wrong-peak derivations leave all groups unchanged", async () => {
    const before = await db.standardCurves.toArray();
    for (const candidate of [derived("invalid", base, { slope: 0 }), derived("missing", base, { parentCurveId: "missing" }), derived("wrong-peak", defaultStandardCurves.find((item) => item.oximeNmrPeak === "1.35")!, { oximeNmrPeak: "1.95" })]) {
      expect((await saveStandardCurveCommand(candidate, true)).ok).toBe(false);
    }
    expect(await db.standardCurves.toArray()).toEqual(before);
  });
  it.each(defaultStandardCurves.filter((item) => item.type !== "oxime" || item.oximeNmrPeak))("isolates the current group for $id", async (source) => {
    const before = await db.standardCurves.toArray();
    await saveStandardCurveCommand(derived(`new-${source.id}`, source), true);
    const items = await db.standardCurves.toArray();
    expect(resolveCalculationCurve(items, source.type!, undefined, source.oximeNmrPeak)?.id).toBe(`new-${source.id}`);
    for (const other of before.filter((item) => item.id !== source.id)) expect(await db.standardCurves.get(other.id)).toEqual(other);
    expect(resolveCalculationCurve(items, source.type!, "missing", source.oximeNmrPeak)).toBeNull();
    const wrongType = source.type === "ammonia" ? "nitrite" : "ammonia";
    expect(resolveCalculationCurve(items, wrongType, `new-${source.id}`)).toBeNull();
  });
  it("fitted derivation preserves source points and snapshots across two historical experiments and backup restore", async () => {
    const source = buildFittedStandardCurve({ type: "ammonia", name: "真实标准点", analyte: "NH3-N", signalType: "absorbance", signalUnit: "Abs", concentrationUnit: "mg-N/L", points: [{ id: "p0", concentration: 0, signal: .05, isBlank: true }, { id: "p1", concentration: 1, signal: .35 }, { id: "p2", concentration: 2, signal: .65 }], establishedAt: "2026-10-08T00:00:00.000Z", version: 2 });
    await db.standardCurves.put(source);
    const records = [base, source].map((curve, index) => {
      const record = insightFixture(`version-record-${index}`, 20);
      const template = defaultTemplates.find((item) => item.id === "no3-to-nh3")!;
      record.reactionTemplateId = record.inputSnapshot.reactionTemplateId = template.id;
      record.reactionTemplateName = template.name;
      record.signalType = template.signalType;
      record.inputSnapshot.standardCurveId = curve.id;
      record.parameterSnapshot.template = structuredClone(template);
      record.parameterSnapshot.standardCurve = structuredClone(curve);
      record.parameterSnapshot.standardCurveSnapshot = buildStandardCurveSnapshot(curve);
      const calculation = calculateExperimentReplicates({ input: record.inputSnapshot, template, standardCurve: curve })!;
      record.resultSnapshot = calculation.result;
      record.resultSummary = calculation.resultSummary;
      record.replicateResults = calculation.replicateResults;
      record.signalStatistics = calculation.signalStatistics;
      record.signalValue = record.signalValues?.[0] ?? undefined;
      return record;
    });
    await db.experimentRecords.bulkPut(records);
    const previous = await db.experimentRecords.toArray();
    const candidate = derived("new-fitted", source, { points: source.points!.map((point) => ({ ...point, signal: point.signal + .01 })) });
    await saveStandardCurveCommand(candidate, true);
    expect(await db.standardCurves.get(source.id)).toEqual(source);
    expect(await db.experimentRecords.toArray()).toEqual(previous);
    const curves = await db.standardCurves.toArray();
    const backup = createBackupPayload({ appVersion: "1.0.60", versionCode: 61, buildId: "test", records: previous, curves, revisions: [], templates: defaultTemplates, settings: { theme: "system", curveR2WarningThreshold: .99 } });
    expect(validateBackup(backup).errors).toEqual([]);
    await replaceDatabaseFromBackup(backup);
    expect(await db.standardCurves.toArray()).toEqual(curves);
    // Supported historical containers gain compatible replicate metadata on restore;
    // the saved identities, parameters and scientific result snapshots must not change.
    const restored = await db.experimentRecords.toArray();
    for (const record of previous) {
      const item = restored.find((value) => value.id === record.id)!;
      expect(item.parameterSnapshot).toEqual(record.parameterSnapshot);
      expect(item.inputSnapshot).toEqual(record.inputSnapshot);
      expect(item.resultSnapshot).toEqual(record.resultSnapshot);
      expect(item.resultSummary).toEqual(record.resultSummary);
    }
  });
  it("manual set-current remains available without changing saved scientific values or timestamps", async () => {
    await saveStandardCurveCommand(derived("manual-switch"), true);
    const before = await db.standardCurves.get(base.id);
    expect((await setDefaultStandardCurveCommand(base.id)).ok).toBe(true);
    expect(await db.standardCurves.get(base.id)).toEqual({ ...before, isDefault: true, status: "active", isActive: true, archivedAt: null });
  });
});

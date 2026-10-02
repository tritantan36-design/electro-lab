import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { calculateExperiment } from "@/src/calculations";
import { restoreExperimentRevision } from "@/src/application/experiments/experimentCommands";
import { activateStandardCurveCommand, deactivateStandardCurveCommand, deleteStandardCurveCommand, saveStandardCurveCommand, setDefaultStandardCurveCommand } from "@/src/application/standardCurves/standardCurveCommands";
import { db, ensureSeedData, getCurves, getTemplates } from "@/src/database/db";
import { persistNewExperimentRecord, setExperimentDeletedAt } from "@/src/database/repositories/experimentRepository";
import { persistReactionTemplate } from "@/src/database/repositories/reactionTemplateRepository";
import { createBackupPayload, validateBackup } from "@/src/features/backup/backup";
import { readDatabaseSnapshot } from "@/src/features/backup/databaseSnapshot";
import { replaceDatabaseFromBackup } from "@/src/features/backup/restore";
import { buildRevision } from "@/src/features/experiments/records";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import type { ExperimentDraft, ExperimentInput, ExperimentRecord, ExperimentRevision, StandardCurve } from "@/src/types/domain";

const template = defaultTemplates.find((item) => item.id === "no3-to-nh3")!;
const curve = defaultStandardCurves.find((item) => item.id === template.standardCurveId)!;
const date = "2026-09-30T00:00:00.000Z";
const input: ExperimentInput = { reactionTemplateId: template.id, standardCurveId: curve.id, catalystName: "Bi", potentialV: -1, durationSeconds: 3600, chargeC: 100, signalValue: 0.4 };

function record(id = "exp-7a"): ExperimentRecord {
  return { id, reactionTemplateId: template.id, reactionTemplateName: template.name, catalystName: "Bi", potentialV: -1, durationSeconds: 3600, chargeC: 100, signalValue: 0.4, signalType: "absorbance", createdAt: date, updatedAt: date, status: "normal", anomalyFlags: [], inputSnapshot: structuredClone(input), parameterSnapshot: { template: structuredClone(template), standardCurve: structuredClone(curve) }, resultSnapshot: calculateExperiment({ input, template, standardCurve: curve }), revisionCount: 0 };
}

function draft(): ExperimentDraft {
  return { ...structuredClone(input), id: "active", catalystName: "", chargeC: null, signalValues: [null, 0.4], updatedAt: date };
}

function revision(snapshot: ExperimentRecord, number = 1): ExperimentRevision {
  return buildRevision({ id: `rev-${number}`, experimentId: snapshot.id, revisionNumber: number, actionType: number === 1 ? "created" : "edited", changedAt: date, changedFields: ["initial"], afterSnapshot: snapshot });
}

function payload() {
  const snapshot = record();
  return createBackupPayload({ appVersion: "1.0.58", versionCode: 59, buildId: "test-7a", records: [snapshot], curves: structuredClone(defaultStandardCurves), templates: structuredClone(defaultTemplates), revisions: [revision(snapshot)], settings: {}, drafts: [draft()], includeDrafts: true, createdAt: date });
}

function legacy() {
  const current = payload();
  return { dataVersion: 4, exportedAt: date, records: current.data.experiments, curves: current.data.standardCurves, templates: current.data.reactionTemplates, revisions: current.data.experimentRevisions, drafts: current.data.drafts };
}

async function exported() {
  const data = await readDatabaseSnapshot();
  return createBackupPayload({ appVersion: "test", versionCode: 59, buildId: "test", ...data, settings: {}, includeDrafts: true });
}

async function restore(target = "rev-1") {
  return restoreExperimentRevision({ experimentId: "exp-7a", revisionId: target, changeReason: "test", appVersion: "test", buildId: "test" });
}

describe("Phase 7A real database integrity", () => {
  beforeAll(async () => { await db.delete(); await db.open(); });
  beforeEach(async () => {
    await db.transaction("rw", db.tables, async () => { for (const table of db.tables) await table.clear(); });
  });
  afterAll(async () => { db.close(); await db.delete(); });

  it.each([
    ["current", () => payload()],
    ["dataVersion 4", () => legacy()],
    ["early missing app markers", () => ({ ...payload(), app: undefined, backupVersion: undefined })],
    ["current envelope with supported older revision snapshots", () => {
      const value = payload();
      const snapshot = value.data.experimentRevisions[0].afterSnapshot!;
      delete (snapshot as Partial<ExperimentRecord>).revisionCount;
      delete (snapshot as Partial<ExperimentRecord>).inputSnapshot;
      delete (snapshot as Partial<ExperimentRecord>).anomalyFlags;
      return value;
    }],
    ["legacy pre-snapshot fields", () => {
      const value = legacy();
      for (const snapshot of [value.records[0], value.revisions[0].afterSnapshot!]) {
        delete (snapshot as Partial<ExperimentRecord>).inputSnapshot;
        delete (snapshot as Partial<ExperimentRecord>).anomalyFlags;
        delete (snapshot as Partial<ExperimentRecord>).revisionCount;
      }
      return value;
    }],
    ["legacy single signal and missing curve metadata/peak", () => {
      const value = legacy();
      value.records[0].signalValues = undefined;
      value.records[0].testMode = undefined;
      for (const item of value.curves) { item.type = undefined; item.status = undefined; item.sourceType = undefined; item.oximeNmrPeak = undefined; }
      return value;
    }],
  ])("A01 valid %s → restore → export → validate; preserve unknown provenance and draft", async (_name, create) => {
    const value = create();
    expect(validateBackup(value).errors).toEqual([]);
    await replaceDatabaseFromBackup(value);
    const result = await exported();
    expect(validateBackup(result).errors).toEqual([]);
    expect(result.data.experiments[0].calculationProvenance).toBeUndefined();
    expect(result.data.experiments[0].creationProvenance).toBeUndefined();
    expect(result.data.drafts).toEqual([draft()]);
    expect(result.data.experiments[0].resultSnapshot).toEqual(record().resultSnapshot);
  });

  type MutableBackup = ReturnType<typeof payload>;
  const invalidCases: Array<[string, (value: MutableBackup) => void]> = [
    ["curve ID only", (value) => { value.data.standardCurves[0] = { id: curve.id } as StandardCurve; }],
    ["missing slope", (value) => { delete (value.data.standardCurves[0] as Partial<StandardCurve>).slope; }],
    ["missing intercept", (value) => { delete (value.data.standardCurves[0] as Partial<StandardCurve>).intercept; }],
    ["invalid curve type", (value) => { value.data.standardCurves[0].type = "invalid" as StandardCurve["type"]; }],
    ["invalid Oxime peak", (value) => { value.data.standardCurves[2].oximeNmrPeak = "9" as StandardCurve["oximeNmrPeak"]; }],
    ["draft ID only", (value) => { value.data.drafts = [{ id: "active" } as ExperimentDraft]; }],
    ["required null number", (value) => { value.data.experiments[0].chargeC = null as unknown as number; }],
    ["draft NaN", (value) => { value.data.drafts![0].chargeC = NaN; }],
    ["draft Infinity", (value) => { value.data.drafts![0].potentialV = Infinity; }],
    ["draft invalid reaction", (value) => { value.data.drafts![0].reactionTemplateId = "invalid"; }],
    ["draft missing update date", (value) => { value.data.drafts![0].updatedAt = null as unknown as string; }],
    ["draft invalid mode", (value) => { value.data.drafts![0].testMode = "invalid" as ExperimentInput["testMode"]; }],
    ["draft bad overrides", (value) => { value.data.drafts![0].parameterOverrides = { dilutionFactor: -1 }; }],
    ["malformed revision snapshot", (value) => { value.data.experimentRevisions[0].afterSnapshot = { id: "exp-7a" } as ExperimentRecord; }],
    ["revision mismatched snapshot", (value) => { value.data.experimentRevisions[0].afterSnapshot!.id = "different"; }],
    ["nested input ID only", (value) => { value.data.experiments[0].inputSnapshot = { reactionTemplateId: template.id } as ExperimentInput; }],
    ["nested signal wrong type", (value) => { value.data.experiments[0].inputSnapshot.signalValues = ["bad" as unknown as number]; }],
    ["nested conditions", (value) => { value.data.experiments[0].experimentalConditions = { electrolyte: 2 as unknown as string }; }],
    ["nested snapshot slope", (value) => { value.data.experiments[0].parameterSnapshot.standardCurve.slope = null as unknown as number; }],
    ["nested result null", (value) => { value.data.experiments[0].resultSnapshot!.yieldRate = null as unknown as number; }],
    ["nested provenance", (value) => { value.data.experiments[0].calculationProvenance = { appVersion: "old" } as ExperimentRecord["calculationProvenance"]; }],
    ["invalid template substrate", (value) => { value.data.reactionTemplates[0].substrate = "bad" as typeof template.substrate; }],
    ["invalid template owner", (value) => { value.data.settings.reactionElectrolyteTemplates = { bogus: [] } as unknown as NonNullable<MutableBackup["data"]["settings"]["reactionElectrolyteTemplates"]>; }],
    ["future database", (value) => { value.databaseVersion = 7; }],
  ];

  it.each(invalidCases)("A01 rejects %s before changing any of five database tables", async (_name, mutate) => {
    await replaceDatabaseFromBackup(payload());
    const before = await readDatabaseSnapshot();
    const invalid = payload(); mutate(invalid);
    expect(validateBackup(invalid).ok).toBe(false);
    await expect(replaceDatabaseFromBackup(invalid)).rejects.toMatchObject({ phase: "validation" });
    expect(await readDatabaseSnapshot()).toEqual(before);
    const historical = { ...legacy(), records: invalid.data.experiments, curves: invalid.data.standardCurves, templates: invalid.data.reactionTemplates, revisions: invalid.data.experimentRevisions, drafts: invalid.data.drafts, dataVersion: invalid.databaseVersion };
    // Settings belong to the current contract only; legacy exports never included them.
    if (_name !== "invalid template owner") {
      expect(validateBackup(historical).ok).toBe(false);
      await expect(replaceDatabaseFromBackup(historical)).rejects.toMatchObject({ phase: "validation" });
      expect(await readDatabaseSnapshot()).toEqual(before);
    }
  });

  it.each([0, -1, 7, "4", null, NaN])("A01 rejects unsupported/malformed legacy dataVersion %s", (dataVersion) => {
    expect(validateBackup({ ...legacy(), dataVersion }).ok).toBe(false);
  });

  it("A01 rejects malformed legacy containers instead of silently dropping them", () => {
    for (const key of ["curves", "templates", "revisions", "drafts"]) expect(validateBackup({ ...legacy(), [key]: {} }).ok).toBe(false);
  });

  it("A02 same-target concurrent restores allocate distinct revisions and export valid history", async () => {
    await replaceDatabaseFromBackup(payload());
    const results = await Promise.all([restore(), restore()]);
    expect(results.every((result) => result.ok)).toBe(true);
    const out = await exported();
    expect(out.data.experimentRevisions.map((item) => item.revisionNumber).sort()).toEqual([1, 2, 3]);
    expect(out.data.experiments[0].revisionCount).toBe(2);
    expect(validateBackup(out).errors).toEqual([]);
  });

  it("A02 different-target concurrent restores retain both transitions; last transaction determines current snapshot", async () => {
    const value = payload();
    const second = record(); second.catalystName = "Second"; second.revisionCount = 1;
    value.data.experiments = [second]; value.data.experimentRevisions.push(revision(second, 2));
    await replaceDatabaseFromBackup(value);
    expect((await Promise.all([restore("rev-1"), restore("rev-2")])).every((result) => result.ok)).toBe(true);
    const out = await exported();
    const revisions = out.data.experimentRevisions.sort((a, b) => a.revisionNumber! - b.revisionNumber!);
    expect(revisions.map((item) => item.revisionNumber)).toEqual([1, 2, 3, 4]);
    expect(revisions[3].beforeSnapshot?.catalystName).toBe(revisions[2].afterSnapshot?.catalystName);
    expect(out.data.experiments[0].catalystName).toBe(revisions[3].afterSnapshot?.catalystName);
    expect(out.data.experiments[0].revisionCount).toBe(3);
    expect(validateBackup(out).errors).toEqual([]);
  });

  it.each([true, false])("A02 restore/soft-delete race does not resurrect records (delete first %s)", async (deleteFirst) => {
    await replaceDatabaseFromBackup(payload());
    const deleting = () => setExperimentDeletedAt("exp-7a", date, date);
    await Promise.all(deleteFirst ? [deleting(), restore()] : [restore(), deleting()]);
    expect((await db.experimentRecords.get("exp-7a"))?.deletedAt).toBe(date);
    expect(validateBackup(await exported()).errors).toEqual([]);
  });

  it("A02 derived edit/save and restore remain independent transactions with valid histories", async () => {
    await replaceDatabaseFromBackup(payload());
    const derived = { ...record("derived"), sourceExperimentId: "exp-7a", derivedFromRecordId: "exp-7a" };
    await Promise.all([restore(), persistNewExperimentRecord({ record: derived, revisionId: "derived-revision", appVersion: "test", buildId: "test" })]);
    const out = await exported();
    expect(out.data.experiments).toHaveLength(2);
    expect(out.data.experimentRevisions.filter((item) => item.experimentId === "derived")).toHaveLength(1);
    expect(validateBackup(out).errors).toEqual([]);
  });

  it.each(["record", "revision"])("A02 injected %s write failure rolls back records and revisions", async (where) => {
    await replaceDatabaseFromBackup(payload());
    const before = await readDatabaseSnapshot();
    const fail = () => { throw new Error("injected restore failure"); };
    if (where === "record") db.experimentRecords.hook("updating").subscribe(fail);
    else db.experimentRevisions.hook("creating").subscribe(fail);
    try { await expect(restore()).rejects.toThrow("injected restore failure"); }
    finally {
      if (where === "record") db.experimentRecords.hook("updating").unsubscribe(fail);
      else db.experimentRevisions.hook("creating").unsubscribe(fail);
    }
    expect(await readDatabaseSnapshot()).toEqual(before);
  });

  it("A02 rejects corrupt target snapshots and cross-experiment revisions without writes", async () => {
    await replaceDatabaseFromBackup(payload());
    const bad = revision(record(), 2); bad.afterSnapshot!.inputSnapshot.chargeC = "bad" as unknown as number;
    await db.experimentRevisions.put(bad);
    const before = await readDatabaseSnapshot();
    expect((await restore("rev-2")).ok).toBe(false);
    expect(await readDatabaseSnapshot()).toEqual(before);
    await db.experimentRevisions.update("rev-2", { experimentId: "other" });
    expect((await restore("rev-2")).ok).toBe(false);
  });

  it("A02 restores pre-snapshot history with missing revision numbers without fabricating calculation provenance", async () => {
    await replaceDatabaseFromBackup(payload());
    const old = record();
    delete (old as Partial<ExperimentRecord>).inputSnapshot;
    delete (old as Partial<ExperimentRecord>).revisionCount;
    delete (old as Partial<ExperimentRecord>).anomalyFlags;
    const oldRevision = revision(old);
    delete oldRevision.revisionNumber;
    await db.experimentRevisions.put(oldRevision);
    await db.experimentRecords.put(old);
    expect((await restore()).ok).toBe(true);
    const out = await exported();
    expect(out.data.experimentRevisions.find((item) => item.actionType === "restored")?.revisionNumber).toBe(2);
    expect(out.data.experiments[0].creationProvenance).toBeUndefined();
    expect(out.data.experiments[0].calculationProvenance).toBeUndefined();
    expect(validateBackup(out).errors).toEqual([]);
  });

  it("A03 explicit first initialization supplies templates and both Oxime peaks; subsequent reads perform no writes", async () => {
    expect(await getCurves()).toEqual([]); expect(await getTemplates()).toEqual([]);
    await ensureSeedData();
    const before = await readDatabaseSnapshot();
    expect(before.templates.map((item) => item.id).sort()).toEqual(defaultTemplates.map((item) => item.id).sort());
    expect(before.curves.filter((item) => item.type === "oxime").map((item) => item.oximeNmrPeak).sort()).toEqual(["1.35", "1.95"]);
    const updating = vi.fn(); const creating = vi.fn();
    db.standardCurves.hook("updating").subscribe(updating); db.standardCurves.hook("creating").subscribe(creating);
    db.reactionTemplates.hook("updating").subscribe(updating); db.reactionTemplates.hook("creating").subscribe(creating);
    try { await Promise.all([getCurves(), getCurves(), getTemplates(), ensureSeedData(), ensureSeedData()]); }
    finally {
      db.standardCurves.hook("updating").unsubscribe(updating); db.standardCurves.hook("creating").unsubscribe(creating);
      db.reactionTemplates.hook("updating").unsubscribe(updating); db.reactionTemplates.hook("creating").unsubscribe(creating);
    }
    expect(updating).not.toHaveBeenCalled(); expect(creating).not.toHaveBeenCalled();
    expect(await readDatabaseSnapshot()).toEqual(before);
  });

  it("A03 delayed stale refresh cannot overwrite a concurrent current-curve selection", async () => {
    await ensureSeedData();
    const candidate = { ...curve, id: "candidate", isDefault: false };
    await db.standardCurves.put(candidate);
    let release!: () => void; let captured!: () => void;
    const waiting = new Promise<void>((resolve) => { release = resolve; });
    const started = new Promise<void>((resolve) => { captured = resolve; });
    const original = db.standardCurves.toArray.bind(db.standardCurves);
    const spy = vi.spyOn(db.standardCurves, "toArray").mockImplementationOnce((() => Dexie.Promise.resolve(original().then(async (values) => { captured(); await waiting; return values; }))) as typeof db.standardCurves.toArray);
    const refreshing = getCurves();
    try { await started; expect((await setDefaultStandardCurveCommand(candidate.id)).ok).toBe(true); release(); await refreshing; }
    finally { release(); spy.mockRestore(); }
    expect((await db.standardCurves.get(candidate.id))?.isDefault).toBe(true);
    expect((await db.standardCurves.get(curve.id))?.isDefault).toBe(false);
  });

  it("A03 concurrent reads preserve create/current/activate/deactivate/delete lifecycle commands", async () => {
    await ensureSeedData();
    const candidate = { ...curve, id: "candidate", isDefault: false };
    await Promise.all([getCurves(), saveStandardCurveCommand(candidate, true)]);
    const historical = { ...curve, id: "historical", isDefault: false, isActive: false, status: "archived" as const };
    await db.standardCurves.put(historical);
    await Promise.all([getCurves(), activateStandardCurveCommand(historical.id)]);
    expect((await db.standardCurves.get(historical.id))?.isActive).toBe(true);
    await Promise.all([getCurves(), deactivateStandardCurveCommand(historical.id)]);
    expect((await db.standardCurves.get(historical.id))?.isActive).toBe(false);
    await Promise.all([getCurves(), deleteStandardCurveCommand(historical.id)]);
    expect(await db.standardCurves.get(historical.id)).toBeUndefined();
    expect((await db.standardCurves.get(candidate.id))?.isDefault).toBe(true);
  });

  it("A03 missing-seed initialization preserves custom current curves, inactive defaults and template edits", async () => {
    const custom = { ...curve, id: "custom", isDefault: true };
    const inactive = { ...defaultStandardCurves[1], isDefault: false, isActive: false, status: "archived" as const };
    const edited = { ...template, name: "Edited", dilutionFactor: 900 };
    await db.standardCurves.bulkPut([custom, inactive]); await db.reactionTemplates.put(edited);
    await ensureSeedData(); await ensureSeedData();
    expect(await db.standardCurves.get(custom.id)).toEqual(custom);
    expect(await db.standardCurves.get(inactive.id)).toEqual(inactive);
    expect((await db.standardCurves.get(curve.id))?.isDefault).toBe(false);
    await Promise.all([getTemplates(), persistReactionTemplate({ ...edited, name: "Last edit" })]);
    expect((await db.reactionTemplates.get(template.id))?.name).toBe("Last edit");
  });

  it("A03 legacy Oxime migration is idempotent and does not replace archived or user-edited state", async () => {
    const oxime = { ...defaultStandardCurves.find((item) => item.type === "oxime")!, id: "curve-oxime-default", oximeNmrPeak: undefined, status: undefined, name: "Legacy user name" };
    await db.standardCurves.put(oxime);
    await ensureSeedData();
    const migrated = await db.standardCurves.get(oxime.id);
    expect(migrated).toMatchObject({ name: "Legacy user name", status: "archived", isDefault: false, isActive: false, slope: oxime.slope, intercept: oxime.intercept });
    await ensureSeedData(); await getCurves();
    expect(await db.standardCurves.get(oxime.id)).toEqual(migrated);
    expect((await getCurves()).filter((item) => item.type === "oxime" && item.isDefault).map((item) => item.oximeNmrPeak).sort()).toEqual(["1.35", "1.95"]);
  });
});

import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { calculateExperiment } from "@/src/calculations";
import { db } from "@/src/database/db";
import { persistNewExperimentRecord } from "@/src/database/experimentRecords";
import { createBackupPayload, validateBackup } from "@/src/features/backup/backup";
import { readDatabaseSnapshot } from "@/src/features/backup/databaseSnapshot";
import { normalizeExperimentRecord } from "@/src/compatibility/experimentRecord";
import { BackupRestoreError, replaceDatabaseFromBackup } from "@/src/features/backup/restore";
import { setDefaultStandardCurveCommand } from "@/src/application/standardCurves/standardCurveCommands";
import {
  deleteExperimentDraft,
  getExperimentDraft,
  getExperimentRecord,
  getExperimentRecordsByIds,
  listAllExperimentRevisions,
  persistExperimentDraft,
  persistExperimentRecord,
  persistExperimentRecords,
  setExperimentDeletedAt,
} from "@/src/database/repositories/experimentRepository";
import { persistReactionTemplate } from "@/src/database/repositories/reactionTemplateRepository";
import { buildCopiedExperimentInput, buildRevision, changedExperimentFields, revisionBelongsToExperiment } from "@/src/features/experiments/records";
import { buildCalculationSnapshot, buildParameterSnapshot } from "@/src/features/experiments/snapshots";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import type { ExperimentDraft, ExperimentInput, ExperimentRecord, ExperimentRevision } from "@/src/types/domain";
import { buildExperimentProvenance } from "@/src/versioning/provenance";

const template = defaultTemplates[0];
const curve = defaultStandardCurves.find((item) => item.id === template.standardCurveId)!;

function makeRecord(id: string, chargeC = 320, sourceExperimentId?: string): ExperimentRecord {
  const input: ExperimentInput = {
    reactionTemplateId: template.id,
    standardCurveId: curve.id,
    catalystName: "Bi-CeOx",
    potentialV: -1.2,
    durationSeconds: 5400,
    chargeC,
    signalValues: [0.426],
    signalValue: 0.426,
    sourceExperimentId,
  };
  const result = calculateExperiment({ input, template, standardCurve: curve });
  if (!result) throw new Error("fixture calculation failed");
  return {
    id,
    reactionTemplateId: template.id,
    reactionTemplateName: template.name,
    catalystName: input.catalystName,
    potentialV: input.potentialV!,
    durationSeconds: input.durationSeconds!,
    chargeC: input.chargeC!,
    signalValues: [0.426],
    signalValue: 0.426,
    signalType: template.signalType,
    createdAt: "2026-08-01T00:00:00.000Z",
    updatedAt: "2026-08-01T00:00:00.000Z",
    status: "normal",
    anomalyFlags: [],
    deletedAt: null,
    inputSnapshot: input,
    parameterSnapshot: { template, standardCurve: curve },
    resultSnapshot: result,
    revisionCount: 0,
    sourceExperimentId,
  };
}

function revision(params: {
  id: string;
  number: number;
  before?: ExperimentRecord;
  after: ExperimentRecord;
  action?: "created" | "edited" | "restored";
  fields?: string[];
}): ExperimentRevision {
  return buildRevision({
    id: params.id,
    experimentId: params.after.id,
    revisionNumber: params.number,
    actionType: params.action ?? "edited",
    changedAt: `2026-08-01T0${params.number}:00:00.000Z`,
    changedFields: params.fields ?? changedExperimentFields(params.before ?? params.after, params.after),
    beforeSnapshot: params.before,
    afterSnapshot: params.after,
  });
}

async function putRecordWithRevision(record: ExperimentRecord, initialRevision: ExperimentRevision) {
  await db.transaction("rw", db.experimentRecords, db.experimentRevisions, async () => {
    await db.experimentRecords.add(record);
    await db.experimentRevisions.add(initialRevision);
  });
}

describe("real Dexie revision transactions", () => {
  beforeAll(async () => {
    await db.delete();
    await db.open();
  });

  afterAll(async () => {
    db.close();
    await db.delete();
  });

  it("stores a new experiment and revision 1 in one transaction", async () => {
    const record = makeRecord("exp-new");
    const initial = revision({ id: "rev-new-1", number: 1, after: record, action: "created", fields: ["initial"] });
    await putRecordWithRevision(record, initial);

    expect(await db.experimentRecords.count()).toBe(1);
    expect(await db.experimentRevisions.count()).toBe(1);
    expect((await db.experimentRevisions.get("rev-new-1"))?.experimentId).toBe(record.id);
  });

  it("exposes Hook persistence through repositories rather than table access", async () => {
    const record = makeRecord("repo-hook-record");
    const repositoryTemplate = { ...template, id: "repo-hook-template" };
    const draft: ExperimentDraft = {
      id: "repo-hook-draft",
      reactionTemplateId: template.id,
      catalystName: "Cu-repository",
      potentialV: -1,
      durationSeconds: 3600,
      chargeC: 100,
      updatedAt: "2026-08-01T00:00:00.000Z",
    };
    const initialRevision = revision({ id: "repo-hook-revision", number: 1, after: record, action: "created", fields: ["initial"] });

    try {
      await persistReactionTemplate(repositoryTemplate);
      await persistExperimentRecord(record);
      await persistExperimentDraft(draft);
      await db.experimentRevisions.add(initialRevision);
      expect(await getExperimentDraft(draft.id)).toEqual(draft);

      const now = "2026-08-01T01:00:00.000Z";
      await setExperimentDeletedAt(record.id, now, now);
      expect(await getExperimentRecord(record.id)).toMatchObject({ deletedAt: now, updatedAt: now });

      const grouped = { ...record, parallelGroupId: "repo-group", parallelIndex: 1 };
      await persistExperimentRecords([grouped]);
      expect(await getExperimentRecordsByIds([record.id, "missing"])).toEqual([grouped, undefined]);
      expect((await listAllExperimentRevisions()).some((item) => item.id === initialRevision.id)).toBe(true);

      await deleteExperimentDraft(draft.id);
      expect(await getExperimentDraft(draft.id)).toBeUndefined();
    } finally {
      await db.transaction("rw", db.reactionTemplates, db.experimentRecords, db.experimentDrafts, db.experimentRevisions, async () => {
        await db.reactionTemplates.delete(repositoryTemplate.id);
        await db.experimentRecords.delete(record.id);
        await db.experimentDrafts.delete(draft.id);
        await db.experimentRevisions.delete(initialRevision.id);
      });
    }
  });

  it("enforces unique non-empty experiment IDs while allowing legacy records without one", async () => {
    const first = { ...makeRecord("exp-identity-a"), experimentId: "20260823-01" };
    const duplicate = { ...makeRecord("exp-identity-b"), experimentId: "20260823-01" };
    await db.experimentRecords.add(first);
    await expect(db.experimentRecords.add(duplicate)).rejects.toThrow();
    await db.experimentRecords.delete(first.id);
    expect(await db.experimentRecords.get(duplicate.id)).toBeUndefined();
  });

  it("serializes same-day Experiment ID generation with the initial revision write", async () => {
    const createdAt = "2026-08-23T02:00:00.000Z";
    const records = [
      { ...makeRecord("exp-generated-a"), createdAt, updatedAt: createdAt },
      { ...makeRecord("exp-generated-b"), createdAt, updatedAt: createdAt },
    ];
    const saved = await Promise.all(records.map((record, index) => persistNewExperimentRecord({
      record,
      revisionId: `rev-generated-${index + 1}`,
      appVersion: "test",
      buildId: "test",
    })));

    expect(saved.map((record) => record.experimentId).sort()).toEqual(["20260823-01", "20260823-02"]);
    expect(await db.experimentRevisions.bulkGet(["rev-generated-1", "rev-generated-2"])).toEqual([
      expect.objectContaining({ afterSnapshot: expect.objectContaining({ experimentId: saved[0].experimentId }) }),
      expect.objectContaining({ afterSnapshot: expect.objectContaining({ experimentId: saved[1].experimentId }) }),
    ]);
    await db.transaction("rw", db.experimentRecords, db.experimentRevisions, async () => {
      await db.experimentRecords.bulkDelete(records.map((record) => record.id));
      await db.experimentRevisions.bulkDelete(["rev-generated-1", "rev-generated-2"]);
    });
  });

  it("backfills revision 1 before the first edit of a legacy experiment", async () => {
    const legacy = makeRecord("exp-legacy");
    await db.experimentRecords.add(legacy);
    const edited = { ...legacy, chargeC: 360, updatedAt: "2026-08-01T02:00:00.000Z" };
    const originalRevision = revision({ id: "rev-legacy-1", number: 1, after: legacy, action: "created", fields: ["initial"] });
    const editRevision = revision({ id: "rev-legacy-2", number: 2, before: legacy, after: edited, fields: ["chargeC"] });

    await db.transaction("rw", db.experimentRecords, db.experimentRevisions, async () => {
      await db.experimentRecords.put(edited);
      await db.experimentRevisions.add(originalRevision);
      await db.experimentRevisions.add(editRevision);
    });

    const revisions = await db.experimentRevisions.where("experimentId").equals(legacy.id).sortBy("revisionNumber");
    expect(revisions.map((item) => item.revisionNumber)).toEqual([1, 2]);
    expect((await db.experimentRecords.get(legacy.id))?.chargeC).toBe(360);
    expect(revisions[0].afterSnapshot?.chargeC).toBe(320);
    expect(revisions[1].beforeSnapshot?.chargeC).toBe(320);
    expect(revisions[1].afterSnapshot?.chargeC).toBe(360);
  });

  it("increments existing revisions without changing previous snapshots", async () => {
    const current = (await db.experimentRecords.get("exp-legacy"))!;
    const edited = { ...current, chargeC: 400, updatedAt: "2026-08-01T03:00:00.000Z" };
    const next = revision({ id: "rev-legacy-3", number: 3, before: current, after: edited, fields: ["chargeC"] });
    await db.transaction("rw", db.experimentRecords, db.experimentRevisions, async () => {
      await db.experimentRecords.put(edited);
      await db.experimentRevisions.add(next);
    });

    const revisions = await db.experimentRevisions.where("experimentId").equals(current.id).sortBy("revisionNumber");
    expect(revisions.map((item) => item.revisionNumber)).toEqual([1, 2, 3]);
    expect(revisions[0].afterSnapshot?.chargeC).toBe(320);
    expect(revisions[1].afterSnapshot?.chargeC).toBe(360);
  });

  it("rolls back both experiment and revision writes when a transaction fails", async () => {
    const beforeRecord = structuredClone((await db.experimentRecords.get("exp-legacy"))!);
    const beforeRevisions = await db.experimentRevisions.where("experimentId").equals("exp-legacy").toArray();
    await expect(
      db.transaction("rw", db.experimentRecords, db.experimentRevisions, async () => {
        await db.experimentRecords.put({ ...beforeRecord, chargeC: 999 });
        await db.experimentRevisions.add(revision({ id: "rev-rollback", number: 4, before: beforeRecord, after: { ...beforeRecord, chargeC: 999 } }));
        throw new Error("人工制造事务失败");
      }),
    ).rejects.toThrow("人工制造事务失败");
    expect(await db.experimentRecords.get("exp-legacy")).toEqual(beforeRecord);
    expect(await db.experimentRevisions.where("experimentId").equals("exp-legacy").toArray()).toEqual(beforeRevisions);
  });

  it("restores revision 1 as a new revision and rejects cross-experiment restore", async () => {
    const current = (await db.experimentRecords.get("exp-legacy"))!;
    const first = (await db.experimentRevisions.where("experimentId").equals(current.id).sortBy("revisionNumber"))[0];
    const restored = { ...first.afterSnapshot!, id: current.id, updatedAt: "2026-08-01T04:00:00.000Z", revisionCount: 3 };
    const restoreRevision = revision({ id: "rev-legacy-4", number: 4, before: current, after: restored, action: "restored", fields: ["chargeC"] });
    await db.transaction("rw", db.experimentRecords, db.experimentRevisions, async () => {
      await db.experimentRecords.put(restored);
      await db.experimentRevisions.add(restoreRevision);
    });
    expect((await db.experimentRecords.get(current.id))?.chargeC).toBe(320);
    expect(await db.experimentRevisions.get("rev-legacy-2")).toBeTruthy();

    const other = makeRecord("exp-other");
    await db.experimentRecords.add(other);
    const beforeA = structuredClone(await db.experimentRecords.get(current.id));
    const beforeB = structuredClone(await db.experimentRecords.get(other.id));
    const foreignTarget = await db.experimentRevisions.get("rev-legacy-1");
    expect(foreignTarget && revisionBelongsToExperiment(foreignTarget, other.id)).toBe(false);
    expect(await db.experimentRecords.get(current.id)).toEqual(beforeA);
    expect(await db.experimentRecords.get(other.id)).toEqual(beforeB);
  });

  it("copies only a new saved experiment and never copies source revisions", async () => {
    const source = (await db.experimentRecords.get("exp-legacy"))!;
    const copiedInput = buildCopiedExperimentInput(source, curve.id);
    expect(await db.experimentDrafts.get("active")).toBeUndefined();
    const copied = makeRecord("exp-copy", 320, copiedInput.sourceExperimentId);
    copied.inputSnapshot = copiedInput;
    const copiedRevision = revision({ id: "rev-copy-1", number: 1, after: copied, action: "created", fields: ["initial"] });
    await putRecordWithRevision(copied, copiedRevision);

    expect(await db.experimentRecords.get("exp-copy")).toBeTruthy();
    expect((await db.experimentRecords.get("exp-copy"))?.sourceExperimentId).toBe("exp-legacy");
    expect((await db.experimentRevisions.where("experimentId").equals("exp-copy").toArray()).map((item) => item.id)).toEqual(["rev-copy-1"]);
    expect((await db.experimentRevisions.where("experimentId").equals("exp-legacy").toArray()).length).toBe(4);
  });

  it("keeps insight source limited to current experiments and restores JSON into a fresh Dexie database", async () => {
    const records = await db.experimentRecords.toArray();
    const revisions = await db.experimentRevisions.toArray();
    expect(records.filter((record) => !record.deletedAt)).toHaveLength(4);
    expect(revisions.length).toBe(6);
    const payload = createBackupPayload({
      appVersion: "1.0.10",
      versionCode: 11,
      buildId: "test",
      records,
      curves: [curve],
      revisions,
      templates: [template],
      settings: {},
    });
    const validation = validateBackup(JSON.parse(JSON.stringify(payload)));
    expect(validation.ok).toBe(true);

    const imported = new Dexie("electrocatalysis_revision_import_test");
    imported.version(4).stores({
      reactionTemplates: "id, product, signalType, updatedAt",
      standardCurves: "id, type, analyte, signalType, isDefault, isActive, updatedAt",
      experimentRecords: "id, reactionTemplateId, catalystName, potentialV, createdAt, updatedAt, status, deletedAt, parallelGroupId",
      experimentDrafts: "id, reactionTemplateId, updatedAt",
      experimentRevisions: "id, experimentId, changedAt",
    });
    await imported.open();
    await imported.transaction("rw", imported.tables, async () => {
      await imported.table("reactionTemplates").bulkPut([template]);
      await imported.table("standardCurves").bulkPut([curve]);
      await imported.table("experimentRecords").bulkPut(records);
      await imported.table("experimentRevisions").bulkPut(revisions);
    });
    expect(await imported.table("experimentRecords").count()).toBe(records.length);
    expect(await imported.table("experimentRevisions").count()).toBe(revisions.length);
    expect((await imported.table("experimentRevisions").get("rev-legacy-2")).afterSnapshot.chargeC).toBe(360);
    expect((await imported.table("experimentRecords").get("exp-copy")).sourceExperimentId).toBe("exp-legacy");
    imported.close();
    await Dexie.delete("electrocatalysis_revision_import_test");
  });

  it("atomically replaces local data and preserves Phase 4A snapshots", async () => {
    const beforeInvalid = await db.experimentRecords.toArray();
    await expect(replaceDatabaseFromBackup({ invalid: true })).rejects.toThrow();
    expect(await db.experimentRecords.toArray()).toEqual(beforeInvalid);

    const record = makeRecord("backup-B", 222);
    const creationProvenance = { ...buildExperimentProvenance(template.product), appVersion: "1.0.10", formulaVersion: "formula-original" };
    const calculationProvenance = buildExperimentProvenance(template.product);
    record.provenance = creationProvenance;
    record.creationProvenance = creationProvenance;
    record.calculationProvenance = calculationProvenance;
    const parameterSnapshot = buildParameterSnapshot({ template, standardCurve: curve, calculatedAt: record.createdAt });
    record.parameterSnapshot = parameterSnapshot;
    record.calculationSnapshot = buildCalculationSnapshot({
      inputSnapshot: record.inputSnapshot,
      parameterSnapshot,
      resultSnapshot: record.resultSnapshot,
      calculatedAt: record.createdAt,
    });
    record.testNote = "脉冲：−1.2 V / 10 s\n补加，50 μL";
    const savedRevision = revision({ id: "backup-rev-1", number: 1, after: record, action: "created", fields: ["initial"] });
    const draft: ExperimentDraft = {
      id: "backup-draft",
      reactionTemplateId: template.id,
      catalystName: "待测 Bi-CeOx",
      testNote: "预活化 1 h",
      potentialV: null,
      durationSeconds: null,
      chargeC: null,
      updatedAt: "2026-08-22T00:00:00.000Z",
    };
    const payload = createBackupPayload({
      appVersion: "1.0.24",
      versionCode: 25,
      buildId: "phase4b-test",
      records: [record],
      curves: [curve],
      revisions: [savedRevision],
      templates: [{ ...template, parallelFeAllowedDeviation: 9.75 }],
      settings: {},
      drafts: [draft],
      includeDrafts: true,
      createdAt: "2026-08-22T00:00:00.000Z",
    });

    await expect(replaceDatabaseFromBackup({ ...payload, backupVersion: 99 })).rejects.toThrow();
    expect(await db.experimentRecords.toArray()).toEqual(beforeInvalid);

    const report = await replaceDatabaseFromBackup(JSON.parse(JSON.stringify(payload)));
    const restored = await db.experimentRecords.toArray();
    expect(report.records).toBe(1);
    expect(report.curves).toBe(1);
    expect(report.templates).toBe(1);
    expect(report.revisions).toBe(1);
    expect(report.drafts).toBe(1);
    expect(restored.map((item) => item.id)).toEqual(["backup-B"]);
    expect(restored[0].chargeC).toBe(222);
    expect(restored[0].testNote).toBe(record.testNote);
    expect(buildCopiedExperimentInput(restored[0]).testNote).toBe(record.testNote);
    expect(restored[0].calculationSnapshot).toEqual(record.calculationSnapshot);
    expect(restored[0].resultSnapshot).toEqual(record.resultSnapshot);
    expect(restored[0].creationProvenance).toEqual(creationProvenance);
    expect(restored[0].calculationProvenance).toEqual(calculationProvenance);
    expect((await db.experimentRevisions.toArray())[0].afterSnapshot?.calculationProvenance).toEqual(calculationProvenance);
    expect(await db.standardCurves.toArray()).toEqual([curve]);
    expect(await db.reactionTemplates.toArray()).toEqual([{ ...template, parallelFeAllowedDeviation: 9.75 }]);
    expect(await db.experimentRevisions.toArray()).toEqual([savedRevision]);
    expect(await db.experimentDrafts.toArray()).toEqual([draft]);
  });

  it("rolls back all five database tables when backup replacement fails mid-transaction", async () => {
    const existingRecord = makeRecord("rollback-original");
    const existingRevision = revision({ id: "rollback-original-rev", number: 1, after: existingRecord, action: "created", fields: ["initial"] });
    const existingDraft: ExperimentDraft = {
      id: "rollback-original-draft",
      reactionTemplateId: template.id,
      catalystName: "原有草稿",
      potentialV: -0.9,
      durationSeconds: 120,
      chargeC: null,
      updatedAt: "2026-08-01T00:00:00.000Z",
    };
    const tables = [db.reactionTemplates, db.standardCurves, db.experimentRecords, db.experimentDrafts, db.experimentRevisions];
    await db.transaction("rw", tables, async () => {
      await Promise.all(tables.map((table) => table.clear()));
      await db.reactionTemplates.put(template);
      await db.standardCurves.put(curve);
      await db.experimentRecords.put(existingRecord);
      await db.experimentDrafts.put(existingDraft);
      await db.experimentRevisions.put(existingRevision);
    });
    const before = {
      templates: await db.reactionTemplates.toArray(),
      curves: await db.standardCurves.toArray(),
      records: await db.experimentRecords.toArray(),
      drafts: await db.experimentDrafts.toArray(),
      revisions: await db.experimentRevisions.toArray(),
    };

    const incomingRecord = makeRecord("rollback-incoming", 444);
    const incomingRevision = revision({ id: "rollback-incoming-rev", number: 1, after: incomingRecord, action: "created", fields: ["initial"] });
    const incomingDraft: ExperimentDraft = { ...existingDraft, id: "rollback-incoming-draft", catalystName: "导入草稿" };
    const payload = createBackupPayload({
      appVersion: "1.0.56",
      versionCode: 57,
      buildId: "restore-rollback-test",
      records: [incomingRecord],
      curves: [curve],
      revisions: [incomingRevision],
      templates: [template],
      settings: {},
      drafts: [incomingDraft],
      includeDrafts: true,
    });
    const failIncomingRecord = (primaryKey: string | number) => {
      if (primaryKey === incomingRecord.id) throw new Error("人工注入恢复中途写入失败");
    };
    db.experimentRecords.hook("creating").subscribe(failIncomingRecord);

    try {
      const failure = await replaceDatabaseFromBackup(payload).then(() => null, (error: unknown) => error);
      expect(failure).toBeInstanceOf(BackupRestoreError);
      expect(failure).toMatchObject({ phase: "database" });
    } finally {
      db.experimentRecords.hook("creating").unsubscribe(failIncomingRecord);
    }

    expect(await db.reactionTemplates.toArray()).toEqual(before.templates);
    expect(await db.standardCurves.toArray()).toEqual(before.curves);
    expect(await db.experimentRecords.toArray()).toEqual(before.records);
    expect(await db.experimentDrafts.toArray()).toEqual(before.drafts);
    expect(await db.experimentRevisions.toArray()).toEqual(before.revisions);
  });

  it("restores a supported dataVersion 4 backup and normalizes its legacy record", async () => {
    const legacyRecord: ExperimentRecord = {
      ...makeRecord("legacy-backup-record"),
      signalValues: undefined,
      signalStatistics: undefined,
      replicateResults: undefined,
      resultSummary: undefined,
    };
    const legacyRevision = revision({ id: "legacy-backup-rev", number: 1, after: legacyRecord, action: "created", fields: ["initial"] });
    const legacyDraft: ExperimentDraft = {
      id: "legacy-backup-draft",
      reactionTemplateId: template.id,
      catalystName: "历史草稿",
      potentialV: -1,
      durationSeconds: 900,
      chargeC: null,
      updatedAt: "2025-12-31T23:59:00.000Z",
      signalValue: 0.421,
    };
    const legacyPayload = {
      dataVersion: 4,
      exportedAt: "2026-01-01T00:00:00.000Z",
      records: [legacyRecord],
      templates: [template],
      curves: [curve],
      revisions: [legacyRevision],
      drafts: [legacyDraft],
    };

    const validation = validateBackup(legacyPayload);
    expect(validation.ok).toBe(true);
    const report = await replaceDatabaseFromBackup(legacyPayload);
    const [restoredRecord] = await db.experimentRecords.toArray();

    expect(report).toMatchObject({ records: 1, curves: 1, templates: 1, revisions: 1, drafts: 1 });
    expect(restoredRecord.signalValues).toEqual([0.426]);
    expect(restoredRecord.testNote).toBeUndefined();
    expect(restoredRecord.signalStatistics?.count).toBe(1);
    expect(restoredRecord.replicateResults).toHaveLength(1);
    expect(restoredRecord.resultSummary?.faradaicEfficiencyMean).toBe(legacyRecord.resultSnapshot?.faradaicEfficiencyPercent);
    expect(restoredRecord.creationProvenance).toBeUndefined();
    expect(restoredRecord.calculationProvenance).toBeUndefined();
    expect(await db.standardCurves.toArray()).toEqual([curve]);
    expect(await db.reactionTemplates.toArray()).toEqual([template]);
    expect(await db.experimentRevisions.toArray()).toEqual([legacyRevision]);
    expect(await db.experimentDrafts.toArray()).toEqual([legacyDraft]);

    const restoredSnapshot = await readDatabaseSnapshot();
    const reExported = createBackupPayload({
      appVersion: "1.0.56",
      versionCode: 57,
      buildId: "legacy-round-trip-test",
      records: restoredSnapshot.records.map(normalizeExperimentRecord),
      curves: restoredSnapshot.curves,
      revisions: restoredSnapshot.revisions,
      templates: restoredSnapshot.templates,
      drafts: restoredSnapshot.drafts,
      settings: {},
      includeDrafts: true,
    });
    expect(validateBackup(JSON.parse(JSON.stringify(reExported))).ok).toBe(true);
    expect(reExported.data.experiments[0].signalValues).toEqual([0.426]);
    expect(reExported.data.drafts?.[0].signalValue).toBe(0.421);
  });

  it("exports all database tables from one snapshot while record history and current curves are changing", async () => {
    const nextCurve = { ...curve, id: "curve-snapshot-next", name: "Snapshot next", isDefault: false, version: 2 };
    const oldRecord = makeRecord("snapshot-old-record");
    const oldRevision = revision({ id: "snapshot-old-revision", number: 1, after: oldRecord, action: "created", fields: ["initial"] });
    const newRecord = makeRecord("snapshot-new-record");
    const newRevision = revision({ id: "snapshot-new-revision", number: 1, after: newRecord, action: "created", fields: ["initial"] });
    const tables = [db.reactionTemplates, db.standardCurves, db.experimentRecords, db.experimentDrafts, db.experimentRevisions];
    await db.transaction("rw", tables, async () => {
      await Promise.all(tables.map((table) => table.clear()));
      await db.reactionTemplates.put(template);
      await db.standardCurves.bulkPut([curve, nextCurve]);
      await db.experimentRecords.put(oldRecord);
      await db.experimentRevisions.put(oldRevision);
    });

    let concurrentWrites: Promise<unknown> | undefined;
    const startWritesAfterSnapshotBegins = (record: ExperimentRecord) => {
      if (concurrentWrites) return record;
      concurrentWrites = Dexie.ignoreTransaction(() => Promise.all([
        db.transaction("rw", db.experimentRecords, db.experimentRevisions, async () => {
          await db.experimentRecords.put(newRecord);
          await db.experimentRevisions.put(newRevision);
        }),
        setDefaultStandardCurveCommand(nextCurve.id),
      ]));
      return record;
    };
    db.experimentRecords.hook("reading").subscribe(startWritesAfterSnapshotBegins);
    let snapshot: Awaited<ReturnType<typeof readDatabaseSnapshot>>;
    try {
      snapshot = await readDatabaseSnapshot();
    } finally {
      db.experimentRecords.hook("reading").unsubscribe(startWritesAfterSnapshotBegins);
    }
    await concurrentWrites;

    expect(snapshot.records.map((record) => record.id)).toEqual([oldRecord.id]);
    expect(snapshot.revisions.map((item) => item.id)).toEqual([oldRevision.id]);
    expect(snapshot.templates).toEqual([template]);
    expect(snapshot.curves).toHaveLength(2);
    expect(snapshot.curves.filter((item) => item.type === "ammonia" && item.isDefault)).toHaveLength(1);
    expect(snapshot.curves.find((item) => item.id === curve.id)?.isDefault).toBe(true);
    expect(snapshot.curves.find((item) => item.id === nextCurve.id)?.isDefault).toBe(false);

    const payload = createBackupPayload({
      appVersion: "1.0.56",
      versionCode: 57,
      buildId: "consistent-snapshot-test",
      records: snapshot.records.map(normalizeExperimentRecord),
      curves: snapshot.curves,
      revisions: snapshot.revisions,
      templates: snapshot.templates,
      drafts: snapshot.drafts,
      settings: {},
      includeDrafts: true,
    });
    expect(validateBackup(JSON.parse(JSON.stringify(payload))).ok).toBe(true);
    expect(payload.data.experiments).toHaveLength(1);
    expect(payload.data.experimentRevisions).toHaveLength(1);
    expect(payload.data.reactionTemplates).toHaveLength(1);
    expect(payload.data.experiments[0].parameterSnapshot.standardCurve.id).toBe(curve.id);
    expect((await db.experimentRecords.toArray()).map((record) => record.id).sort()).toEqual([oldRecord.id, newRecord.id].sort());
    expect((await db.experimentRevisions.toArray()).map((item) => item.id).sort()).toEqual([oldRevision.id, newRevision.id].sort());
    expect((await db.standardCurves.get(nextCurve.id))?.isDefault).toBe(true);

    const restored = await replaceDatabaseFromBackup(JSON.parse(JSON.stringify(payload)));
    expect(restored).toMatchObject({ records: 1, curves: 2, templates: 1, revisions: 1, drafts: 0 });
    expect((await db.experimentRecords.toArray()).map((record) => record.id)).toEqual([oldRecord.id]);
    expect((await db.experimentRevisions.toArray()).map((item) => item.id)).toEqual([oldRevision.id]);
    expect((await db.standardCurves.toArray()).filter((item) => item.isDefault)).toHaveLength(1);
  });
});

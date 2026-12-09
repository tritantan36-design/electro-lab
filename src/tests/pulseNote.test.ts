import "fake-indexeddb/auto";
import { beforeEach, afterAll, describe, expect, it } from "vitest";
import { db } from "@/src/database/db";
import { persistNewExperimentRecord, setExperimentDeletedAt } from "@/src/database/repositories/experimentRepository";
import { saveExperimentTestNote } from "@/src/application/experiments/experimentCommands";
import { inputFromDraft } from "@/src/application/draftInput";
import { buildCopiedExperimentInput, buildDerivedExperimentInput, buildContinuationExperimentInput } from "@/src/features/experiments/records";
import { isPulseConfig, noteConfigKey, patchExperimentInput, pulseConfigError, pulseMetrics, recentTestNotes, testNotePreview, recordPulseError } from "@/src/features/experiments/pulse";
import { recommendedExperimentFilename } from "@/src/features/experiments/experimentIdentity";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import { calculateExperiment } from "@/src/calculations";
import { createBackupPayload, validateBackup } from "@/src/features/backup/backup";
import { replaceDatabaseFromBackup } from "@/src/features/backup/restore";
import { buildRecordExportRows } from "@/src/features/export/recordsExport";
import type { ExperimentInput, ExperimentRecord, PulseConfig } from "@/src/types/domain";

const pulse: PulseConfig = { reductionPotentialV: -1.5, reductionDurationS: 300, recoveryPotentialV: 0, recoveryDurationS: 40 };
const template = defaultTemplates[0], curve = defaultStandardCurves.find(c => c.id === template.standardCurveId)!;
function record(): ExperimentRecord {
  const input: ExperimentInput = { reactionTemplateId: template.id, catalystName: "MC 1-3 BiCe-CNT", potentialV: -1.5, durationSeconds: 3600, chargeC: 269.37, signalValues: [0.42], signalValue: 0.42 };
  return { id: "pulse-test", experimentId: "20261208-04", reactionTemplateId: template.id, reactionTemplateName: template.name, catalystName: input.catalystName, potentialV: -1.5, durationSeconds: 3600, chargeC: 269.37, signalType: template.signalType, signalValues: [0.42], signalValue: 0.42, createdAt: "2026-12-08T00:00:00.000Z", updatedAt: "2026-12-08T00:00:00.000Z", status: "normal", anomalyFlags: [], inputSnapshot: input, parameterSnapshot: { template, standardCurve: curve }, resultSnapshot: calculateExperiment({ input, template, standardCurve: curve }), revisionCount: 0 };
}
const edit = (value: string, pulseConfig?: PulseConfig, expectedNote?: string, expectedPulseConfig?: PulseConfig) => saveExperimentTestNote({ recordId: "pulse-test", value, expectedNote, pulseConfig, expectedPulseConfig, appVersion: "test", buildId: "test" });

describe("pulse metadata and successful-save note recency", () => {
  beforeEach(async () => { await db.delete(); await db.open(); await db.reactionTemplates.bulkPut(defaultTemplates); await db.standardCurves.bulkPut(defaultStandardCurves); });
  afterAll(() => db.close());
  it.each([undefined, null, {}, { ...pulse, recoveryPotentialV: Infinity }, { ...pulse, reductionDurationS: 0 }, { ...pulse, recoveryDurationS: -0.1 }, { ...pulse, reductionDurationS: Number.MAX_VALUE, recoveryDurationS: Number.MAX_VALUE }, { ...pulse, reductionPotentialV: "" }])("rejects malformed config %j without coercing blanks to zero", value => { expect(pulseConfigError(value)).not.toBe(""); });
  it("retains zero/negative/positive potentials, decimal times and unrounded duty", () => {
    expect(isPulseConfig(pulse)).toBe(true);
    expect(pulseMetrics(pulse)).toEqual({ periodSeconds: 340, reductionDutyPercent: 300 / 340 * 100 });
    expect(isPulseConfig({ ...pulse, reductionDurationS: 0.1, recoveryDurationS: 0.2, recoveryPotentialV: -2 })).toBe(true);
    expect(isPulseConfig({ ...pulse, recoveryPotentialV: 2 })).toBe(true);
    expect(isPulseConfig({ ...pulse, recoveryPotentialV: -1.5 })).toBe(true);
    expect(testNotePreview({ pulseConfig: { ...pulse, recoveryPotentialV: -0 }, testNote: "备注\n第二行" })).toBe("-1.5 V 300 s / 0 V 40 s；备注\n第二行");
    expect(noteConfigKey({ pulseConfig: pulse, testNote: " 备注 " })).toBe(noteConfigKey({ pulseConfig: { ...pulse, reductionDurationS: 300.0 }, testNote: "备注" }));
  });
  it("synchronizes every finite main-potential update, preserves Q/time and clears mode explicitly", () => {
    const base = record().inputSnapshot;
    const enabled = patchExperimentInput(base, { pulseConfig: { ...pulse, reductionPotentialV: -1.4 } });
    expect(enabled.potentialV).toBe(-1.4);
    const next = patchExperimentInput(enabled, { potentialV: 0 });
    expect(next.pulseConfig?.reductionPotentialV).toBe(0);
    expect(next.chargeC).toBe(269.37); expect(next.durationSeconds).toBe(3600);
    expect(patchExperimentInput(next, { pulseConfig: undefined, testNote: "保留" })).toMatchObject({ pulseConfig: undefined, testNote: "保留", potentialV: 0 });
  });
  it("keeps ordinary filenames and material text while inserting an independent Pulse token", () => {
    const old = record(); const original = recommendedExperimentFilename(old);
    const configured = { ...old, pulseConfig: pulse, inputSnapshot: { ...old.inputSnapshot, pulseConfig: pulse } };
    expect(recommendedExperimentFilename(configured)).toBe(original!.replace("_-1.5V", "_Pulse_-1.5V"));
    expect(recommendedExperimentFilename({ ...configured, catalystName: "Cu Pulse" })).toContain("Cu_Pulse_-1.5V");
    expect(recommendedExperimentFilename({ ...configured, catalystName: "PulseLike" })).toContain("PulseLike_Pulse_");
    expect(old.catalystName).toBe("MC 1-3 BiCe-CNT");
    expect(recommendedExperimentFilename({ ...old, testNote: "-1.5v 300s 0v 40s Pulse" })).toBe(original);
  });
  it("commits metadata and revision atomically; recency is at most 3 successful distinct configurations", async () => {
    await persistNewExperimentRecord({ record: record(), revisionId: "initial", appVersion: "test", buildId: "test" });
    expect(recentTestNotes(await db.experimentRevisions.toArray())).toEqual([]);
    let last: string | undefined;
    for (const value of ["a", "b", "c", "d"]) { expect((await edit(value, undefined, last)).ok).toBe(true); last = value; }
    expect(recentTestNotes(await db.experimentRevisions.toArray()).map(x => x.testNote)).toEqual(["d", "c", "b"]);
    const count = await db.experimentRevisions.count();
    expect((await edit("d", undefined, "d")).ok).toBe(true);
    expect(await db.experimentRevisions.count()).toBe(count);
    expect((await edit("a", undefined, "stale")).ok).toBe(false);
    expect(recentTestNotes(await db.experimentRevisions.toArray()).map(x => x.testNote)).toEqual(["d", "c", "b"]);
    expect((await edit("b", undefined, "d")).ok).toBe(true);
    await db.close(); await db.open();
    expect(recentTestNotes(await db.experimentRevisions.toArray()).map(x => x.testNote)).toEqual(["b", "d", "c"]);
    const existing = (await db.experimentRevisions.toArray()).at(-1)!;
    await db.experimentRevisions.put({ ...existing, id: "unrelated-edit", changedFields: ["catalystName"], changedAt: "2099-01-01T00:00:00.000Z", noteUseSequence: undefined });
    expect(recentTestNotes(await db.experimentRevisions.toArray()).map(x => x.testNote)).toEqual(["b", "d", "c"]);
  });
  it("restores pulse and free note through edit/copy/draft/JSON/Dexie backup with old backup compatibility", async () => {
    const old = record();
    await persistNewExperimentRecord({ record: old, revisionId: "initial", appVersion: "test", buildId: "test" });
    const saved = await edit("自由备注", pulse);
    expect(saved.ok).toBe(true); const r = saved.record!;
    expect(r.resultSnapshot).toEqual(old.resultSnapshot); expect(r.chargeC).toBe(269.37); expect(r.durationSeconds).toBe(3600);
    expect(buildCopiedExperimentInput(r).pulseConfig).toEqual(pulse);
    expect(buildDerivedExperimentInput(r).pulseConfig).toEqual(pulse);
    expect(buildContinuationExperimentInput(r, "constant_time").pulseConfig).toBeUndefined();
    const draft = { ...buildCopiedExperimentInput(r), id: "active", updatedAt: r.updatedAt };
    expect(inputFromDraft(draft).pulseConfig).toEqual(pulse);
    const payload = createBackupPayload({ appVersion: "test", versionCode: 65, buildId: "test", records: [r], curves: defaultStandardCurves, revisions: await db.experimentRevisions.toArray(), templates: defaultTemplates, drafts: [draft], includeDrafts: true, settings: {} });
    const valid = validateBackup(JSON.parse(JSON.stringify(payload)));
    expect(payload.schemaVersion).toBe(2);
    expect(validateBackup({ ...payload, schemaVersion: 1 }).ok).toBe(false);
    expect(valid.errors).toEqual([]);
    await replaceDatabaseFromBackup(valid.payload!);
    expect((await db.experimentRecords.get(r.id))?.pulseConfig).toEqual(pulse);
    expect((await db.experimentDrafts.get("active"))?.pulseConfig).toEqual(pulse);
    expect(recentTestNotes(await db.experimentRevisions.toArray())[0]).toEqual({ testNote: "自由备注", pulseConfig: pulse });
    expect(buildRecordExportRows([r])[0].at(-1)).toBe("-1.5 V 300 s / 0 V 40 s；自由备注");
    const historical = { ...payload, data: { ...payload.data, experiments: [old], experimentRevisions: [], drafts: [] } };
    expect(validateBackup(historical).ok).toBe(true);
    expect(validateBackup({ ...historical, schemaVersion: 1 }).ok).toBe(true);
    expect(historical.data.experiments[0].pulseConfig).toBeUndefined();
  });
  it("rolls back a failed revision write without changing note recency or the original record", async () => {
    const old = record(); await db.experimentRecords.put(old);
    const fail = () => { throw new Error("injected revision failure"); };
    db.experimentRevisions.hook("creating", fail);
    try { await expect(edit("new", pulse)).rejects.toThrow("injected revision failure"); }
    finally { db.experimentRevisions.hook("creating").unsubscribe(fail); }
    expect(await db.experimentRecords.get(old.id)).toEqual(old);
    expect(recentTestNotes(await db.experimentRevisions.toArray())).toEqual([]);
  });
  it("orders successful uses across experiments by transactional sequence, not identical or historical timestamps", async () => {
    for (const note of ["first", "second", "third", "fourth"]) {
      await persistNewExperimentRecord({ record: { ...record(), id: note, testNote: note }, revisionId: `r-${note}`, appVersion: "test", buildId: "test" });
    }
    const revisions = await db.experimentRevisions.toArray();
    expect(recentTestNotes(revisions).map(x => x.testNote)).toEqual(["fourth", "third", "second"]);
    expect(revisions.map(x => x.noteUseSequence).sort()).toEqual([1, 2, 3, 4]);
  });
  it("rejects mismatched/malformed backup and stale or deleted edits without overwriting originals", async () => {
    const r = record(); r.pulseConfig = { ...pulse }; r.inputSnapshot.pulseConfig = { ...pulse };
    await db.experimentRecords.put(r);
    expect((await edit("", { ...pulse, recoveryPotentialV: 1 }, undefined, { ...pulse, recoveryPotentialV: -1 })).ok).toBe(false);
    await setExperimentDeletedAt(r.id, new Date().toISOString(), r.updatedAt);
    expect((await edit("", undefined)).ok).toBe(false);
    await setExperimentDeletedAt(r.id, null, r.updatedAt);
    const broken = { ...r, pulseConfig: { ...pulse, reductionDurationS: 0 } };
    await db.experimentRecords.put(broken);
    expect((await edit("", undefined, undefined, broken.pulseConfig)).ok).toBe(false);
    expect((await db.experimentRecords.get(r.id))?.pulseConfig).toEqual(broken.pulseConfig);
    const payload = createBackupPayload({ appVersion: "test", versionCode: 65, buildId: "test", records: [broken], curves: defaultStandardCurves, revisions: [], templates: defaultTemplates, settings: {} });
    expect(validateBackup(payload).errors.join(" ")).toContain("pulseConfig");
    expect((await edit("修复", pulse, undefined, broken.pulseConfig)).ok).toBe(true);
  });
  it("does not disguise a snapshot-only damaged pulse as an ordinary filename or reusable ordinary note", () => {
    const broken = record(); broken.testNote = "保留原备注";
    broken.calculationSnapshot = { inputs: { ...broken.inputSnapshot, pulseConfig: pulse } } as ExperimentRecord["calculationSnapshot"];
    expect(recordPulseError(broken)).not.toBe("");
    expect(recommendedExperimentFilename(broken)).toBeNull();
    expect(recentTestNotes([{ id: "broken", experimentId: broken.id, actionType: "created", changedAt: broken.createdAt, afterSnapshot: broken }])).toEqual([]);
    expect(broken.calculationSnapshot?.inputs.pulseConfig).toEqual(pulse);
  });
  it.each(defaultTemplates)("does not change scientific outputs for $id", t => {
    const c = defaultStandardCurves.find(x => x.id === t.standardCurveId)!;
    const input = { ...record().inputSnapshot, reactionTemplateId: t.id };
    const baseline = calculateExperiment({ input, template: t, standardCurve: c });
    const configured = calculateExperiment({ input: { ...input, pulseConfig: pulse }, template: t, standardCurve: c });
    expect(configured).toEqual(baseline);
    expect(input.durationSeconds).toBe(3600); expect(input.chargeC).toBe(269.37);
  });
});

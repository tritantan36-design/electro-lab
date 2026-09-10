import { describe, expect, it } from "vitest";
import {
  additionalAnalyteSnapshot,
  calculateAmmoniaAdditionalAnalyte,
  enableAdditionalAnalyteInput,
  getAdditionalAnalyteInput,
} from "@/src/calculations/additionalAnalytes";
import { calculateExperimentReplicates } from "@/src/calculations/replicates";
import { createBackupPayload, validateBackup } from "@/src/features/backup/backup";
import { buildParameterSnapshot } from "@/src/features/experiments/snapshots";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import type { ExperimentInput, ExperimentRecord } from "@/src/types/domain";
import { buildCalculateViewModel } from "@/src/viewmodels/calculateViewModel";
import { buildRecordDetailViewModel } from "@/src/viewmodels/recordDetailViewModel";

const oximeTemplate = defaultTemplates.find((item) => item.id === "no3-to-oxime")!;
const ammoniaTemplate = defaultTemplates.find((item) => item.id === "no3-to-nh3")!;
const oximeCurve = defaultStandardCurves.find((item) => item.type === "oxime")!;
const ammoniaCurve = defaultStandardCurves.find((item) => item.type === "ammonia")!;

function baseInput(): ExperimentInput {
  return {
    reactionTemplateId: oximeTemplate.id,
    catalystName: "Cu-test",
    potentialV: -1.1,
    durationSeconds: 3600,
    chargeC: 200,
    signalValues: [0.5],
    signalValue: 0.5,
  };
}

function calculateBoth() {
  const input = baseInput();
  const primary = calculateExperimentReplicates({ input, template: oximeTemplate, standardCurve: oximeCurve })!;
  const additionalInputs = enableAdditionalAnalyteInput({
    current: undefined,
    analyte: "ammonia",
    standardCurveId: ammoniaCurve.id,
    dilutionFactor: ammoniaTemplate.dilutionFactor,
  }).map((item) => ({ ...item, signalValues: [0.426, 0.436], signalValue: 0.426 }));
  const inputWithAmmonia = { ...input, additionalAnalytes: additionalInputs };
  const ammonia = calculateAmmoniaAdditionalAnalyte({
    input: getAdditionalAnalyteInput(inputWithAmmonia, "ammonia")!,
    experimentInput: inputWithAmmonia,
    experimentTemplate: oximeTemplate,
    ammoniaTemplate,
    curve: ammoniaCurve,
  });
  return { input, inputWithAmmonia, primary, ammonia };
}

describe("NO3 to oxime NH3 additional analyte", () => {
  it("keeps the old NO3 to oxime behavior when NH3 is not enabled", () => {
    const input = baseInput();
    const primary = calculateExperimentReplicates({ input, template: oximeTemplate, standardCurve: oximeCurve })!;
    const model = buildCalculateViewModel({
      template: oximeTemplate,
      input,
      result: primary.result,
      calculationError: null,
      resultSummary: primary.resultSummary,
      nitrite: null,
      curve: oximeCurve,
      nitriteCurve: null,
    });
    expect(model.canAddAmmoniaDetection).toBe(true);
    expect(model.detectionSections.map((item) => item.key)).toEqual(["primary"]);
    expect(model.result.sections.map((item) => item.label)).toEqual(["环己酮肟"]);
  });

  it("reuses the NO3-to-NH3 electron, curve and yield semantics without changing oxime", () => {
    const { input, inputWithAmmonia, primary, ammonia } = calculateBoth();
    const primaryAfterEnable = calculateExperimentReplicates({ input: inputWithAmmonia, template: oximeTemplate, standardCurve: oximeCurve })!;

    expect(ammonia.electronNumber).toBe(ammoniaTemplate.electronNumber);
    expect(ammonia.electronNumber).toBe(8);
    expect(ammonia.standardCurveId).toBe(ammoniaCurve.id);
    expect(ammonia.dilutionFactor).toBe(ammoniaTemplate.dilutionFactor);
    expect(ammonia.resultSummary?.yieldUnit).toBe(ammoniaTemplate.yieldUnit);
    expect(ammonia.resultSummary?.replicateCount).toBe(2);
    expect(ammonia.resultSummary?.faradaicEfficiencyMean).toBeGreaterThan(0);
    expect(ammonia.resultSummary?.yieldRateMean).toBeGreaterThan(0);
    expect(primaryAfterEnable.result).toEqual(primary.result);
    expect(primaryAfterEnable.resultSummary).toEqual(primary.resultSummary);
    expect(input).not.toHaveProperty("additionalAnalytes");
  });

  it("maps NH3 detection, advanced parameters and the shared ResultCard view model", () => {
    const { inputWithAmmonia, primary, ammonia } = calculateBoth();
    const model = buildCalculateViewModel({
      template: oximeTemplate,
      input: inputWithAmmonia,
      result: primary.result,
      calculationError: null,
      resultSummary: primary.resultSummary,
      nitrite: null,
      ammoniaAdditional: ammonia,
      curve: oximeCurve,
      nitriteCurve: null,
      ammoniaCurve,
    });
    expect(model.canAddAmmoniaDetection).toBe(false);
    expect(model.detectionSections.map((item) => [item.key, item.signalLabel])).toEqual([
      ["primary", "相对积分 / 单个范围积分"],
      ["ammonia", "NH₃ 吸光度"],
    ]);
    expect(model.result.sections.map((item) => item.label)).toEqual(["环己酮肟", "NH₃"]);
    expect(model.advancedModules.find((item) => item.key === "ammonia")).toMatchObject({
      curveName: ammoniaCurve.name,
      rows: [{ label: "稀释倍数", value: String(ammoniaTemplate.dilutionFactor) }],
    });
  });

  it("freezes NH3 parameters, renders Oxime plus NH3 detail and round-trips backup data", () => {
    const { inputWithAmmonia, primary, ammonia } = calculateBoth();
    const now = "2026-08-22T08:00:00.000Z";
    const snapshot = buildParameterSnapshot({
      template: oximeTemplate,
      standardCurve: oximeCurve,
      calculatedAt: now,
      additionalAnalyteSnapshots: [additionalAnalyteSnapshot(ammonia)],
    });
    const record: ExperimentRecord = {
      id: "exp-oxime-nh3",
      reactionTemplateId: oximeTemplate.id,
      reactionTemplateName: oximeTemplate.name,
      catalystName: inputWithAmmonia.catalystName,
      potentialV: inputWithAmmonia.potentialV!,
      durationSeconds: inputWithAmmonia.durationSeconds!,
      chargeC: inputWithAmmonia.chargeC!,
      signalValues: primary.signalValues,
      signalValue: primary.signalValues[0],
      signalStatistics: primary.signalStatistics,
      replicateResults: primary.replicateResults,
      resultSummary: primary.resultSummary,
      additionalAnalytes: [ammonia],
      signalType: oximeTemplate.signalType,
      createdAt: now,
      updatedAt: now,
      status: "normal",
      anomalyFlags: [],
      inputSnapshot: inputWithAmmonia,
      parameterSnapshot: snapshot,
      resultSnapshot: primary.result,
      revisionCount: 0,
    };

    expect(snapshot.additionalAnalyteSnapshots?.[0]).toMatchObject({
      analyte: "ammonia",
      electronNumber: 8,
      dilutionFactor: ammoniaTemplate.dilutionFactor,
      standardCurveId: ammoniaCurve.id,
    });
    const detail = buildRecordDetailViewModel(record);
    expect(detail.analyteSections.map((item) => item.title)).toEqual(["环己酮肟", "NH₃"]);
    expect(detail.parameterSnapshotSections.map((item) => item.title)).toEqual(["环己酮肟", "NH₃"]);

    const payload = createBackupPayload({
      appVersion: "test",
      versionCode: 1,
      buildId: "test",
      records: [record],
      curves: defaultStandardCurves,
      revisions: [],
      templates: defaultTemplates,
      settings: {},
      includeDrafts: true,
      drafts: [{ id: "active", ...inputWithAmmonia, updatedAt: now }],
      createdAt: now,
    });
    const restored = validateBackup(JSON.parse(JSON.stringify(payload)));
    expect(restored.ok).toBe(true);
    expect(restored.payload?.data.experiments[0].additionalAnalytes?.[0].resultSummary).toEqual(ammonia.resultSummary);
    expect(restored.payload?.data.drafts?.[0].additionalAnalytes?.[0].standardCurveId).toBe(ammoniaCurve.id);
  });

  it("does not synthesize NH3 data for an old oxime record", () => {
    const { input, primary } = calculateBoth();
    const now = "2025-01-01T00:00:00.000Z";
    const oldRecord: ExperimentRecord = {
      id: "old-oxime",
      reactionTemplateId: oximeTemplate.id,
      reactionTemplateName: oximeTemplate.name,
      catalystName: input.catalystName,
      potentialV: input.potentialV!,
      durationSeconds: input.durationSeconds!,
      chargeC: input.chargeC!,
      signalValues: primary.signalValues,
      signalValue: primary.signalValues[0],
      signalStatistics: primary.signalStatistics,
      replicateResults: primary.replicateResults,
      resultSummary: primary.resultSummary,
      signalType: oximeTemplate.signalType,
      createdAt: now,
      updatedAt: now,
      status: "normal",
      anomalyFlags: [],
      inputSnapshot: input,
      parameterSnapshot: buildParameterSnapshot({ template: oximeTemplate, standardCurve: oximeCurve, calculatedAt: now }),
      resultSnapshot: primary.result,
      revisionCount: 0,
    };
    const detail = buildRecordDetailViewModel(oldRecord);
    expect(detail.analyteSections.map((item) => item.title)).toEqual(["环己酮肟"]);
    expect(oldRecord).not.toHaveProperty("additionalAnalytes");
  });
});

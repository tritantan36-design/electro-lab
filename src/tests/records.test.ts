import { describe, expect, it } from "vitest";
import { calculateExperiment } from "@/src/calculations";
import { backFromRecordDetail, buildContinuationExperimentInput, buildCopiedExperimentInput, buildDerivedExperimentInput, buildRevision, buildUpdatedRecord, changedExperimentFields, enableNitriteByproductInput, openSourceRecordDetail, requiresRevisionReason, resolveSourceRecord, validateCompleteInput } from "@/src/features/experiments/records";
import { buildCalculationSnapshot, buildParameterSnapshot, hasCompleteParameterSnapshot } from "@/src/features/experiments/snapshots";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import { buildParameterSnapshotSections, buildRecordDetailViewModel } from "@/src/viewmodels/recordDetailViewModel";
import type { ExperimentInput, ExperimentRecord } from "@/src/types/domain";
import { buildExperimentProvenance } from "@/src/versioning/provenance";
import { APP_VERSION } from "@/src/config/appMeta";

const template = defaultTemplates.find((item) => item.id === "no3-to-nh3")!;
const curve = defaultStandardCurves.find((item) => item.id === template.standardCurveId)!;
const nitriteCurve = defaultStandardCurves.find((item) => item.type === "nitrite")!;

function makeRecord(input: ExperimentInput): ExperimentRecord {
  const result = calculateExperiment({ input, template, standardCurve: curve });
  if (!result || input.potentialV === null || input.durationSeconds === null || input.chargeC === null || input.signalValue === null) {
    throw new Error("invalid fixture");
  }
  return {
    id: "exp-1",
    reactionTemplateId: template.id,
    reactionTemplateName: template.name,
    catalystName: input.catalystName,
    potentialV: input.potentialV,
    durationSeconds: input.durationSeconds,
    chargeC: input.chargeC,
    signalValue: input.signalValue,
    signalType: template.signalType,
    createdAt: "2026-07-30T12:00:00.000Z",
    updatedAt: "2026-07-30T12:00:00.000Z",
    status: result.anomalyFlags.length ? "needsReview" : "normal",
    anomalyFlags: result.anomalyFlags,
    deletedAt: null,
    inputSnapshot: input,
    parameterSnapshot: { template, standardCurve: curve },
    resultSnapshot: result,
    revisionCount: 0,
  };
}

describe("experiment record editing", () => {
  it("validates required input fields without using fallback defaults", () => {
    expect(
      validateCompleteInput({
        reactionTemplateId: template.id,
        catalystName: "Bi-CeOx",
        potentialV: -1.2,
        durationSeconds: 5400,
        chargeC: null,
        signalValue: 0.426,
      }),
    ).toBe("请输入总电荷量");
  });

  it("recalculates edited records and creates a revision snapshot", () => {
    const previousInput: ExperimentInput = {
      reactionTemplateId: template.id,
      catalystName: "  Bi-CeOx  ",
      potentialV: -1.2,
      durationSeconds: 5400,
      chargeC: 320,
      signalValue: 0.426,
    };
    const previous = { ...makeRecord(previousInput), experimentId: "20260730-03" };
    const nextInput = { ...previousInput, catalystName: " Bi-CeOx-2 ", chargeC: 360 };
    const { updated, revision } = buildUpdatedRecord({
      previous,
      nextInput,
      now: "2026-07-30T13:00:00.000Z",
      revisionId: "rev-1",
    });

    expect(updated.catalystName).toBe("Bi-CeOx-2");
    expect(updated.revisionCount).toBe(1);
    expect(updated.updatedAt).toBe("2026-07-30T13:00:00.000Z");
    expect(updated.experimentId).toBe("20260730-03");
    expect(updated.resultSnapshot!.faradaicEfficiencyPercent).toBeLessThan(
      previous.resultSnapshot!.faradaicEfficiencyPercent,
    );
    expect(revision.actionType).toBe("edited");
    expect(revision.revisionNumber).toBe(2);
    expect(revision.beforeSnapshot).not.toBe(previous);
    expect(revision.afterSnapshot).not.toBe(updated);
    expect(revision.beforeSnapshot).toEqual(previous);
    expect(revision.afterSnapshot).toEqual(updated);
    expect(revision.afterSnapshot?.experimentId).toBe("20260730-03");
    expect(revision.changedFields).toContain("chargeC");
  });

  it("keeps creation provenance fixed and records the calculation provenance on both revision snapshots", () => {
    const input: ExperimentInput = {
      reactionTemplateId: template.id,
      catalystName: "Bi-CeOx",
      potentialV: -1.2,
      durationSeconds: 5400,
      chargeC: 320,
      signalValue: 0.426,
    };
    const creationProvenance = {
      appVersion: "1.0.10",
      recordSchemaVersion: 1,
      snapshotVersion: 1,
      calculationVersion: "ammonia-v1",
      formulaVersion: "formula-legacy",
    };
    const previousCalculationProvenance = { ...creationProvenance, appVersion: "1.0.20" };
    const previous: ExperimentRecord = {
      ...makeRecord(input),
      provenance: creationProvenance,
      creationProvenance,
      calculationProvenance: previousCalculationProvenance,
    };

    const { updated, revision } = buildUpdatedRecord({
      previous,
      nextInput: { ...input, chargeC: 360 },
      now: "2026-07-30T13:00:00.000Z",
      revisionId: "rev-provenance",
    });

    expect(updated.creationProvenance).toEqual(creationProvenance);
    expect(updated.provenance).toEqual(creationProvenance);
    expect(updated.calculationProvenance).toEqual(buildExperimentProvenance("ammonia"));
    expect(revision.beforeSnapshot?.calculationProvenance).toEqual(previousCalculationProvenance);
    expect(revision.afterSnapshot?.calculationProvenance).toEqual(buildExperimentProvenance("ammonia"));
  });

  it("does not invent a creation provenance when editing a legacy record without one", () => {
    const input: ExperimentInput = {
      reactionTemplateId: template.id,
      catalystName: "Bi-CeOx",
      potentialV: -1.2,
      durationSeconds: 5400,
      chargeC: 320,
      signalValue: 0.426,
    };
    const { updated } = buildUpdatedRecord({
      previous: makeRecord(input),
      nextInput: input,
      now: "2026-07-30T13:00:00.000Z",
      revisionId: "rev-legacy-provenance",
    });

    expect(updated.creationProvenance).toBeUndefined();
    expect(updated.provenance).toBeUndefined();
    expect(updated.calculationProvenance).toEqual(buildExperimentProvenance("ammonia"));
  });

  it("stores normalized replicate arrays when editing records", () => {
    const previousInput: ExperimentInput = {
      reactionTemplateId: template.id,
      catalystName: "Bi-CeOx",
      potentialV: -1.2,
      durationSeconds: 5400,
      chargeC: 320,
      signalValue: 0.426,
    };
    const previous = makeRecord(previousInput);
    const nextInput: ExperimentInput = {
      ...previousInput,
      signalValues: [0.418, null, 0.426, 0.434],
      signalValue: 0.418,
    };

    const { updated } = buildUpdatedRecord({
      previous,
      nextInput,
      now: "2026-07-30T13:00:00.000Z",
      revisionId: "rev-2",
    });

    expect(updated.signalValues).toEqual([0.418, 0.426, 0.434]);
    expect(updated.signalStatistics?.count).toBe(3);
    expect(updated.replicateResults).toHaveLength(3);
    expect(updated.resultSummary?.replicateCount).toBe(3);
    expect(updated.inputSnapshot.signalValues).toEqual([0.418, 0.426, 0.434]);
    expect(updated.inputSnapshot.signalValue).toBe(0.418);
  });

  it("allows NO2-only detection for nitrate-to-ammonia records without fake NH3 results", () => {
    const previousInput: ExperimentInput = {
      reactionTemplateId: template.id,
      catalystName: "Bi-CeOx",
      potentialV: -1.2,
      durationSeconds: 5400,
      chargeC: 320,
      signalValue: 0.426,
    };
    const previous = {
      ...makeRecord(previousInput),
      parameterSnapshot: buildParameterSnapshot({
        template,
        standardCurve: curve,
        calculatedAt: "2026-07-30T12:00:00.000Z",
        nitriteCurve,
      }),
    };
    const nextInput: ExperimentInput = {
      ...previousInput,
      signalValue: null,
      signalValues: [null],
      nitriteByproduct: {
        enabled: true,
        signalValue: 0.1,
        signalValues: [0.095, null, 0.1, 0.105],
        dilutionFactor: 1,
        standardCurveId: nitriteCurve.id,
      },
    };

    const { updated } = buildUpdatedRecord({
      previous,
      nextInput,
      now: "2026-07-30T13:00:00.000Z",
      revisionId: "rev-no2",
    });

    expect(updated.resultSnapshot).toBeNull();
    expect(updated.resultSummary).toBeUndefined();
    expect(updated.signalValues).toEqual([]);
    expect(updated.nitriteByproduct?.resultSummary?.replicateCount).toBe(3);
    expect(updated.nitriteByproduct?.resultSummary?.faradaicEfficiencyMean).toBeGreaterThan(0);
    expect(updated.nitriteByproduct?.resultSummary?.detectedProductsTotalFE).toBeNull();
  });

  it("requires at least one primary or NO2 detection signal", () => {
    const previousInput: ExperimentInput = {
      reactionTemplateId: template.id,
      catalystName: "Bi-CeOx",
      potentialV: -1.2,
      durationSeconds: 5400,
      chargeC: 320,
      signalValue: 0.426,
    };
    const previous = makeRecord(previousInput);

    expect(() =>
      buildUpdatedRecord({
        previous,
        nextInput: {
          ...previousInput,
          signalValue: null,
          signalValues: [null],
          nitriteByproduct: {
            enabled: true,
            signalValue: null,
            signalValues: [null],
            dilutionFactor: 1,
            standardCurveId: nitriteCurve.id,
          },
        },
        now: "2026-07-30T13:00:00.000Z",
        revisionId: "rev-empty",
      }),
    ).toThrow("请至少输入 NH₃或NO₂⁻检测信号");
  });

  it("records a complete parameter snapshot for edited legacy records", () => {
    const previousInput: ExperimentInput = {
      reactionTemplateId: template.id,
      catalystName: "Bi-CeOx",
      potentialV: -1.2,
      durationSeconds: 5400,
      chargeC: 320,
      signalValue: 0.426,
    };
    const previous = makeRecord(previousInput);

    expect(hasCompleteParameterSnapshot(previous.parameterSnapshot)).toBe(false);

    const { updated } = buildUpdatedRecord({
      previous,
      nextInput: previousInput,
      now: "2026-07-30T13:00:00.000Z",
      revisionId: "rev-3",
    });

    expect(hasCompleteParameterSnapshot(updated.parameterSnapshot)).toBe(true);
    expect(updated.parameterSnapshot.electronNumber).toBe(8);
    expect(updated.parameterSnapshot.standardCurveSlope).toBe(curve.slope);
    expect(updated.parameterSnapshot.faradayConstant).toBe(96485);
  });

  it("builds standalone snapshots with curve and formula metadata", () => {
    const snapshot = buildParameterSnapshot({
      template,
      standardCurve: curve,
      calculatedAt: "2026-07-30T13:00:00.000Z",
    });

    expect(snapshot.reactionTemplateId).toBe("no3-to-nh3");
    expect(snapshot.standardCurveId).toBe(curve.id);
    expect(snapshot.standardCurveSnapshot?.standardCurveEquationConvention).toBe(
      "signal = slope * concentration + intercept",
    );
    expect(snapshot.formulaVersion).toBeTruthy();
    expect(snapshot.appVersion).toBe(APP_VERSION);
  });

  it("computes revision fields and requires a reason for calculation changes", () => {
    const previous = makeRecord({
      reactionTemplateId: template.id,
      catalystName: "Bi-CeOx",
      potentialV: -1.2,
      durationSeconds: 5400,
      chargeC: 320,
      signalValue: 0.426,
    });
    const edited = { ...previous, chargeC: 360, updatedAt: "2026-07-30T14:00:00.000Z" };
    const fields = changedExperimentFields(previous, edited);
    expect(fields).toContain("chargeC");
    expect(requiresRevisionReason(fields)).toBe(true);
    expect(requiresRevisionReason(["catalystName"])).toBe(false);
  });

  it("creates an immutable initial revision snapshot", () => {
    const record = makeRecord({
      reactionTemplateId: template.id,
      catalystName: "Bi-CeOx",
      potentialV: -1.2,
      durationSeconds: 5400,
      chargeC: 320,
      signalValue: 0.426,
    });
    const revision = buildRevision({
      id: "rev-created",
      experimentId: record.id,
      revisionNumber: 1,
      actionType: "created",
      changedAt: "2026-07-30T12:00:00.000Z",
      changedFields: ["initial"],
      afterSnapshot: record,
    });
    record.catalystName = "changed after save";
    expect(revision.afterSnapshot?.catalystName).toBe("Bi-CeOx");
    expect(revision.beforeSnapshot).toBeUndefined();
  });

  it("copies experiment conditions while clearing measurements and preserving provenance", () => {
    const record = makeRecord({
      reactionTemplateId: template.id,
      catalystName: "Bi-CeOx",
      potentialV: -1.2,
      durationSeconds: 5400,
      chargeC: 320,
      signalValue: 0.426,
    });
    const copied = buildCopiedExperimentInput(record, "curve-ammonia-v2");
    expect(copied.sourceExperimentId).toBe(record.id);
    expect(copied.catalystName).toBe(record.catalystName);
    expect(copied.potentialV).toBe(record.potentialV);
    expect(copied.durationSeconds).toBe(record.durationSeconds);
    expect(copied.chargeC).toBeNull();
    expect(copied.signalValue).toBeNull();
    expect(copied.signalValues).toEqual([null]);
    expect(copied.standardCurveId).toBe("curve-ammonia-v2");
    expect(copied.parameterOverrides).toMatchObject({
      dilutionFactor: template.dilutionFactor,
      electrolyteVolumeMl: template.electrolyteVolumeMl,
      electrodeAreaCm2: template.electrodeAreaCm2,
      voltageReference: template.voltageReference,
    });
  });

  it("continues a constant-time Oxime experiment with only allowed conditions", () => {
    const oximeTemplate = defaultTemplates.find((item) => item.id === "no3-to-oxime")!;
    const base = makeRecord({
      reactionTemplateId: template.id,
      catalystName: "BiCe-CNT",
      potentialV: -0.8,
      durationSeconds: 3600,
      chargeC: 300,
      signalValues: [0.41, 0.42],
      signalValue: 0.41,
      nitriteByproduct: { enabled: true, signalValues: [0.1], signalValue: 0.1, dilutionFactor: 100 },
      additionalAnalytes: [{ analyte: "ammonia", enabled: true, signalValues: [0.2], signalValue: 0.2 }],
    });
    const source = {
      ...base,
      reactionTemplateId: oximeTemplate.id,
      reactionTemplateName: oximeTemplate.name,
      experimentalConditions: { electrolyte: "0.5 M NaOH + 0.5 M NaNO₂ + 60 μL CYC" },
      inputSnapshot: {
        ...base.inputSnapshot,
        reactionTemplateId: oximeTemplate.id,
        experimentalConditions: { electrolyte: "0.5 M NaOH + 0.5 M NaNO₂ + 60 μL CYC" },
      },
      parameterSnapshot: { ...base.parameterSnapshot, template: oximeTemplate },
    } as ExperimentRecord;

    const continuation = buildContinuationExperimentInput(source, "constant_time");
    expect(continuation).toMatchObject({
      reactionTemplateId: oximeTemplate.id,
      testMode: "constant_time",
      catalystName: "BiCe-CNT",
      potentialV: null,
      durationSeconds: 3600,
      chargeC: null,
      signalValues: [null],
      signalValue: null,
      experimentalConditions: source.experimentalConditions,
    });
    expect(continuation.nitriteByproduct?.signalValues).toEqual([null]);
    expect(continuation.additionalAnalytes?.[0].signalValues).toEqual([null]);
    expect(continuation).not.toHaveProperty("resultSnapshot");
    expect(continuation).not.toHaveProperty("resultSummary");
  });

  it("continues a constant-charge experiment while clearing time, potential and all measurements", () => {
    const source = makeRecord({
      reactionTemplateId: template.id,
      catalystName: "BiCe-CNT",
      potentialV: -1,
      durationSeconds: 4200,
      chargeC: 300,
      signalValues: [0.41, 0.42],
      signalValue: 0.41,
      nitriteByproduct: { enabled: true, signalValues: [0.1], signalValue: 0.1, dilutionFactor: 100 },
    });
    const continuation = buildContinuationExperimentInput(source, "constant_charge");

    expect(continuation).toMatchObject({
      reactionTemplateId: source.reactionTemplateId,
      testMode: "constant_charge",
      catalystName: "BiCe-CNT",
      potentialV: null,
      durationSeconds: null,
      chargeC: 300,
      signalValues: [null],
      signalValue: null,
    });
    expect(continuation.nitriteByproduct?.signalValue).toBeNull();
    expect(continuation).not.toHaveProperty("sourceExperimentId");
    expect(continuation).not.toHaveProperty("resultSnapshot");
  });

  it("creates independent derived drafts with a direct parent chain", () => {
    const source = makeRecord({
      reactionTemplateId: template.id,
      catalystName: "Bi-CeOx",
      potentialV: -1.2,
      durationSeconds: 5400,
      chargeC: 320,
      signalValues: [0.41, 0.42],
      signalValue: 0.41,
      nitriteByproduct: { enabled: true, dilutionFactor: 100, signalValues: [0.1], signalValue: 0.1 },
    });
    const derivedB = buildDerivedExperimentInput(source);
    const savedB = { ...source, id: "exp-2", inputSnapshot: derivedB, sourceExperimentId: source.id, derivedFromRecordId: source.id };
    const derivedC = buildDerivedExperimentInput(savedB);

    derivedB.signalValues?.push(0.43);
    expect(source.signalValues).toBeUndefined();
    expect(derivedB.sourceExperimentId).toBe(source.id);
    expect(savedB.derivedFromRecordId).toBe(source.id);
    expect(derivedC.sourceExperimentId).toBe(savedB.id);
    expect(derivedC.nitriteByproduct?.dilutionFactor).toBe(100);
  });

  it("resolves only the direct source record and handles missing sources", () => {
    const source = makeRecord({
      reactionTemplateId: template.id, catalystName: "A", potentialV: -1.1, durationSeconds: 3600, chargeC: 100, signalValue: 0.4,
    });
    const derived = { ...source, id: "exp-2", derivedFromRecordId: source.id };
    const nextDerived = { ...derived, id: "exp-3", derivedFromRecordId: derived.id };

    expect(resolveSourceRecord(source, [source])).toEqual({ state: "none" });
    expect(resolveSourceRecord(derived, [source, derived])).toMatchObject({ state: "available", record: { id: source.id } });
    expect(resolveSourceRecord(nextDerived, [source, derived])).toMatchObject({ state: "available", record: { id: derived.id } });
    expect(resolveSourceRecord({ ...derived, derivedFromRecordId: "missing" }, [source])).toEqual({ state: "missing" });
  });

  it("preserves the full record-detail return path and never pushes a missing source", () => {
    const a = makeRecord({ reactionTemplateId: template.id, catalystName: "A", potentialV: -1.1, durationSeconds: 3600, chargeC: 100, signalValue: 0.4 });
    const b = { ...a, id: "exp-b", catalystName: "B", derivedFromRecordId: a.id };
    const c = { ...b, id: "exp-c", catalystName: "C", derivedFromRecordId: b.id };

    expect(backFromRecordDetail([])).toEqual({ selected: null, stack: [] });

    const bToA = openSourceRecordDetail({ current: b, stack: [], sourceId: a.id, records: [a, b, c] });
    expect(bToA).toMatchObject({ selected: { id: a.id }, stack: [{ id: b.id }] });
    expect(backFromRecordDetail(bToA!.stack)).toMatchObject({ selected: { id: b.id }, stack: [] });

    const cToB = openSourceRecordDetail({ current: c, stack: [], sourceId: b.id, records: [a, b, c] })!;
    const cToBToA = openSourceRecordDetail({ current: cToB.selected, stack: cToB.stack, sourceId: a.id, records: [a, b, c] })!;
    const backToB = backFromRecordDetail(cToBToA.stack);
    const backToC = backFromRecordDetail(backToB.stack);
    expect(backToB).toMatchObject({ selected: { id: b.id }, stack: [{ id: c.id }] });
    expect(backToC).toMatchObject({ selected: { id: c.id }, stack: [] });

    expect(openSourceRecordDetail({ current: c, stack: [], sourceId: "missing", records: [a, b, c] })).toBeNull();
  });

  it("defaults new NO2 input to 1000 while retaining legacy and derived dilution", () => {
    expect(enableNitriteByproductInput(undefined, nitriteCurve.id)).toMatchObject({
      enabled: true,
      dilutionFactor: 1000,
      standardCurveId: nitriteCurve.id,
    });
    expect(enableNitriteByproductInput({ enabled: false, dilutionFactor: 100, signalValues: [0.1] })).toMatchObject({
      enabled: true,
      dilutionFactor: 100,
      signalValues: [0.1],
    });
  });

  it("builds analyte and parameter snapshot sections without recalculating a saved record", () => {
    const record = makeRecord({ reactionTemplateId: template.id, catalystName: "Bi-CeOx", potentialV: -1.2, durationSeconds: 3600, chargeC: 100, signalValue: 0.4 });
    const viewModel = buildRecordDetailViewModel(record);
    expect(viewModel.analyteSections).toHaveLength(1);
    expect(viewModel.analyteSections[0]).toMatchObject({ key: "nh3", title: "NH₃" });
    expect(buildParameterSnapshotSections(record)[0].rows).toContainEqual({ label: "NH₃ 采用电子数", value: "8" });
    expect(viewModel.identity).toEqual({ experimentId: "—", recommendedFilename: "—", canCopy: false });

    const withNitrite = {
      ...record,
      nitriteByproduct: { enabled: true, electronNumber: 2, dilutionFactor: 1, signalValues: [] },
    } satisfies ExperimentRecord;
    expect(buildParameterSnapshotSections(withNitrite)[1].rows).toContainEqual({ label: "NO₂⁻ 采用电子数", value: "2" });
  });

  it("shows the Oxime integral region saved in the calculation traceability snapshot", () => {
    const oximeTemplate = defaultTemplates.find((item) => item.id === "no3-to-oxime")!;
    const oximeCurve195 = defaultStandardCurves.find((item) => item.oximeNmrPeak === "1.95")!;
    const input: ExperimentInput = {
      reactionTemplateId: oximeTemplate.id,
      catalystName: "Oxime catalyst",
      potentialV: -1.1,
      durationSeconds: 3600,
      chargeC: 100,
      signalValue: 0.05,
      signalValues: [0.05],
      standardCurveId: oximeCurve195.id,
    };
    const result = calculateExperiment({ input, template: oximeTemplate, standardCurve: oximeCurve195 })!;
    const calculatedAt = "2026-08-22T12:00:00.000Z";
    const parameterSnapshot = buildParameterSnapshot({
      template: oximeTemplate,
      standardCurve: oximeCurve195,
      calculatedAt,
    });
    const base = makeRecord({ ...input, reactionTemplateId: template.id });
    const record: ExperimentRecord = {
      ...base,
      reactionTemplateId: oximeTemplate.id,
      reactionTemplateName: oximeTemplate.name,
      signalType: oximeTemplate.signalType,
      inputSnapshot: input,
      parameterSnapshot,
      resultSnapshot: result,
      calculationSnapshot: buildCalculationSnapshot({
        inputSnapshot: input,
        parameterSnapshot,
        resultSnapshot: result,
        calculatedAt,
      }),
    };

    expect(buildRecordDetailViewModel(record).traceability.rows).toContainEqual({
      label: "定量积分区域",
      value: "1.95 ppm",
    });
  });
});

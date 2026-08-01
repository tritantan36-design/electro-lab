import { describe, expect, it } from "vitest";
import { calculateExperiment } from "@/src/calculations";
import { buildCopiedExperimentInput, buildRevision, buildUpdatedRecord, changedExperimentFields, requiresRevisionReason, validateCompleteInput } from "@/src/features/experiments/records";
import { buildParameterSnapshot, hasCompleteParameterSnapshot } from "@/src/features/experiments/snapshots";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import type { ExperimentInput, ExperimentRecord } from "@/src/types/domain";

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
    const previous = makeRecord(previousInput);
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
    expect(updated.resultSnapshot!.faradaicEfficiencyPercent).toBeLessThan(
      previous.resultSnapshot!.faradaicEfficiencyPercent,
    );
    expect(revision.actionType).toBe("edited");
    expect(revision.revisionNumber).toBe(2);
    expect(revision.beforeSnapshot).not.toBe(previous);
    expect(revision.afterSnapshot).not.toBe(updated);
    expect(revision.beforeSnapshot).toEqual(previous);
    expect(revision.afterSnapshot).toEqual(updated);
    expect(revision.changedFields).toContain("chargeC");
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
    expect(snapshot.appVersion).toBe("1.0.10");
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
});

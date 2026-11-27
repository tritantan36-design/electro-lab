import { describe, expect, it } from "vitest";
import { calculateExperimentReplicates, normalizeLegacyRecord, signalStatistics } from "@/src/calculations/replicates";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import type { ExperimentInput, ExperimentRecord } from "@/src/types/domain";
import { recordsToCsv } from "@/src/utils/export";

const template = defaultTemplates.find((item) => item.id === "no3-to-nh3")!;
const curve = defaultStandardCurves.find((item) => item.id === template.standardCurveId)!;

function baseInput(patch: Partial<ExperimentInput> = {}): ExperimentInput {
  return {
    reactionTemplateId: template.id,
    catalystName: "Bi-CeOx",
    potentialV: -1.2,
    durationSeconds: 5400,
    chargeC: 320,
    signalValues: [0.426],
    signalValue: 0.426,
    ...patch,
  };
}

function makeRecord(input: ExperimentInput): ExperimentRecord {
  const calculation = calculateExperimentReplicates({ input, template, standardCurve: curve });
  if (!calculation || input.potentialV === null || input.durationSeconds === null || input.chargeC === null) {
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
    signalValues: calculation.signalValues,
    signalValue: calculation.signalValues[0],
    signalStatistics: calculation.signalStatistics,
    replicateResults: calculation.replicateResults,
    resultSummary: calculation.resultSummary,
    signalType: template.signalType,
    createdAt: "2026-07-30T12:00:00.000Z",
    updatedAt: "2026-07-30T12:00:00.000Z",
    status: calculation.result.anomalyFlags.length ? "needsReview" : "normal",
    anomalyFlags: calculation.result.anomalyFlags,
    deletedAt: null,
    inputSnapshot: input,
    parameterSnapshot: { template, standardCurve: curve },
    resultSnapshot: calculation.result,
    revisionCount: 0,
  };
}

describe("replicate signal statistics", () => {
  it("calculates sample standard deviation and RSD for three detection values", () => {
    const stats = signalStatistics([0.418, 0.426, 0.434]);

    expect(stats.count).toBe(3);
    expect(stats.mean).toBeCloseTo(0.426, 12);
    expect(stats.sd).toBeCloseTo(0.008, 12);
    expect(stats.rsdPercent).toBeCloseTo(1.87793427, 6);
  });

  it("does not show SD/RSD for n=1 and avoids RSD when mean is zero", () => {
    expect(signalStatistics([0.426]).sd).toBeNull();
    expect(signalStatistics([0.426]).rsdPercent).toBeNull();
    expect(signalStatistics([0, 0]).sd).toBeCloseTo(0);
    expect(signalStatistics([0, 0]).rsdPercent).toBeNull();
  });
});

describe("replicate experiment calculations", () => {
  it("ignores blank replicate slots and calculates every valid signal independently", () => {
    const calculation = calculateExperimentReplicates({
      input: baseInput({ signalValues: [0.418, null, 0.426, 0.434] }),
      template,
      standardCurve: curve,
    });

    expect(calculation?.signalValues).toEqual([0.418, 0.426, 0.434]);
    expect(calculation?.replicateResults).toHaveLength(3);
    expect(calculation?.replicateResults[0].result.faradaicEfficiencyPercent).not.toBe(
      calculation?.replicateResults[2].result.faradaicEfficiencyPercent,
    );
    expect(calculation?.resultSummary.faradaicEfficiencyMean).toBeCloseTo(
      calculation!.replicateResults.reduce((sum, item) => sum + item.result.faradaicEfficiencyPercent, 0) / 3,
      12,
    );
    expect(calculation?.resultSummary.yieldRateMean).toBeCloseTo(
      calculation!.replicateResults.reduce((sum, item) => sum + item.result.yieldRate, 0) / 3,
      12,
    );
  });

  it("does not turn detection replicate spread into an independent electrolysis warning", () => {
    const calculation = calculateExperimentReplicates({
      input: baseInput({ signalValues: [0.1, 0.6, 1.1] }),
      template: { ...template, replicateRsdWarningPercent: 5 },
      standardCurve: curve,
    });

    expect(calculation?.result.anomalyFlags).not.toContain("RSD_OVER_THRESHOLD");
    expect(calculation?.result.anomalyFlags).not.toContain("PARALLEL_VARIATION");
  });

  it("normalizes old signalValue records into signalValues arrays", () => {
    const modern = makeRecord(baseInput());
    const legacy = {
      ...modern,
      signalValues: undefined,
      signalStatistics: undefined,
      replicateResults: undefined,
      resultSummary: undefined,
      signalValue: 0.426,
    };

    const normalized = normalizeLegacyRecord(legacy);

    expect(normalized.signalValues).toEqual([0.426]);
    expect(normalized.signalStatistics.count).toBe(1);
    expect(normalized.replicateResults[0].signalValue).toBe(0.426);
    const resultSummary = normalized.resultSummary;
    const resultSnapshot = modern.resultSnapshot;
    if (!resultSummary || !resultSnapshot) throw new Error("Expected normalized summary and calculated result fixture");
    expect(resultSummary.faradaicEfficiencyMean).toBe(resultSnapshot.faradaicEfficiencyPercent);
  });

  it("exports dynamic replicate columns to CSV", () => {
    const csv = recordsToCsv([makeRecord(baseInput({ signalValues: [0.418, 0.426, 0.434] }))]);

    expect(csv).toContain("replicateCount");
    expect(csv).toContain("signalValue1");
    expect(csv).toContain("signalValue3");
    expect(csv).toContain("signalMean");
    expect(csv).toContain("feSD");
    expect(csv).toContain('"3"');
    expect(csv).toContain('"0.418"');
    expect(csv).toContain('"0.426"');
    expect(csv).toContain('"0.434"');
    expect(csv).toContain('"1.877934');
  });

  it("keeps complete replicate arrays in JSON-compatible backups", () => {
    const record = normalizeLegacyRecord(makeRecord(baseInput({ signalValues: [0.418, 0.426, 0.434] })));
    const json = JSON.stringify({ dataVersion: 2, records: [record] });
    const parsed = JSON.parse(json) as { records: ExperimentRecord[] };

    expect(parsed.records[0].signalValues).toEqual([0.418, 0.426, 0.434]);
    expect(parsed.records[0].replicateResults).toHaveLength(3);
    expect(parsed.records[0].resultSummary?.replicateCount).toBe(3);
    expect(parsed.records[0].signalStatistics?.rsdPercent).toBeCloseTo(1.87793427, 6);
  });
});

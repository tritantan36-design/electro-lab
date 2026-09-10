import { describe, expect, it } from "vitest";
import {
  calculateDetectedProductsTotalFE,
  calculateNitriteByproduct,
  calculateNitriteFaradaicEfficiency,
  calculateNitriteTheoreticalCharge,
  convertNitriteConcentrationToMoles,
  convertNitriteSignalToConcentration,
  NITRITE_BYPRODUCT_ELECTRON_NUMBER,
} from "@/src/calculations/nitriteByproduct";
import { calculateExperimentReplicates, signalStatistics } from "@/src/calculations/replicates";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import type { ExperimentInput, ExperimentRecord } from "@/src/types/domain";
import { recordsToCsv, recordsToLongCsv } from "@/src/utils/export";

const template = defaultTemplates.find((item) => item.id === "no3-to-nh3")!;
const nitriteCurve = defaultStandardCurves.find((item) => item.type === "nitrite")!;

describe("nitrite byproduct calculations", () => {
  it("uses the nitrite standard curve inverse convention", () => {
    expect(convertNitriteSignalToConcentration(0.1, nitriteCurve)).toBeCloseTo(2);
  });

  it("converts supported concentration units to moles explicitly", () => {
    expect(convertNitriteConcentrationToMoles({ concentration: 14, concentrationUnit: "mg-N/L", volumeMl: 10 }).amountMol).toBeCloseTo(1e-5);
    expect(convertNitriteConcentrationToMoles({ concentration: 46.0055, concentrationUnit: "mg-NO2/L", volumeMl: 10 }).amountMol).toBeCloseTo(1e-5);
    expect(convertNitriteConcentrationToMoles({ concentration: 1, concentrationUnit: "mmol/L", volumeMl: 10 }).amountMol).toBeCloseTo(1e-5);
  });

  it("rejects unsupported nitrite concentration units without NaN", () => {
    expect(() =>
      convertNitriteConcentrationToMoles({ concentration: 1, concentrationUnit: "mg/L", volumeMl: 10 }),
    ).toThrow("不支持的亚硝酸根标曲浓度单位");
  });

  it("uses two electrons for nitrate to nitrite FE", () => {
    expect(NITRITE_BYPRODUCT_ELECTRON_NUMBER).toBe(2);
    const charge = calculateNitriteTheoreticalCharge(1e-6);
    expect(charge).toBeCloseTo(0.19297);
    expect(calculateNitriteFaradaicEfficiency(charge, 10)).toBeCloseTo(1.9297);
  });

  it("calculates single and parallel nitrite byproduct summaries", () => {
    const single = calculateNitriteByproduct({
      signalValues: [0.1],
      signalStatistics: signalStatistics([0.1]),
      chargeC: 10,
      template,
      curve: nitriteCurve,
      dilutionFactor: 1,
      nh3FaradaicEfficiencyPercent: 40,
    });

    expect(single.resultSummary?.replicateCount).toBe(1);
    expect(single.resultSummary?.faradaicEfficiencySD).toBeNull();
    expect(single.replicateResults?.[0]?.yieldRate).toBeCloseTo(
      single.replicateResults![0].amountMassMg! / template.electrodeAreaCm2,
    );
    expect(single.resultSummary?.yieldRateMean).toBeCloseTo(single.replicateResults![0].yieldRate);
    expect(single.resultSummary?.yieldUnit).toContain("h⁻¹·cm⁻²");
    expect(single.resultSummary?.detectedProductsTotalFE).toBeCloseTo(
      calculateDetectedProductsTotalFE(40, single.resultSummary!.faradaicEfficiencyMean),
    );

    const parallel = calculateNitriteByproduct({
      signalValues: [0.095, 0.1, 0.105],
      signalStatistics: signalStatistics([0.095, 0.1, 0.105]),
      chargeC: 10,
      template,
      curve: nitriteCurve,
      dilutionFactor: 1,
      nh3FaradaicEfficiencyPercent: 40,
    });

    expect(parallel.signalStatistics?.count).toBe(3);
    expect(parallel.replicateResults).toHaveLength(3);
    expect(parallel.resultSummary?.faradaicEfficiencySD).not.toBeNull();
  });

  it("calculates nitrite FE independently when NH3 is not detected", () => {
    const nitriteOnly = calculateNitriteByproduct({
      signalValues: [0.095, 0.1, 0.105],
      signalStatistics: signalStatistics([0.095, 0.1, 0.105]),
      chargeC: 10,
      template,
      curve: nitriteCurve,
      dilutionFactor: 1,
      nh3FaradaicEfficiencyPercent: null,
    });

    expect(nitriteOnly.resultSummary?.replicateCount).toBe(3);
    expect(nitriteOnly.resultSummary?.faradaicEfficiencyMean).toBeGreaterThan(0);
    expect(nitriteOnly.resultSummary?.detectedProductsTotalFE).toBeNull();
    expect(nitriteOnly.anomalies).not.toContain("TOTAL_FE_ABOVE_100");
  });

  it("reports missing, invalid, range and total FE anomalies", () => {
    const missing = calculateNitriteByproduct({
      signalValues: [0.1],
      signalStatistics: signalStatistics([0.1]),
      chargeC: 10,
      template,
      curve: null,
      dilutionFactor: 1,
      nh3FaradaicEfficiencyPercent: 40,
    });
    expect(missing.anomalies).toContain("NO2_CURVE_MISSING");

    const invalid = calculateNitriteByproduct({
      signalValues: [0.1],
      signalStatistics: signalStatistics([0.1]),
      chargeC: 10,
      template,
      curve: { ...nitriteCurve, slope: 0 },
      dilutionFactor: 1,
      nh3FaradaicEfficiencyPercent: 40,
    });
    expect(invalid.anomalies).toContain("NO2_CURVE_INVALID");

    const high = calculateNitriteByproduct({
      signalValues: [0.2],
      signalStatistics: signalStatistics([0.2]),
      chargeC: 0.01,
      template,
      curve: { ...nitriteCurve, validMax: 1 },
      dilutionFactor: 1,
      nh3FaradaicEfficiencyPercent: 90,
    });
    expect(high.anomalies).toContain("NO2_SIGNAL_OUT_OF_RANGE");
    expect(high.anomalies).toContain("NO2_FE_ABOVE_100");
    expect(high.anomalies).toContain("TOTAL_FE_ABOVE_100");
    expect(JSON.stringify(high)).not.toMatch(/NaN|Infinity/);
  });

  it("exports nitrite byproduct fields in wide and long CSV", () => {
    const input: ExperimentInput = {
      reactionTemplateId: template.id,
      catalystName: "Bi-CeOx",
      potentialV: -1.2,
      durationSeconds: 3600,
      chargeC: 100,
      signalValues: [0.426],
      signalValue: 0.426,
      nitriteByproduct: {
        enabled: true,
        signalValues: [0.095, 0.1, 0.105],
        signalValue: 0.095,
        dilutionFactor: 1,
        standardCurveId: nitriteCurve.id,
      },
    };
    const main = calculateExperimentReplicates({ input, template, standardCurve: defaultStandardCurves[0] })!;
    const nitrite = calculateNitriteByproduct({
      signalValues: [0.095, 0.1, 0.105],
      signalStatistics: signalStatistics([0.095, 0.1, 0.105]),
      chargeC: input.chargeC!,
      template,
      curve: nitriteCurve,
      dilutionFactor: 1,
      nh3FaradaicEfficiencyPercent: main.result.faradaicEfficiencyPercent,
    });
    const record: ExperimentRecord = {
      id: "exp-no2",
      reactionTemplateId: template.id,
      reactionTemplateName: template.name,
      catalystName: input.catalystName,
      potentialV: input.potentialV!,
      durationSeconds: input.durationSeconds!,
      chargeC: input.chargeC!,
      signalValues: main.signalValues,
      signalValue: main.signalValues[0],
      signalStatistics: main.signalStatistics,
      replicateResults: main.replicateResults,
      resultSummary: main.resultSummary,
      nitriteByproduct: nitrite,
      signalType: template.signalType,
      createdAt: "2026-07-31T00:00:00.000Z",
      updatedAt: "2026-07-31T00:00:00.000Z",
      status: "normal",
      anomalyFlags: [],
      deletedAt: null,
      inputSnapshot: input,
      parameterSnapshot: { template, standardCurve: defaultStandardCurves[0], nitriteCurveSnapshot: nitrite.standardCurveSnapshot },
      resultSnapshot: main.result,
      revisionCount: 0,
    };

    expect(recordsToCsv([record])).toContain("nitriteSignalValue3");
    expect(recordsToCsv([record])).toContain("detectedProductsTotalFE");
    expect(recordsToLongCsv([record])).toContain("nitrite_faradaic_efficiency");
    expect(recordsToLongCsv([record])).toContain("detected_products_total_fe");
  });

  it("exports nitrite-only records without fake ammonia values", () => {
    const nitrite = calculateNitriteByproduct({
      signalValues: [0.095, 0.1, 0.105],
      signalStatistics: signalStatistics([0.095, 0.1, 0.105]),
      chargeC: 100,
      template,
      curve: nitriteCurve,
      dilutionFactor: 1,
      nh3FaradaicEfficiencyPercent: null,
    });
    const input: ExperimentInput = {
      reactionTemplateId: template.id,
      catalystName: "Bi-CeOx",
      potentialV: -1.2,
      durationSeconds: 3600,
      chargeC: 100,
      signalValues: [null],
      signalValue: null,
      nitriteByproduct: {
        enabled: true,
        signalValues: [0.095, 0.1, 0.105],
        signalValue: 0.095,
        dilutionFactor: 1,
        standardCurveId: nitriteCurve.id,
      },
    };
    const record: ExperimentRecord = {
      id: "exp-no2-only",
      reactionTemplateId: template.id,
      reactionTemplateName: template.name,
      catalystName: input.catalystName,
      potentialV: input.potentialV!,
      durationSeconds: input.durationSeconds!,
      chargeC: input.chargeC!,
      signalValues: [],
      signalValue: undefined,
      signalStatistics: signalStatistics([]),
      replicateResults: [],
      nitriteByproduct: nitrite,
      signalType: template.signalType,
      createdAt: "2026-07-31T00:00:00.000Z",
      updatedAt: "2026-07-31T00:00:00.000Z",
      status: "normal",
      anomalyFlags: [],
      deletedAt: null,
      inputSnapshot: input,
      parameterSnapshot: { template, standardCurve: defaultStandardCurves[0], nitriteCurveSnapshot: nitrite.standardCurveSnapshot },
      resultSnapshot: null,
      revisionCount: 0,
    };

    expect(recordsToCsv([record])).toContain("\"\",\"\",");
    expect(recordsToCsv([record])).toContain("nitriteFaradaicEfficiencyMean");
    expect(recordsToLongCsv([record])).toContain("nitrite_faradaic_efficiency");
    expect(recordsToLongCsv([record])).not.toContain("ammonia_faradaic_efficiency");
    expect(recordsToLongCsv([record])).not.toContain("detected_products_total_fe");
  });
});

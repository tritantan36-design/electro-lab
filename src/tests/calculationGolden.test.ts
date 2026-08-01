import { describe, expect, it } from "vitest";
import { calculateAmmoniaResult } from "@/src/calculations/ammonia";
import { calculateOximeResult } from "@/src/calculations/oxime";
import { calculateNitriteByproduct, convertNitriteConcentrationToMoles } from "@/src/calculations/nitriteByproduct";
import { calculateExperimentReplicates } from "@/src/calculations/replicates";
import { convertSignalToConcentration } from "@/src/calculations/standardCurve";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";

const F = 96485;
const ammoniaCurve = { ...defaultStandardCurves[0], slope: 1, intercept: 0, validMin: undefined, validMax: undefined };
const oximeCurve = { ...defaultStandardCurves[2], slope: 1, intercept: 0, validMin: undefined, validMax: undefined };

function ammoniaTemplate(id: "no3-to-nh3" | "no2-to-nh3") {
  return { ...defaultTemplates.find((template) => template.id === id)!, electrolyteVolumeMl: 1000, electrodeAreaCm2: 1, dilutionFactor: 14 };
}

function oximeTemplate(id: "no3-to-oxime" | "no2-to-oxime") {
  return { ...defaultTemplates.find((template) => template.id === id)!, electrolyteVolumeMl: 1000, electrodeAreaCm2: 1, dilutionFactor: 1 };
}

describe("electrochemical calculation golden cases", () => {
  it("inverts signal = kC + b in the documented direction", () => {
    expect(convertSignalToConcentration(5, { slope: 2, intercept: 1 })).toBeCloseTo(2, 12);
  });

  it("covers NO3- -> NH3, n=8", () => {
    const result = calculateAmmoniaResult({ absorbance: 1, chargeC: 771.88, durationSeconds: 3600, template: ammoniaTemplate("no3-to-nh3"), standardCurve: ammoniaCurve });
    expect(result.concentration).toBeCloseTo(1, 12);
    expect(result.amount).toBeCloseTo(14, 12);
    expect(result.theoreticalChargeC).toBeCloseTo(8 * F / 1000, 12);
    expect(result.faradaicEfficiencyPercent).toBeCloseTo(100, 12);
    expect(result.yieldRate).toBeCloseTo(14, 12);
  });

  it("covers NO2- -> NH3, n=6", () => {
    const result = calculateAmmoniaResult({ absorbance: 1, chargeC: 578.91, durationSeconds: 3600, template: ammoniaTemplate("no2-to-nh3"), standardCurve: ammoniaCurve });
    expect(result.concentration).toBeCloseTo(1, 12);
    expect(result.amount).toBeCloseTo(14, 12);
    expect(result.theoreticalChargeC).toBeCloseTo(6 * F / 1000, 12);
    expect(result.faradaicEfficiencyPercent).toBeCloseTo(100, 12);
    expect(result.yieldRate).toBeCloseTo(14, 12);
  });

  it("covers NO3- -> NO2- with n=2", () => {
    const result = calculateNitriteByproduct({
      signalValues: [14],
      signalStatistics: { count: 1, mean: 14, sd: null, rsdPercent: null },
      chargeC: 192.97,
      template: ammoniaTemplate("no3-to-nh3"),
      curve: { ...defaultStandardCurves[1], slope: 1, intercept: 0, concentrationUnit: "mg-N/L", validMin: undefined, validMax: undefined },
      dilutionFactor: 1,
    });
    expect(result.resultSummary?.concentrationMean).toBeCloseTo(14, 12);
    expect(result.resultSummary?.amountMolMean).toBeCloseTo(0.001, 12);
    expect(result.resultSummary?.theoreticalChargeCMean).toBeCloseTo(2 * F / 1000, 12);
    expect(result.resultSummary?.faradaicEfficiencyMean).toBeCloseTo(100, 12);
  });

  it("covers NO3- -> oxime, n=6", () => {
    const result = calculateOximeResult({ nmrRatio: 1, chargeC: 578.91, durationSeconds: 3600, template: oximeTemplate("no3-to-oxime"), standardCurve: oximeCurve });
    expect(result.concentration).toBeCloseTo(1, 12);
    expect(result.amount).toBeCloseTo(113.1576, 12);
    expect(result.theoreticalChargeC).toBeCloseTo(6 * F / 1000, 12);
    expect(result.faradaicEfficiencyPercent).toBeCloseTo(100, 12);
    expect(result.yieldRate).toBeCloseTo(113.1576, 12);
  });

  it("covers NO2- -> oxime, n=4", () => {
    const result = calculateOximeResult({ nmrRatio: 1, chargeC: 385.94, durationSeconds: 3600, template: oximeTemplate("no2-to-oxime"), standardCurve: oximeCurve });
    expect(result.concentration).toBeCloseTo(1, 12);
    expect(result.amount).toBeCloseTo(113.1576, 12);
    expect(result.theoreticalChargeC).toBeCloseTo(4 * F / 1000, 12);
    expect(result.faradaicEfficiencyPercent).toBeCloseTo(100, 12);
    expect(result.yieldRate).toBeCloseTo(113.1576, 12);
  });

  it("converts all supported nitrite units to the same amount of substance", () => {
    expect(convertNitriteConcentrationToMoles({ concentration: 14, concentrationUnit: "mg-N/L", volumeMl: 1000 }).amountMol).toBeCloseTo(0.001, 12);
    expect(convertNitriteConcentrationToMoles({ concentration: 46.0055, concentrationUnit: "mg-NO2/L", volumeMl: 1000 }).amountMol).toBeCloseTo(0.001, 12);
    expect(convertNitriteConcentrationToMoles({ concentration: 46.0055, concentrationUnit: "mg-NO₂⁻/L", volumeMl: 1000 }).amountMol).toBeCloseTo(0.001, 12);
    expect(convertNitriteConcentrationToMoles({ concentration: 1, concentrationUnit: "mmol/L", volumeMl: 1000 }).amountMol).toBeCloseTo(0.001, 12);
  });

  it("calculates every parallel independently and uses sample SD/RSD", () => {
    const calculation = calculateExperimentReplicates({
      input: { reactionTemplateId: "no3-to-nh3", catalystName: "golden", potentialV: -1, durationSeconds: 3600, chargeC: 771.88, signalValues: [0.9, 1, 1.1] },
      template: ammoniaTemplate("no3-to-nh3"),
      standardCurve: ammoniaCurve,
    });
    expect(calculation?.signalStatistics.count).toBe(3);
    expect(calculation?.signalStatistics.mean).toBeCloseTo(1, 12);
    expect(calculation?.signalStatistics.sd).toBeCloseTo(0.1, 12);
    expect(calculation?.signalStatistics.rsdPercent).toBeCloseTo(10, 12);
    expect(calculation?.replicateResults.map((item) => item.result.concentration)).toEqual([0.9, 1, 1.1]);
    expect(calculation?.resultSummary.faradaicEfficiencyMean).toBeCloseTo(100, 12);
    expect(calculation?.resultSummary.faradaicEfficiencySD).toBeCloseTo(10, 12);
    expect(calculation?.resultSummary.yieldRateMean).toBeCloseTo(14, 12);
    expect(calculation?.resultSummary.yieldRateSD).toBeCloseTo(1.4, 12);
  });

  it("returns explicit anomaly or error behavior for invalid inputs", () => {
    expect(() => convertSignalToConcentration(1, { slope: 0, intercept: 0 })).toThrow();
    expect(() => calculateAmmoniaResult({ absorbance: 1, chargeC: 0, durationSeconds: 3600, template: ammoniaTemplate("no3-to-nh3"), standardCurve: ammoniaCurve })).toThrow();
    expect(() => calculateOximeResult({ nmrRatio: 1, chargeC: 1, durationSeconds: 0, template: oximeTemplate("no3-to-oxime"), standardCurve: oximeCurve })).toThrow();
    expect(() => convertNitriteConcentrationToMoles({ concentration: 1, concentrationUnit: "unsupported", volumeMl: 1 })).toThrow();
    const negative = calculateAmmoniaResult({ absorbance: -1, chargeC: 771.88, durationSeconds: 3600, template: ammoniaTemplate("no3-to-nh3"), standardCurve: { ...ammoniaCurve, intercept: 0 } });
    expect(negative.concentration).toBeLessThan(0);
    expect(negative.anomalyFlags).toContain("NEGATIVE_CONCENTRATION");
    const highFe = calculateAmmoniaResult({ absorbance: 1, chargeC: 385.94, durationSeconds: 3600, template: ammoniaTemplate("no3-to-nh3"), standardCurve: ammoniaCurve });
    expect(highFe.faradaicEfficiencyPercent).toBeGreaterThan(100);
    expect(highFe.anomalyFlags).toContain("FE_OVER_100");
  });

  it("keeps n=1 SD/RSD unavailable and never emits NaN/Infinity", () => {
    const calculation = calculateExperimentReplicates({
      input: { reactionTemplateId: "no3-to-nh3", catalystName: "golden", potentialV: -1, durationSeconds: 3600, chargeC: 771.88, signalValues: [1] },
      template: ammoniaTemplate("no3-to-nh3"),
      standardCurve: ammoniaCurve,
    });
    expect(calculation?.signalStatistics.sd).toBeNull();
    expect(calculation?.signalStatistics.rsdPercent).toBeNull();
    expect(JSON.stringify(calculation)).not.toMatch(/NaN|Infinity/);
  });
});

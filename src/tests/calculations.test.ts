import { describe, expect, it } from "vitest";
import {
  applyDilution,
  calculateAmmoniaResult,
  calculateFaradaicEfficiencyPercent,
  calculateNitrogenMassMg,
  calculateStandardConcentration,
  nitrogenMassConcentrationToMmolL,
} from "@/src/calculations/ammonia";
import {
  calculateOximeConcentration,
  calculateOximeMassMg,
  calculateOximeResult,
  calculateOximeTheoreticalCharge,
  calculateOximeYieldRate,
} from "@/src/calculations/oxime";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";

const no3Nh3 = defaultTemplates.find((item) => item.id === "no3-to-nh3")!;
const no2Nh3 = defaultTemplates.find((item) => item.id === "no2-to-nh3")!;
const no3Oxime = defaultTemplates.find((item) => item.id === "no3-to-oxime")!;
const no2Oxime = defaultTemplates.find((item) => item.id === "no2-to-oxime")!;
const nh3Curve = defaultStandardCurves.find((item) => item.id === "curve-nh3-default")!;
const oximeCurve = defaultStandardCurves.find((item) => item.id === "curve-oxime-default")!;

describe("reaction templates", () => {
  it("uses the required electron numbers for four templates", () => {
    expect(no3Nh3.electronNumber).toBe(8);
    expect(no2Nh3.electronNumber).toBe(6);
    expect(no3Oxime.electronNumber).toBe(6);
    expect(no2Oxime.electronNumber).toBe(4);
  });
});

describe("ammonia calculations", () => {
  it("calculates standard curve, dilution, nitrogen concentration and FE", () => {
    const c0 = calculateStandardConcentration(0.1909, 0.2929, 0.0481);
    const cm = applyDilution(c0, 500);
    const cn = nitrogenMassConcentrationToMmolL(cm);
    const result = calculateAmmoniaResult({
      absorbance: 0.1909,
      chargeC: 629.168,
      durationSeconds: 9618,
      template: no3Nh3,
      standardCurve: nh3Curve,
    });

    expect(c0).toBeCloseTo(0.487538409, 9);
    expect(cm).toBeCloseTo(243.7692045, 7);
    expect(cn).toBeCloseTo(17.41208604, 7);
    expect(result.theoreticalChargeC).toBeCloseTo(403.2012291, 6);
    expect(result.faradaicEfficiencyPercent).toBeCloseTo(64.08482775, 6);
    expect(result.yieldRate).toBeCloseTo(2.737271167, 6);
  });

  it("keeps formula precision from the old HTML sample", () => {
    const template = { ...no3Nh3, dilutionFactor: 10, electrolyteVolumeMl: 30, electrodeAreaCm2: 1 };
    const curve = { ...nh3Curve, slope: 0.05, intercept: 0 };
    const result = calculateAmmoniaResult({
      absorbance: 0.5,
      chargeC: 800,
      durationSeconds: 9618,
      template,
      standardCurve: curve,
    });
    expect(result.faradaicEfficiencyPercent).toBeCloseTo(20.67535714, 6);
    expect(result.yieldRate).toBeCloseTo(1.122894573, 6);
  });

  it("detects invalid slope, charge and time", () => {
    expect(() => calculateStandardConcentration(0.2, 0, 0)).toThrow("标曲斜率不能为0");
    expect(() => calculateFaradaicEfficiencyPercent(10, 0)).toThrow("总电荷量必须大于0");
    expect(() =>
      calculateAmmoniaResult({
        absorbance: 0.2,
        chargeC: 1,
        durationSeconds: 0,
        template: no3Nh3,
        standardCurve: nh3Curve,
      }),
    ).toThrow("测试时间必须大于0");
  });

  it("flags negative concentration and FE over 100", () => {
    const negative = calculateAmmoniaResult({
      absorbance: 0,
      chargeC: 1,
      durationSeconds: 3600,
      template: no3Nh3,
      standardCurve: nh3Curve,
    });
    const high = calculateAmmoniaResult({
      absorbance: 1,
      chargeC: 1,
      durationSeconds: 3600,
      template: no3Nh3,
      standardCurve: nh3Curve,
    });
    expect(negative.anomalyFlags).toContain("NEGATIVE_CONCENTRATION");
    expect(high.anomalyFlags).toContain("FE_OVER_100");
  });

  it("converts nitrogen mass using mg/L and mL", () => {
    expect(calculateNitrogenMassMg(100, 30)).toBeCloseTo(3);
  });
});

describe("oxime calculations", () => {
  it("calculates concentration, charge, FE, mass and yield", () => {
    const concentration = calculateOximeConcentration(1, 0.0325, -0.0167);
    const qTheory = calculateOximeTheoreticalCharge(concentration, 30, 6);
    const mass = calculateOximeMassMg(concentration, 30, 113.1576);
    const yieldRate = calculateOximeYieldRate(mass, 9618, 1);
    const result = calculateOximeResult({
      nmrRatio: 1,
      chargeC: 800,
      durationSeconds: 9618,
      template: no3Oxime,
      standardCurve: oximeCurve,
    });

    expect(concentration).toBeCloseTo(31.28307692, 8);
    expect(qTheory).toBeCloseTo(543.3025818, 6);
    expect(result.faradaicEfficiencyPercent).toBeCloseTo(67.91282273, 6);
    expect(mass).toBeCloseTo(106.1975372, 6);
    expect(yieldRate).toBeCloseTo(39.74954604, 6);
  });

  it("uses nitrite-to-oxime electron number in theoretical charge", () => {
    const result = calculateOximeResult({
      nmrRatio: 1,
      chargeC: 800,
      durationSeconds: 9618,
      template: no2Oxime,
      standardCurve: oximeCurve,
    });
    expect(result.theoreticalChargeC).toBeCloseTo(362.2017212, 6);
  });

  it("throws on invalid slope, charge, time and area", () => {
    expect(() => calculateOximeConcentration(1, 0, 0)).toThrow("标曲斜率不能为0");
    expect(() =>
      calculateOximeResult({
        nmrRatio: 1,
        chargeC: 0,
        durationSeconds: 1,
        template: no3Oxime,
        standardCurve: oximeCurve,
      }),
    ).toThrow("总电荷量必须大于0");
    expect(() => calculateOximeYieldRate(1, 0, 1)).toThrow("测试时间必须大于0");
    expect(() => calculateOximeYieldRate(1, 1, 0)).toThrow("电极面积必须大于0");
  });
});

import { describe, expect, it } from "vitest";
import { buildCalculateViewModel } from "@/src/viewmodels/calculateViewModel";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import type {
  CalculationResult,
  ExperimentInput,
  NitriteByproductResult,
  ReactionTemplate,
  ResultSummary,
} from "@/src/types/domain";

const primaryResult: CalculationResult = {
  concentration: 1,
  concentrationUnit: "mg-N/L",
  amountLabel: "氮量",
  amount: 1,
  amountUnit: "μmol",
  theoreticalChargeC: 1,
  faradaicEfficiencyPercent: 20,
  yieldRate: 3,
  yieldUnit: "mg-N·h⁻¹·cm⁻²",
  anomalyFlags: [],
};

const primarySummary: ResultSummary = {
  replicateCount: 2,
  concentrationMean: 1,
  concentrationSD: 0.1,
  faradaicEfficiencyMean: 20,
  faradaicEfficiencySD: 1,
  yieldRateMean: 3,
  yieldRateSD: 0.2,
  amountMean: 1,
  amountSD: 0.1,
  theoreticalChargeMean: 1,
  theoreticalChargeSD: 0.1,
  concentrationUnit: "mg-N/L",
  yieldUnit: "mg-N·h⁻¹·cm⁻²",
  amountLabel: "氮量",
  amountUnit: "μmol",
};

const nitriteResult: NitriteByproductResult = {
  enabled: true,
  signalValues: [0.1, 0.11],
  dilutionFactor: 1000,
  electronNumber: 2,
  anomalies: [],
  resultSummary: {
    replicateCount: 2,
    concentrationMean: 2,
    concentrationSD: 0.1,
    amountMolMean: 0.001,
    amountMicromolMean: 1000,
    amountMassMgMean: 28,
    amountMassUnit: "mg-N",
    theoreticalChargeCMean: 2,
    faradaicEfficiencyMean: 12.5,
    faradaicEfficiencySD: 0.5,
    yieldRateMean: 4.25,
    yieldRateSD: 0.25,
    yieldUnit: "mg-N·h⁻¹·cm⁻²",
    detectedProductsTotalFE: 32.5,
    concentrationUnit: "mg-N/L",
  },
};

function inputFor(template: ReactionTemplate): ExperimentInput {
  return {
    reactionTemplateId: template.id,
    catalystName: "Bi",
    potentialV: -1.2,
    durationSeconds: 5400,
    chargeC: 100,
    signalValues: [0.4, 0.42],
    signalValue: 0.4,
  };
}

function build(template: ReactionTemplate, overrides: Partial<Parameters<typeof buildCalculateViewModel>[0]> = {}) {
  return buildCalculateViewModel({
    template,
    input: inputFor(template),
    result: primaryResult,
    calculationError: null,
    resultSummary: primarySummary,
    nitrite: null,
    curve: template.product === "ammonia" ? defaultStandardCurves[0] : defaultStandardCurves[2],
    curves: defaultStandardCurves,
    nitriteCurve: defaultStandardCurves[1],
    ...overrides,
  });
}

describe("calculate view model", () => {
  it.each([
    ["NO₃⁻ → NH₃", defaultTemplates[0], "NH₃", "NH₃ 吸光度"],
    ["NO₂⁻ → NH₃", defaultTemplates[1], "NH₃", "NH₃ 吸光度"],
    ["NO₃⁻ → Oxime", defaultTemplates[2], "环己酮肟", "相对积分"],
    ["NO₂⁻ → Oxime", defaultTemplates[3], "环己酮肟", "相对积分"],
  ])("maps %s through one display model", (_name, template, productLabel, detectionLabel) => {
    const model = build(template);
    expect(model.productLabel).toBe(productLabel);
    expect(model.detectionSections.map((section) => section.signalLabel)).toEqual([detectionLabel]);
    expect(model.result.sections[0]).toMatchObject({
      key: "primary",
      label: productLabel,
      replicateCount: 2,
      feLabel: "法拉第效率",
      feValue: "20.00% ± 1.00%",
      yieldLabel: "产率",
      yieldValue: "3.00 ± 0.20",
    });
    expect(model.advancedModules.map((module) => module.key)).toEqual(["common", "primary"]);
  });

  it("maps NO₃⁻ → NH₃ with NO₂⁻ detection, result, yield, dilution and anomaly summary", () => {
    const template = defaultTemplates[0];
    const input = {
      ...inputFor(template),
      nitriteByproduct: {
        enabled: true,
        signalValues: [0.1, 0.11],
        signalValue: 0.1,
        dilutionFactor: 1000,
        standardCurveId: defaultStandardCurves[1].id,
      },
    };
    const model = build(template, {
      input,
      nitrite: { ...nitriteResult, anomalies: ["NO2_SIGNAL_OUT_OF_RANGE"] },
    });

    expect(model.canAddNitriteDetection).toBe(false);
    expect(model.detectionSections.map((section) => section.signalLabel)).toEqual(["NH₃ 吸光度", "NO₂⁻ 吸光度"]);
    expect(model.result.sections[1]).toMatchObject({
      key: "nitrite",
      feLabel: "法拉第效率",
      feValue: "12.50% ± 0.50%",
      yieldLabel: "产率",
      yieldValue: "4.25 ± 0.25",
      yieldUnit: "mg-N·h⁻¹·cm⁻²",
    });
    expect(model.result.needsReview).toBe(true);
    expect(model.result.anomalies[0].flag).toBe("NO2_SIGNAL_OUT_OF_RANGE");
    expect(model.advancedModules[2]).toMatchObject({
      key: "nitrite",
      label: "NO₂⁻",
      rows: [{ label: "稀释倍数", value: "1000" }],
    });
  });

  it("keeps Calculate time conversion out of the view model and hides electron number from advanced summaries", () => {
    const model = build(defaultTemplates[0]);
    expect(model).not.toHaveProperty("timeDisplay");
    expect(JSON.stringify(model.advancedModules)).not.toContain("电子数");
    expect(model.advancedModules[0].rows).toEqual([
      { label: "电解液体积", value: "30 mL" },
      { label: "电极面积", value: "1 cm²" },
    ]);
  });

  it("shows both current Oxime calibration curves in the advanced summary", () => {
    const edited195 = {
      ...defaultStandardCurves[3],
      id: "curve-oxime-195-current",
      name: "当前 1.95 ppm 标曲",
      slope: 0.031,
      isDefault: true,
    };
    const curves = defaultStandardCurves.map((curve) => curve.oximeNmrPeak === "1.95" ? edited195 : curve);
    const model = build(defaultTemplates[2], { curves });
    const primary = model.advancedModules.find((module) => module.key === "primary");

    expect(primary?.editable).toBe(true);
    expect(primary?.curveSummaries?.map((curve) => curve.peakLabel)).toEqual([
      "1.35 ppm 积分区域",
      "1.95 ppm 积分区域",
    ]);
    expect(primary?.curveSummaries?.[1]).toMatchObject({
      curveName: "当前 1.95 ppm 标曲",
      curveDescription: expect.stringContaining("0.031C"),
    });
  });

  it("provides the frozen empty-state message without inventing results", () => {
    const template = defaultTemplates[1];
    const model = build(template, {
      input: { ...inputFor(template), signalValue: null, signalValues: [null] },
      result: null,
      resultSummary: null,
      calculationError: "请输入检测信号",
    });
    expect(model.result).toMatchObject({
      hasResult: false,
      emptyMessage: "请输入检测信号",
      sections: [],
    });
  });
});

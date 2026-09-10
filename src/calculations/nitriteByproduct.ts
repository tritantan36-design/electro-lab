import { convertSignalToConcentration } from "@/src/calculations/standardCurve";
import { FARADAY_CONSTANT, NITROGEN_MOLAR_MASS, assertFiniteNumber, assertPositive, secondsToHours } from "@/src/calculations/units";
import { buildStandardCurveSnapshot } from "@/src/features/standardCurves/curves";
import type {
  AnomalyFlag,
  NitriteByproductReplicateResult,
  NitriteByproductResult,
  NitriteByproductSummary,
  NitriteConcentrationUnit,
  ReactionTemplate,
  SignalStatistics,
  StandardCurve,
  StandardCurveSnapshot,
} from "@/src/types/domain";

export const NITRITE_BYPRODUCT_ELECTRON_NUMBER = 2;
export const NITRITE_MOLAR_MASS = 46.0055;
export const NITRITE_FORMULA_VERSION = "nitrite-byproduct-v1";

const supportedUnits = new Set<string>(["mg-N/L", "mg-NO2/L", "mg-NO₂⁻/L", "mmol/L"]);

export function isSupportedNitriteUnit(unit: string): unit is NitriteConcentrationUnit {
  return supportedUnits.has(unit);
}

export function convertNitriteSignalToConcentration(signalValue: number, curve: StandardCurve): number {
  return convertSignalToConcentration(signalValue, curve);
}

export function convertNitriteConcentrationToMoles(params: {
  concentration: number;
  concentrationUnit: string;
  volumeMl: number;
}): {
  amountMol: number;
  amountMicromol: number;
  amountMassMg: number | null;
  amountMassUnit: string | null;
} {
  const { concentration, concentrationUnit, volumeMl } = params;
  assertFiniteNumber(concentration, "亚硝酸根浓度必须是有效数值");
  assertPositive(volumeMl, "电解液体积必须大于0");

  if (!isSupportedNitriteUnit(concentrationUnit)) {
    throw new Error(`不支持的亚硝酸根标曲浓度单位：${concentrationUnit}`);
  }

  if (concentrationUnit === "mg-N/L") {
    const amountMassMg = (concentration * volumeMl) / 1000;
    const amountMol = amountMassMg / 1000 / NITROGEN_MOLAR_MASS;
    return {
      amountMol,
      amountMicromol: amountMol * 1_000_000,
      amountMassMg,
      amountMassUnit: "mg-N",
    };
  }

  if (concentrationUnit === "mg-NO2/L" || concentrationUnit === "mg-NO₂⁻/L") {
    const amountMassMg = (concentration * volumeMl) / 1000;
    const amountMol = amountMassMg / 1000 / NITRITE_MOLAR_MASS;
    return {
      amountMol,
      amountMicromol: amountMol * 1_000_000,
      amountMassMg,
      amountMassUnit: "mg-NO₂⁻",
    };
  }

  const amountMol = (concentration * volumeMl) / 1_000_000;
  return {
    amountMol,
    amountMicromol: amountMol * 1_000_000,
    amountMassMg: amountMol * NITRITE_MOLAR_MASS * 1000,
    amountMassUnit: "mg-NO₂⁻",
  };
}

export function calculateNitriteTheoreticalCharge(amountMol: number): number {
  assertFiniteNumber(amountMol, "亚硝酸根物质的量必须是有效数值");
  return amountMol * NITRITE_BYPRODUCT_ELECTRON_NUMBER * FARADAY_CONSTANT;
}

export function calculateNitriteFaradaicEfficiency(theoreticalChargeC: number, chargeC: number): number {
  assertFiniteNumber(theoreticalChargeC, "亚硝酸根理论电荷必须是有效数值");
  assertPositive(chargeC, "总电荷量必须大于0");
  return (theoreticalChargeC / chargeC) * 100;
}

/** Uses the same mass / time / geometric-area convention as ammonia yield. */
export function calculateNitriteYieldRate(massMg: number, durationSeconds: number, areaCm2: number): number {
  assertFiniteNumber(massMg, "亚硝酸根质量必须是有效数值");
  assertPositive(areaCm2, "电极面积必须大于0");
  return massMg / (secondsToHours(durationSeconds) * areaCm2);
}

export function calculateDetectedProductsTotalFE(nh3FaradaicEfficiencyPercent: number, nitriteFaradaicEfficiencyPercent: number): number {
  assertFiniteNumber(nh3FaradaicEfficiencyPercent, "氨法拉第效率必须是有效数值");
  assertFiniteNumber(nitriteFaradaicEfficiencyPercent, "亚硝酸根法拉第效率必须是有效数值");
  return nh3FaradaicEfficiencyPercent + nitriteFaradaicEfficiencyPercent;
}

function mean(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function sampleStandardDeviation(values: number[]): number | null {
  if (values.length < 2) return null;
  const average = mean(values);
  return Math.sqrt(values.reduce((sum, value) => sum + (value - average) ** 2, 0) / (values.length - 1));
}

function summarizeNitriteResults(
  replicates: NitriteByproductReplicateResult[],
  nh3FaradaicEfficiencyPercent: number | null | undefined,
): NitriteByproductSummary {
  const concentrations = replicates.map((item) => item.concentration);
  const amountMols = replicates.map((item) => item.amountMol);
  const amountMicromols = replicates.map((item) => item.amountMicromol);
  const amountMassValues = replicates
    .map((item) => item.amountMassMg)
    .filter((value): value is number => value !== null && Number.isFinite(value));
  const charges = replicates.map((item) => item.theoreticalChargeC);
  const efficiencies = replicates.map((item) => item.faradaicEfficiencyPercent);
  const yields = replicates.map((item) => item.yieldRate);
  const nitriteFeMean = mean(efficiencies);

  return {
    replicateCount: replicates.length,
    concentrationMean: mean(concentrations),
    concentrationSD: sampleStandardDeviation(concentrations),
    amountMolMean: mean(amountMols),
    amountMicromolMean: mean(amountMicromols),
    amountMassMgMean: amountMassValues.length ? mean(amountMassValues) : null,
    amountMassUnit: replicates[0]?.amountMassUnit ?? null,
    theoreticalChargeCMean: mean(charges),
    faradaicEfficiencyMean: nitriteFeMean,
    faradaicEfficiencySD: sampleStandardDeviation(efficiencies),
    yieldRateMean: mean(yields),
    yieldRateSD: sampleStandardDeviation(yields),
    yieldUnit: replicates[0]?.yieldUnit ?? "mg·h⁻¹·cm⁻²",
    detectedProductsTotalFE:
      typeof nh3FaradaicEfficiencyPercent === "number" && Number.isFinite(nh3FaradaicEfficiencyPercent)
        ? calculateDetectedProductsTotalFE(nh3FaradaicEfficiencyPercent, nitriteFeMean)
        : null,
    concentrationUnit: replicates[0]?.concentrationUnit ?? "",
  };
}

function collectNitriteAnomalies(params: {
  curve: StandardCurve;
  curveConcentrations: number[];
  concentrations: number[];
  signalStatistics: SignalStatistics;
  replicateResults: NitriteByproductReplicateResult[];
  resultSummary: NitriteByproductSummary;
  rsdLimit: number;
}): AnomalyFlag[] {
  const { curve, curveConcentrations, concentrations, signalStatistics, replicateResults, resultSummary, rsdLimit } = params;
  const flags: AnomalyFlag[] = [];
  if (Math.abs(curve.slope) <= 1e-12 || curve.qualityStatus === "invalid") flags.push("NO2_CURVE_INVALID");
  if (
    curveConcentrations.some(
      (value) =>
        (curve.validMin !== undefined && value < curve.validMin) ||
        (curve.validMax !== undefined && value > curve.validMax),
    )
  ) {
    flags.push("NO2_SIGNAL_OUT_OF_RANGE");
  }
  if (concentrations.some((value) => value < 0)) flags.push("NO2_NEGATIVE_CONCENTRATION");
  if (signalStatistics.rsdPercent !== null && signalStatistics.rsdPercent > rsdLimit) flags.push("NO2_HIGH_DETECTION_RSD");
  if (replicateResults.some((item) => item.faradaicEfficiencyPercent > 100)) flags.push("NO2_FE_ABOVE_100");
  if (resultSummary.detectedProductsTotalFE !== null && resultSummary.detectedProductsTotalFE > 100) flags.push("TOTAL_FE_ABOVE_100");
  if (
    replicateResults.some(
      (item) =>
        !Number.isFinite(item.concentration) ||
        !Number.isFinite(item.amountMol) ||
        !Number.isFinite(item.theoreticalChargeC) ||
        !Number.isFinite(item.faradaicEfficiencyPercent),
    )
  ) {
    flags.push("INVALID_RESULT");
  }
  return Array.from(new Set(flags));
}

export function calculateNitriteByproduct(params: {
  signalValues: number[];
  signalStatistics: SignalStatistics;
  chargeC: number;
  /** Required for new calculations; legacy callers default to one hour for compatibility. */
  durationSeconds?: number;
  template: ReactionTemplate;
  curve: StandardCurve | null;
  dilutionFactor: number;
  nh3FaradaicEfficiencyPercent?: number | null;
}): NitriteByproductResult {
  const { signalValues, signalStatistics, chargeC, durationSeconds = 3600, template, curve, dilutionFactor, nh3FaradaicEfficiencyPercent } = params;
  if (!signalValues.length) {
    return {
      enabled: true,
      signalValues,
      signalStatistics,
      dilutionFactor,
      electronNumber: NITRITE_BYPRODUCT_ELECTRON_NUMBER,
      standardCurveId: curve?.id,
      standardCurveSnapshot: curve ? buildStandardCurveSnapshot(curve) : undefined,
      anomalies: curve ? [] : ["NO2_CURVE_MISSING"],
      errorMessage: curve ? undefined : "尚未设置默认亚硝酸根标曲",
    };
  }
  if (!curve) {
    return {
      enabled: true,
      signalValues,
      signalStatistics,
      dilutionFactor,
      electronNumber: NITRITE_BYPRODUCT_ELECTRON_NUMBER,
      anomalies: ["NO2_CURVE_MISSING"],
      errorMessage: "尚未设置默认亚硝酸根标曲",
    };
  }
  if (!isSupportedNitriteUnit(curve.concentrationUnit)) {
    return {
      enabled: true,
      signalValues,
      signalStatistics,
      dilutionFactor,
      electronNumber: NITRITE_BYPRODUCT_ELECTRON_NUMBER,
      standardCurveId: curve.id,
      standardCurveSnapshot: buildStandardCurveSnapshot(curve),
      anomalies: ["NO2_UNIT_UNSUPPORTED"],
      errorMessage: `不支持的亚硝酸根标曲浓度单位：${curve.concentrationUnit}`,
    };
  }

  try {
    assertPositive(dilutionFactor, "亚硝酸根稀释倍数必须大于0");
    const replicateResults = signalValues.map((signalValue, index) => {
      const curveConcentration = convertNitriteSignalToConcentration(signalValue, curve);
      const concentration = curveConcentration * dilutionFactor;
      const amount = convertNitriteConcentrationToMoles({
        concentration,
        concentrationUnit: curve.concentrationUnit,
        volumeMl: template.electrolyteVolumeMl,
      });
      const theoreticalChargeC = calculateNitriteTheoreticalCharge(amount.amountMol);
      const amountMassMg = amount.amountMassMg ?? amount.amountMol * NITRITE_MOLAR_MASS * 1000;
      const amountMassUnit = amount.amountMassUnit ?? "mg-NO₂⁻";
      const yieldUnit = `${amountMassUnit}·h⁻¹·cm⁻²`;
      return {
        index: index + 1,
        signalValue,
        curveConcentration,
        concentration,
        concentrationUnit: curve.concentrationUnit,
        amountMol: amount.amountMol,
        amountMicromol: amount.amountMicromol,
        amountMassMg,
        amountMassUnit,
        theoreticalChargeC,
        faradaicEfficiencyPercent: calculateNitriteFaradaicEfficiency(theoreticalChargeC, chargeC),
        yieldRate: calculateNitriteYieldRate(amountMassMg, durationSeconds, template.electrodeAreaCm2),
        yieldUnit,
      };
    });
    const resultSummary = summarizeNitriteResults(replicateResults, nh3FaradaicEfficiencyPercent);
    return {
      enabled: true,
      signalValues,
      signalStatistics,
      dilutionFactor,
      electronNumber: NITRITE_BYPRODUCT_ELECTRON_NUMBER,
      standardCurveId: curve.id,
      standardCurveSnapshot: buildStandardCurveSnapshot(curve),
      replicateResults,
      resultSummary,
      anomalies: collectNitriteAnomalies({
        curve,
        curveConcentrations: replicateResults.map((item) => item.curveConcentration),
        concentrations: replicateResults.map((item) => item.concentration),
        signalStatistics,
        replicateResults,
        resultSummary,
        rsdLimit: template.replicateRsdWarningPercent ?? 5,
      }),
    };
  } catch (error) {
    return {
      enabled: true,
      signalValues,
      signalStatistics,
      dilutionFactor,
      electronNumber: NITRITE_BYPRODUCT_ELECTRON_NUMBER,
      standardCurveId: curve.id,
      standardCurveSnapshot: buildStandardCurveSnapshot(curve),
      anomalies: ["NO2_CURVE_INVALID"],
      errorMessage: error instanceof Error ? error.message : "亚硝酸根副产物计算失败",
    };
  }
}

export function nitriteSnapshotFromCurve(params: {
  enabled: boolean;
  dilutionFactor: number;
  curve: StandardCurve | null;
}) {
  const { enabled, dilutionFactor, curve } = params;
  return {
    enabled,
    electronNumber: NITRITE_BYPRODUCT_ELECTRON_NUMBER,
    dilutionFactor,
    standardCurveId: curve?.id,
    standardCurveName: curve?.name,
    standardCurveVersion: curve?.version,
    standardCurveSlope: curve?.slope,
    standardCurveIntercept: curve?.intercept,
    standardCurveR2: curve?.rSquared ?? null,
    standardCurveValidMin: curve?.validMin ?? null,
    standardCurveValidMax: curve?.validMax ?? null,
    concentrationUnit: curve?.concentrationUnit,
    signalUnit: curve?.signalUnit ?? (curve?.signalType === "nmrRatio" ? "relative integral" : "Abs"),
    faradayConstant: FARADAY_CONSTANT,
    formulaVersion: NITRITE_FORMULA_VERSION,
  } as const;
}

export function nitriteCurveFromSnapshot(snapshot: StandardCurveSnapshot | undefined): StandardCurve | null {
  if (!snapshot) return null;
  return {
    id: snapshot.standardCurveId,
    type: "nitrite",
    name: snapshot.standardCurveName,
    analyte: "NO₂⁻",
    signalType: "absorbance",
    signalUnit: snapshot.standardCurveSignalUnit,
    slope: snapshot.standardCurveSlope,
    intercept: snapshot.standardCurveIntercept,
    rSquared: snapshot.standardCurveR2,
    residualVariance: snapshot.standardCurveResidualVariance,
    concentrationUnit: snapshot.standardCurveConcentrationUnit,
    validMin: snapshot.standardCurveValidMin ?? undefined,
    validMax: snapshot.standardCurveValidMax ?? undefined,
    pointCount: snapshot.standardCurvePointCount,
    version: snapshot.standardCurveVersion,
    isActive: true,
    createdAt: "",
    updatedAt: "",
  };
}

import { collectCommonAnomalies } from "@/src/calculations/anomalies";
import { assertCalibrationUnit } from "@/src/calculations/calibrationUnits";
import { convertSignalToConcentration } from "@/src/calculations/standardCurve";
import { assertFiniteNumber, assertPositive, secondsToHours } from "@/src/calculations/units";
import type { CalculationResult, OximeNmrPeak, ReactionTemplate, StandardCurve } from "@/src/types/domain";

export type { OximeNmrPeak } from "@/src/types/domain";

export const DEFAULT_OXIME_NMR_PEAK: OximeNmrPeak = "1.35";

export const OXIME_NMR_CALIBRATIONS: Record<
  OximeNmrPeak,
  { curveId: string; slope: number; intercept: number; rSquared: number }
> = {
  "1.35": {
    curveId: "curve-oxime-nmr-135",
    slope: 0.09107,
    intercept: -0.00359,
    rSquared: 0.9996,
  },
  "1.95": {
    curveId: "curve-oxime-nmr-195",
    slope: 0.02979,
    intercept: -0.00315,
    rSquared: 0.9993,
  },
};

export interface OximeInput {
  nmrRatio: number;
  chargeC: number;
  durationSeconds: number;
  template: ReactionTemplate;
  standardCurve: StandardCurve;
}

export function calculateOximeConcentration(nmrRatio: number, slope: number, intercept: number): number {
  return convertSignalToConcentration(nmrRatio, { slope, intercept });
}

export function calculateOximeTheoreticalCharge(
  concentrationMmolL: number,
  volumeMl: number,
  electronNumber: number,
): number {
  assertFiniteNumber(concentrationMmolL, "浓度必须是有效数值");
  assertPositive(volumeMl, "电解液体积必须大于0");
  assertPositive(electronNumber, "电子转移数必须大于0");
  return concentrationMmolL * volumeMl * electronNumber * 0.096485;
}

export function calculateOximeMassMg(
  concentrationMmolL: number,
  volumeMl: number,
  molecularWeight: number,
): number {
  assertPositive(molecularWeight, "分子量必须大于0");
  return (concentrationMmolL * volumeMl * molecularWeight) / 1000;
}

export function calculateOximeYieldRate(
  massMg: number,
  durationSeconds: number,
  areaCm2: number,
): number {
  assertPositive(areaCm2, "电极面积必须大于0");
  return massMg / (secondsToHours(durationSeconds) * areaCm2);
}

export function calculateOximeResult(input: OximeInput): CalculationResult {
  const { nmrRatio, chargeC, durationSeconds, template, standardCurve } = input;
  assertCalibrationUnit("oxime", standardCurve.concentrationUnit);
  assertPositive(chargeC, "总电荷量必须大于0");
  const concentration = calculateOximeConcentration(
    nmrRatio,
    standardCurve.slope,
    standardCurve.intercept,
  );
  const theoreticalChargeC = calculateOximeTheoreticalCharge(
    concentration,
    template.electrolyteVolumeMl,
    template.electronNumber,
  );
  const faradaicEfficiencyPercent = (theoreticalChargeC / chargeC) * 100;
  const amount = calculateOximeMassMg(
    concentration,
    template.electrolyteVolumeMl,
    template.molecularWeight ?? 113.1576,
  );
  const yieldRate = calculateOximeYieldRate(
    amount,
    durationSeconds,
    template.electrodeAreaCm2,
  );

  return {
    concentration,
    concentrationUnit: "mmol/L",
    amountLabel: "总产物量",
    amount,
    amountUnit: "mg",
    theoreticalChargeC,
    faradaicEfficiencyPercent,
    yieldRate,
    yieldUnit: template.yieldUnit,
    anomalyFlags: collectCommonAnomalies({
      signalValue: nmrRatio,
      standardCurve,
      concentration,
      faradaicEfficiencyPercent,
      yieldRate,
    }),
  };
}

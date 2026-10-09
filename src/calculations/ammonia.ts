import { collectCommonAnomalies } from "@/src/calculations/anomalies";
import { assertCalibrationUnit } from "@/src/calculations/calibrationUnits";
import { convertSignalToConcentration } from "@/src/calculations/standardCurve";
import {
  FARADAY_CONSTANT,
  NITROGEN_MOLAR_MASS,
  assertFiniteNumber,
  assertPositive,
  mlToL,
  mmolLToMolL,
  secondsToHours,
} from "@/src/calculations/units";
import type { CalculationResult, ReactionTemplate, StandardCurve } from "@/src/types/domain";

export interface AmmoniaInput {
  absorbance: number;
  chargeC: number;
  durationSeconds: number;
  template: ReactionTemplate;
  standardCurve: StandardCurve;
}

export function calculateStandardConcentration(absorbance: number, slope: number, intercept: number): number {
  return convertSignalToConcentration(absorbance, { slope, intercept });
}

export function applyDilution(concentration: number, dilutionFactor: number): number {
  assertFiniteNumber(concentration, "标曲浓度必须是有效数值");
  assertPositive(dilutionFactor, "稀释倍数必须大于0");
  return concentration * dilutionFactor;
}

export function nitrogenMassConcentrationToMmolL(mgNPerL: number): number {
  assertFiniteNumber(mgNPerL, "质量浓度必须是有效数值");
  return mgNPerL / NITROGEN_MOLAR_MASS;
}

export function calculateNitrogenMoles(concentrationMmolL: number, volumeMl: number): number {
  return mmolLToMolL(concentrationMmolL) * mlToL(volumeMl);
}

export function calculateTheoreticalCharge(moles: number, electronNumber: number): number {
  assertFiniteNumber(moles, "物质的量必须是有效数值");
  assertPositive(electronNumber, "电子转移数必须大于0");
  return moles * electronNumber * FARADAY_CONSTANT;
}

export function calculateFaradaicEfficiencyPercent(theoreticalChargeC: number, chargeC: number): number {
  assertPositive(chargeC, "总电荷量必须大于0");
  return (theoreticalChargeC / chargeC) * 100;
}

export function calculateNitrogenMassMg(mgNPerL: number, volumeMl: number): number {
  return mgNPerL * mlToL(volumeMl);
}

export function calculateYieldRateMgN(massMg: number, durationSeconds: number, areaCm2: number): number {
  assertPositive(areaCm2, "电极面积必须大于0");
  return massMg / (secondsToHours(durationSeconds) * areaCm2);
}

export function calculateAmmoniaResult(input: AmmoniaInput): CalculationResult {
  const { absorbance, chargeC, durationSeconds, template, standardCurve } = input;
  assertCalibrationUnit("ammonia", standardCurve.concentrationUnit);
  const c0 = calculateStandardConcentration(
    absorbance,
    standardCurve.slope,
    standardCurve.intercept,
  );
  const massConcentration = applyDilution(c0, template.dilutionFactor);
  const concentration = nitrogenMassConcentrationToMmolL(massConcentration);
  const molesN = calculateNitrogenMoles(concentration, template.electrolyteVolumeMl);
  const theoreticalChargeC = calculateTheoreticalCharge(molesN, template.electronNumber);
  const faradaicEfficiencyPercent = calculateFaradaicEfficiencyPercent(
    theoreticalChargeC,
    chargeC,
  );
  const amount = calculateNitrogenMassMg(massConcentration, template.electrolyteVolumeMl);
  const yieldRate = calculateYieldRateMgN(
    amount,
    durationSeconds,
    template.electrodeAreaCm2,
  );

  return {
    concentration,
    concentrationUnit: "mmol-N/L",
    amountLabel: "总氮质量",
    amount,
    amountUnit: "mg-N",
    theoreticalChargeC,
    faradaicEfficiencyPercent,
    yieldRate,
    yieldUnit: template.yieldUnit,
    anomalyFlags: collectCommonAnomalies({
      signalValue: absorbance,
      standardCurve,
      concentration,
      curveConcentration: c0,
      faradaicEfficiencyPercent,
      yieldRate,
    }),
  };
}

import { anomalyDetail } from "@/src/calculations/anomalies";
import { getAdditionalAnalyteInput, getAdditionalAnalyteSignalValues } from "@/src/calculations/additionalAnalytes";
import { getInputSignalValues, signalStatistics } from "@/src/calculations/replicates";
import { curveEquationLabel } from "@/src/calculations/standardCurve";
import { resolveCalculationCurve, oximeNmrPeakForCurve } from "@/src/features/standardCurves/curves";
import type {
  AnomalyFlag,
  AdditionalAnalyteResult,
  CalculationResult,
  ExperimentInput,
  NitriteByproductResult,
  ReactionTemplate,
  ResultSummary,
  StandardCurve,
} from "@/src/types/domain";
import { formatCompact, formatNumber } from "@/src/utils/format";

import { evaluateFeReliability } from "@/src/features/experiments/reliability";

export interface CalculateAnomalyViewModel {
  flag: AnomalyFlag;
  title: string;
  description: string;
  checks: string;
}

export interface CalculateDetectionSectionViewModel {
  key: "primary" | "nitrite" | "ammonia";
  label: string;
  signalLabel: string;
  values: number[];
  inputValue: number | null;
  hasReplicates: boolean;
  replicateCount: number;
  summary: string;
  removable: boolean;
  errorMessage: string | null;
  anomalies: CalculateAnomalyViewModel[];
}

export interface CalculateResultSectionViewModel {
  key: "primary" | "nitrite" | "ammonia";
  label: string;
  replicateCount: number;
  feLabel: string;
  feValue: string;
  yieldLabel: string;
  yieldValue: string;
  yieldUnit: string;
  reliability?: ReturnType<typeof evaluateFeReliability>;
}

export interface CalculateAdvancedModuleViewModel {
  key: "common" | "primary" | "nitrite" | "ammonia";
  label: string;
  editable: boolean;
  curveName?: string;
  curveDescription?: string;
  curveSummaries?: Array<{ peakLabel: string; curveName: string; curveDescription: string }>;
  rows: Array<{ label: string; value: string }>;
}

export interface CalculateViewModel {
  productLabel: string;
  canAddNitriteDetection: boolean;
  canAddAmmoniaDetection: boolean;
  detectionSections: CalculateDetectionSectionViewModel[];
  result: {
    hasResult: boolean;
    emptyMessage: string;
    needsReview: boolean;
    reliabilityLabel: string;
    sections: CalculateResultSectionViewModel[];
    anomalies: CalculateAnomalyViewModel[];
  };
  advancedModules: CalculateAdvancedModuleViewModel[];
}

interface BuildCalculateViewModelParams {
  primaryFeValues?: number[];
  template: ReactionTemplate;
  input: ExperimentInput;
  result: CalculationResult | null;
  calculationError: string | null;
  resultSummary: ResultSummary | null;
  nitrite: NitriteByproductResult | null;
  ammoniaAdditional?: AdditionalAnalyteResult | null;
  curve: StandardCurve | null;
  nitriteCurve: StandardCurve | null;
  ammoniaCurve?: StandardCurve | null;
  curves?: StandardCurve[];
}

function productLabel(template: ReactionTemplate) {
  return template.product === "ammonia" ? "NH₃" : "环己酮肟";
}

function signalLabel(template: ReactionTemplate) {
  return template.signalType === "absorbance" ? "NH₃ 吸光度" : "相对积分";
}

function meanSd(mean: number | null, sd: number | null, digits = 3, suffix = "") {
  if (mean === null) return "—";
  const base = `${formatNumber(mean, digits)}${suffix}`;
  return sd === null ? base : `${base} ± ${formatNumber(sd, digits)}${suffix}`;
}

function curveEquation(curve: Pick<StandardCurve, "type" | "slope" | "intercept">) {
  const symbol = curveEquationLabel(curve.type ?? "ammonia");
  const sign = curve.intercept >= 0 ? "+" : "-";
  return `${symbol} = ${formatCompact(curve.slope, 5)}C ${sign} ${formatCompact(Math.abs(curve.intercept), 5)}`;
}

function curveDescription(curve: StandardCurve) {
  const rSquared = curve.rSquared === null || curve.rSquared === undefined || !Number.isFinite(curve.rSquared)
    ? "—"
    : formatCompact(curve.rSquared, 5);
  return `${curveEquation(curve)} · R² ${rSquared}`;
}

function anomalyRows(flags: AnomalyFlag[]): CalculateAnomalyViewModel[] {
  return flags.map((flag) => {
    const detail = anomalyDetail(flag);
    return {
      flag,
      title: detail.title,
      description: detail.description,
      checks: detail.checks.join("；"),
    };
  });
}

function nitriteValues(input: ExperimentInput): number[] {
  const nitrite = input.nitriteByproduct;
  if (!nitrite?.enabled) return [];
  const values = (nitrite.signalValues ?? []).filter((value): value is number => typeof value === "number" && Number.isFinite(value));
  if (values.length) return values;
  return nitrite.signalValue === null || nitrite.signalValue === undefined ? [] : [nitrite.signalValue];
}

/** Pure presentation mapping; calculations and writes remain in useElectroLab/calculations. */
export function buildCalculateViewModel(params: BuildCalculateViewModelParams): CalculateViewModel {
  const primaryLabel = productLabel(params.template);
  const primaryValues = getInputSignalValues(params.input);
  const primaryStats = signalStatistics(primaryValues);
  const nitriteEnabled = params.template.id === "no3-to-nh3" && Boolean(params.input.nitriteByproduct?.enabled);
  const ammoniaInput = getAdditionalAnalyteInput(params.input, "ammonia");
  const ammoniaEnabled = params.template.product === "oxime" && Boolean(ammoniaInput?.enabled);
  const ammoniaValues = getAdditionalAnalyteSignalValues(ammoniaInput);
  const ammoniaStats = signalStatistics(ammoniaValues);
  const no2Values = nitriteValues(params.input);
  const no2Stats = signalStatistics(no2Values);
  const nitriteSummary = params.nitrite?.resultSummary;
  const resultFlags = [...(params.result?.anomalyFlags ?? []), ...(params.nitrite?.anomalies ?? []), ...(params.ammoniaAdditional?.anomalies ?? [])];
  const resultSections: CalculateResultSectionViewModel[] = [];

  if (params.result) {
    const summary = params.resultSummary;
    resultSections.push({
      key: "primary",
      label: primaryLabel,
      replicateCount: summary?.replicateCount ?? 1,
      feLabel: "法拉第效率",
      feValue: summary
        ? meanSd(summary.faradaicEfficiencyMean, summary.faradaicEfficiencySD, 2, "%")
        : `${formatNumber(params.result.faradaicEfficiencyPercent, 2)}%`,
      yieldLabel: "产率",
      yieldValue: summary
        ? meanSd(summary.yieldRateMean, summary.yieldRateSD, 2)
        : formatNumber(params.result.yieldRate, 2),
      yieldUnit: params.result.yieldUnit,
    });
  }

  if (nitriteSummary) {
    resultSections.push({
      key: "nitrite",
      label: "NO₂⁻",
      replicateCount: nitriteSummary.replicateCount,
      feLabel: "法拉第效率",
      feValue: meanSd(nitriteSummary.faradaicEfficiencyMean, nitriteSummary.faradaicEfficiencySD, 2, "%"),
      yieldLabel: "产率",
      yieldValue: meanSd(nitriteSummary.yieldRateMean, nitriteSummary.yieldRateSD, 2),
      yieldUnit: nitriteSummary.yieldUnit,
    });
  }

  if (params.ammoniaAdditional?.resultSummary) {
    const summary = params.ammoniaAdditional.resultSummary;
    resultSections.push({
      key: "ammonia",
      label: "NH₃",
      replicateCount: summary.replicateCount,
      feLabel: "法拉第效率",
      feValue: meanSd(summary.faradaicEfficiencyMean, summary.faradaicEfficiencySD, 2, "%"),
      yieldLabel: "产率",
      yieldValue: meanSd(summary.yieldRateMean, summary.yieldRateSD, 2),
      yieldUnit: summary.yieldUnit,
    });
  }

  const detectionSections: CalculateDetectionSectionViewModel[] = [
    {
      key: "primary",
      label: primaryLabel,
      signalLabel: signalLabel(params.template),
      values: primaryValues,
      inputValue: params.input.signalValue ?? params.input.signalValues?.[0] ?? null,
      hasReplicates: primaryValues.length > 1,
      replicateCount: primaryValues.length,
      summary: meanSd(primaryStats.mean, primaryStats.sd, 3),
      removable: false,
      errorMessage: params.curve ? null : params.calculationError || "请先设置或启用当前标曲",
      anomalies: [],
    },
  ];

  if (nitriteEnabled) {
    detectionSections.push({
      key: "nitrite",
      label: "NO₂⁻",
      signalLabel: "NO₂⁻ 吸光度",
      values: no2Values,
      inputValue: params.input.nitriteByproduct?.signalValue ?? params.input.nitriteByproduct?.signalValues?.[0] ?? null,
      hasReplicates: no2Values.length > 1,
      replicateCount: no2Values.length,
      summary: meanSd(no2Stats.mean, no2Stats.sd, 3),
      removable: true,
      errorMessage: nitriteSummary ? null : params.nitrite?.errorMessage ?? null,
      anomalies: anomalyRows(params.nitrite?.anomalies ?? []),
    });
  }


  if (ammoniaEnabled) {
    detectionSections.push({
      key: "ammonia",
      label: "NH₃",
      signalLabel: "NH₃ 吸光度",
      values: ammoniaValues,
      inputValue: ammoniaInput?.signalValue ?? ammoniaInput?.signalValues?.[0] ?? null,
      hasReplicates: ammoniaValues.length > 1,
      replicateCount: ammoniaValues.length,
      summary: meanSd(ammoniaStats.mean, ammoniaStats.sd, 3),
      removable: true,
      errorMessage: params.ammoniaAdditional?.resultSummary ? null : params.ammoniaAdditional?.errorMessage ?? null,
      anomalies: anomalyRows(params.ammoniaAdditional?.anomalies ?? []),
    });
  }

  const advancedModules: CalculateAdvancedModuleViewModel[] = [
    {
      key: "common",
      label: "公共计算参数",
      editable: false,
      rows: [
        { label: "电解液体积", value: `${params.template.electrolyteVolumeMl} mL` },
        { label: "电极面积", value: `${params.template.electrodeAreaCm2} cm²` },
      ],
    },
    {
      key: "primary",
      label: primaryLabel,
      editable: true,
      curveName: params.curve?.name ?? "暂无可用标曲",
      curveDescription: params.curve ? curveDescription(params.curve) : "请先设置或启用当前标曲",
      curveSummaries: params.template.product === "oxime"
        ? (["1.35", "1.95"] as const).map((peak) => {
            const curve = params.curve && oximeNmrPeakForCurve(params.curve) === peak ? params.curve : resolveCalculationCurve(params.curves ?? (params.curve ? [params.curve] : []), "oxime", undefined, peak);
            return {
              peakLabel: `${peak} ppm 积分区域`,
              curveName: curve?.name ?? "暂无可用标曲",
              curveDescription: curve ? curveDescription(curve) : "请先设置或启用当前标曲",
            };
          })
        : undefined,
      rows: params.template.product === "oxime" ? [] : [{ label: "稀释倍数", value: String(params.template.dilutionFactor) }],
    },
  ];

  if (nitriteEnabled) {
    advancedModules.push({
      key: "nitrite",
      label: "NO₂⁻",
      editable: true,
      curveName: params.nitriteCurve?.name ?? "尚未设置标曲",
      curveDescription: params.nitriteCurve ? curveDescription(params.nitriteCurve) : "请选择标曲",
      rows: [{ label: "稀释倍数", value: String(params.input.nitriteByproduct?.dilutionFactor ?? "—") }],
    });
  }


  if (ammoniaEnabled) {
    advancedModules.push({
      key: "ammonia",
      label: "NH₃",
      editable: true,
      curveName: params.ammoniaCurve?.name ?? "尚未设置标曲",
      curveDescription: params.ammoniaCurve ? curveDescription(params.ammoniaCurve) : "请选择标曲",
      rows: [{ label: "稀释倍数", value: String(ammoniaInput?.dilutionFactor ?? "—") }],
    });
  }

  for (const section of resultSections) {
    const values = section.key === "primary" ? params.primaryFeValues ?? (params.result ? [params.result.faradaicEfficiencyPercent] : []) :
      section.key === "nitrite" ? (params.nitrite?.replicateResults ?? []).map((item) => item.faradaicEfficiencyPercent) :
      (params.ammoniaAdditional?.replicateResults ?? []).map((item) => item.result.faradaicEfficiencyPercent);
    section.reliability = evaluateFeReliability(values);
  }
  const detectionError = params.ammoniaAdditional?.errorMessage || params.nitrite?.errorMessage;
  if (detectionError && resultSections.length) resultFlags.push("INVALID_RESULT");
  const hasResult = resultSections.length > 0;
  const emptyMessage = nitriteEnabled
    ? params.nitrite?.errorMessage ?? params.calculationError ?? "输入 NH₃或NO₂⁻检测信号后自动计算"
    : ammoniaEnabled
      ? params.ammoniaAdditional?.errorMessage ?? params.calculationError ?? "输入环己酮肟或 NH₃ 检测信号后自动计算"
    : params.calculationError || "输入实验数据后自动计算";

  return {
    productLabel: primaryLabel,
    canAddNitriteDetection: params.template.id === "no3-to-nh3" && !nitriteEnabled,
    canAddAmmoniaDetection: params.template.product === "oxime" && !ammoniaEnabled,
    detectionSections,
    result: {
      hasResult,
      emptyMessage,
      needsReview: resultFlags.length > 0,
      reliabilityLabel: resultFlags.length ? "需检查" : resultSections.some((section) => (section.reliability?.count ?? 0) > 1) ? "正常" : "未评估",
      sections: resultSections,
      anomalies: anomalyRows(resultFlags),
    },
    advancedModules,
  };
}

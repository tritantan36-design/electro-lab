import type { AnomalyFlag, StandardCurve } from "@/src/types/domain";

export function collectCommonAnomalies(params: {
  signalValue: number;
  standardCurve: StandardCurve;
  concentration: number;
  faradaicEfficiencyPercent: number;
  yieldRate: number;
}): AnomalyFlag[] {
  const flags: AnomalyFlag[] = [];
  const { signalValue, standardCurve, concentration, faradaicEfficiencyPercent, yieldRate } =
    params;

  if (
    (standardCurve.validMin !== undefined && signalValue < standardCurve.validMin) ||
    (standardCurve.validMax !== undefined && signalValue > standardCurve.validMax)
  ) {
    flags.push("SIGNAL_OUT_OF_RANGE");
  }
  if (concentration < 0) flags.push("NEGATIVE_CONCENTRATION");
  if (faradaicEfficiencyPercent > 100) flags.push("FE_OVER_100");
  if (faradaicEfficiencyPercent < 0) flags.push("FE_NEGATIVE");
  if (yieldRate > 1000) flags.push("YIELD_HIGH");
  if (
    !Number.isFinite(concentration) ||
    !Number.isFinite(faradaicEfficiencyPercent) ||
    !Number.isFinite(yieldRate)
  ) {
    flags.push("INVALID_RESULT");
  }

  return flags;
}

export function anomalyLabel(flag: AnomalyFlag): string {
  const labels: Record<AnomalyFlag, string> = {
    FE_OVER_100: "FE 超过 100%，请检查 Q、标曲或稀释倍数",
    FE_NEGATIVE: "FE 为负值，请检查标曲截距或检测信号",
    NEGATIVE_CONCENTRATION: "浓度为负值，请检查标曲和检测信号",
    SIGNAL_OUT_OF_RANGE: "检测信号超出标曲有效范围",
    RSD_OVER_THRESHOLD: "平行数据 RSD 超过模板阈值，建议复核检测重复性",
    PARALLEL_VARIATION: "平行样差异明显，请检查移液、显色或积分过程",
    YIELD_HIGH: "产率偏高，请复核时间、面积和浓度",
    INVALID_RESULT: "结果不是有效数值",
  };
  return labels[flag];
}

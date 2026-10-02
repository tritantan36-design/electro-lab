import type { AnomalyFlag, StandardCurve } from "@/src/types/domain";

export function collectCommonAnomalies(params: {
  signalValue: number;
  standardCurve: StandardCurve;
  concentration: number;
  curveConcentration?: number;
  faradaicEfficiencyPercent: number;
  yieldRate: number;
}): AnomalyFlag[] {
  const flags: AnomalyFlag[] = [];
  const { standardCurve, concentration, curveConcentration = concentration, faradaicEfficiencyPercent, yieldRate } = params;

  if (
    (standardCurve.validMin !== undefined && curveConcentration < standardCurve.validMin) ||
    (standardCurve.validMax !== undefined && curveConcentration > standardCurve.validMax)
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
    SIGNAL_OUT_OF_RANGE: "计算浓度超出当前标准曲线有效范围，请检查稀释倍数或重新配制样品",
    RSD_OVER_THRESHOLD: "平行数据 RSD 超过模板阈值，建议复核检测重复性",
    PARALLEL_VARIATION: "检测平行 FE 极差超过当前阈值，建议复核",
    YIELD_HIGH: "产率偏高，请复核时间、面积和浓度",
    INVALID_RESULT: "结果不是有效数值",
    NO2_CURVE_MISSING: "尚未设置默认亚硝酸根标曲",
    NO2_CURVE_INVALID: "亚硝酸根标曲无效，请检查斜率和质量状态",
    NO2_SIGNAL_OUT_OF_RANGE: "亚硝酸根计算浓度超出当前标曲有效范围",
    NO2_NEGATIVE_CONCENTRATION: "亚硝酸根浓度为负值，请检查标曲和吸光度",
    NO2_HIGH_DETECTION_RSD: "亚硝酸根平行检测 RSD 偏高，建议复核重复性",
    NO2_FE_ABOVE_100: "亚硝酸根 FE 超过 100%，请检查总电荷量、稀释倍数、标曲或检测数据",
    TOTAL_FE_ABOVE_100: "NH₃与NO₂⁻的法拉第效率之和超过100%，请检查总电荷量、稀释倍数、标准曲线和检测数据",
    NO2_UNIT_UNSUPPORTED: "当前亚硝酸根标曲浓度单位暂不支持 FE 换算",
  };
  return labels[flag];
}

export function anomalyDetail(flag: AnomalyFlag): { title: string; description: string; checks: string[] } {
  const title = anomalyLabel(flag);
  const details: Record<AnomalyFlag, { description: string; checks: string[] }> = {
    FE_OVER_100: {
      description: "计算所得理论电荷大于实测总电荷，通常来自检测信号、稀释倍数或电荷量录入偏差。",
      checks: ["复核总电荷 Q", "检查标曲 k/b 和稀释倍数", "确认样品是否重新稀释"],
    },
    FE_NEGATIVE: {
      description: "法拉第效率为负，通常意味着换算浓度或理论电荷为负。",
      checks: ["检查空白扣除和标曲截距", "复核检测信号是否小于截距"],
    },
    NEGATIVE_CONCENTRATION: {
      description: "检测信号按当前标曲换算后得到负浓度。",
      checks: ["复核空白样", "检查标曲截距", "确认信号单位一致"],
    },
    SIGNAL_OUT_OF_RANGE: {
      description: "由信号换算的曲线浓度超出了标曲设置的有效浓度范围。",
      checks: ["稀释样品后重测", "扩展标准曲线范围", "确认有效范围设置"],
    },
    RSD_OVER_THRESHOLD: {
      description: "同一份电解产物溶液的检测平行样离散度超过模板阈值。",
      checks: ["复核移液和显色时间", "检查仪器读数稳定性", "必要时重新检测同一样品"],
    },
    PARALLEL_VARIATION: {
      description: "各检测平行最终 FE 的最大值减最小值超过当前允许的最大 FE 极差（百分点），结果仍可保存但建议复核。",
      checks: ["查看每个平行样原始值", "检查是否误填单位或小数点"],
    },
    YIELD_HIGH: {
      description: "归一化产率明显偏高，可能来自面积、时间、体积或浓度设置问题。",
      checks: ["确认电极面积", "确认测试时间单位为秒", "复核电解液体积"],
    },
    INVALID_RESULT: {
      description: "计算过程中出现非有限数值。",
      checks: ["检查斜率是否为 0", "确认所有输入为有效数字"],
    },
    NO2_CURVE_MISSING: {
      description: "启用了 NO₂⁻副产物计算，但没有可用的亚硝酸根标曲。",
      checks: ["在设置中创建 NO₂⁻标曲", "启用或设为默认标曲"],
    },
    NO2_CURVE_INVALID: {
      description: "当前 NO₂⁻标曲不能用于换算浓度。",
      checks: ["检查斜率", "复核标准点和拟合质量"],
    },
    NO2_SIGNAL_OUT_OF_RANGE: {
      description: "NO₂⁻检测信号换算后超出亚硝酸根标曲有效范围。",
      checks: ["稀释后重测 NO₂⁻", "检查 NO₂⁻标曲范围"],
    },
    NO2_NEGATIVE_CONCENTRATION: {
      description: "NO₂⁻换算浓度为负。",
      checks: ["检查 NO₂⁻空白和截距", "复核吸光度录入"],
    },
    NO2_HIGH_DETECTION_RSD: {
      description: "NO₂⁻检测平行样离散度偏高。",
      checks: ["复核 NO₂⁻显色时间", "重新检测同一样品"],
    },
    NO2_FE_ABOVE_100: {
      description: "NO₂⁻副产物单独 FE 超过 100%。",
      checks: ["复核 NO₂⁻稀释倍数", "检查总电荷 Q", "确认标曲单位"],
    },
    TOTAL_FE_ABOVE_100: {
      description: "NH₃ 与 NO₂⁻已检测产物 FE 总和超过 100%。",
      checks: ["分别复核 NH₃/NO₂⁻标曲", "确认两类样品稀释倍数", "检查总电荷 Q"],
    },
    NO2_UNIT_UNSUPPORTED: {
      description: "当前 NO₂⁻标曲单位尚不能可靠换算为物质的量和理论电荷。",
      checks: ["优先使用 mg-N/L", "或确认单位换算后再建标曲"],
    },
  };
  return { title, ...details[flag] };
}

import type { ExperimentRecord } from "@/src/types/domain";

function quoteCsv(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

export function recordsToCsv(records: ExperimentRecord[]): string {
  const headers = [
    "实验ID",
    "日期",
    "反应类型",
    "催化剂名称",
    "测试电压",
    "电压参比",
    "测试时间(s)",
    "总电荷量(C)",
    "信号类型",
    "信号数值",
    "稀释倍数",
    "标曲斜率",
    "标曲截距",
    "电子转移数",
    "电解液体积(mL)",
    "电极面积(cm2)",
    "产物浓度",
    "总产物量",
    "理论电荷(C)",
    "法拉第效率(%)",
    "产率",
    "异常状态",
  ];
  const rows = records.map((record) => {
    const template = record.parameterSnapshot.template;
    const curve = record.parameterSnapshot.standardCurve;
    const result = record.resultSnapshot;
    return [
      record.id,
      record.createdAt,
      record.reactionTemplateName,
      record.catalystName,
      record.potentialV,
      template.voltageReference,
      record.durationSeconds,
      record.chargeC,
      record.signalType,
      record.signalValue,
      template.dilutionFactor,
      curve.slope,
      curve.intercept,
      template.electronNumber,
      template.electrolyteVolumeMl,
      template.electrodeAreaCm2,
      result.concentration,
      result.amount,
      result.theoreticalChargeC,
      result.faradaicEfficiencyPercent,
      result.yieldRate,
      record.anomalyFlags.join(";"),
    ];
  });
  return [headers, ...rows].map((row) => row.map(quoteCsv).join(",")).join("\n");
}

export function downloadText(filename: string, text: string, type: string): void {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

import type { ExperimentRecord } from "@/src/types/domain";
import { normalizeLegacyRecord } from "@/src/calculations/replicates";

function quoteCsv(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

function escapeHtml(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function recordRows(records: ExperimentRecord[], maxReplicateCount: number): unknown[][] {
  return records.map((source) => {
    const record = normalizeLegacyRecord(source);
    const template = record.parameterSnapshot.template;
    const curve = record.parameterSnapshot.standardCurve;
    const result = record.resultSnapshot;
    const stats = record.signalStatistics;
    const summary = record.resultSummary;
    const replicateValues = Array.from({ length: maxReplicateCount }, (_, index) => record.signalValues[index] ?? "");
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
      record.signalValues[0] ?? "",
      record.signalValues.length,
      ...replicateValues,
      stats.mean ?? "",
      stats.sd ?? "",
      stats.rsdPercent ?? "",
      summary.faradaicEfficiencyMean,
      summary.faradaicEfficiencySD ?? "",
      summary.yieldRateMean,
      summary.yieldRateSD ?? "",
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
}

function recordHeaders(maxReplicateCount: number) {
  return [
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
  "replicateCount",
  ...Array.from({ length: maxReplicateCount }, (_, index) => `signalValue${index + 1}`),
  "signalMean",
  "signalSD",
  "signalRSD",
  "feMean",
  "feSD",
  "yieldMean",
  "yieldSD",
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
}

export function recordsToCsv(records: ExperimentRecord[]): string {
  const maxReplicateCount = Math.max(3, ...records.map((record) => normalizeLegacyRecord(record).signalValues.length));
  return [recordHeaders(maxReplicateCount), ...recordRows(records, maxReplicateCount)].map((row) => row.map(quoteCsv).join(",")).join("\n");
}

export function recordsToExcelHtml(records: ExperimentRecord[]): string {
  const maxReplicateCount = Math.max(3, ...records.map((record) => normalizeLegacyRecord(record).signalValues.length));
  const rows = [recordHeaders(maxReplicateCount), ...recordRows(records, maxReplicateCount)];
  const tableRows = rows
    .map(
      (row, rowIndex) =>
        `<tr>${row
          .map((cell) => (rowIndex === 0 ? `<th>${escapeHtml(cell)}</th>` : `<td>${escapeHtml(cell)}</td>`))
          .join("")}</tr>`,
    )
    .join("");
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
table { border-collapse: collapse; }
th, td { border: 1px solid #d9d9d9; padding: 6px 8px; }
th { background: #f4f4f2; font-weight: 700; }
</style>
</head>
<body>
<table>${tableRows}</table>
</body>
</html>`;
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

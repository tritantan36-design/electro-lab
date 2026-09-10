import { linearRegression } from "@/src/calculations/standardCurve";
import { normalizeStandardCurve } from "@/src/features/standardCurves/curves";
import type { ExperimentRecord, StandardCurve } from "@/src/types/domain";
import { normalizeLegacyRecord } from "@/src/calculations/replicates";
import { recordElectrolyte } from "@/src/features/experiments/electrolytes";
import { quoteCsvCell } from "@/src/features/export/spreadsheetSafety";

function escapeHtml(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function recordRows(records: ExperimentRecord[], maxReplicateCount: number, maxNitriteReplicateCount: number): unknown[][] {
  return records.map((source) => {
    const record = normalizeLegacyRecord(source);
    const template = record.parameterSnapshot.template;
    const curve = record.parameterSnapshot.standardCurve;
    const result = record.resultSnapshot;
    const stats = record.signalStatistics;
    const summary = record.resultSummary;
    const primaryDetected = Boolean(result && summary && record.signalValues.length);
    const primaryProduct = record.parameterSnapshot.template.product === "ammonia" ? "ammonia" : "oxime";
    const replicateValues = Array.from({ length: maxReplicateCount }, (_, index) => record.signalValues[index] ?? "");
    const nitrite = record.nitriteByproduct;
    const nitriteSummary = nitrite?.resultSummary;
    const nitriteStats = nitrite?.signalStatistics;
    const nitriteCurve = nitrite?.standardCurveSnapshot;
    const nitriteReplicateValues = Array.from(
      { length: maxNitriteReplicateCount },
      (_, index) => nitrite?.signalValues[index] ?? "",
    );
    return [
      record.id,
      record.experimentId ?? "",
      record.parallelGroupId ?? "",
      record.parallelGroupLabel ?? "",
      record.parallelIndex ?? "",
      record.createdAt,
      record.reactionTemplateName,
      record.catalystName,
      record.potentialV,
      template.voltageReference,
      record.durationSeconds,
      record.chargeC,
      template.product === "oxime" ? recordElectrolyte(record) ?? "" : "",
      record.signalType,
      primaryDetected ? "yes" : "",
      record.signalValues[0] ?? "",
      record.signalValues.length,
      ...replicateValues,
      stats.mean ?? "",
      stats.sd ?? "",
      stats.rsdPercent ?? "",
      primaryProduct,
      stats.mean ?? "",
      summary?.faradaicEfficiencyMean ?? "",
      summary?.faradaicEfficiencySD ?? "",
      summary?.yieldRateMean ?? "",
      summary?.yieldRateSD ?? "",
      template.dilutionFactor,
      curve.slope,
      curve.intercept,
      template.electronNumber,
      template.electrolyteVolumeMl,
      template.electrodeAreaCm2,
      result?.concentration ?? "",
      result?.amount ?? "",
      result?.theoreticalChargeC ?? "",
      result?.faradaicEfficiencyPercent ?? "",
      result?.yieldRate ?? "",
      nitrite?.enabled ? "yes" : "",
      nitrite?.signalValues.length ?? "",
      ...nitriteReplicateValues,
      nitriteStats?.mean ?? "",
      nitriteStats?.sd ?? "",
      nitriteStats?.rsdPercent ?? "",
      nitrite?.dilutionFactor ?? "",
      nitriteCurve?.standardCurveId ?? "",
      nitriteCurve?.standardCurveName ?? "",
      nitriteCurve?.standardCurveVersion ?? "",
      nitriteCurve?.standardCurveSlope ?? "",
      nitriteCurve?.standardCurveIntercept ?? "",
      nitriteCurve?.standardCurveR2 ?? "",
      nitriteCurve?.standardCurveConcentrationUnit ?? "",
      nitriteSummary?.concentrationMean ?? "",
      nitriteSummary?.amountMicromolMean ?? "",
      nitriteSummary?.theoreticalChargeCMean ?? "",
      nitriteSummary?.faradaicEfficiencyMean ?? "",
      nitriteSummary?.faradaicEfficiencySD ?? "",
      nitriteSummary?.detectedProductsTotalFE ?? "",
      record.anomalyFlags.join(";"),
    ];
  });
}

function recordHeaders(maxReplicateCount: number, maxNitriteReplicateCount: number) {
  return [
  "实验ID",
  "实验编号",
  "parallelGroupId",
  "parallelGroupLabel",
  "parallelIndex",
  "日期",
  "反应类型",
  "催化剂名称",
  "测试电压",
  "电压参比",
  "测试时间(s)",
  "总电荷量(C)",
  "电解液",
      "信号类型",
  "ammoniaDetected",
  "信号数值",
  "replicateCount",
  ...Array.from({ length: maxReplicateCount }, (_, index) => `signalValue${index + 1}`),
  "signalMean",
  "signalSD",
  "signalRSD",
  "primaryProduct",
  "ammoniaSignalMean",
  "ammoniaFaradaicEfficiency",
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
  "nitriteEnabled",
  "nitriteReplicateCount",
  ...Array.from({ length: maxNitriteReplicateCount }, (_, index) => `nitriteSignalValue${index + 1}`),
  "nitriteSignalMean",
  "nitriteSignalSD",
  "nitriteSignalRSD",
  "nitriteDilutionFactor",
  "nitriteCurveId",
  "nitriteCurveName",
  "nitriteCurveVersion",
  "nitriteCurveSlope",
  "nitriteCurveIntercept",
  "nitriteCurveR2",
  "nitriteConcentrationUnit",
  "nitriteConcentrationMean",
  "nitriteAmountMicromol",
  "nitriteTheoreticalChargeC",
  "nitriteFaradaicEfficiencyMean",
  "nitriteFaradaicEfficiencySD",
  "detectedProductsTotalFE",
  "异常状态",
  ];
}

export function recordsToCsv(records: ExperimentRecord[]): string {
  const maxReplicateCount = Math.max(3, ...records.map((record) => normalizeLegacyRecord(record).signalValues.length));
  const maxNitriteReplicateCount = Math.max(3, ...records.map((record) => record.nitriteByproduct?.signalValues.length ?? 0));
  return [recordHeaders(maxReplicateCount, maxNitriteReplicateCount), ...recordRows(records, maxReplicateCount, maxNitriteReplicateCount)].map((row) => row.map(quoteCsvCell).join(",")).join("\n");
}

export function recordsToLongCsv(records: ExperimentRecord[]): string {
  const rows: unknown[][] = [[
    "recordId",
    "experimentId",
    "parallelGroupId",
    "parallelGroupLabel",
    "parallelIndex",
    "date",
    "reactionType",
    "catalystName",
    "electrolyte",
    "product",
    "metric",
    "replicateIndex",
    "value",
    "unit",
  ]];

  records.map(normalizeLegacyRecord).forEach((record) => {
    const base = [
      record.id,
      record.experimentId ?? "",
      record.parallelGroupId ?? "",
      record.parallelGroupLabel ?? "",
      record.parallelIndex ?? "",
      record.createdAt,
      record.reactionTemplateName,
      record.catalystName,
      record.parameterSnapshot.template.product === "oxime" ? recordElectrolyte(record) ?? "" : "",
    ];
    if (record.signalStatistics) {
      const primaryProduct = record.parameterSnapshot.template.product === "ammonia" ? "ammonia" : "oxime";
      rows.push([...base, primaryProduct, `${primaryProduct}_signal_mean`, "", record.signalStatistics.mean ?? "", record.signalType]);
      rows.push([...base, primaryProduct, `${primaryProduct}_signal_sd`, "", record.signalStatistics.sd ?? "", record.signalType]);
      rows.push([...base, primaryProduct, `${primaryProduct}_signal_rsd`, "", record.signalStatistics.rsdPercent ?? "", "%"]);
    }
    const primaryProduct = record.parameterSnapshot.template.product === "ammonia" ? "ammonia" : "oxime";
    if (record.resultSummary) {
      rows.push([...base, primaryProduct, `${primaryProduct}_faradaic_efficiency_mean`, "", record.resultSummary.faradaicEfficiencyMean, "%"]);
      rows.push([...base, primaryProduct, `${primaryProduct}_faradaic_efficiency_sd`, "", record.resultSummary.faradaicEfficiencySD ?? "", "%"]);
      rows.push([...base, primaryProduct, `${primaryProduct}_yield_mean`, "", record.resultSummary.yieldRateMean, record.resultSummary.yieldUnit]);
      rows.push([...base, primaryProduct, `${primaryProduct}_yield_sd`, "", record.resultSummary.yieldRateSD ?? "", record.resultSummary.yieldUnit]);
    }
    record.replicateResults.forEach((item) => {
      rows.push([...base, primaryProduct, `${primaryProduct}_signal`, item.index, item.signalValue, record.signalType]);
      rows.push([...base, primaryProduct, `${primaryProduct}_faradaic_efficiency`, item.index, item.result.faradaicEfficiencyPercent, "%"]);
      rows.push([...base, primaryProduct, `${primaryProduct}_yield`, item.index, item.result.yieldRate, item.result.yieldUnit]);
      rows.push([...base, primaryProduct, `${primaryProduct}_concentration`, item.index, item.result.concentration, item.result.concentrationUnit]);
    });
    const nitrite = record.nitriteByproduct;
    nitrite?.replicateResults?.forEach((item) => {
      rows.push([...base, "NO2", "nitrite_signal", item.index, item.signalValue, "Abs"]);
      rows.push([...base, "NO2", "nitrite_concentration", item.index, item.concentration, item.concentrationUnit]);
      rows.push([...base, "NO2", "nitrite_amount", item.index, item.amountMicromol, "umol"]);
      rows.push([...base, "NO2", "nitrite_faradaic_efficiency", item.index, item.faradaicEfficiencyPercent, "%"]);
    });
    if (nitrite?.resultSummary?.detectedProductsTotalFE !== null && nitrite?.resultSummary?.detectedProductsTotalFE !== undefined) {
      rows.push([...base, "detected", "detected_products_total_fe", "", nitrite.resultSummary.detectedProductsTotalFE, "%"]);
    }
  });

  return rows.map((row) => row.map(quoteCsvCell).join(",")).join("\n");
}

export function recordsToExcelHtml(records: ExperimentRecord[]): string {
  const maxReplicateCount = Math.max(3, ...records.map((record) => normalizeLegacyRecord(record).signalValues.length));
  const maxNitriteReplicateCount = Math.max(3, ...records.map((record) => record.nitriteByproduct?.signalValues.length ?? 0));
  const rows = [recordHeaders(maxReplicateCount, maxNitriteReplicateCount), ...recordRows(records, maxReplicateCount, maxNitriteReplicateCount)];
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

export function standardCurvesToCsv(curves: StandardCurve[]): string {
  const rows: unknown[][] = [
    [
      "curveId",
      "curveType",
      "curveName",
      "curveVersion",
      "sourceType",
      "status",
      "parentCurveId",
      "supersededByCurveId",
      "concentrationUnit",
      "pointIndex",
      "concentration",
      "signal",
      "predictedSignal",
      "residual",
      "relativeResidualPercent",
      "slope",
      "intercept",
      "rSquared",
      "residualVariance",
      "validMin",
      "validMax",
      "isDefault",
      "isActive",
      "createdAt",
      "updatedAt",
      "archivedAt",
      "qualityStatus",
    ],
  ];

  curves.map(normalizeStandardCurve).forEach((curve) => {
    const fit = curve.points?.length ? linearRegression(curve.points) : null;
    const residuals = fit?.residuals ?? [];
    const points = curve.points?.length ? curve.points : [{ id: "", concentration: "", signal: "" }];
    points.forEach((point, index) => {
      const residual = residuals.find((item) => item.id === point.id);
      rows.push([
        curve.id,
        curve.type,
        curve.name,
        curve.version,
        curve.sourceType ?? "",
        curve.status ?? "",
        curve.parentCurveId ?? "",
        curve.supersededByCurveId ?? "",
        curve.concentrationUnit,
        index + 1,
        point.concentration,
        point.signal,
        residual?.predictedSignal ?? "",
        residual?.residual ?? "",
        residual?.relativeResidualPercent ?? "",
        curve.slope,
        curve.intercept,
        curve.rSquared ?? "",
        curve.residualVariance ?? "",
        curve.validMin ?? "",
        curve.validMax ?? "",
        curve.isDefault ? "yes" : "no",
        curve.isActive ? "yes" : "no",
        curve.createdAt,
        curve.updatedAt,
        curve.archivedAt ?? "",
        curve.qualityStatus ?? "",
      ]);
    });
  });

  return rows.map((row) => row.map(quoteCsvCell).join(",")).join("\n");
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

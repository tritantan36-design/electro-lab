import writeXlsxFile, { type SheetData } from "write-excel-file/browser";
import { normalizeLegacyRecord } from "@/src/calculations/replicates";
import type { ExperimentRecord } from "@/src/types/domain";
import { recordElectrolyte } from "@/src/features/experiments/electrolytes";
import { quoteCsvCell } from "@/src/features/export/spreadsheetSafety";

export type RecordExportScope = "filtered" | "all";
export type RecordExportFormat = "csv" | "xlsx";
export type RecordExportValue = string | number;

export const RECORDS_WORKSHEET_NAME = "Records";
export const RECORD_EXPORT_HEADERS = [
  "Record ID",
  "Experiment ID",
  "Reaction",
  "Material",
  "Potential (V)",
  "Charge (C)",
  "Electrolysis Time (s)",
  "Electrolyte",
  "Detection Item",
  "Detection Value",
  "Detection SD",
  "Detection n",
  "Primary Product",
  "Primary FE (%)",
  "Primary FE SD (%)",
  "Primary Yield",
  "Primary Yield Unit",
  "Electrode Area (cm²)",
  "Recorded Time",
  "Notes",
] as const;

function exportTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 19).replace("T", " ");
}

function primaryProduct(record: ExperimentRecord): string {
  return record.parameterSnapshot.template.product === "ammonia" ? "NH₃" : "Cyclohexanone Oxime";
}

function detectionItem(record: ExperimentRecord): string {
  const product = primaryProduct(record);
  return record.signalType === "absorbance" ? `${product} Absorbance` : `${product} NMR Ratio`;
}

function valueOrBlank(value: number | null | undefined): number | "" {
  return typeof value === "number" && Number.isFinite(value) ? value : "";
}

export function buildRecordExportRows(records: ExperimentRecord[]): RecordExportValue[][] {
  return records.map((source) => {
    const record = normalizeLegacyRecord(source);
    const summary = record.resultSummary;
    const stats = record.signalStatistics;
    return [
      record.id,
      record.experimentId ?? "",
      record.reactionTemplateName,
      record.catalystName,
      valueOrBlank(record.potentialV),
      valueOrBlank(record.chargeC),
      valueOrBlank(record.durationSeconds),
      record.parameterSnapshot.template.product === "oxime" ? recordElectrolyte(record) ?? "" : "",
      detectionItem(record),
      valueOrBlank(stats.mean),
      valueOrBlank(stats.sd),
      stats.count,
      primaryProduct(record),
      valueOrBlank(summary?.faradaicEfficiencyMean),
      valueOrBlank(summary?.faradaicEfficiencySD),
      valueOrBlank(summary?.yieldRateMean),
      summary?.yieldUnit ?? "",
      valueOrBlank(record.parameterSnapshot.electrodeAreaCm2 ?? record.parameterSnapshot.template.electrodeAreaCm2),
      exportTime(record.createdAt),
      record.anomalyNote ?? "",
    ];
  });
}

export function recordsToFlatCsv(records: ExperimentRecord[]): string {
  const rows: RecordExportValue[][] = [[...RECORD_EXPORT_HEADERS], ...buildRecordExportRows(records)];
  return `\uFEFF${rows.map((row) => row.map(quoteCsvCell).join(",")).join("\r\n")}`;
}

export function buildRecordExportSheet(records: ExperimentRecord[]): SheetData {
  const header = RECORD_EXPORT_HEADERS.map((value) => ({ value, type: String, fontWeight: "bold" as const }));
  return [header, ...buildRecordExportRows(records)];
}

export async function recordsToXlsxBlob(records: ExperimentRecord[]): Promise<Blob> {
  return writeXlsxFile(buildRecordExportSheet(records), {
    sheet: RECORDS_WORKSHEET_NAME,
    columns: RECORD_EXPORT_HEADERS.map((header) => ({ width: Math.min(28, Math.max(12, header.length + 2)) })),
  }).toBlob();
}

export function recordExportFilename(scope: RecordExportScope, format: RecordExportFormat, now = new Date()): string {
  const date = now.toISOString().slice(0, 10);
  return `electro-lab-records${scope === "filtered" ? "-filtered" : ""}-${date}.${format}`;
}

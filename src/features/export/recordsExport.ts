import writeXlsxFile, { type Sheet, type SheetData, type Feature } from "write-excel-file/browser";
import { normalizeLegacyRecord } from "@/src/calculations/replicates";
import type { ExperimentRecord } from "@/src/types/domain";
import { recordElectrolyte } from "@/src/features/experiments/electrolytes";
import { testNotePreview } from "@/src/features/experiments/pulse";
import { quoteCsvCell } from "@/src/features/export/spreadsheetSafety";
import { toLocalDateKey } from "@/src/utils/localDate";
import { sanitizeSpreadsheetText } from "@/src/features/export/spreadsheetSafety";
import { buildResearchExportRows, projectResearchRecord, sortResearchRecords } from "./researchRows";
import { RESEARCH_COLUMNS, SUMMARY_COLUMNS, researchColumnIndex, type ResearchColumn, type ExportValue } from "./researchColumns";

export type RecordExportScope = "filtered" | "all";
export type RecordExportValue = string | number;

export const RECORDS_WORKSHEET_NAME = "总表";
export const SUMMARY_WORKSHEET_NAME = "仅汇总记录";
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
  "测试备注",
] as const;

function exportTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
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
      recordElectrolyte(record) ?? "",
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
      record.pulseConfig !== undefined ? testNotePreview(record) : record.testNote?.trim() ? record.testNote : "",
    ];
  });
}

export function recordsToFlatCsv(records: ExperimentRecord[]): string {
  const rows: RecordExportValue[][] = [[...RECORD_EXPORT_HEADERS], ...buildRecordExportRows(records)];
  return `\uFEFF${rows.map((row) => row.map(quoteCsvCell).join(",")).join("\r\n")}`;
}

/** Legacy CSV projection remains only for internal regression/benchmark consumers. Not a UI format. */
export function catalystSheetNames(rawNames: string[]): string[] {
  const used = new Set([RECORDS_WORKSHEET_NAME.toLowerCase(), SUMMARY_WORKSHEET_NAME.toLowerCase()]);
  const truncate = (value: string, length: number) => {
    let result = "";
    for (const char of value) { if (result.length + char.length > length) break; result += char; }
    return result;
  };
  return rawNames.map(raw => {
    const base = (raw.trim() ? raw : "未命名催化剂").replace(/[\\/?*\[\]:\u0000-\u001f]/g, "_").replace(/^'+|'+$/g, "").trim() || "未命名催化剂";
    let name = truncate(base, 31).replace(/'+$/g, "") || "未命名催化剂", suffix = 1;
    while (used.has(name.toLowerCase())) {
      const tail = ` (${++suffix})`;
      name = truncate(base, 31 - tail.length) + tail;
    }
    used.add(name.toLowerCase());
    return name;
  });
}

function header(columns: readonly ResearchColumn[] = RESEARCH_COLUMNS): SheetData[number] {
  return columns.map(column => ({ value: column.title, type: String, fontWeight: "bold", backgroundColor: "#E6F0EF", wrap: true, height: 32, alignVertical: "center" }));
}

function cells(row: ExportValue[], columns: readonly ResearchColumn[] = RESEARCH_COLUMNS): SheetData[number] {
  if (row.length !== columns.length) throw new Error("导出行与列定义不一致，拒绝生成错列文件");
  return row.map((value, index) => {
    const column = columns[index];
    if (column.kind === "date" && typeof value === "string" && value.trim() && Number.isFinite(Date.parse(value))) {
      return { value: new Date(value), type: Date, format: column.format, align: "right" };
    }
    if (column.kind !== "text" && typeof value === "number") return { value, type: Number, align: "right",
      // Display precision only: the saved numeric value is never rounded internally.
      format: column.kind === "integer" ? column.format : value !== 0 && (Math.abs(value) < 1e-4 || Math.abs(value) >= 1e10) ? "0.####E+00" : Number.isInteger(value) ? "0" : column.format };
    value = String(value);
    if (value.length > 32767) throw new Error("单个文本超过 Excel 32767 字符上限；请使用完整 JSON 备份保留原文");
    if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)) throw new Error("文本含 Excel XML 不支持的控制字符；请使用完整 JSON 备份保留原文");
    // An explicit String cell plus escaping: never let user text become an Excel formula.
    return { value: sanitizeSpreadsheetText(value), type: String, wrap: true, alignVertical: "top" };
  });
}

/** Supported writer extension; self-contained so the browser worker can serialize it. */
export const researchAutoFilter: Feature<File | Blob | ArrayBuffer> = { files: { transform: { "xl/worksheets/sheet{id}.xml": {
  transform(content, options) {
    let col = "", n = options.columns?.length ?? 0;
    while (n > 0) { n--; col = String.fromCharCode(65 + n % 26) + col; n = Math.floor(n / 26); }
    const rows = [...content.matchAll(/<row\b[^>]*\br="(\d+)"/g)];
    const last = rows.at(-1)?.[1] ?? "1";
    return content.replace("</sheetData>", `</sheetData><autoFilter ref="A1:${col}${last}"/>`);
  },
} } } };

function sheet(name: string, data: SheetData, columns: readonly ResearchColumn[] = RESEARCH_COLUMNS): Sheet<Blob> {
  if (data.length > 1048576) throw new Error("导出超过 Excel 单表行数上限；请缩小筛选范围");
  return { sheet: name, data, stickyRowsCount: 1, columns: columns.map(column => ({ width: column.width })) };
}

function workbookRows() {
  const groups = new Map<string, { data: SheetData; recordColors: Map<string, string> }>(), total: SheetData = [header()], summary: SheetData = [header(SUMMARY_COLUMNS)];
  return { groups, total, summary };
}
function appendWorkbookRow(book: ReturnType<typeof workbookRows>, row: ExportValue[]) {
  if (row[researchColumnIndex("actualPointCount")] === 0) {
    book.summary.push(cells(row, SUMMARY_COLUMNS));
    return;
  }
  const key = String(row[researchColumnIndex("rawCatalyst")]);
  if (!book.groups.has(key)) book.groups.set(key, { data: [header()], recordColors: new Map() });
  const group = book.groups.get(key)!;
  // Use the immutable raw ID before spreadsheet text escaping, not conditions or point ordinals.
  const recordId = String(row[researchColumnIndex("recordId")]);
  if (!group.recordColors.has(recordId)) group.recordColors.set(recordId, group.recordColors.size % 2 === 0 ? "#EAF5EC" : "#EAF3FA");
  const backgroundColor = group.recordColors.get(recordId)!;
  const typed = cells(row);
  book.total.push(typed);
  // Copy every material body cell (including blanks); never mutate the total or header.
  group.data.push(typed.map(cell => typeof cell === "object" && cell !== null ? { ...cell, backgroundColor } : cell));
}
function workbookSheets(book: ReturnType<typeof workbookRows>): Sheet<Blob>[] {
  const names = catalystSheetNames([...book.groups.keys()]);
  return [sheet(RECORDS_WORKSHEET_NAME, book.total),
    ...[...book.groups.values()].map((group, index) => sheet(names[index], group.data)),
    ...(book.summary.length > 1 ? [sheet(SUMMARY_WORKSHEET_NAME, book.summary, SUMMARY_COLUMNS)] : [])];
}
export function buildResearchWorkbook(rows: ExportValue[][]): Sheet<Blob>[] {
  const book = workbookRows();
  rows.forEach(row => appendWorkbookRow(book, row));
  return workbookSheets(book);
}

export function buildRecordExportSheet(records: ExperimentRecord[]): SheetData {
  return buildResearchWorkbook(buildResearchExportRows(records))[0].data;
}

const yieldToUI = () => new Promise<void>(resolve => setTimeout(resolve, 0));

export async function recordsToXlsxBlob(records: ExperimentRecord[]): Promise<Blob> {
  return generateResearchXlsx(records);
}

/** Also used by the dedicated worker and non-browser regression tests. */
export async function generateResearchXlsx(records: ExperimentRecord[]): Promise<Blob> {
  if (!records.length) throw new Error("没有可导出的实验记录");
  // Yield bounded projection batches; XLSX serialization/compression uses the library's offline worker.
  const ordered = sortResearchRecords(records), rows: ExportValue[][] = [];
  for (let index = 0; index < ordered.length; index += 100) {
    await yieldToUI();
    for (const record of ordered.slice(index, index + 100)) rows.push(...projectResearchRecord(record));
  }
  const book = workbookRows();
  for (let index = 0; index < rows.length; index += 200) {
    await yieldToUI();
    for (const row of rows.slice(index, index + 200)) appendWorkbookRow(book, row);
  }
  const sheets = workbookSheets(book);
  return writeXlsxFile(sheets, { features: [researchAutoFilter], fontFamily: "Arial", fontSize: 11 }).toBlob();
}

export function recordExportFilename(scope: RecordExportScope, now = new Date()): string {
  const date = toLocalDateKey(now);
  return `electro-lab-records${scope === "filtered" ? "-filtered" : ""}-${date}.xlsx`;
}

import type { ExperimentRecord, ResultSummary, SignalStatistics, StandardCurveSnapshot } from "@/src/types/domain";
import { testNotePreview } from "@/src/features/experiments/pulse";

import { RESEARCH_COLUMNS, SUMMARY_COLUMNS, type ExportValue, type ResearchColumnKey } from "./researchColumns";
export { RESEARCH_EXPORT_HEADERS, SUMMARY_EXPORT_HEADERS, type ExportValue } from "./researchColumns";

export function finite(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}
function number(value: unknown): number | "" { return finite(value) ? value : ""; }
function state(value: unknown): string {
  if (value === null || value === undefined || value === "") return "缺失";
  if (!finite(value)) return `非法数值:${String(value)}`;
  return value === 0 ? "零值" : "有效";
}
function compareText(a: string, b: string) { return a < b ? -1 : a > b ? 1 : 0; }

function experimentDate(record: ExperimentRecord): number {
  return typeof record.createdAt === "string" && record.createdAt.trim() ? Date.parse(record.createdAt) : NaN;
}

/** Sort whole experiments: numeric potential descending, creation date ascending, unique ID ascending. */
export function sortResearchRecords(records: ExperimentRecord[]): ExperimentRecord[] {
  const ids = new Set<string>();
  for (const record of records) {
    if (typeof record.id !== "string" || !record.id.trim()) throw new Error("实验记录缺少永久记录 ID，无法生成可追溯分组");
    if (ids.has(record.id)) throw new Error("导出范围含重复记录 ID，无法区分独立电解实验");
    ids.add(record.id);
  }
  return [...records].sort((a, b) => compareText(a.catalystName ?? "", b.catalystName ?? "") ||
    (finite(a.potentialV) && finite(b.potentialV) ? b.potentialV - a.potentialV : finite(a.potentialV) ? -1 : finite(b.potentialV) ? 1 : 0) ||
    (finite(experimentDate(a)) && finite(experimentDate(b)) ? experimentDate(a) - experimentDate(b) :
      finite(experimentDate(a)) ? -1 : finite(experimentDate(b)) ? 1 : 0) || compareText(a.id, b.id));
}

/** Metadata is not trimmed, normalized or parsed for scientific export. */
function rawElectrolyte(record: ExperimentRecord): string {
  return record.experimentalConditions?.electrolyte ?? record.inputSnapshot?.experimentalConditions?.electrolyte ?? "";
}

interface Point { index: number; signalValue: number; fe?: number; yield?: number; unit?: string }
interface Channel {
  id: string; label: string; peak?: string; values: unknown[]; source: string; points: Point[];
  product: string | undefined; signalUnit?: string; errorMessage?: string;
  stats?: SignalStatistics; summary?: Pick<ResultSummary, "replicateCount" | "faradaicEfficiencyMean" | "faradaicEfficiencySD" | "yieldRateMean" | "yieldRateSD" | "yieldUnit">;
  curve?: StandardCurveSnapshot; dilution?: number; electron?: number;
  aggregateFE?: number; aggregateYield?: number;
}

function rawValues(saved: { signalValues?: unknown[]; signalValue?: unknown } | undefined,
  input: { signalValues?: unknown[]; signalValue?: unknown } | undefined): { values: unknown[]; source: string } {
  if (Array.isArray(saved?.signalValues)) return { values: saved.signalValues, source: "saved.signalValues" };
  if (Array.isArray(input?.signalValues)) return { values: input.signalValues, source: "inputSnapshot.signalValues" };
  if (saved?.signalValue !== undefined && saved.signalValue !== null) return { values: [saved.signalValue], source: "saved.signalValue" };
  if (input?.signalValue !== undefined && input.signalValue !== null) return { values: [input.signalValue], source: "inputSnapshot.signalValue" };
  return { values: [], source: "无原始平行数据" };
}

function channels(record: ExperimentRecord): Channel[] {
  const p = record.parameterSnapshot;
  const curve = p.standardCurveSnapshot;
  const peak = curve?.oximeNmrPeak ?? p.standardCurve?.oximeNmrPeak;
  const oxime = p.template.product === "oxime";
  const primary: Channel = {
    id: "primary", product: p.template.product,
    label: oxime ? `环己酮肟 NMR${peak ? ` (${peak} ppm)` : " (峰位未记录)"}` : p.template.product === "ammonia" ? "NH₃ 吸光度" : `${p.template.product ?? "未记录产物"} 检测`,
    signalUnit: record.signalType === "nmrRatio" ? "相对积分" : record.signalType === "absorbance" ? "Abs" : "",
    peak: oxime ? peak : undefined, ...rawValues(record, record.inputSnapshot),
    points: (record.replicateResults ?? []).map(point => ({ index: point.index, signalValue: point.signalValue,
      fe: point.result?.faradaicEfficiencyPercent, yield: point.result?.yieldRate, unit: point.result?.yieldUnit })),
    stats: record.signalStatistics, summary: record.resultSummary, curve,
    dilution: p.dilutionFactor ?? p.template.dilutionFactor, electron: p.electronNumber ?? p.template.electronNumber,
    aggregateFE: record.resultSnapshot?.faradaicEfficiencyPercent, aggregateYield: record.resultSnapshot?.yieldRate,
  };
  const result: Channel[] = [];
  if (primary.values.length || primary.summary || record.resultSnapshot || primary.stats?.count) result.push(primary);
  const nitrite = record.nitriteByproduct;
  const ni = record.inputSnapshot?.nitriteByproduct;
  if (nitrite?.enabled || ni?.enabled || nitrite?.signalValues?.length || nitrite?.replicateResults?.length || nitrite?.resultSummary) result.push({
    id: "nitriteByproduct", product: "nitrite", signalUnit: "Abs", label: "NO₂⁻ 吸光度", ...rawValues(nitrite, ni),
    points: (nitrite?.replicateResults ?? []).map(point => ({ index: point.index, signalValue: point.signalValue,
      fe: point.faradaicEfficiencyPercent, yield: point.yieldRate, unit: point.yieldUnit })),
    stats: nitrite?.signalStatistics, summary: nitrite?.resultSummary, curve: nitrite?.standardCurveSnapshot ?? p.nitriteCurveSnapshot,
    dilution: nitrite?.dilutionFactor, electron: nitrite?.electronNumber, errorMessage: nitrite?.errorMessage,
  });
  const savedAdditional = record.additionalAnalytes ?? [];
  if (new Set(savedAdditional.map(item => item.analyte)).size !== savedAdditional.length) throw new Error("保存的附加检测通道身份重复，无法安全对应逐点结果");
  const inputAdditional = record.inputSnapshot?.additionalAnalytes ?? [];
  if (new Set(inputAdditional.map(item => item.analyte)).size !== inputAdditional.length) throw new Error("保存的附加检测输入通道身份重复，无法安全对应逐点结果");
  // Include enabled inputs without outputs too, but never duplicate a saved channel.
  for (const item of [...savedAdditional, ...(record.inputSnapshot?.additionalAnalytes ?? []).filter(input =>
    !savedAdditional.some(saved => saved.analyte === input.analyte))]) {
    const saved = savedAdditional.find(saved => saved === item);
    if (!item.enabled && !saved?.signalValues?.length && !saved?.replicateResults?.length && !saved?.resultSummary && !saved?.result) continue;
    const input = record.inputSnapshot?.additionalAnalytes?.find(input => input.analyte === item.analyte);
    result.push({ id: `additional:${item.analyte}`, product: item.analyte,
      label: item.analyte === "ammonia" ? "附加 NH₃ 吸光度" : `${item.analyte ?? "未记录产物"} 附加检测`,
      signalUnit: item.analyte === "ammonia" ? "Abs" : "", ...rawValues(saved, input),
      points: (saved?.replicateResults ?? []).map(point => ({ index: point.index, signalValue: point.signalValue,
        fe: point.result?.faradaicEfficiencyPercent, yield: point.result?.yieldRate, unit: point.result?.yieldUnit })),
      stats: saved?.signalStatistics, summary: saved?.resultSummary, curve: saved?.standardCurveSnapshot,
      dilution: saved?.dilutionFactor, electron: saved?.electronNumber, errorMessage: saved?.errorMessage,
      aggregateFE: saved?.result?.faradaicEfficiencyPercent, aggregateYield: saved?.result?.yieldRate });
  }
  return result.length ? result : [primary];
}

const productNames: Record<string, string> = { ammonia: "NH₃（氨）", nitrite: "NO₂⁻（亚硝酸根）", oxime: "环己酮肟" };

/** Projection only: no normalizer, chemistry, current calibration lookup, storage writes or summary synthesis. */
export function projectResearchRecord(record: ExperimentRecord): ExportValue[][] {
  if (typeof record.id !== "string" || !record.id.trim()) throw new Error("实验记录缺少永久记录 ID，无法生成可追溯分组");
  const p = record.parameterSnapshot;
  const provenance = record.calculationProvenance;
  return channels(record).flatMap(channel => {
    const flags: string[] = [];
    const product = channel.product && Object.hasOwn(productNames, channel.product) ? productNames[channel.product] : undefined;
    if (!product) flags.push(`检测产物未识别:${channel.product ?? "缺失"}`);
    if (channel.errorMessage) flags.push(`检测通道计算错误:${channel.errorMessage}`);
    const count = channel.values.length;
    if (!count) flags.push("仅有汇总/无原始平行数据");
    if (!finite(experimentDate(record))) flags.push("实验日期缺失或无效，排序置后");
    if ([channel.stats?.count, channel.summary?.replicateCount].some(n => n !== undefined && n !== count)) flags.push("平行数不一致");
    for (const [label, value] of [["电位", record.potentialV], ["库伦量", record.chargeC], ["测试时间", record.durationSeconds]] as const) {
      if (!finite(value)) flags.push(`${label}:${state(value)}`);
    }
    for (const [label, value] of [["信号均值", channel.stats?.mean], ["信号SD", channel.stats?.sd],
      ["FE均值", channel.summary?.faradaicEfficiencyMean], ["FESD", channel.summary?.faradaicEfficiencySD],
      ["产率均值", channel.summary?.yieldRateMean], ["产率SD", channel.summary?.yieldRateSD]] as const) {
      if (value !== null && value !== undefined && !finite(value)) flags.push(`${label}:${state(value)}`);
    }
    const points = new Map<number, Point[]>();
    for (const point of channel.points) points.set(point.index, [...(points.get(point.index) ?? []), point]);
    // v2/v4 compatibility could have persisted a repeated aggregate as every point's result.
    const unequal = new Set(channel.values.filter(finite)).size > 1;
    const aggregateFE = channel.aggregateFE ?? channel.summary?.faradaicEfficiencyMean;
    const aggregateYield = channel.aggregateYield ?? channel.summary?.yieldRateMean;
    const aggregateCopies = (unequal && channel.points.length > 1 || count === 1 && (channel.summary?.replicateCount ?? 0) > 1) && channel.points.length > 0 && channel.points.every(point =>
      point.fe === aggregateFE && point.yield === aggregateYield);
    if (aggregateCopies) flags.push("疑似历史汇总复制，逐点结果未采用");
    return (count ? Array.from(channel.values) : [undefined]).map((value, index) => {
      const candidates = points.get(index + 1) ?? [];
      const point = !aggregateCopies && finite(value) && candidates.length === 1 && candidates[0].signalValue === value ? candidates[0] : undefined;
      const pointStatus = !count ? "仅有汇总/无原始平行数据" : point && finite(point.fe) && finite(point.yield) ? "保存的逐点结果" : "不可逐点恢复";
      const curve = channel.curve;
      const dataStatus = [...flags, ...(count && !finite(value) ? [`检测值:${state(value)}`] : []),
        ...(point && !finite(point.fe) ? [`单点FE:${state(point.fe)}`] : []),
        ...(point && !finite(point.yield) ? [`单点产率:${state(point.yield)}`] : [])].join("；") || "有效";
      const time = new Date(record.createdAt);
      const values: Record<ResearchColumnKey, ExportValue> = {
        catalyst: record.catalystName?.trim() ? record.catalystName : "未命名催化剂", reaction: record.reactionTemplateName ?? "",
        product: product ?? channel.product ?? "未记录产物", potential: number(record.potentialV), charge: number(record.chargeC),
        duration: number(record.durationSeconds), electrolyte: rawElectrolyte(record), detectionItem: channel.label,
        detectionOrdinal: count ? index + 1 : "", rawMeasurement: number(value), pointFE: number(point?.fe), pointYield: number(point?.yield),
        signalUnit: curve?.standardCurveSignalUnit ?? channel.signalUnit ?? "",
        yieldUnit: point?.unit ?? channel.summary?.yieldUnit ?? (channel.id === "primary" ? record.resultSnapshot?.yieldUnit ?? p.yieldUnit ?? p.template.yieldUnit : ""),
        electrodeArea: number(p.electrodeAreaCm2 ?? p.template.electrodeAreaCm2), recordId: record.id, experimentId: record.experimentId ?? "",
        createdAt: Number.isNaN(time.getTime()) ? record.createdAt : time.toISOString(), notes: record.anomalyNote ?? "",
        testNote: record.pulseConfig !== undefined ? testNotePreview(record) : record.testNote?.trim() ? record.testNote : "",
        channel: channel.id, nmrPeak: channel.peak ?? "", rawCatalyst: record.catalystName ?? "", rawSource: channel.source,
        pointStatus, dataStatus, actualPointCount: count, statisticsCount: number(channel.stats?.count), summaryCount: number(channel.summary?.replicateCount),
        rawState: count ? state(value) : "无原始数据", potentialState: state(record.potentialV), voltageReference: p.voltageReference ?? p.template.voltageReference,
        curveId: curve?.standardCurveId ?? (channel.id === "primary" ? p.standardCurve?.id ?? "" : ""),
        curveVersion: number(curve?.standardCurveVersion ?? (channel.id === "primary" ? p.standardCurve?.version : undefined)),
        curveSlope: number(curve?.standardCurveSlope ?? (channel.id === "primary" ? p.standardCurve?.slope : undefined)),
        curveIntercept: number(curve?.standardCurveIntercept ?? (channel.id === "primary" ? p.standardCurve?.intercept : undefined)),
        concentrationUnit: curve?.standardCurveConcentrationUnit ?? (channel.id === "primary" ? p.standardCurve?.concentrationUnit ?? "" : ""),
        dilution: number(channel.dilution), volume: number(p.electrolyteVolumeMl ?? p.template.electrolyteVolumeMl), electronNumber: number(channel.electron),
        formulaVersion: p.formulaVersion ?? "", appVersion: provenance?.appVersion ?? p.appVersion ?? "", calculatedAt: p.calculatedAt ?? "",
        recordStatus: record.status ?? "", anomalyFlags: (record.anomalyFlags ?? []).join(";"), calculationVersion: provenance?.calculationVersion ?? "",
        schemaVersion: number(provenance?.recordSchemaVersion), snapshotVersion: number(provenance?.snapshotVersion), groupId: `electrolysis:${record.id}`,
        signalMean: number(channel.stats?.mean), signalSD: number(channel.stats?.sd), savedCount: number(channel.stats?.count ?? channel.summary?.replicateCount),
        feMean: number(channel.summary?.faradaicEfficiencyMean), feSD: number(channel.summary?.faradaicEfficiencySD),
        yieldMean: number(channel.summary?.yieldRateMean), yieldSD: number(channel.summary?.yieldRateSD),
        aggregateFE: number(channel.aggregateFE), aggregateYield: number(channel.aggregateYield),
      };
      return (count ? RESEARCH_COLUMNS : SUMMARY_COLUMNS).map(column => values[column.key]);
    });
  });
}

export function buildResearchExportRows(records: ExperimentRecord[]): ExportValue[][] {
  return sortResearchRecords(records).flatMap(record => projectResearchRecord(record));
}

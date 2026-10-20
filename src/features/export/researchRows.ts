import type { ExperimentRecord, ResultSummary, SignalStatistics, StandardCurveSnapshot } from "@/src/types/domain";

export type ExportValue = string | number;
export const RESEARCH_EXPORT_HEADERS = [
  "Catalyst", "Reaction", "Potential (V)", "Charge (C)", "Electrolysis Time (s)", "Electrolyte",
  "Detection Item", "电解重复编号", "检测平行编号", "Raw Measurement", "Point FE (%)", "Point Yield", "Yield Unit",
  "Signal Mean", "Signal SD", "Saved n", "FE Mean (%)", "FE SD (%)", "Yield Mean", "Yield SD",
  "Primary Product", "Electrode Area (cm²)", "Record ID", "Experiment ID", "Recorded Time", "Notes",
  "Channel", "NMR Peak (ppm)", "Raw Catalyst", "Raw Source", "Point Result Status", "Data Status",
  "Actual Point Count", "Statistics n", "Summary n", "Raw Measurement State", "Potential State",
  "Voltage Reference", "Curve ID", "Curve Version", "Curve Slope", "Curve Intercept", "Concentration Unit",
  "Dilution Factor", "Electrolyte Volume (mL)", "Electron Number", "Formula Version", "Calculation App Version",
  "Calculated Time", "Record Status", "Anomaly Flags", "Saved Aggregate FE (%)", "Saved Aggregate Yield",
  "Signal Unit", "Calculation Version", "Record Schema Version", "Snapshot Version", "电解实验分组ID",
] as const;
export const RAW_CATALYST_COLUMN = RESEARCH_EXPORT_HEADERS.indexOf("Raw Catalyst");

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

/** Display counters only. A condition match NEVER merges experiments or statistical samples. */
export function prepareResearchExperiments(records: ExperimentRecord[]): Array<{ record: ExperimentRecord; electrolysisRepeat: number }> {
  const counts = new Map<string, number>();
  return sortResearchRecords(records).map(record => {
    // Invalid potentials cannot establish comparable conditions; retain each record separately.
    const key = JSON.stringify(finite(record.potentialV) ?
      [record.catalystName, record.reactionTemplateId, record.potentialV, rawElectrolyte(record)] : [record.id]);
    const electrolysisRepeat = (counts.get(key) ?? 0) + 1;
    counts.set(key, electrolysisRepeat);
    return { record, electrolysisRepeat };
  });
}

/** Metadata is not trimmed, normalized or parsed for scientific export. */
function rawElectrolyte(record: ExperimentRecord): string {
  return record.experimentalConditions?.electrolyte ?? record.inputSnapshot?.experimentalConditions?.electrolyte ?? "";
}

interface Point { index: number; signalValue: number; fe?: number; yield?: number; unit?: string }
interface Channel {
  id: string; label: string; peak?: string; values: unknown[]; source: string; points: Point[];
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
    id: "primary", label: oxime ? `环己酮肟 NMR${peak ? ` (${peak} ppm)` : " (峰位未记录)"}` : "NH₃ 吸光度",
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
  if (nitrite?.enabled || ni?.enabled) result.push({
    id: "nitriteByproduct", label: "NO₂⁻ 吸光度", ...rawValues(nitrite, ni),
    points: (nitrite?.replicateResults ?? []).map(point => ({ index: point.index, signalValue: point.signalValue,
      fe: point.faradaicEfficiencyPercent, yield: point.yieldRate, unit: point.yieldUnit })),
    stats: nitrite?.signalStatistics, summary: nitrite?.resultSummary, curve: nitrite?.standardCurveSnapshot ?? p.nitriteCurveSnapshot,
    dilution: nitrite?.dilutionFactor, electron: nitrite?.electronNumber,
  });
  const savedAdditional = record.additionalAnalytes ?? [];
  // Include enabled inputs without outputs too, but never duplicate a saved channel.
  for (const item of [...savedAdditional, ...(record.inputSnapshot?.additionalAnalytes ?? []).filter(input =>
    !savedAdditional.some(saved => saved.analyte === input.analyte))]) {
    if (!item.enabled) continue;
    const saved = savedAdditional.find(saved => saved === item);
    const input = record.inputSnapshot?.additionalAnalytes?.find(input => input.analyte === item.analyte);
    result.push({ id: `additional:${item.analyte}`, label: "附加 NH₃ 吸光度", ...rawValues(saved, input),
      points: (saved?.replicateResults ?? []).map(point => ({ index: point.index, signalValue: point.signalValue,
        fe: point.result?.faradaicEfficiencyPercent, yield: point.result?.yieldRate, unit: point.result?.yieldUnit })),
      stats: saved?.signalStatistics, summary: saved?.resultSummary, curve: saved?.standardCurveSnapshot,
      dilution: saved?.dilutionFactor, electron: saved?.electronNumber,
      aggregateFE: saved?.result?.faradaicEfficiencyPercent, aggregateYield: saved?.result?.yieldRate });
  }
  return result.length ? result : [primary];
}

/** Projection only: no normalizer, chemistry, current calibration lookup, storage writes or summary synthesis. */
export function projectResearchRecord(record: ExperimentRecord, electrolysisRepeat = 1): ExportValue[][] {
  if (typeof record.id !== "string" || !record.id.trim()) throw new Error("实验记录缺少永久记录 ID，无法生成可追溯分组");
  const p = record.parameterSnapshot;
  const provenance = record.calculationProvenance;
  return channels(record).flatMap(channel => {
    const flags: string[] = [];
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
      return [
        record.catalystName?.trim() ? record.catalystName : "未命名催化剂", record.reactionTemplateName ?? "",
        number(record.potentialV), number(record.chargeC), number(record.durationSeconds), rawElectrolyte(record),
        channel.label, electrolysisRepeat, count ? index + 1 : "", number(value), number(point?.fe), number(point?.yield),
        point?.unit ?? channel.summary?.yieldUnit ?? (channel.id === "primary" ? record.resultSnapshot?.yieldUnit ?? p.yieldUnit ?? p.template.yieldUnit : ""),
        number(channel.stats?.mean), number(channel.stats?.sd), number(channel.stats?.count ?? channel.summary?.replicateCount),
        number(channel.summary?.faradaicEfficiencyMean), number(channel.summary?.faradaicEfficiencySD),
        number(channel.summary?.yieldRateMean), number(channel.summary?.yieldRateSD),
        p.template.product === "ammonia" ? "NH₃" : "环己酮肟", number(p.electrodeAreaCm2 ?? p.template.electrodeAreaCm2),
        record.id, record.experimentId ?? "", Number.isNaN(time.getTime()) ? record.createdAt : time.toISOString(), record.anomalyNote ?? "",
        channel.id, channel.peak ?? "", record.catalystName ?? "", channel.source, pointStatus, dataStatus,
        count, number(channel.stats?.count), number(channel.summary?.replicateCount), count ? state(value) : "无原始数据", state(record.potentialV),
        p.voltageReference ?? p.template.voltageReference, curve?.standardCurveId ?? (channel.id === "primary" ? p.standardCurve?.id ?? "" : ""),
        number(curve?.standardCurveVersion ?? (channel.id === "primary" ? p.standardCurve?.version : undefined)),
        number(curve?.standardCurveSlope ?? (channel.id === "primary" ? p.standardCurve?.slope : undefined)),
        number(curve?.standardCurveIntercept ?? (channel.id === "primary" ? p.standardCurve?.intercept : undefined)),
        curve?.standardCurveConcentrationUnit ?? (channel.id === "primary" ? p.standardCurve?.concentrationUnit ?? "" : ""),
        number(channel.dilution), number(p.electrolyteVolumeMl ?? p.template.electrolyteVolumeMl), number(channel.electron),
        p.formulaVersion ?? "", provenance?.appVersion ?? p.appVersion ?? "", p.calculatedAt ?? "", record.status ?? "", (record.anomalyFlags ?? []).join(";"),
        number(channel.aggregateFE), number(channel.aggregateYield), curve?.standardCurveSignalUnit ?? (channel.id === "primary" ? record.signalType === "nmrRatio" ? "相对积分" : "Abs" : "Abs"),
        provenance?.calculationVersion ?? "", number(provenance?.recordSchemaVersion), number(provenance?.snapshotVersion), `electrolysis:${record.id}`,
      ];
    });
  });
}

export function buildResearchExportRows(records: ExperimentRecord[]): ExportValue[][] {
  return prepareResearchExperiments(records).flatMap(({ record, electrolysisRepeat }) => projectResearchRecord(record, electrolysisRepeat));
}

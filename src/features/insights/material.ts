import { createRecordNormalizer, type RecordNormalizer } from "@/src/utils/recordDerivation";
import { createScientificAssessor } from "@/src/features/experiments/scientificValidity";
import { buildScientificStatus, getCompleteConditionKey } from "./bestCondition";
import type { ExperimentRecord, ReactionTemplate } from "@/src/types/domain";
import { mean, sampleStandardDeviation } from "@/src/statistics";
import { toLocalDateKey } from "@/src/utils/localDate";

export type InsightTimeRangeKey = "all" | "last3" | "last6" | "last12" | "year" | "custom";

export interface DateRange {
  start: Date;
  end: Date;
}

export interface CatalystOption {
  name: string;
  count: number;
  lastUsedAt: string;
}

export interface MonthlyInsight {
  month: string;
  records: ExperimentRecord[];
  count: number;
  effectiveCount: number;
  anomalyCount: number;
  avgFe: number | null;
  maxFe: number | null;
  minFe: number | null;
  avgYield: number | null;
  maxYield: number | null;
  byReaction: Array<{
    reactionTemplateId: string;
    reactionLabel: string;
    count: number;
    avgFe: number | null;
    avgYield: number | null;
  }>;
}

export interface InsightSummary {
  totalCount: number;
  effectiveCount: number;
  anomalyCount: number;
  avgFe: number | null;
  maxFe: number | null;
  avgYield: number | null;
  mixedReaction: boolean;
  comparable: boolean;
  comparabilityReasons: string[];
}

export interface InsightPoint {
  id: string;
  catalystName: string;
  reactionTemplateId: string;
  reactionLabel: string;
  potential: number;
  fe: number;
  yieldRate: number;
  createdAt: string;
}

export interface DailyCountPoint {
  date: string;
  count: number;
}

export interface PotentialAggregatePoint {
  conditionKey?: string;
  potential: number;
  mean: number;
  sd: number | null;
  count: number;
  recordIds: string[];
}

export interface ComparabilityReport {
  comparable: boolean;
  reasons: string[];
  reactionCount: number;
  concentrationUnitCount: number;
  yieldUnitCount: number;
  voltageReferenceCount: number;
  electrodeAreaCount: number;
  electrolyteVolumeCount: number;
}

export interface InsightExcludedRecord {
  record: ExperimentRecord;
  reasons: string[];
}

export interface InsightComparabilityAssessment {
  experimentCountRecords: ExperimentRecord[];
  ammoniaFeRecords: ExperimentRecord[];
  yieldRecords: ExperimentRecord[];
  excludedRecords: InsightExcludedRecord[];
  warnings: string[];
  comparisonMeta: {
    reactionTemplateId: string | null;
    concentrationUnit: string | null;
    yieldUnit: string | null;
    voltageReference: string | null;
    electrodeAreaCm2: number | null;
    electrolyteVolumeMl: number | null;
  };
}

function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function parseMonth(yyyyMm: string): Date {
  const [year, month] = yyyyMm.split("-").map(Number);
  return new Date(year, month - 1, 1);
}

function finiteValues(values: number[]): number[] {
  return values.filter((value) => Number.isFinite(value));
}

function resultFe(record: ExperimentRecord, assess: ReturnType<typeof createScientificAssessor>): number {
  return assess(record).metrics.fe ?? Number.NaN;
}

function resultYield(record: ExperimentRecord, assess: ReturnType<typeof createScientificAssessor>): number {
  return assess(record).metrics.yield ?? Number.NaN;
}

function finiteKey(value: number | null | undefined): string {
  return typeof value === "number" && Number.isFinite(value) ? value.toPrecision(12) : "none";
}

export function checkRecordComparability(records: ExperimentRecord[], normalize = createRecordNormalizer()): ComparabilityReport {
  const normalized = records.map(normalize);
  const reactionKeys = new Set(normalized.map((record) => record.reactionTemplateId));
  const concentrationUnits = new Set(normalized.map((record) => record.resultSummary?.concentrationUnit).filter(Boolean));
  const yieldUnits = new Set(normalized.map((record) => record.resultSummary?.yieldUnit).filter(Boolean));
  const voltageReferences = new Set(
    normalized.map((record) => record.parameterSnapshot.voltageReference ?? record.parameterSnapshot.template.voltageReference),
  );
  const electrodeAreas = new Set(
    normalized.map((record) => finiteKey(record.parameterSnapshot.electrodeAreaCm2 ?? record.parameterSnapshot.template.electrodeAreaCm2)),
  );
  const electrolyteVolumes = new Set(
    normalized.map((record) => finiteKey(record.parameterSnapshot.electrolyteVolumeMl ?? record.parameterSnapshot.template.electrolyteVolumeMl)),
  );
  const reasons: string[] = [];
  if (reactionKeys.size > 1) reasons.push("包含多个反应类型");
  if (concentrationUnits.size > 1) reasons.push("浓度单位不一致");
  if (yieldUnits.size > 1) reasons.push("产率单位不一致");
  if (voltageReferences.size > 1) reasons.push("电位参比不一致");
  if (electrodeAreas.size > 1) reasons.push("电极面积不一致");
  if (electrolyteVolumes.size > 1) reasons.push("电解液体积不一致");

  return {
    comparable: reasons.length === 0,
    reasons,
    reactionCount: reactionKeys.size,
    concentrationUnitCount: concentrationUnits.size,
    yieldUnitCount: yieldUnits.size,
    voltageReferenceCount: voltageReferences.size,
    electrodeAreaCount: electrodeAreas.size,
    electrolyteVolumeCount: electrolyteVolumes.size,
  };
}

export function assessInsightComparability(records: ExperimentRecord[], normalize = createRecordNormalizer()): InsightComparabilityAssessment {
  const active = activeRecords(records);
  const comparability = checkRecordComparability(active, normalize);
  const assess = createScientificAssessor(normalize);
  const excluded = new Map<string, InsightExcludedRecord>();
  const addReason = (record: ExperimentRecord, reason: string) => {
    const current = excluded.get(record.id) ?? { record, reasons: [] };
    if (!current.reasons.includes(reason)) current.reasons.push(reason);
    excluded.set(record.id, current);
  };
  const ammoniaFeRecords = active.filter((record) => {
    const value = resultFe(record, assess);
    if (!Number.isFinite(value)) {
      const reasons = assess(record).issues.map(issue => issue.detail);
      if (reasons.length) reasons.forEach(reason => addReason(record, reason));
      else addReason(record, "缺少有效主产物 FE");
      return false;
    }
    if (!Number.isFinite(record.potentialV)) {
      addReason(record, "测试电位无效");
      return false;
    }
    return true;
  });
  const yieldRecords = active.filter((record) => {
    const normalized = normalize(record);
    const value = resultYield(record, assess);
    if (!Number.isFinite(value)) {
      addReason(record, normalized.resultSummary?.yieldUnit ? "缺少有效产率" : normalized.resultSummary ? "产率单位未知" : "缺少有效产率");
      return false;
    }
    if (!Number.isFinite(record.potentialV)) {
      addReason(record, "测试电位无效");
      return false;
    }
    if (!normalized.resultSummary?.yieldUnit) {
      addReason(record, "产率单位未知");
      return false;
    }
    return true;
  });
  if (!comparability.comparable) {
    active.forEach((record) => comparability.reasons.forEach((reason) => addReason(record, reason)));
  }
  const first = active[0] ? normalize(active[0]) : null;
  const firstSnapshot = first?.parameterSnapshot;
  const comparisonMeta = {
    reactionTemplateId: first?.reactionTemplateId ?? null,
    concentrationUnit: first?.resultSummary?.concentrationUnit ?? null,
    yieldUnit: first?.resultSummary?.yieldUnit ?? null,
    voltageReference: firstSnapshot?.voltageReference ?? firstSnapshot?.template.voltageReference ?? null,
    electrodeAreaCm2: firstSnapshot?.electrodeAreaCm2 ?? firstSnapshot?.template.electrodeAreaCm2 ?? null,
    electrolyteVolumeMl: firstSnapshot?.electrolyteVolumeMl ?? firstSnapshot?.template.electrolyteVolumeMl ?? null,
  };
  return {
    experimentCountRecords: active,
    ammoniaFeRecords,
    yieldRecords,
    excludedRecords: Array.from(excluded.values()),
    warnings: comparability.reasons,
    comparisonMeta,
  };
}

function activeRecords(records: ExperimentRecord[]): ExperimentRecord[] {
  return records.filter((record) => !record.deletedAt);
}

export function buildCatalystOptions(records: ExperimentRecord[]): CatalystOption[] {
  const groups = new Map<string, CatalystOption>();
  activeRecords(records).forEach((record) => {
    const name = record.catalystName.trim();
    if (!name) return;
    const current = groups.get(name);
    if (!current) {
      groups.set(name, { name, count: 1, lastUsedAt: record.createdAt });
      return;
    }
    current.count += 1;
    if (record.createdAt > current.lastUsedAt) current.lastUsedAt = record.createdAt;
  });
  return Array.from(groups.values()).sort(
    (a, b) => b.lastUsedAt.localeCompare(a.lastUsedAt) || a.name.localeCompare(b.name),
  );
}

export function defaultCatalystName(records: ExperimentRecord[], saved: string | null | undefined): string {
  const options = buildCatalystOptions(records);
  if (saved && (saved === "all" || options.some((option) => option.name === saved))) return saved;
  return options[0]?.name ?? "all";
}

export function buildDateRange(
  rangeKey: InsightTimeRangeKey,
  now = new Date(),
  custom?: { start?: string; end?: string },
): DateRange {
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  if (rangeKey === "all") {
    return { start: new Date(0), end };
  }
  if (rangeKey === "year") {
    return { start: new Date(now.getFullYear(), 0, 1), end };
  }
  if (rangeKey === "custom" && custom?.start && custom.end) {
    return {
      start: new Date(`${custom.start}T00:00:00.000`),
      end: new Date(`${custom.end}T23:59:59.999`),
    };
  }
  const months = rangeKey === "last3" ? 3 : rangeKey === "last6" ? 6 : 12;
  return { start: new Date(now.getFullYear(), now.getMonth() - months + 1, 1), end };
}

export function monthKeysInRange(range: DateRange): string[] {
  const keys: string[] = [];
  const cursor = new Date(range.start.getFullYear(), range.start.getMonth(), 1);
  const last = new Date(range.end.getFullYear(), range.end.getMonth(), 1);
  while (cursor <= last) {
    keys.push(monthKey(cursor));
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return keys;
}

export function filterInsightRecords(params: {
  records: ExperimentRecord[];
  catalystName: string;
  reactionTemplateId: string;
  range: DateRange;
}): ExperimentRecord[] {
  const { records, catalystName, reactionTemplateId, range } = params;
  return activeRecords(records).filter((record) => {
    const created = new Date(record.createdAt);
    return (
      (catalystName === "all" || record.catalystName.trim() === catalystName) &&
      (reactionTemplateId === "all" || record.reactionTemplateId === reactionTemplateId) &&
      created >= range.start &&
      created <= range.end
    );
  });
}

export function aggregateExperimentCountByDate(records: ExperimentRecord[]): DailyCountPoint[] {
  const groups = new Map<string, number>();
  records.forEach((record) => {
    const time = new Date(record.createdAt).getTime();
    if (!Number.isFinite(time)) return;
    const key = toLocalDateKey(new Date(record.createdAt));
    groups.set(key, (groups.get(key) ?? 0) + 1);
  });
  return Array.from(groups.entries())
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

function aggregateByPotential(records: ExperimentRecord[], valueForRecord: (record: ExperimentRecord) => number): PotentialAggregatePoint[] {
  const groups = new Map<string, { potential: number; values: number[]; recordIds: string[] }>();
  records.forEach((record) => {
    if (!Number.isFinite(record.potentialV)) return;
    const value = valueForRecord(record);
    if (!Number.isFinite(value)) return;
    const key = getCompleteConditionKey(record);
    const current = groups.get(key) ?? { potential: record.potentialV, values: [], recordIds: [] };
    current.values.push(value);
    current.recordIds.push(record.id);
    groups.set(key, current);
  });
  return Array.from(groups.entries())
    .map(([conditionKey, group]) => ({
      conditionKey,
      potential: group.potential,
      mean: mean(group.values) ?? Number.NaN,
      sd: sampleStandardDeviation(group.values) ?? null,
      count: group.values.length,
      recordIds: group.recordIds,
    }))
    .filter((point) => Number.isFinite(point.potential) && Number.isFinite(point.mean))
    .sort((a, b) => a.potential - b.potential);
}

export function aggregateAmmoniaFeByPotential(records: ExperimentRecord[], normalize = createRecordNormalizer()): PotentialAggregatePoint[] {
  const assess = createScientificAssessor(normalize);
  return aggregateByPotential(records, (record) => resultFe(record, assess));
}

export function aggregateYieldByPotential(records: ExperimentRecord[], normalize = createRecordNormalizer()): PotentialAggregatePoint[] {
  const assess = createScientificAssessor(normalize);
  return aggregateByPotential(records, (record) => resultYield(record, assess));
}

function summarizeGroup(records: ExperimentRecord[], comparability: ComparabilityReport, assess: ReturnType<typeof createScientificAssessor>, statuses: ReturnType<typeof buildScientificStatus>): InsightSummary {
  const feValues = finiteValues(records.map((record) => resultFe(record, assess)));
  const yieldValues = finiteValues(records.map((record) => resultYield(record, assess)));
  const anomalyCount = new Set(records.filter((record) => statuses.get(record.id)?.length).map(record => record.id)).size;
  return {
    totalCount: records.length,
    effectiveCount: records.length - anomalyCount,
    anomalyCount,
    avgFe: comparability.comparable ? mean(feValues) ?? null : null,
    maxFe: !comparability.comparable || !feValues.length ? null : Math.max(...feValues),
    avgYield: comparability.comparable ? mean(yieldValues) ?? null : null,
    mixedReaction: comparability.reactionCount > 1,
    comparable: comparability.comparable,
    comparabilityReasons: comparability.reasons,
  };
}

function monthlyReactionGroups(records: ExperimentRecord[], templates: ReactionTemplate[], normalize: RecordNormalizer) {
  const assess = createScientificAssessor(normalize);
  const byReaction = new Map<string, ExperimentRecord[]>();
  records.forEach((record) => {
    byReaction.set(record.reactionTemplateId, [...(byReaction.get(record.reactionTemplateId) ?? []), record]);
  });
  return Array.from(byReaction.entries()).map(([reactionTemplateId, group]) => {
    const template = templates.find((item) => item.id === reactionTemplateId);
    return {
      reactionTemplateId,
      reactionLabel: template?.shortName ?? group[0]?.reactionTemplateName ?? reactionTemplateId,
      count: group.length,
      avgFe: mean(finiteValues(group.map((record) => resultFe(record, assess)))) ?? null,
      avgYield: mean(finiteValues(group.map((record) => resultYield(record, assess)))) ?? null,
    };
  });
}

export function summarizeMonthlyInsights(params: {
  records: ExperimentRecord[];
  templates: ReactionTemplate[];
  range: DateRange;
  mixedReaction: boolean;
  statuses?: ReturnType<typeof buildScientificStatus>;
}, normalize = createRecordNormalizer()): MonthlyInsight[] {
  const { records, templates, range, mixedReaction } = params;
  const assess = createScientificAssessor(normalize);
  const statuses = params.statuses ?? buildScientificStatus(records, templates, assess);
  const groups = new Map<string, ExperimentRecord[]>();
  records.forEach((record) => {
    const key = monthKey(new Date(record.createdAt));
    groups.set(key, [...(groups.get(key) ?? []), record]);
  });

  return monthKeysInRange(range).map((month) => {
    const group = groups.get(month) ?? [];
    const feValues = finiteValues(group.map((record) => resultFe(record, assess)));
    const yieldValues = finiteValues(group.map((record) => resultYield(record, assess)));
    const anomalyCount = new Set(group.filter(record => statuses.get(record.id)?.length).map(record => record.id)).size;
    return {
      month,
      records: group,
      count: group.length,
      effectiveCount: group.length - anomalyCount,
      anomalyCount,
      avgFe: mixedReaction ? null : mean(feValues) ?? null,
      maxFe: mixedReaction || !feValues.length ? null : Math.max(...feValues),
      minFe: mixedReaction || !feValues.length ? null : Math.min(...feValues),
      avgYield: mixedReaction ? null : mean(yieldValues) ?? null,
      maxYield: mixedReaction || !yieldValues.length ? null : Math.max(...yieldValues),
      byReaction: mixedReaction ? monthlyReactionGroups(group, templates, normalize) : [],
    };
  });
}

export function buildMaterialInsight(params: {
  records: ExperimentRecord[];
  templates: ReactionTemplate[];
  catalystName: string;
  reactionTemplateId: string;
  range: DateRange;
  statuses?: ReturnType<typeof buildScientificStatus>;
}, normalize = createRecordNormalizer()) {
  const filteredRecords = filterInsightRecords(params);
  const assess = createScientificAssessor(normalize);
  const statuses = params.statuses ?? buildScientificStatus(params.records, params.templates, assess);
  const comparability = checkRecordComparability(filteredRecords, normalize);
  const assessment = assessInsightComparability(filteredRecords, normalize);
  const mixedReaction = !comparability.comparable;
  const monthly = summarizeMonthlyInsights({
    records: filteredRecords,
    templates: params.templates,
    range: params.range,
    mixedReaction,
    statuses,
  }, normalize);
  const yieldRecordIds = new Set(assessment.yieldRecords.map((record) => record.id));
  const scatterPoints: InsightPoint[] = assessment.ammoniaFeRecords.filter((record) => yieldRecordIds.has(record.id)).map((record) => {
    const template = params.templates.find((item) => item.id === record.reactionTemplateId);
    return {
      id: record.id,
      catalystName: record.catalystName,
      reactionTemplateId: record.reactionTemplateId,
      reactionLabel: template?.shortName ?? record.reactionTemplateName,
      potential: record.potentialV,
      fe: resultFe(record, assess),
      yieldRate: resultYield(record, assess),
      createdAt: record.createdAt,
    };
  }).filter((point) => Number.isFinite(point.potential) && Number.isFinite(point.fe) && Number.isFinite(point.yieldRate));

  return {
    records: filteredRecords,
    summary: summarizeGroup(filteredRecords, comparability, assess, statuses),
    monthly,
    scatterPoints,
    dailyCounts: aggregateExperimentCountByDate(assessment.experimentCountRecords),
    // Different conditions are independent points, not a reason to pool or suppress them.
    feByPotential: comparability.reactionCount <= 1 ? aggregateAmmoniaFeByPotential(assessment.ammoniaFeRecords, normalize) : [],
    yieldByPotential: comparability.reactionCount <= 1 && comparability.yieldUnitCount <= 1 ? aggregateYieldByPotential(assessment.yieldRecords, normalize) : [],
    comparability,
    assessment,
  };
}

export function emptyMaterialInsight(range: DateRange) {
  return {
    records: [] as ExperimentRecord[],
    summary: {
      totalCount: 0,
      effectiveCount: 0,
      anomalyCount: 0,
      avgFe: null,
      maxFe: null,
      avgYield: null,
      mixedReaction: false,
      comparable: true,
      comparabilityReasons: [],
    },
    monthly: [] as MonthlyInsight[],
    scatterPoints: [] as InsightPoint[],
    dailyCounts: [] as DailyCountPoint[],
    feByPotential: [] as PotentialAggregatePoint[],
    yieldByPotential: [] as PotentialAggregatePoint[],
    comparability: checkRecordComparability([]),
    assessment: assessInsightComparability([]),
    range,
  };
}

export function formatMonthTitle(yyyyMm: string): string {
  const date = parseMonth(yyyyMm);
  return `${date.getFullYear()}年${date.getMonth() + 1}月`;
}

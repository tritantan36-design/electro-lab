import { createRecordNormalizer, type RecordNormalizer } from "@/src/utils/recordDerivation";
import {
  applyRecordFilters,
  hasActiveRecordFilters,
  type RecordFilterState,
  type RecordSortKey,
  type RecordTimeFilter,
} from "@/src/features/experiments/filters";
import { buildCatalystOptions } from "@/src/features/insights/material";
import { recordElectrolyte } from "@/src/features/experiments/electrolytes";
import { buildScientificStatus } from "@/src/features/insights/bestCondition";
import { createScientificAssessor } from "@/src/features/experiments/scientificValidity";
import type { ExperimentRecord, ReactionTemplate } from "@/src/types/domain";
import { createDateTimeFormatter, formatCompact, formatDateTime, formatNumber } from "@/src/utils/format";

export const recordTimeOptions: Array<{ value: RecordTimeFilter; label: string; description?: string }> = [
  { value: "all", label: "全部时间" },
  { value: "today", label: "今天" },
  { value: "last7", label: "最近7天" },
  { value: "last30", label: "最近30天" },
  { value: "thisMonth", label: "本月" },
  { value: "lastMonth", label: "上个月" },
  { value: "thisYear", label: "本年度" },
  { value: "custom", label: "自定义日期范围", description: "输入 YYYY-MM-DD" },
];

export const recordSortOptions: Array<{ value: RecordSortKey; label: string }> = [
  { value: "createdDesc", label: "最新记录优先" },
  { value: "createdAsc", label: "最早记录优先" },
  { value: "potentialAsc", label: "电位从低到高" },
  { value: "potentialDesc", label: "电位从高到低" },
  { value: "feDesc", label: "FE 从高到低" },
  { value: "feAsc", label: "FE 从低到高" },
  { value: "yieldDesc", label: "产率从高到低" },
  { value: "yieldAsc", label: "产率从低到高" },
];

export interface RecordListItemViewModel {
  id: string;
  record: ExperimentRecord;
  catalystName: string;
  reactionLabel: string;
  reactionAccentColor: string;
  statusLabel: "正常" | "需检查";
  needsReview: boolean;
  modified: boolean;
  deleted: boolean;
  conditionMeta: string;
  electrolyteMeta: string | null;
  detection: { label: string; value: string };
  primaryResult: {
    productLabel: string;
    feValue: string;
    yieldValue: string;
    yieldUnit: string;
  };
  createdAtLabel: string;
}

export interface RecordsViewModel {
  filteredRecords: ExperimentRecord[];
  items: RecordListItemViewModel[];
  recordCount: number;
  recordCountLabel: string;
  emptyState: string | null;
  hasActiveFilters: boolean;
  materialOptions: ReturnType<typeof buildCatalystOptions>;
  reactionOptions: Array<{ value: string; label: string; description?: string }>;
  filterSummary: {
    materialDisplayLabel: string;
    reactionDisplayLabel: string;
    timeDisplayLabel: string;
    sortDisplayLabel: string;
    reactionLabel: string;
    timeLabel: string;
    sortLabel: string;
  };
}

function meanSd(mean: number | null, sd: number | null, digits = 3, suffix = "") {
  if (mean === null || !Number.isFinite(mean)) return "—";
  const base = `${formatNumber(mean, digits)}${suffix}`;
  return sd === null || !Number.isFinite(sd) ? base : `${base} ± ${formatNumber(sd, digits)}${suffix}`;
}

function productLabel(template: ReactionTemplate) {
  return template.product === "ammonia" ? "NH₃" : "环己酮肟";
}

function timeFilterLabel(filter: RecordTimeFilter, customStart: string, customEnd: string) {
  if (filter === "custom" && customStart && customEnd) {
    const compact = (value: string) => value.slice(5).replace("-", "/");
    return `${compact(customStart)}–${compact(customEnd)}`;
  }
  return recordTimeOptions.find((option) => option.value === filter)?.label ?? "全部时间";
}

function buildRecordItem(record: ExperimentRecord, dateLabel: typeof formatDateTime, normalize: RecordNormalizer, needsReview: boolean): RecordListItemViewModel {
  const normalized = normalize(record);
  const result = normalized.resultSnapshot;
  const template = normalized.parameterSnapshot.template;
  const stats = normalized.signalStatistics;
  const summary = normalized.resultSummary;
  const count = stats.count || 0;
  const analyteLabel = productLabel(template);
  const signalLabel = normalized.signalType === "absorbance" ? "吸光度" : "相对积分";
  const feValue = summary
    ? meanSd(summary.faradaicEfficiencyMean, summary.faradaicEfficiencySD, 2, "%")
    : result
      ? `${formatNumber(result.faradaicEfficiencyPercent, 2)}%`
      : "—";
  const yieldValue = summary
    ? meanSd(summary.yieldRateMean, summary.yieldRateSD, 2)
    : result
      ? formatNumber(result.yieldRate, 2)
      : "—";

  return {
    id: normalized.id,
    record,
    catalystName: normalized.catalystName,
    reactionLabel: template.shortName,
    reactionAccentColor: template.accentColor,
    statusLabel: needsReview ? "需检查" : "正常",
    needsReview,
    modified: normalized.revisionCount > 0,
    deleted: Boolean(normalized.deletedAt),
    conditionMeta: [
      `${formatCompact(normalized.potentialV, 2)} V`,
      `${formatCompact(normalized.chargeC, 2)} C`,
      `${formatCompact(normalized.durationSeconds, 0)} s`,
    ].join(" · "),
    electrolyteMeta: recordElectrolyte(normalized) ?? null,
    detection: {
      label: `${analyteLabel} ${signalLabel}`,
      value: count ? `${meanSd(stats.mean, stats.sd, 4)} · n=${count}` : "—",
    },
    primaryResult: {
      productLabel: analyteLabel,
      feValue,
      yieldValue,
      yieldUnit: summary?.yieldUnit ?? result?.yieldUnit ?? "",
    },
    createdAtLabel: dateLabel(normalized.createdAt),
  };
}

/** Pure Records filtering, sorting and list presentation mapping. */
export function buildRecordsViewModel({
  records,
  filters,
  templates,
  now,
}: {
  records: ExperimentRecord[];
  filters: RecordFilterState;
  templates: ReactionTemplate[];
  now?: Date;
}): RecordsViewModel {
  const dateLabel = createDateTimeFormatter();
  const normalize = createRecordNormalizer();
  const scientificStatus = buildScientificStatus(records, templates, createScientificAssessor(normalize));
  const needsReview = (record: ExperimentRecord) => Boolean(scientificStatus.get(record.id)?.length);
  const filteredRecords = applyRecordFilters(records, filters, now, normalize, needsReview);
  const hasActiveFilters = hasActiveRecordFilters(filters);
  const materialSource = records.filter((record) => filters.showTrash ? Boolean(record.deletedAt) : !record.deletedAt);
  const reactionLabel = templates.find((template) => template.id === filters.reactionTemplateId)?.shortName ?? "全部反应";
  const sortLabel = recordSortOptions.find((option) => option.value === filters.sort)?.label ?? "最新记录优先";

  return {
    filteredRecords,
    items: filteredRecords.map((record) => buildRecordItem(record, dateLabel, normalize, needsReview(record))),
    recordCount: filteredRecords.length,
    recordCountLabel: filters.showTrash ? "回收站" : `共 ${filteredRecords.length} 条记录`,
    emptyState: filteredRecords.length
      ? null
      : filters.showTrash
        ? "回收站暂无记录"
        : hasActiveFilters
          ? "没有符合当前条件的实验记录"
          : "暂无实验记录",
    hasActiveFilters,
    materialOptions: buildCatalystOptions(materialSource),
    reactionOptions: [
      { value: "all", label: "全部反应", description: "不限定反应模板" },
      ...templates.map((template) => ({
        value: template.id,
        label: template.shortName,
        description: template.name,
      })),
    ],
    filterSummary: {
      materialDisplayLabel: filters.materialName || "全部材料",
      reactionDisplayLabel: reactionLabel,
      timeDisplayLabel: timeFilterLabel(filters.timeFilter, filters.customStart, filters.customEnd),
      sortDisplayLabel: sortLabel,
      reactionLabel,
      timeLabel: timeFilterLabel(filters.timeFilter, filters.customStart, filters.customEnd),
      sortLabel,
    },
  };
}

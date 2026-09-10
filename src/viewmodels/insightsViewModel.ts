import { normalizeLegacyRecord } from "@/src/calculations/replicates";
import {
  buildCatalystOptions,
  buildDateRange,
  buildMaterialInsight,
  aggregateAmmoniaFeByPotential,
  emptyMaterialInsight,
  type InsightTimeRangeKey,
  type PotentialAggregatePoint,
} from "@/src/features/insights/material";
import type { ExperimentRecord, ReactionTemplate } from "@/src/types/domain";
import {
  defaultReactionElectrolyteTemplates,
  isElectrolyteTemplateOwnerId,
  recordElectrolyte,
  type ReactionElectrolyteTemplateMap,
} from "@/src/features/experiments/electrolytes";
import {
  buildInsightElectrolyteOptions,
  normalizeElectrolyteKey,
  recordMatchesElectrolyteKey,
} from "@/src/features/insights/electrolyteFilter";
import { buildElectrolyteComparisonInsight } from "@/src/features/insights/electrolyteComparison";
import { formatCompact, formatDateTime, formatNumber } from "@/src/utils/format";

export interface InsightsFilters {
  catalystName: string;
  reactionTemplateId: string;
  timeRange: InsightTimeRangeKey;
  customStart: string;
  customEnd: string;
  electrolyte?: string;
}

export interface InsightRawRecordRow {
  id: string;
  dateLabel: string;
  materialLabel: string;
  potentialLabel: string;
  valueLabel: string;
}

export type InsightsMode = "single-material" | "all-materials";

export interface MaterialBestPerformance {
  rank: number;
  material: string;
  bestPotential: number;
  meanFE: number;
  sdFE: number | null;
  replicateCount: number;
  recordIds: string[];
  rawRecords: InsightRawRecordRow[];
}

export interface InsightPotentialSeriesPoint extends PotentialAggregatePoint {
  key: string;
  rawRecords: InsightRawRecordRow[];
}

export interface InsightCalendarRecordRow {
  id: string;
  catalystName: string;
  reactionLabel: string;
  feLabel: string;
  needsReview: boolean;
}

export type InsightHeadline =
  | {
      type: "best-potential";
      potential: number;
      meanFE: number;
      sdFE: number | null;
      n: number;
    }
  | {
      type: "best-material";
      material: string;
      bestPotential: number;
      meanFE: number;
      sdFE: number | null;
      n: number;
    };

function primaryProductLabel(template: ReactionTemplate) {
  return template.product === "ammonia" ? "NH₃" : "环己酮肟";
}

function timeRangeLabel(filter: InsightTimeRangeKey, customStart: string, customEnd: string) {
  if (filter === "all") return "全部时间";
  if (filter === "custom" && customStart && customEnd) return `${customStart} 至 ${customEnd}`;
  if (filter === "last3") return "近3个月";
  if (filter === "last6") return "近6个月";
  if (filter === "year") return "本年度";
  if (filter === "custom") return "自定义范围";
  return "近12个月";
}

function mapPotentialSeries(
  points: PotentialAggregatePoint[],
  records: ExperimentRecord[],
  metric: "fe" | "yield",
): InsightPotentialSeriesPoint[] {
  const recordById = new Map(records.map((record) => [record.id, record]));
  return points.map((point) => ({
    ...point,
    key: `${metric}-${point.potential}`,
    rawRecords: point.recordIds.flatMap((id) => {
      const record = recordById.get(id);
      if (!record) return [];
      const summary = normalizeLegacyRecord(record).resultSummary;
      const value = metric === "fe" ? summary?.faradaicEfficiencyMean : summary?.yieldRateMean;
      return [{
        id,
        dateLabel: formatDateTime(record.createdAt),
        materialLabel: record.catalystName,
        potentialLabel: `${formatCompact(record.potentialV, 3)} V`,
        valueLabel:
          value === undefined || value === null
            ? "—"
            : metric === "fe"
              ? `${formatNumber(value, 2)}%`
              : formatNumber(value, 2),
      }];
    }),
  }));
}

function buildMaterialRanking(records: ExperimentRecord[]): MaterialBestPerformance[] {
  const groups = new Map<string, ExperimentRecord[]>();
  records.forEach((record) => {
    const material = record.catalystName.trim();
    if (!material) return;
    groups.set(material, [...(groups.get(material) ?? []), record]);
  });

  const ranked = Array.from(groups.entries()).flatMap(([material, materialRecords]) => {
    const best = aggregateAmmoniaFeByPotential(materialRecords).reduce<PotentialAggregatePoint | null>(
      (current, point) => current === null || point.mean > current.mean ? point : current,
      null,
    );
    if (!best) return [];
    return [{
      rank: 0,
      material,
      bestPotential: best.potential,
      meanFE: best.mean,
      sdFE: best.sd,
      replicateCount: best.count,
      recordIds: best.recordIds,
      rawRecords: mapPotentialSeries([best], materialRecords, "fe")[0]?.rawRecords ?? [],
    }];
  });

  return ranked
    .sort((a, b) => b.meanFE - a.meanFE || a.material.localeCompare(b.material, "zh-CN"))
    .map((item, index) => ({ ...item, rank: index + 1 }));
}

function buildCalendarRecordGroups(records: ExperimentRecord[]): Record<string, InsightCalendarRecordRow[]> {
  return records.reduce<Record<string, InsightCalendarRecordRow[]>>((groups, record) => {
    const summary = normalizeLegacyRecord(record).resultSummary;
    const key = record.createdAt.slice(0, 10);
    const row: InsightCalendarRecordRow = {
      id: record.id,
      catalystName: record.catalystName,
      reactionLabel: record.parameterSnapshot.template.shortName,
      feLabel: summary ? `${formatNumber(summary.faradaicEfficiencyMean, 2)}%` : "—",
      needsReview: record.status === "needsReview",
    };
    groups[key] = [...(groups[key] ?? []), row];
    return groups;
  }, {});
}

export function buildInsightsViewModel({
  records,
  templates,
  electrolyteTemplates = defaultReactionElectrolyteTemplates(),
  filters,
  now = new Date(),
}: {
  records: ExperimentRecord[];
  templates: ReactionTemplate[];
  electrolyteTemplates?: ReactionElectrolyteTemplateMap;
  filters: InsightsFilters;
  now?: Date;
}) {
  const activeRecords = records.filter((record) => !record.deletedAt);
  const selectedReactionTemplate = templates.find((template) => template.id === filters.reactionTemplateId);
  const isOximeReaction = selectedReactionTemplate?.product === "oxime";
  const selectedElectrolyte = isOximeReaction && filters.electrolyte
    ? normalizeElectrolyteKey(filters.electrolyte)
    : "";
  const currentElectrolyteTemplates = selectedReactionTemplate && isElectrolyteTemplateOwnerId(selectedReactionTemplate.id)
    ? electrolyteTemplates[selectedReactionTemplate.id]
    : [];
  const electrolyteOptions = buildInsightElectrolyteOptions(activeRecords, currentElectrolyteTemplates);
  const selectedElectrolyteOption = electrolyteOptions.find((option) => option.value === selectedElectrolyte);
  const conditionFilteredRecords = selectedElectrolyte
    ? activeRecords.filter((record) => recordMatchesElectrolyteKey(record, selectedElectrolyte))
    : activeRecords;
  const materialOptions = buildCatalystOptions(conditionFilteredRecords);
  const effectiveCatalyst =
    filters.catalystName && materialOptions.some((option) => option.name === filters.catalystName)
      ? filters.catalystName
      : "";
  const dateRange = buildDateRange(filters.timeRange, now, {
    start: filters.customStart,
    end: filters.customEnd,
  });
  const selectedReactionLabel = selectedReactionTemplate?.shortName ?? "选择反应";
  const mode: InsightsMode = effectiveCatalyst ? "single-material" : "all-materials";
  const selectedCatalystLabel = effectiveCatalyst || "全部材料";
  const selectedFeLabel = selectedReactionTemplate ? `${primaryProductLabel(selectedReactionTemplate)} FE` : "FE";
  const selectedTimeLabel = timeRangeLabel(filters.timeRange, filters.customStart, filters.customEnd);
  const isTimeRangeComplete = filters.timeRange !== "custom" || Boolean(filters.customStart && filters.customEnd);
  const isFilterComplete = Boolean(
    isTimeRangeComplete && filters.reactionTemplateId !== "all" && selectedReactionTemplate,
  );
  const insight = isFilterComplete
    ? buildMaterialInsight({
        records: conditionFilteredRecords,
        templates,
        catalystName: effectiveCatalyst || "all",
        reactionTemplateId: filters.reactionTemplateId,
        range: dateRange,
      })
    : emptyMaterialInsight(dateRange);
  const chartSeries = {
    feByPotential: mapPotentialSeries(insight.feByPotential, insight.records, "fe"),
    yieldByPotential: mapPotentialSeries(insight.yieldByPotential, insight.records, "yield"),
  };
  const materialRanking = mode === "all-materials" && isFilterComplete
    ? buildMaterialRanking(insight.records)
    : [];
  const bestPotential = mode === "single-material"
    ? chartSeries.feByPotential.reduce<InsightPotentialSeriesPoint | null>(
        (current, point) => current === null || point.mean > current.mean ? point : current,
        null,
      )
    : null;
  const bestMaterial = mode === "all-materials" ? materialRanking[0] ?? null : null;
  const insightHeadline: InsightHeadline | null = bestPotential
    ? {
        type: "best-potential",
        potential: bestPotential.potential,
        meanFE: bestPotential.mean,
        sdFE: bestPotential.sd,
        n: bestPotential.count,
      }
    : bestMaterial
      ? {
          type: "best-material",
          material: bestMaterial.material,
          bestPotential: bestMaterial.bestPotential,
          meanFE: bestMaterial.meanFE,
          sdFE: bestMaterial.sdFE,
          n: bestMaterial.replicateCount,
        }
      : null;
  const electrolyteComparison = isOximeReaction && mode === "single-material" && !selectedElectrolyte
    ? buildElectrolyteComparisonInsight(insight.records, currentElectrolyteTemplates)
    : null;
  const summaryMetrics = [
    { key: "total", label: "实验总数", value: String(insight.summary.totalCount) },
    { key: "valid", label: "有效实验", value: String(insight.summary.effectiveCount) },
    { key: "average-fe", label: `平均 ${selectedFeLabel}`, value: insight.summary.avgFe === null ? "—" : `${formatNumber(insight.summary.avgFe, 1)}%` },
    { key: "maximum-fe", label: `最高 ${selectedFeLabel}`, value: insight.summary.maxFe === null ? "—" : `${formatNumber(insight.summary.maxFe, 1)}%` },
    { key: "average-yield", label: "平均产率", value: insight.summary.avgYield === null ? "—" : formatNumber(insight.summary.avgYield, 2) },
    { key: "anomaly", label: "异常实验", value: String(insight.summary.anomalyCount) },
  ];
  const emptyState =
    materialOptions.length === 0
      ? { kind: "no-records" as const, lines: ["暂无实验记录"] }
      : !isFilterComplete
        ? {
            kind: "incomplete-filter" as const,
            lines: ["请选择时间范围和反应类型", `完成筛选后，将展示实验数量与${selectedFeLabel}表现。`],
          }
        : insight.records.length === 0
          ? {
              kind: "no-matches" as const,
              lines: ["当前筛选条件下暂无实验记录", "可以调整时间范围、催化剂或反应类型后重试。"],
            }
          : mode === "all-materials" && materialRanking.length === 0
            ? { kind: "no-comparable-data" as const, lines: ["当前比较范围内暂无可用于材料比较的数据"] }
            : null;

  return {
    mode,
    materialOptions,
    effectiveCatalyst,
    selectedReactionTemplate,
    selectedReactionLabel,
    selectedCatalystLabel,
    selectedFeLabel,
    selectedTimeLabel,
    isOximeReaction,
    selectedElectrolyte,
    selectedElectrolyteLabel: selectedElectrolyteOption?.label ?? (selectedElectrolyte ? filters.electrolyte!.trim() : "全部电解液"),
    electrolyteOptions,
    activeFilterSummary: [selectedCatalystLabel, selectedReactionLabel, selectedTimeLabel],
    comparisonContext: {
      reactionLabel: selectedReactionLabel,
      materialLabel: selectedCatalystLabel,
      dateRangeLabel: selectedTimeLabel,
      validRecordCount: insight.assessment.ammoniaFeRecords.length,
      electrolyteConditionCount: isOximeReaction
        ? new Set(insight.records.flatMap((record) => {
            const value = recordElectrolyte(record);
            return value ? [normalizeElectrolyteKey(value)] : [];
          })).size
        : null,
      compactLabel: `${selectedReactionLabel} · ${selectedCatalystLabel} · ${selectedTimeLabel} · ${insight.assessment.ammoniaFeRecords.length} 条有效记录`,
    },
    isFilterComplete,
    filteredRecords: insight.records,
    calendarRecordGroups: buildCalendarRecordGroups(insight.records),
    chartSeries,
    rawRecordGroups: {
      feByPotential: chartSeries.feByPotential.map((point) => ({ key: point.key, records: point.rawRecords })),
      yieldByPotential: chartSeries.yieldByPotential.map((point) => ({ key: point.key, records: point.rawRecords })),
    },
    primaryRawRecords: bestPotential?.rawRecords ?? [],
    summary: insight.summary,
    summaryMetrics,
    insightHeadline,
    materialRanking,
    electrolyteComparison,
    assessment: insight.assessment,
    exclusionRows: insight.assessment.excludedRecords.map((item) => ({
      id: item.record.id,
      catalystName: item.record.catalystName,
      detail: `${formatDateTime(item.record.createdAt)} · ${item.record.id}`,
      reasons: item.reasons.join("、"),
    })),
    scopeStats: {
      experimentCount: insight.assessment.experimentCountRecords.length,
      feComparableCount: insight.assessment.ammoniaFeRecords.length,
      yieldComparableCount: insight.assessment.yieldRecords.length,
    },
    emptyState,
  };
}

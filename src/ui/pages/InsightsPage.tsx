"use client";
import { readPreference, writePreference } from "@/src/platform/preferences";


import {
  AlertTriangle,
  ChevronRight,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { MaterialFilter } from "@/src/components/filters/MaterialFilter";
import { FilterChip } from "@/src/ui/shared/FilterChip";
import { ExpandableListRow } from "@/src/ui/shared/ExpandableListRow";
import { InsightSectionTitle } from "@/src/ui/shared/InsightSectionTitle";
import { MaterialComparisonPanel } from "@/src/ui/shared/MaterialComparisonPanel";
import { FePotentialChart } from "@/src/ui/shared/FePotentialChart";
import { ExperimentRows, ExpandedConditionRows, InsightPotentialDetails } from "@/src/ui/shared/InsightPotentialDetails";
export { ExperimentRows, ExpandedConditionRows } from "@/src/ui/shared/InsightPotentialDetails";
import { BottomSheet } from "@/src/components/shared/BottomSheet";
import { SingleSelectSheet } from "@/src/ui/shared/InteractionPrimitives";
import { type InsightTimeRangeKey } from "@/src/features/insights/material";
import type { ElectrolyteComparisonInsight } from "@/src/features/insights/electrolyteComparison";
import { useElectroLab } from "@/src/hooks/useElectroLab";
import { useRecordDetailNavigation } from "@/src/hooks/useRecordDetailNavigation";
import { useBackLayer } from "@/src/navigation/useBackLayer";
import { RecordDetailPage } from "@/src/ui/pages/RecordDetailPage";
import { exportSavedRecords } from "@/src/application/experiments/exportRecords";
import {
  buildInsightsViewModel,
  coreInsightMetrics,
  insightRecordRow,
  type CoreInsightMetric,
  type InsightRawRecordRow,
} from "@/src/viewmodels/insightsViewModel";
import { formatCompact, formatNumber } from "@/src/utils/format";
import type { MaterialComparison } from "@/src/features/insights/materialComparison";
import type { MaterialBestPerformance } from "@/src/viewmodels/insightsViewModel";
import type { ExperimentRecord } from "@/src/types/domain";

type LabApi = ReturnType<typeof useElectroLab>;

const insightTimeOptions: Array<{ value: InsightTimeRangeKey; label: string; description?: string }> = [
  { value: "all", label: "全部时间" },
  { value: "last3", label: "近3个月" },
  { value: "last6", label: "近6个月" },
  { value: "last12", label: "近12个月" },
  { value: "year", label: "本年度" },
  { value: "custom", label: "自定义范围", description: "输入 YYYY-MM-DD" },
];

function CustomDateSheet({
  initialStart,
  initialEnd,
  onApply,
  onClose,
}: {
  initialStart: string;
  initialEnd: string;
  onApply: (start: string, end: string) => void;
  onClose: () => void;
}) {
  const [start, setStart] = useState(initialStart);
  const [end, setEnd] = useState(initialEnd);
  return (
    <BottomSheet title="自定义日期范围" onClose={onClose}>
      <div className="date-range-form">
        <label>
          <span>开始日期</span>
          <input value={start} onChange={(event) => setStart(event.target.value)} placeholder="2026-07-01" inputMode="numeric" />
        </label>
        <label>
          <span>结束日期</span>
          <input value={end} onChange={(event) => setEnd(event.target.value)} placeholder="2026-07-31" inputMode="numeric" />
        </label>
      </div>
      <div className="confirm-actions">
        <button className="secondary-button" onClick={() => onApply("", "")}>
          重置
        </button>
        <button className="primary-button" onClick={() => onApply(start.trim(), end.trim())}>
          应用
        </button>
      </div>
    </BottomSheet>
  );
}

export function MaterialPerformanceRanking({
  items,
  expandedMaterial,
  onToggle,
  onOpenRecord,
  sourceRecords = [],
}: {
  items: MaterialBestPerformance[];
  expandedMaterial: string | null;
  onToggle: (material: string) => void;
  onOpenRecord: (recordId: string) => void;
  sourceRecords?: ExperimentRecord[];
}) {
  return (
    <section className="card material-ranking-card">
      <div className="insight-module-heading"><InsightSectionTitle>核心分析</InsightSectionTitle></div>
      <div className="material-ranking-list divider-list">
        {items.map((item) => {
          const expanded = expandedMaterial === item.material;
          return (
            <div className="material-ranking-item" key={item.material}>
              <button className="material-ranking-summary selectable-list-summary" onClick={() => onToggle(item.material)} aria-expanded={expanded}>
                <span className="material-rank">{item.rank}</span>
                <span className="material-ranking-main">
                  <strong>{item.material}</strong>
                </span>
                <b>{formatNumber(item.meanFE, 2)}%</b>
              </button>
              {expanded ? (
                <div className="material-best-condition-details">
                  <ExpandedConditionRows rows={item.conditionRows} records={sourceRecords.filter((record) => item.recordIds.includes(record.id))} />
                  <ExperimentRows records={item.rawRecords} onOpenRecord={onOpenRecord} />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function ComparisonContext({ context }: {
  context: {
    reactionLabel: string;
    materialLabel: string;
    dateRangeLabel: string;
    validRecordCount: number;
    electrolyteConditionCount: number | null;
  };
}) {
  return (
    <section className="insight-comparison-context" aria-label="比较范围">
      <span>比较范围</span>
      <strong>{context.reactionLabel} · {context.materialLabel}</strong>
      <em>
        {context.dateRangeLabel}
        {context.electrolyteConditionCount === null ? "" : ` · ${context.electrolyteConditionCount} 种电解液`}
        {` · ${context.validRecordCount} 条有效记录`}
      </em>
    </section>
  );
}

function ElectrolyteComparisonPanel({
  insight,
  accentColor,
  selectedPotential,
  onSelectPotential,
  records, sourceRecords, onOpenRecord, expanded, onToggle,
  compactMc = false,
  pulse = false,
}: {
  insight: ElectrolyteComparisonInsight;
  accentColor: string;
  selectedPotential: number | string | null;
  onSelectPotential: (potential: number | string) => void;
  records: InsightRawRecordRow[];
  sourceRecords: ExperimentRecord[];
  onOpenRecord: (id: string) => void;
  expanded: Record<string, boolean>;
  onToggle: (key: string, open: boolean) => void;
  compactMc?: boolean;
  pulse?: boolean;
}) {
  const selectedGroup = insight.groups.find((group) => (group.key ?? group.potential) === selectedPotential)
    ?? insight.groups.find((group) => insight.defaultGroupKey ? group.key === insight.defaultGroupKey : group.potential === insight.defaultPotential)
    ?? insight.groups[0];
  if (!selectedGroup) return null;
  const title = pulse ? "脉冲参数对比" : "电解液对比";
  const identity = selectedGroup.key ?? selectedGroup.potential;
  const prefix = pulse ? "pulse-comparison" : "electrolyte";
  const multipleReferences = new Set(insight.groups.map(group => group.reference)).size > 1;
  return (
    <section
      className={`card electrolyte-comparison${compactMc ? " mc-best-comparison" : ""}`}
      aria-label={title}
      style={{ "--electrolyte-comparison-accent": accentColor } as CSSProperties}
    >
      <div className="electrolyte-comparison-heading insight-module-heading">
        <div>
          {pulse ? <InsightSectionTitle>脉冲参数对比</InsightSectionTitle> : <InsightSectionTitle>电解液对比</InsightSectionTitle>}
          <p>{`同电位 · ${formatCompact(selectedGroup.potential, 3)} V${multipleReferences ? ` vs ${selectedGroup.reference}` : ""} · 各${pulse ? "脉冲条件" : "电解液"}最佳 Mean FE`}</p>
        </div>
        {(compactMc || insight.groups.length > 1) ? (
          <div className="electrolyte-potential-selector" role="group" aria-label={`${title}电位`}>
            {insight.groups.map((group) => (
              <button
                key={group.key ?? group.potential}
                className={(group.key ?? group.potential) === identity ? "active" : ""}
                aria-pressed={(group.key ?? group.potential) === identity}
                onClick={() => onSelectPotential(group.key ?? group.potential)}
              >
                {formatCompact(group.potential, 3)} V{multipleReferences ? ` vs ${group.reference}` : ""}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <div className="electrolyte-comparison-rows divider-list">
        {selectedGroup.rows.map((row) => (
          <ExpandableListRow className="insight-condition-disclosure" key={row.electrolyteKey} open={Boolean(expanded[`${prefix}-${identity}-${row.electrolyteKey}`])} onToggle={(open) => onToggle(`${prefix}-${identity}-${row.electrolyteKey}`, open)} summary={<span className="electrolyte-comparison-row">
            <span>{row.electrolyteLabel}</span>
            <strong>
              {formatNumber(row.meanFe, 2)}%
              {!compactMc && row.n > 1 && row.sd !== null ? <em> ± {formatNumber(row.sd, 2)}% · n={row.n}</em> : null}
            </strong></span>}>
            <ExpandedConditionRows rows={row.conditionRows} records={sourceRecords.filter((record) => row.recordIds.includes(record.id))} />
            <ExperimentRows records={records.filter((record) => row.recordIds.includes(record.id))} onOpenRecord={onOpenRecord} />
            {row.allRecordIds.length > row.recordIds.length ? <ExpandableListRow className="insight-secondary-disclosure" open={Boolean(expanded[`${prefix}-all-${identity}-${row.electrolyteKey}`])} onToggle={(open) => onToggle(`${prefix}-all-${identity}-${row.electrolyteKey}`, open)} summary={<>全部对应实验（{row.allRecordIds.length}）<ChevronRight size={16} /></>}><ExperimentRows records={records.filter((record) => row.allRecordIds.includes(record.id))} onOpenRecord={onOpenRecord} /></ExpandableListRow> : null}
          </ExpandableListRow>
        ))}
      </div>
    </section>
  );
}


function InsightsSummary({ metrics }: { metrics: Array<{ key: string; label: string; value: string; unit?: string }> }) {
  return (
    <section className="card insights-summary-card">
      <div className="section-heading insight-module-heading">
        <InsightSectionTitle>数据概览</InsightSectionTitle>
      </div>
      <div className="insights-summary-metrics">
        {metrics.map((metric) => (
          <div className="insights-summary-cell" key={metric.key}>
            <span>{metric.label}</span>
            <strong>{metric.value}</strong>
            {metric.unit ? <small>{metric.unit}</small> : null}
          </div>
        ))}
      </div>
    </section>
  );
}

export function InsightsPage({ lab, onToast, onOpenCalculator }: {
  lab: LabApi;
  onToast: (message: string) => void;
  onOpenCalculator: () => void;
}) {
  const [{ savedCatalyst, savedReaction, savedRange, savedElectrolyte }] = useState(() => ({
    savedCatalyst: readPreference("electro-insight-catalyst"),
    savedReaction: readPreference("electro-insight-reaction"),
    savedRange: readPreference("electro-insight-range"),
    savedElectrolyte: readPreference("electro-insight-electrolyte"),
  }));
  const [selectedCatalyst, setSelectedCatalyst] = useState(() => (savedCatalyst && savedCatalyst !== "all" ? savedCatalyst : ""));
  const [reactionFilter, setReactionFilter] = useState(() => savedReaction ?? "all");
  const [timeRange, setTimeRange] = useState<InsightTimeRangeKey>(() =>
    savedRange === "all" || savedRange === "last3" || savedRange === "last6" || savedRange === "last12" || savedRange === "year" || savedRange === "custom"
      ? savedRange
      : "last12",
  );
  const [customStart, setCustomStart] = useState(() => (typeof window === "undefined" ? "" : readPreference("electro-insight-start") ?? ""));
  const [customEnd, setCustomEnd] = useState(() => (typeof window === "undefined" ? "" : readPreference("electro-insight-end") ?? ""));
  const [electrolyteFilter, setElectrolyteFilter] = useState(savedElectrolyte ?? "");
  const [openSheet, setOpenSheet] = useState<"reaction" | "range" | "customRange" | "electrolyte" | "exclusions" | null>(null);
  const [expandedExperiments, setExpandedExperiments] = useState<Record<string, boolean>>({});
  const [coreMetric, setCoreMetric] = useState<CoreInsightMetric>("fe");
  const toggleExperiments = (key: string, open: boolean) => setExpandedExperiments((current) => current[key] === open ? current : { ...current, [key]: open });
  const [expandedMaterial, setExpandedMaterial] = useState<string | null>(null);
  const [comparisonSelection, setComparisonSelection] = useState<{ a: string; b: string } | null>(null);
  const [comparisonHistory, setComparisonHistory] = useState<{ scope: MaterialComparison; a: string; b: string; side: "a" | "b"; expanded: Record<string, boolean> } | null>(null);
  const [electrolyteComparisonPotential, setElectrolyteComparisonPotential] = useState<number | string | null>(null);
  const [pulseComparisonPotential, setPulseComparisonPotential] = useState<number | string | null>(null);
  const insightScrollY = useRef(0);
  const shouldRestoreInsightScroll = useRef(false);
  const navigation = useRecordDetailNavigation(lab.records);
  const exportInFlight = useRef(false);
  const resetInsightDetailState = () => {
    setCoreMetric("fe");
    setExpandedExperiments({});
    setExpandedMaterial(null);
    setComparisonSelection(null);
    setComparisonHistory(null);
    setElectrolyteComparisonPotential(null);
  };
  const viewModel = useMemo(
    () => buildInsightsViewModel({
      records: lab.records,
      templates: lab.templates,
      electrolyteTemplates: lab.electrolyteTemplates,
      filters: {
        catalystName: selectedCatalyst,
        reactionTemplateId: reactionFilter,
        timeRange,
        customStart,
        customEnd,
        electrolyte: electrolyteFilter,
      },
    }),
    [customEnd, customStart, electrolyteFilter, lab.electrolyteTemplates, lab.records, lab.templates, reactionFilter, selectedCatalyst, timeRange],
  );
  const materialComparison = viewModel.materialComparison;
  const coreMetricLabel = coreInsightMetrics[coreMetric];
  const coreChartLabel = coreMetric === "fe" ? viewModel.selectedFeLabel : coreMetricLabel;
  const coreUnit = coreMetric === "fe" ? "%" : coreMetric === "yield" ? viewModel.yieldUnit ?? "" : "mA·cm⁻²";
  const corePoints = viewModel.potentialExperiments.map(group => group.metrics[coreMetric]);
  const comparisonNames = materialComparison?.materials.map((item) => item.material) ?? [];
  const comparisonA = comparisonSelection?.a && comparisonNames.includes(comparisonSelection.a)
    ? comparisonSelection.a
    : materialComparison?.defaultA ?? "";
  const requestedB = comparisonSelection?.b && comparisonNames.includes(comparisonSelection.b)
    ? comparisonSelection.b
    : materialComparison?.defaultB ?? "";
  const comparisonB = requestedB === comparisonA
    ? materialComparison?.materials.find((item) => item.material !== comparisonA)?.material ?? ""
    : requestedB;
  // Scope identity invalidates old details synchronously on filter/record/selection changes.
  const currentHistory = comparisonHistory?.scope === materialComparison && comparisonHistory?.a === comparisonA && comparisonHistory?.b === comparisonB ? comparisonHistory : null;
  const defaultHistorySide = !materialComparison?.materials.find(item => item.material === comparisonA)?.recordCount
    && materialComparison?.materials.find(item => item.material === comparisonB)?.recordCount ? "b" : "a";
  const comparisonActiveSide = currentHistory?.side ?? defaultHistorySide;
  const comparisonExpanded = currentHistory?.expanded ?? {};
  const comparisonExpandedAny = Object.values(comparisonExpanded).some(Boolean);
  useBackLayer("internal", () => {
    if (comparisonExpandedAny && materialComparison) setComparisonHistory({ scope: materialComparison, a: comparisonA, b: comparisonB, side: comparisonActiveSide, expanded: {} });
    else if (Object.values(expandedExperiments).some(Boolean)) setExpandedExperiments({});
    else setExpandedMaterial(null);
  }, !navigation.selectedRecord && Boolean(comparisonExpandedAny || Object.values(expandedExperiments).some(Boolean) || expandedMaterial));

  useEffect(() => {
    writePreference("electro-insight-catalyst", viewModel.effectiveCatalyst);
    writePreference("electro-insight-reaction", reactionFilter);
    writePreference("electro-insight-range", timeRange);
    writePreference("electro-insight-start", customStart);
    writePreference("electro-insight-end", customEnd);
    writePreference("electro-insight-electrolyte", viewModel.selectedElectrolyte);
  }, [customEnd, customStart, reactionFilter, timeRange, viewModel.effectiveCatalyst, viewModel.selectedElectrolyte]);

  useEffect(() => {
    if (navigation.selectedRecord || !shouldRestoreInsightScroll.current) return;
    shouldRestoreInsightScroll.current = false;
    const frame = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => window.scrollTo({ top: insightScrollY.current }));
    });
    return () => window.cancelAnimationFrame(frame);
  }, [navigation.selectedRecord]);

  function openInsightRecord(recordId: string) {
    const record = lab.records.find((item) => item.id === recordId);
    if (!record) return;
    insightScrollY.current = window.scrollY;
    navigation.openRecord(record);
  }

  function backFromInsightRecord() {
    const returnsToInsights = navigation.returnDepth === 0;
    if (returnsToInsights) shouldRestoreInsightScroll.current = true;
    navigation.back();
  }

  function changeComparisonMaterial(side: "a" | "b", material: string) {
    if (!materialComparison || !comparisonNames.includes(material)) return;
    const next = side === "a" ? { a: material, b: comparisonB } : { a: comparisonA, b: material };
    if (!next.a || !next.b || next.a === next.b) return;
    setComparisonSelection(next);
    setComparisonHistory(null);
  }

  function selectComparisonHistory(side: "a" | "b") {
    if (materialComparison && side !== comparisonActiveSide) setComparisonHistory({ scope: materialComparison, a: comparisonA, b: comparisonB, side, expanded: {} });
  }
  function toggleComparisonDetails(key: string, open: boolean) {
    if (!materialComparison) return;
    setComparisonHistory(current => {
      const matching = current?.scope === materialComparison && current.a === comparisonA && current.b === comparisonB && current.side === comparisonActiveSide;
      return { scope: materialComparison, a: comparisonA, b: comparisonB, side: comparisonActiveSide,
        expanded: { ...(matching ? current.expanded : {}), [key]: open } };
    });
  }

  if (navigation.selectedRecord) {
    const selected = navigation.selectedRecord;
    return (
      <RecordDetailPage
        record={selected}
        lab={lab}
        onBack={backFromInsightRecord}
        onOpenSource={navigation.openSource}
        onEdit={() => {
          lab.prepareDerivedRecord(selected);
          onToast("已载入为新实验草稿；保存后不会修改原记录");
          onOpenCalculator();
        }}
        onRestoreRevision={async (revisionId, reason) => {
          const response = await lab.restoreRevision(selected.id, revisionId, reason);
          if (response.ok && response.record) navigation.setSelectedRecord(response.record);
          return response;
        }}
        onDelete={() => {
          lab.softDelete(selected.id);
          onToast("已移入回收站");
          navigation.setSelectedRecord(null);
        }}
        onRestore={() => {
          lab.restoreRecord(selected.id);
          onToast("已恢复记录");
          navigation.setSelectedRecord(null);
        }}
        onExport={async () => {
          if (exportInFlight.current) return;
          exportInFlight.current = true;
          try { await exportSavedRecords([selected.id], "filtered"); onToast("已导出 Excel"); }
          catch (error) { onToast(error instanceof Error ? `导出失败：${error.message}` : "导出失败，请重试"); }
          finally { exportInFlight.current = false; }
        }}
        onToast={onToast}
      />
    );
  }

  return (
    <main className="stack insights-page">
      <div className="topbar page-header app-topbar">
        <h1 className="page-title">数据洞察</h1>
      </div>
      <section className="insight-filter-panel">
        <div className="insight-filter-grid">
          <FilterChip
            label={viewModel.selectedReactionLabel}
            active={reactionFilter !== "all"}
            onClick={() => setOpenSheet("reaction")}
            onClear={() => {
              setReactionFilter("all");
              setElectrolyteFilter("");
              resetInsightDetailState();
            }}
          />
          <MaterialFilter
            compact
            materials={viewModel.materialOptions}
            value={viewModel.effectiveCatalyst}
            onChange={(value) => {
              setSelectedCatalyst(value);
              resetInsightDetailState();
            }}
            onClear={() => {
              setSelectedCatalyst("");
              resetInsightDetailState();
            }}
          />
          <FilterChip
            label={viewModel.selectedTimeLabel}
            active={timeRange !== "last12"}
            onClick={() => setOpenSheet("range")}
            onClear={() => {
              setTimeRange("last12");
              setCustomStart("");
              setCustomEnd("");
              resetInsightDetailState();
            }}
          />
            <FilterChip
              className="electrolyte-filter-chip"
              label={viewModel.selectedElectrolyteLabel}
              active={Boolean(viewModel.selectedElectrolyte)}
              onClick={() => setOpenSheet("electrolyte")}
              onClear={() => {
                setElectrolyteFilter("");
                resetInsightDetailState();
              }}
            />
        </div>
      </section>

      <ComparisonContext context={viewModel.comparisonContext} />

      {viewModel.emptyState ? (
        <section className="card">
          <p className="empty-state">
            {viewModel.emptyState.lines.map((line, index) => <span key={line}>{index ? <br /> : null}{line}</span>)}
          </p>
        </section>
      ) : null}

      {viewModel.isFilterComplete && viewModel.filteredRecords.length ? <InsightsSummary metrics={viewModel.summaryMetrics} /> : null}

      {viewModel.mode === "single-material" && viewModel.isFilterComplete && viewModel.filteredRecords.length ? (
        <section className="insight-core-stack" aria-label="核心分析">
          {!viewModel.summary.comparable ? (
            <section className="card notice-card">
              <AlertTriangle size={17} />
              <p>
                当前记录暂不直接平均：{viewModel.summary.comparabilityReasons.join("、")}。请选择统一实验条件后查看 {viewModel.selectedFeLabel} 趋势。
              </p>
              {viewModel.exclusionRows.length ? <button className="secondary-button compact" onClick={() => setOpenSheet("exclusions")}>查看排除原因</button> : null}
            </section>
          ) : viewModel.exclusionRows.length ? (
            <section className="card notice-card">
              <AlertTriangle size={17} />
              <p>有 {viewModel.exclusionRows.length} 条记录缺少可用于当前图表的有效数据，未按 0 计入。</p>
              <button className="secondary-button compact" onClick={() => setOpenSheet("exclusions")}>查看排除原因</button>
            </section>
          ) : null}
          <section className="card insight-analysis-card" style={{ "--insight-metric-accent": viewModel.selectedReactionTemplate?.accentColor } as CSSProperties}>
            <div className="section-heading insight-module-heading insight-metric-heading">
              <InsightSectionTitle>核心分析</InsightSectionTitle>
              <div className="insight-metric-switch" role="group" aria-label="核心分析指标">
                {(Object.keys(coreInsightMetrics) as CoreInsightMetric[]).map(metric => <button type="button" key={metric}
                  aria-pressed={coreMetric === metric} onClick={() => setCoreMetric(metric)}>{coreInsightMetrics[metric]}</button>)}
              </div>
            </div>
            {viewModel.mcPulseMixed ? <p className="muted-copy mc-comparison-copy">覆盖多套脉冲条件，各电位采用最佳 FE 的完整条件；此图不是固定脉冲方案的电位响应。</p> : null}
            {corePoints.some(point => point.mean !== null) ? (
              <FePotentialChart feLabel={coreChartLabel} unit={coreUnit} animate={false} ariaLabel={`${coreChartLabel}–电位图`}
                series={[{ name: coreChartLabel, color: "var(--insight-metric-accent, var(--accent))", errorWidth: 6, points: corePoints }]} />
            ) : <p className="chart-box fe-potential-chart insight-metric-empty empty-state">{viewModel.referenceIssue ?? (
              coreMetric === "yield" && viewModel.yieldUnitIssue ? "最佳 FE 条件的产率单位不一致，无法同图比较。" : `当前筛选记录中没有可用的${coreMetricLabel}数据。`
            )}</p>}
            <InsightPotentialDetails groups={viewModel.potentialExperiments.map(group => ({
              ...group, metric: { ...group.metrics[coreMetric], label: coreMetric === "fe" ? "最佳 FE" : coreMetricLabel, unit: coreUnit, feCount: group.best.count, isFe: coreMetric === "fe" },
            }))} sourceRecords={lab.records} expanded={expandedExperiments} onToggle={toggleExperiments} onOpenRecord={openInsightRecord} />
            {viewModel.unplottedRecords.length ? <ExpandableListRow className="insight-secondary-disclosure"
              open={Boolean(expandedExperiments.unplotted)} onToggle={open => toggleExperiments("unplotted", open)}
              summary={<>未绘图实验（{viewModel.unplottedRecords.length}）<ChevronRight size={16} /></>}>
              <ExperimentRows records={viewModel.unplottedRecords} onOpenRecord={openInsightRecord} showPotential />
            </ExpandableListRow> : null}
          </section>
        </section>
      ) : null}

      {viewModel.mode === "all-materials" && viewModel.isFilterComplete && viewModel.materialRanking.length ? (
        <section className="insight-core-stack" aria-label="核心分析">
          <MaterialPerformanceRanking
            items={viewModel.materialRanking}
            sourceRecords={lab.records}
            expandedMaterial={expandedMaterial}
            onToggle={(material) => setExpandedMaterial((current) => current === material ? null : material)}
            onOpenRecord={openInsightRecord}
          />
          {materialComparison ? (
            <MaterialComparisonPanel
              comparison={materialComparison}
              feLabel={viewModel.selectedFeLabel}
              selectedA={comparisonA}
              selectedB={comparisonB}
              activeSide={comparisonActiveSide}
              expanded={comparisonExpanded}
              onChange={changeComparisonMaterial}
              onSelectHistory={selectComparisonHistory}
              onToggle={toggleComparisonDetails}
              onOpenRecord={openInsightRecord}
            />
          ) : null}
        </section>
      ) : null}

      {(viewModel.mcConditionComparison?.electrolyte ?? viewModel.electrolyteComparison) ? <ElectrolyteComparisonPanel
        insight={(viewModel.mcConditionComparison?.electrolyte ?? viewModel.electrolyteComparison)!}
        compactMc={Boolean(viewModel.mcConditionComparison?.electrolyte)}
        accentColor={viewModel.selectedReactionTemplate?.accentColor ?? "var(--accent)"}
        selectedPotential={electrolyteComparisonPotential} onSelectPotential={setElectrolyteComparisonPotential}
        records={viewModel.filteredRecords.map(insightRecordRow)} sourceRecords={lab.records} onOpenRecord={openInsightRecord}
        expanded={expandedExperiments} onToggle={toggleExperiments}
      /> : null}
      {viewModel.mcConditionComparison?.pulse ? <ElectrolyteComparisonPanel
        insight={viewModel.mcConditionComparison.pulse} compactMc pulse
        accentColor={viewModel.selectedReactionTemplate?.accentColor ?? "var(--accent)"}
        selectedPotential={pulseComparisonPotential} onSelectPotential={setPulseComparisonPotential}
        records={viewModel.filteredRecords.map(insightRecordRow)} sourceRecords={lab.records} onOpenRecord={openInsightRecord}
        expanded={expandedExperiments} onToggle={toggleExperiments}
      /> : null}

      {openSheet === "reaction" ? (
        <SingleSelectSheet
          title="选择反应类型"
          options={[
            { value: "all", label: "全部反应", description: "选择具体反应后显示图表" },
            ...lab.templates.map((template) => ({ value: template.id, label: template.shortName, description: template.name })),
          ]}
          value={reactionFilter}
          onSelect={(value) => {
            setReactionFilter(value);
            if (value !== reactionFilter) {
              setElectrolyteFilter("");
            }
            resetInsightDetailState();
          }}
          onClose={() => setOpenSheet(null)}
        />
      ) : null}
      {openSheet === "exclusions" ? (
        <BottomSheet title="数据可比性说明" onClose={() => setOpenSheet(null)}>
          <p className="muted-copy">有效实验按正常状态计数。图表 n 按实际参与当前指标的独立电解记录计数，同条件平行 FE 偏差提示本身不影响入图。</p>
          <div className="exclusion-list">
            {viewModel.exclusionRows.map((item) => (
              <div className="parallel-row" key={item.id}>
                <div><strong>{item.catalystName}</strong><span>{item.detail}</span></div>
                <span>{item.reasons}</span>
              </div>
            ))}
          </div>
        </BottomSheet>
      ) : null}
      {openSheet === "range" ? (
        <SingleSelectSheet
          title="选择时间范围"
          options={insightTimeOptions}
          value={timeRange}
          onSelect={(value) => {
            if (value === "custom") {
              setTimeRange("custom");
              setOpenSheet("customRange");
              return false;
            }
            setTimeRange(value);
            setCustomStart("");
            setCustomEnd("");
            resetInsightDetailState();
          }}
          onClose={() => setOpenSheet(null)}
        />
      ) : null}
      {openSheet === "electrolyte" ? (
        <SingleSelectSheet
          title="选择电解液"
          options={[
            { value: "", label: "全部电解液" },
            ...viewModel.electrolyteOptions,
          ]}
          value={viewModel.selectedElectrolyte}
          onSelect={(value) => {
            setElectrolyteFilter(value);
            resetInsightDetailState();
          }}
          onClose={() => setOpenSheet(null)}
          rowClassName="electrolyte-option-row"
          hideSelectionIndicator
          copyClassName="select-row-copy"
        />
      ) : null}
      {openSheet === "customRange" ? (
        <CustomDateSheet
          initialStart={customStart}
          initialEnd={customEnd}
          onApply={(start, end) => {
            setCustomStart(start);
            setCustomEnd(end);
            setTimeRange(start && end ? "custom" : "last12");
            resetInsightDetailState();
            setOpenSheet(null);
          }}
          onClose={() => setOpenSheet(null)}
        />
      ) : null}
    </main>
  );
}

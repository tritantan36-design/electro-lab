"use client";
import { readPreference, writePreference } from "@/src/platform/preferences";


import {
  AlertTriangle,
  ChevronRight,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  CartesianGrid,
  ErrorBar,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { MaterialFilter } from "@/src/components/filters/MaterialFilter";
import { FilterChip } from "@/src/ui/shared/FilterChip";
import { ExpandableListRow } from "@/src/ui/shared/ExpandableListRow";
import { InsightSectionTitle } from "@/src/ui/shared/InsightSectionTitle";
import { MaterialComparisonPanel } from "@/src/ui/shared/MaterialComparisonPanel";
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
  insightRecordRow,
  type InsightRawRecordRow,
} from "@/src/viewmodels/insightsViewModel";
import { formatCompact, formatNumber } from "@/src/utils/format";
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
}: {
  insight: ElectrolyteComparisonInsight;
  accentColor: string;
  selectedPotential: number | null;
  onSelectPotential: (potential: number) => void;
  records: InsightRawRecordRow[];
  sourceRecords: ExperimentRecord[];
  onOpenRecord: (id: string) => void;
  expanded: Record<string, boolean>;
  onToggle: (key: string, open: boolean) => void;
}) {
  const selectedGroup = insight.groups.find((group) => group.potential === selectedPotential)
    ?? insight.groups.find((group) => group.potential === insight.defaultPotential)
    ?? insight.groups[0];
  if (!selectedGroup) return null;
  return (
    <section
      className="card electrolyte-comparison"
      aria-label="电解液对比"
      style={{ "--electrolyte-comparison-accent": accentColor } as CSSProperties}
    >
      <div className="electrolyte-comparison-heading insight-module-heading">
        <div>
          <InsightSectionTitle>电解液对比</InsightSectionTitle>
          <p>同电位 · {formatCompact(selectedGroup.potential, 3)} V · 各电解液最佳 Mean FE</p>
        </div>
        {insight.groups.length > 1 ? (
          <div className="electrolyte-potential-selector" role="group" aria-label="电解液对比电位">
            {insight.groups.map((group) => (
              <button
                key={group.potential}
                className={group.potential === selectedGroup.potential ? "active" : ""}
                aria-pressed={group.potential === selectedGroup.potential}
                onClick={() => onSelectPotential(group.potential)}
              >
                {formatCompact(group.potential, 3)} V
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <div className="electrolyte-comparison-rows divider-list">
        {selectedGroup.rows.map((row) => (
          <ExpandableListRow className="insight-condition-disclosure" key={row.electrolyteKey} open={Boolean(expanded[`electrolyte-${selectedGroup.potential}-${row.electrolyteKey}`])} onToggle={(open) => onToggle(`electrolyte-${selectedGroup.potential}-${row.electrolyteKey}`, open)} summary={<span className="electrolyte-comparison-row">
            <span>{row.electrolyteLabel}</span>
            <strong>
              {formatNumber(row.meanFe, 2)}%
              {row.n > 1 && row.sd !== null ? <em> ± {formatNumber(row.sd, 2)}% · n={row.n}</em> : null}
            </strong></span>}>
            <ExpandedConditionRows rows={row.conditionRows} records={sourceRecords.filter((record) => row.recordIds.includes(record.id))} />
            <ExperimentRows records={records.filter((record) => row.recordIds.includes(record.id))} onOpenRecord={onOpenRecord} />
            {row.allRecordIds.length > row.recordIds.length ? <ExpandableListRow className="insight-secondary-disclosure" open={Boolean(expanded[`electrolyte-all-${selectedGroup.potential}-${row.electrolyteKey}`])} onToggle={(open) => onToggle(`electrolyte-all-${selectedGroup.potential}-${row.electrolyteKey}`, open)} summary={<>全部对应实验（{row.allRecordIds.length}）<ChevronRight size={16} /></>}><ExperimentRows records={records.filter((record) => row.allRecordIds.includes(record.id))} onOpenRecord={onOpenRecord} /></ExpandableListRow> : null}
          </ExpandableListRow>
        ))}
      </div>
    </section>
  );
}

export function ExperimentRows({ records, onOpenRecord }: { records: InsightRawRecordRow[]; onOpenRecord: (id: string) => void }) {
  return <div className="insight-linked-experiments"><h4>对应实验（{records.length}）</h4>
    <div className="divider-list">{records.map((record) => <button type="button" className="insight-raw-record-row" key={record.id} data-record-id={record.id} onClick={() => onOpenRecord(record.id)}>
      <span>{record.dateLabel}</span><strong>{record.valueLabel}</strong><ChevronRight size={17} />
    </button>)}</div></div>;
}
export function ExpandedConditionRows({ rows, records }: {
  rows: MaterialBestPerformance["conditionRows"];
  records: ExperimentRecord[];
}) {
  // Read saved fields only. A complete-condition group can contain different measured
  // charges/times: show each distinct value, never infer or average them for display.
  const savedValues = (field: "chargeC" | "durationSeconds", unit: string) => {
    const values = records.map((record) => {
      const value = record[field];
      return typeof value === "number" && Number.isFinite(value) && value > 0 ? `${formatCompact(value, 3)} ${unit}` : "—";
    });
    return [...new Set(values)].join(" / ") || "—";
  };
  const displayed = [
    { label: "电位", value: rows.find((row) => row.label === "电位")?.value ?? "—" },
    { label: "电解液", value: rows.find((row) => row.label === "电解液 / 反应物条件" || row.label === "电解液")?.value ?? "—" },
    { label: "库伦量", value: savedValues("chargeC", "C") },
    { label: "测试时间", value: savedValues("durationSeconds", "s") },
  ];
  return <div className="insight-expanded-conditions">{displayed.map((row) =>
    <div className="material-best-condition-row" key={row.label}><span>{row.label}</span><strong>{row.value}</strong></div>)}</div>;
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
  const toggleExperiments = (key: string, open: boolean) => setExpandedExperiments((current) => current[key] === open ? current : { ...current, [key]: open });
  const [expandedMaterial, setExpandedMaterial] = useState<string | null>(null);
  const [comparisonSelection, setComparisonSelection] = useState<{ a: string; b: string } | null>(null);
  const [comparisonExpanded, setComparisonExpanded] = useState({ a: false, b: false });
  const [electrolyteComparisonPotential, setElectrolyteComparisonPotential] = useState<number | null>(null);
  const insightScrollY = useRef(0);
  const shouldRestoreInsightScroll = useRef(false);
  const navigation = useRecordDetailNavigation(lab.records);
  const exportInFlight = useRef(false);
  const comparisonExpandedAny = comparisonExpanded.a || comparisonExpanded.b;
  useBackLayer("internal", () => {
    if (comparisonExpandedAny) setComparisonExpanded({ a: false, b: false });
    else if (Object.values(expandedExperiments).some(Boolean)) setExpandedExperiments({});
    else setExpandedMaterial(null);
  }, !navigation.selectedRecord && Boolean(comparisonExpandedAny || Object.values(expandedExperiments).some(Boolean) || expandedMaterial));
  const resetInsightDetailState = () => {
    setExpandedExperiments({});
    setExpandedMaterial(null);
    setComparisonSelection(null);
    setComparisonExpanded({ a: false, b: false });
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
  }

  function toggleComparisonHistory(side: "a" | "b") {
    setComparisonExpanded((current) => ({ ...current, [side]: !current[side] }));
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
          <section className="card insight-analysis-card">
            <div className="section-heading insight-module-heading"><InsightSectionTitle>核心分析</InsightSectionTitle></div>
            {viewModel.chartSeries.feByPotential.length ? (
              <div className="chart-box">
                <ResponsiveContainer>
                  <ScatterChart margin={{ left: 0, right: 8, top: 8, bottom: 8 }}>
                    <CartesianGrid stroke="var(--line)" />
                    <XAxis dataKey="potential" name="电位" unit=" V" tickLine={false} />
                    <YAxis dataKey="mean" name={viewModel.selectedFeLabel} unit="%" tickLine={false} />
                    <Tooltip cursor={{ strokeDasharray: "3 3" }} />
                    <Scatter data={viewModel.potentialExperiments.map((point) => point.best)} fill="var(--accent)">
                      <ErrorBar dataKey="sd" width={6} stroke="var(--accent)" direction="y" />
                    </Scatter>
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            ) : <p className="empty-state">当前筛选记录中没有可用的{viewModel.selectedFeLabel}数据。</p>}
            <div className="divider-list">{viewModel.potentialExperiments.map(({ potential, best, allRecords }) => {
              const key = `potential-${potential}`;
              return <ExpandableListRow className="insight-condition-disclosure insight-potential-disclosure" key={key} open={Boolean(expandedExperiments[key])} onToggle={(open) => toggleExperiments(key, open)} summary={<><strong>{formatCompact(potential, 3)} V</strong><span className="insight-potential-fe"><span>最佳 FE {formatNumber(best.mean, 2)}%</span><ChevronRight size={16} /></span></>}>
                <ExpandedConditionRows rows={best.conditionRows ?? []} records={lab.records.filter((record) => best.recordIds.includes(record.id))} />
                <ExperimentRows records={best.rawRecords} onOpenRecord={openInsightRecord} />
                {allRecords.length > best.rawRecords.length ? <ExpandableListRow className="insight-secondary-disclosure" open={Boolean(expandedExperiments[`${key}-all`])} onToggle={(open) => toggleExperiments(`${key}-all`, open)} summary={<>该电位全部实验（{allRecords.length}）<ChevronRight size={16} /></>}>
                  <ExperimentRows records={allRecords} onOpenRecord={openInsightRecord} />
                </ExpandableListRow> : null}
              </ExpandableListRow>;
            })}</div>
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
              expanded={comparisonExpanded}
              onChange={changeComparisonMaterial}
              onToggle={toggleComparisonHistory}
              onOpenRecord={openInsightRecord}
            />
          ) : null}
        </section>
      ) : null}

      {viewModel.electrolyteComparison ? (
        <ElectrolyteComparisonPanel
          insight={viewModel.electrolyteComparison}
          accentColor={viewModel.selectedReactionTemplate?.accentColor ?? "var(--accent)"}
          selectedPotential={electrolyteComparisonPotential}
          onSelectPotential={setElectrolyteComparisonPotential}
          records={viewModel.filteredRecords.map(insightRecordRow)}
          sourceRecords={lab.records}
          onOpenRecord={openInsightRecord}
          expanded={expandedExperiments}
          onToggle={toggleExperiments}
        />
      ) : null}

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
          <p className="muted-copy">实验数量仍基于当前筛选记录；FE 和产率统计只使用对应指标有效且单位、实验条件可比的记录。</p>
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

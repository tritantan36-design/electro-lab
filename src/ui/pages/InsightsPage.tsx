"use client";

import {
  AlertTriangle,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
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
import { BottomSheet } from "@/src/components/shared/BottomSheet";
import { type InsightTimeRangeKey } from "@/src/features/insights/material";
import type { ElectrolyteComparisonInsight } from "@/src/features/insights/electrolyteComparison";
import { useElectroLab } from "@/src/hooks/useElectroLab";
import { useRecordDetailNavigation } from "@/src/hooks/useRecordDetailNavigation";
import { RecordDetailPage } from "@/src/ui/pages/RecordDetailPage";
import { downloadText, recordsToCsv } from "@/src/utils/export";
import { sanitizeFilenamePart } from "@/src/features/experiments/experimentIdentity";
import {
  buildInsightsViewModel,
  type InsightCalendarRecordRow,
  type InsightHeadline,
  type InsightRawRecordRow,
} from "@/src/viewmodels/insightsViewModel";
import { formatCompact, formatNumber } from "@/src/utils/format";
import type { MaterialBestPerformance } from "@/src/viewmodels/insightsViewModel";

type LabApi = ReturnType<typeof useElectroLab>;

function FilterChip({
  label,
  active,
  onClick,
  onClear,
  className = "",
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  onClear?: () => void;
  className?: string;
}) {
  return (
    <button className={`filter-chip ${className} ${active ? "active" : ""}`} onClick={onClick}>
      <span>{label}</span>
      {active && onClear ? (
        <X
          size={15}
          onClick={(event) => {
            event.stopPropagation();
            onClear();
          }}
        />
      ) : (
        <ChevronDown size={16} />
      )}
    </button>
  );
}

function SingleSelectSheet<T extends string>({
  title,
  options,
  value,
  onSelect,
  onClose,
  rowClassName = "",
  hideSelectionIndicator = false,
}: {
  title: string;
  options: Array<{ value: T; label: string; description?: string }>;
  value: T;
  onSelect: (value: T) => void | false;
  onClose: () => void;
  rowClassName?: string;
  hideSelectionIndicator?: boolean;
}) {
  return (
    <BottomSheet title={title} onClose={onClose}>
      <div className="select-list">
        {options.map((option) => {
          const selected = option.value === value;
          const renderCheck = !hideSelectionIndicator;
          return (
            <button
              key={option.value}
              className={`select-row ${rowClassName} ${selected ? "active" : ""}`}
              onClick={() => {
                const shouldClose = onSelect(option.value);
                if (shouldClose !== false) onClose();
              }}
            >
              {renderCheck ? <span className="select-check">{selected ? <Check size={17} /> : null}</span> : null}
              <span className="select-row-copy">
                <strong>{option.label}</strong>
                {option.description ? <em>{option.description}</em> : null}
              </span>
            </button>
          );
        })}
      </div>
    </BottomSheet>
  );
}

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

function CalendarPanel({ recordGroups }: { recordGroups: Record<string, InsightCalendarRecordRow[]> }) {
  const now = new Date();
  const [cursor, setCursor] = useState(new Date(now.getFullYear(), now.getMonth(), 1));
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const monthText = `${year} 年 ${month + 1} 月`;
  const firstWeekday = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  const cells = Array.from({ length: firstWeekday + days }, (_, index) =>
    index < firstWeekday ? null : new Date(year, month, index - firstWeekday + 1),
  );
  const selectedRecords = selectedDay ? recordGroups[selectedDay] ?? [] : [];

  return (
    <section className="card">
      <div className="section-heading">
        <h2>
          <CalendarDays size={18} />
          实验日历
        </h2>
        <div className="calendar-nav">
          <button onClick={() => setCursor(new Date(year, month - 1, 1))} aria-label="上个月">
            <ChevronLeft size={18} />
          </button>
          <strong>{monthText}</strong>
          <button onClick={() => setCursor(new Date(year, month + 1, 1))} aria-label="下个月">
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
      <div className="calendar-grid">
        {["日", "一", "二", "三", "四", "五", "六"].map((day) => (
          <span className="calendar-week" key={day}>
            {day}
          </span>
        ))}
        {cells.map((day, index) => {
          const key = day ? day.toISOString().slice(0, 10) : `blank-${index}`;
          const count = day ? recordGroups[key]?.length ?? 0 : 0;
          const hasWarn = day ? recordGroups[key]?.some((record) => record.needsReview) : false;
          return (
            <button
              key={key}
              disabled={!day}
              className={`calendar-day ${selectedDay === key ? "active" : ""}`}
              onClick={() => day && setSelectedDay(key)}
            >
              {day ? day.getDate() : ""}
              {count ? <i className={hasWarn ? "warn" : ""}>{count}</i> : null}
            </button>
          );
        })}
      </div>
      <div className="calendar-summary">
        {selectedDay ? `${selectedDay} · ${selectedRecords.length} 条实验` : "点击有标记日期查看当天实验"}
      </div>
      {selectedRecords.slice(0, 3).map((record) => (
        <div className="mini-record" key={record.id}>
          <strong>{record.catalystName}</strong>
          <span>{record.reactionLabel}</span>
          <b>{record.feLabel}</b>
        </div>
      ))}
    </section>
  );
}

function MaterialPerformanceRanking({
  items,
  expandedMaterial,
  onToggle,
}: {
  items: MaterialBestPerformance[];
  expandedMaterial: string | null;
  onToggle: (material: string) => void;
}) {
  return (
    <section className="card material-ranking-card">
      <div className="section-heading">
        <h2>材料最佳性能</h2>
      </div>
      <div className="material-ranking-list">
        {items.map((item) => {
          const expanded = expandedMaterial === item.material;
          return (
            <div className={`material-ranking-item ${expanded ? "active" : ""}`} key={item.material}>
              <button className="material-ranking-summary" onClick={() => onToggle(item.material)} aria-expanded={expanded}>
                <span className="material-rank">{item.rank}</span>
                <span className="material-ranking-main">
                  <strong>{item.material}</strong>
                  <span>
                    最佳电位 {formatCompact(item.bestPotential, 3)} V · n={item.replicateCount}
                    {item.sdFE === null ? "" : ` · SD ${formatNumber(item.sdFE, 2)}%`}
                  </span>
                  <i style={{ width: `${Math.max(0, Math.min(100, item.meanFE))}%` }} />
                </span>
                <b>{formatNumber(item.meanFE, 2)}%</b>
              </button>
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
        {context.electrolyteConditionCount === null ? "" : ` · ${context.electrolyteConditionCount} 种电解液条件`}
        {` · ${context.validRecordCount} 条有效记录`}
      </em>
    </section>
  );
}

function InsightHeadlineLine({ headline }: { headline: InsightHeadline }) {
  const uncertainty = headline.sdFE === null ? "" : ` ± ${formatNumber(headline.sdFE, 2)}%`;
  if (headline.type === "best-material") {
    return (
      <p className="insight-headline">
        <span>最佳材料</span>
        <strong>{headline.material}</strong>
        <em>FE {formatNumber(headline.meanFE, 2)}%{uncertainty} · {formatCompact(headline.bestPotential, 3)} V · n={headline.n}</em>
      </p>
    );
  }
  return (
    <p className="insight-headline">
      <span>最佳电位</span>
      <strong>{formatCompact(headline.potential, 3)} V</strong>
      <em>FE {formatNumber(headline.meanFE, 2)}%{uncertainty} · n={headline.n}</em>
    </p>
  );
}

function ElectrolyteComparisonPanel({
  insight,
  accentColor,
  selectedPotential,
  onSelectPotential,
}: {
  insight: ElectrolyteComparisonInsight;
  accentColor: string;
  selectedPotential: number | null;
  onSelectPotential: (potential: number) => void;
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
      <div className="electrolyte-comparison-heading">
        <div>
          <h2>电解液对比</h2>
          <p>同电位 · {formatCompact(selectedGroup.potential, 3)} V</p>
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
      <div className="electrolyte-comparison-rows">
        {selectedGroup.rows.map((row) => (
          <div className="electrolyte-comparison-row" key={row.electrolyteKey}>
            <span>{row.electrolyteLabel}</span>
            <strong>
              {formatNumber(row.meanFe, 2)}%
              {row.n > 1 && row.sd !== null ? <em> ± {formatNumber(row.sd, 2)}% · n={row.n}</em> : null}
            </strong>
          </div>
        ))}
      </div>
    </section>
  );
}

function RawRecordsPanel({
  records,
  expanded,
  contextLabel,
  onToggle,
  onOpenRecord,
}: {
  records: InsightRawRecordRow[];
  expanded: boolean;
  contextLabel?: string;
  onToggle: () => void;
  onOpenRecord: (recordId: string) => void;
}) {
  return (
    <section className="card insight-raw-records">
      <button className="insight-raw-toggle" onClick={onToggle} aria-expanded={expanded} disabled={!records.length}>
        <span>
          <strong>原始实验{records.length ? `（${records.length}）` : ""}</strong>
          <em>{contextLabel ?? (records.length ? "最佳电位对应实验" : "当前范围暂无可追溯实验")}</em>
        </span>
        <ChevronRight className={expanded ? "expanded" : ""} size={19} />
      </button>
      {expanded ? (
        <div className="insight-raw-list">
          {records.map((record) => (
            <button className="insight-raw-record-row" key={record.id} onClick={() => onOpenRecord(record.id)} data-record-id={record.id}>
              <span>{record.dateLabel}</span>
              <span>{record.potentialLabel}</span>
              <strong>{record.valueLabel}</strong>
              <ChevronRight size={17} />
            </button>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function InsightsSummary({ metrics }: { metrics: Array<{ key: string; label: string; value: string }> }) {
  return (
    <section className="card insights-summary-card">
      <div className="section-heading">
        <h2>数据概览</h2>
      </div>
      <div className="insights-summary-metrics">
        {metrics.map((metric) => (
          <div className="insights-summary-cell" key={metric.key}>
            <span>{metric.label}</span>
            <strong>{metric.value}</strong>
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
  const savedCatalyst = typeof window === "undefined" ? null : window.localStorage.getItem("electro-insight-catalyst");
  const savedReaction = typeof window === "undefined" ? null : window.localStorage.getItem("electro-insight-reaction");
  const savedRange = typeof window === "undefined" ? null : window.localStorage.getItem("electro-insight-range");
  const savedElectrolyte = typeof window === "undefined" ? null : window.localStorage.getItem("electro-insight-electrolyte");
  const [selectedCatalyst, setSelectedCatalyst] = useState(() => (savedCatalyst && savedCatalyst !== "all" ? savedCatalyst : ""));
  const [reactionFilter, setReactionFilter] = useState(() => savedReaction ?? "all");
  const [timeRange, setTimeRange] = useState<InsightTimeRangeKey>(() =>
    savedRange === "all" || savedRange === "last3" || savedRange === "last6" || savedRange === "last12" || savedRange === "year" || savedRange === "custom"
      ? savedRange
      : "last12",
  );
  const [customStart, setCustomStart] = useState(() => (typeof window === "undefined" ? "" : window.localStorage.getItem("electro-insight-start") ?? ""));
  const [customEnd, setCustomEnd] = useState(() => (typeof window === "undefined" ? "" : window.localStorage.getItem("electro-insight-end") ?? ""));
  const [electrolyteFilter, setElectrolyteFilter] = useState(savedElectrolyte ?? "");
  const [openSheet, setOpenSheet] = useState<"reaction" | "range" | "customRange" | "electrolyte" | "exclusions" | null>(null);
  const [expandedRawGroup, setExpandedRawGroup] = useState<string | null>(null);
  const [expandedMaterial, setExpandedMaterial] = useState<string | null>(null);
  const [electrolyteComparisonPotential, setElectrolyteComparisonPotential] = useState<number | null>(null);
  const insightScrollY = useRef(0);
  const shouldRestoreInsightScroll = useRef(false);
  const navigation = useRecordDetailNavigation(lab.records);
  const resetInsightDetailState = () => {
    setExpandedRawGroup(null);
    setExpandedMaterial(null);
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
  const selectedRanking = expandedMaterial
    ? viewModel.materialRanking.find((item) => item.material === expandedMaterial) ?? null
    : null;

  useEffect(() => {
    window.localStorage.setItem("electro-insight-catalyst", viewModel.effectiveCatalyst);
    window.localStorage.setItem("electro-insight-reaction", reactionFilter);
    window.localStorage.setItem("electro-insight-range", timeRange);
    window.localStorage.setItem("electro-insight-start", customStart);
    window.localStorage.setItem("electro-insight-end", customEnd);
    window.localStorage.setItem("electro-insight-electrolyte", viewModel.isOximeReaction ? viewModel.selectedElectrolyte : "");
  }, [customEnd, customStart, reactionFilter, timeRange, viewModel.effectiveCatalyst, viewModel.isOximeReaction, viewModel.selectedElectrolyte]);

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
        onExport={() => downloadText(`${sanitizeFilenamePart(selected.catalystName) || "record"}.csv`, recordsToCsv([selected]), "text/csv;charset=utf-8")}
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
          {viewModel.isOximeReaction ? (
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
          ) : null}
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
            <div className="section-heading"><h2>核心分析</h2></div>
            {viewModel.insightHeadline ? <InsightHeadlineLine headline={viewModel.insightHeadline} /> : null}
            <p className="muted-copy">{viewModel.selectedCatalystLabel} · {viewModel.selectedFeLabel} vs 电位</p>
            {viewModel.chartSeries.feByPotential.length ? (
              <div className="chart-box">
                <ResponsiveContainer>
                  <ScatterChart margin={{ left: 0, right: 8, top: 8, bottom: 8 }}>
                    <CartesianGrid stroke="var(--line)" />
                    <XAxis dataKey="potential" name="电位" unit=" V" tickLine={false} />
                    <YAxis dataKey="mean" name={viewModel.selectedFeLabel} unit="%" tickLine={false} />
                    <Tooltip cursor={{ strokeDasharray: "3 3" }} />
                    <Scatter data={viewModel.chartSeries.feByPotential} fill="var(--accent)">
                      <ErrorBar dataKey="sd" width={6} stroke="var(--accent)" direction="y" />
                    </Scatter>
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            ) : <p className="empty-state">当前筛选记录中没有可用的{viewModel.selectedFeLabel}数据。</p>}
          </section>
          <CalendarPanel recordGroups={viewModel.calendarRecordGroups} />
        </section>
      ) : null}

      {viewModel.mode === "all-materials" && viewModel.isFilterComplete && viewModel.materialRanking.length ? (
        <section className="insight-core-stack" aria-label="核心分析">
          <div className="insight-core-intro">
            <h2>核心分析</h2>
            {viewModel.insightHeadline ? <InsightHeadlineLine headline={viewModel.insightHeadline} /> : null}
          </div>
          <MaterialPerformanceRanking
            items={viewModel.materialRanking}
            expandedMaterial={expandedMaterial}
            onToggle={(material) => setExpandedMaterial((current) => current === material ? null : material)}
          />
        </section>
      ) : null}

      {viewModel.electrolyteComparison ? (
        <ElectrolyteComparisonPanel
          insight={viewModel.electrolyteComparison}
          accentColor={viewModel.selectedReactionTemplate?.accentColor ?? "var(--accent)"}
          selectedPotential={electrolyteComparisonPotential}
          onSelectPotential={setElectrolyteComparisonPotential}
        />
      ) : null}

      {viewModel.mode === "single-material" && viewModel.isFilterComplete && viewModel.filteredRecords.length ? (
        <RawRecordsPanel
          records={viewModel.primaryRawRecords}
          expanded={expandedRawGroup === "best-potential"}
          onToggle={() => setExpandedRawGroup((current) => current === "best-potential" ? null : "best-potential")}
          onOpenRecord={openInsightRecord}
        />
      ) : null}

      {viewModel.mode === "all-materials" && viewModel.isFilterComplete && viewModel.materialRanking.length ? (
        <RawRecordsPanel
          records={selectedRanking?.rawRecords ?? []}
          expanded={Boolean(selectedRanking)}
          contextLabel={selectedRanking
            ? `${selectedRanking.material} · ${formatCompact(selectedRanking.bestPotential, 3)} V`
            : "选择上方材料查看最佳电位支撑实验"}
          onToggle={() => selectedRanking && setExpandedMaterial(null)}
          onOpenRecord={openInsightRecord}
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
            if (lab.templates.find((template) => template.id === value)?.product !== "oxime") {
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
      {openSheet === "electrolyte" && viewModel.isOximeReaction ? (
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

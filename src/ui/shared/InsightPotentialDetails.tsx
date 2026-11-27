"use client";

import { ChevronRight } from "lucide-react";
import type { ExperimentRecord } from "@/src/types/domain";
import type { InsightRawRecordRow, InsightPotentialSeriesPoint, MaterialBestPerformance } from "@/src/viewmodels/insightsViewModel";
import { formatCompact, formatNumber } from "@/src/utils/format";
import { ExpandableListRow } from "./ExpandableListRow";

export interface PotentialDetailsGroup {
  potential: number;
  best: Pick<InsightPotentialSeriesPoint, "recordIds" | "conditionRows" | "rawRecords" | "mean">;
  allRecords: InsightRawRecordRow[];
  metric?: { mean: number | null; count: number; rawRecords: InsightRawRecordRow[]; label: string; unit: string; feCount: number; isFe: boolean };
}

/** Presentation shared by single-material analysis and comparison history. No statistics here. */
export function InsightPotentialDetails({ groups, sourceRecords, expanded, onToggle, onOpenRecord }: {
  groups: PotentialDetailsGroup[];
  sourceRecords: ExperimentRecord[];
  expanded: Record<string, boolean>;
  onToggle: (key: string, open: boolean) => void;
  onOpenRecord: (id: string) => void;
}) {
  return <div className="divider-list">{groups.map(({ potential, best, allRecords, metric }) => {
    const key = `potential-${potential}`;
    const shown = metric?.rawRecords ?? best.rawRecords;
    const metricValue = !metric || metric.mean === null ? "—" : `${formatNumber(metric.mean, 2)}${metric.unit && metric.unit !== "%" ? " " : ""}${metric.unit}`;
    return <ExpandableListRow className="insight-condition-disclosure insight-potential-disclosure" key={key} open={Boolean(expanded[key])} onToggle={(open) => onToggle(key, open)} summary={<><strong>{formatCompact(potential, 3)} V</strong><span className="insight-potential-fe"><span>{metric ? `${metric.label} ${metricValue}` : `最佳 FE ${formatNumber(best.mean, 2)}%`}</span><ChevronRight size={16} /></span></>}>
      <ExpandedConditionRows rows={best.conditionRows ?? []} records={sourceRecords.filter((record) => best.recordIds.includes(record.id))} />
      {metric ? <p className="muted-copy">最佳 FE 条件 n={metric.feCount}{metric.isFe ? "" : ` · ${metric.label} n=${metric.count}`}</p> : null}
      {shown.length ? <ExperimentRows records={shown} onOpenRecord={onOpenRecord} /> : null}
      {allRecords.length > shown.length ? <ExpandableListRow className="insight-secondary-disclosure" open={Boolean(expanded[`${key}-all`])} onToggle={(open) => onToggle(`${key}-all`, open)} summary={<>该电位全部实验（{allRecords.length}）<ChevronRight size={16} /></>}>
        <ExperimentRows records={allRecords} onOpenRecord={onOpenRecord} />
      </ExpandableListRow> : null}
    </ExpandableListRow>;
  })}</div>;
}

export function ExperimentRows({ records, onOpenRecord, heading, showPotential = false }: {
  records: InsightRawRecordRow[]; onOpenRecord: (id: string) => void; heading?: string; showPotential?: boolean;
}) {
  return <div className="insight-linked-experiments"><h4>{heading ?? `对应实验（${records.length}）`}</h4>
    <div className="divider-list">{records.map((record) => <button type="button" className="insight-raw-record-row" key={record.id} data-record-id={record.id} onClick={() => onOpenRecord(record.id)}>
      <span>{record.dateLabel}{showPotential ? <small className="insight-history-potential">电位 {record.potentialLabel}</small> : null}</span><strong>{record.valueLabel}</strong><ChevronRight size={17} />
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

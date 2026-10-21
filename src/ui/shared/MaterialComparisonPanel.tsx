"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import {
  materialComparisonProductLabel,
  materialComparisonReferenceIssue,
  type MaterialComparison,
  type MaterialComparisonMaterial,
} from "@/src/features/insights/materialComparison";
import { InsightSectionTitle } from "@/src/ui/shared/InsightSectionTitle";
import { SingleSelectSheet } from "@/src/ui/shared/InteractionPrimitives";
import { ExperimentRows, InsightPotentialDetails } from "./InsightPotentialDetails";
import { FePotentialChart } from "./FePotentialChart";

type ComparisonSide = "a" | "b";

const seriesColor: Record<ComparisonSide, string> = {
  a: "var(--series-a)",
  b: "var(--series-b)",
};

function emptyReasonText(side: ComparisonSide, material: MaterialComparisonMaterial): string {
  const label = side === "a" ? "材料 A" : "材料 B";
  if (material.emptyReason === "no-records") {
    return `${label}（${material.material}）在当前筛选下没有实验记录，请重新选择。`;
  }
  if (material.emptyReason === "no-valid-data") {
    return `${label}（${material.material}）的记录缺少有效 FE 或电位，未按 0 绘制曲线。`;
  }
  return "";
}

function productMismatchText(a: MaterialComparisonMaterial, b: MaterialComparisonMaterial): string {
  const products = Array.from(new Set([...a.products, ...b.products]));
  return `所选材料的反应产物不一致（${products.map(materialComparisonProductLabel).join(" / ")}），不能在同一 FE 轴直接比较。请调整反应类型或改选相同产物的材料。`;
}

export function MaterialComparisonPanel({
  comparison,
  feLabel,
  selectedA,
  selectedB,
  activeSide,
  expanded,
  onChange,
  onToggle,
  onSelectHistory,
  onOpenRecord,
}: {
  comparison: MaterialComparison;
  feLabel: string;
  selectedA: string;
  selectedB: string;
  activeSide: ComparisonSide;
  expanded: Record<string, boolean>;
  onChange: (side: ComparisonSide, material: string) => void;
  onToggle: (key: string, open: boolean) => void;
  onSelectHistory: (side: ComparisonSide) => void;
  onOpenRecord: (recordId: string) => void;
}) {
  const [openSheet, setOpenSheet] = useState<ComparisonSide | null>(null);
  const tabsId = useId();
  const materialA = comparison.materials.find((item) => item.material === selectedA) ?? null;
  const materialB = comparison.materials.find((item) => item.material === selectedB) ?? null;

  if (comparison.materials.length < 2 || !materialA || !materialB) {
    return (
      <section className="card material-comparison-card" aria-label="性能对比">
        <div className="insight-module-heading"><InsightSectionTitle>性能对比</InsightSectionTitle></div>
        <p className="empty-state">
          至少需要两种不同的有效材料才能进行性能对比。
          {comparison.materials.length === 1 ? ` 当前只有「${comparison.materials[0].material}」，请调整筛选范围。` : ""}
        </p>
      </section>
    );
  }

  const pointsA = materialA.points;
  const pointsB = materialB.points;
  const historyMaterial = activeSide === "a" ? materialA : materialB;
  const products = new Set([...materialA.products, ...materialB.products]);
  const productMismatch = products.size > 1;
  const referenceIssue = materialComparisonReferenceIssue(materialA, materialB);
  const hasPoints = pointsA.length > 0 || pointsB.length > 0;
  const messages = [materialA, materialB]
    .map((material, index) => emptyReasonText(index === 0 ? "a" : "b", material))
    .filter(Boolean);

  const optionsFor = (side: ComparisonSide) => {
    const other = side === "a" ? selectedB : selectedA;
    return comparison.materials
      .filter((item) => item.material === (side === "a" ? selectedA : selectedB) || item.material !== other)
      .map((item) => ({
        value: item.material,
        label: item.material,
        description: item.recordCount
          ? `当前筛选 ${item.recordCount} 条记录`
          : "当前筛选下无记录",
      }));
  };

  return (
    <section className="card material-comparison-card" aria-label="性能对比">
      <div className="insight-module-heading"><InsightSectionTitle>性能对比</InsightSectionTitle></div>

      <div className="material-comparison-selectors">
        {(["a", "b"] as const).map((side) => {
          const material = side === "a" ? materialA : materialB;
          return (
            <button
              key={side}
              type="button"
              className={`material-comparison-select series-${side}`}
              aria-haspopup="dialog"
              aria-expanded={openSheet === side}
              aria-label={`材料 ${side.toUpperCase()}：${material.material}`}
              onClick={() => setOpenSheet(side)}
            >
              <span className="material-comparison-select-copy">
                <small><i className="material-comparison-dot" aria-hidden="true" />材料 {side.toUpperCase()}</small>
                <strong title={material.material}>{material.material}</strong>
              </span>
              <ChevronDown size={16} aria-hidden="true" />
            </button>
          );
        })}
      </div>

      {productMismatch ? (
        <p className="material-comparison-notice" role="status">{productMismatchText(materialA, materialB)}</p>
      ) : null}

      {messages.map((message) => <p className="material-comparison-notice" role="status" key={message}>{message}</p>)}
      {referenceIssue ? <p className="material-comparison-notice" role="status">{referenceIssue}</p> : null}

      {!productMismatch && !referenceIssue && hasPoints ? (
        <>
          <FePotentialChart className="material-comparison-chart" feLabel={feLabel}
            ariaLabel={`材料 A ${materialA.material} 与材料 B ${materialB.material} 的 ${feLabel}–电位对比图`}
            series={[{ name: `材料 A · ${materialA.material}`, color: seriesColor.a, points: pointsA },
              { name: `材料 B · ${materialB.material}`, color: seriesColor.b, points: pointsB }]} />

          <div className="material-comparison-legend" aria-label="图例">
            <span className="material-comparison-legend-item series-a" aria-label={`材料 A：${materialA.material}`}>
              <i className="material-comparison-dot" aria-hidden="true" />
              <span title={materialA.material}>材料 A · {materialA.material}</span>
            </span>
            <span className="material-comparison-legend-item series-b" aria-label={`材料 B：${materialB.material}`}>
              <i className="material-comparison-dot" aria-hidden="true" />
              <span title={materialB.material}>材料 B · {materialB.material}</span>
            </span>
          </div>
        </>
      ) : null}

      <div className="material-comparison-history-tabs" role="tablist" aria-label="查看材料历史">
        {(["a", "b"] as const).map((side) => {
          const material = side === "a" ? materialA : materialB;
          return <button key={side} type="button" role="tab" id={`${tabsId}-${side}`}
            className="material-comparison-history-tab"
            aria-selected={activeSide === side} aria-controls={`${tabsId}-panel`}
            tabIndex={activeSide === side ? 0 : -1} aria-label={material.material} title={material.material}
            onClick={() => onSelectHistory(side)}
            onKeyDown={(event) => {
              if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
              event.preventDefault();
              const next: ComparisonSide = event.key === "Home" ? "a" : event.key === "End" ? "b" : side === "a" ? "b" : "a";
              onSelectHistory(next);
              event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next === "a" ? 0 : 1]?.focus();
            }}>
            <span>{material.material}</span>
          </button>;
        })}
      </div>
      <section key={`${activeSide}-${historyMaterial.material}`} id={`${tabsId}-panel`} role="tabpanel" aria-labelledby={`${tabsId}-${activeSide}`} tabIndex={0}
        className="material-comparison-history" data-material={historyMaterial.material}>
        {historyMaterial.potentialExperiments.length ? <>
          <InsightPotentialDetails groups={historyMaterial.potentialExperiments}
            sourceRecords={historyMaterial.sourceRecords} expanded={expanded} onToggle={onToggle} onOpenRecord={onOpenRecord} />
          {historyMaterial.unplottedHistory.length ? <div className="insight-unplotted-history">
            <ExperimentRows records={historyMaterial.unplottedHistory} heading={`未入图实验（${historyMaterial.unplottedHistory.length}）`}
              showPotential onOpenRecord={onOpenRecord} />
          </div> : null}
        </> : <>
          <p className="empty-state">当前筛选下没有可用电位分析。</p>
          {historyMaterial.history.length ? <ExperimentRows records={historyMaterial.history.map(row => ({ id: row.id,
            dateLabel: row.dateLabel, materialLabel: historyMaterial.material, potentialLabel: row.potentialLabel, valueLabel: row.feLabel }))}
            showPotential onOpenRecord={onOpenRecord} /> : null}
        </>}
      </section>

      {openSheet ? (
        <SingleSelectSheet
          title={`选择材料 ${openSheet.toUpperCase()}`}
          rowClassName="material-comparison-option"
          copyClassName="material-comparison-option-copy"
          options={optionsFor(openSheet)}
          value={openSheet === "a" ? materialA.material : materialB.material}
          onSelect={(material) => onChange(openSheet, material)}
          onClose={() => setOpenSheet(null)}
        />
      ) : null}
    </section>
  );
}

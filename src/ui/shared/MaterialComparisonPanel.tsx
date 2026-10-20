"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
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
import {
  materialComparisonProductLabel,
  type MaterialComparison,
  type MaterialComparisonMaterial,
} from "@/src/features/insights/materialComparison";
import { InsightSectionTitle } from "@/src/ui/shared/InsightSectionTitle";
import { SingleSelectSheet } from "@/src/ui/shared/InteractionPrimitives";
import { formatCompact } from "@/src/utils/format";

type ComparisonSide = "a" | "b";

const seriesColor: Record<ComparisonSide, string> = {
  a: "var(--series-a)",
  b: "var(--series-b)",
};

function comparisonDot(fill: string) {
  return function ComparisonDot({ cx, cy }: { cx?: number; cy?: number }) {
    if (typeof cx !== "number" || typeof cy !== "number") return <g />;
    return <circle cx={cx} cy={cy} r={4.5} fill={fill} stroke="var(--card)" strokeWidth={1.5} />;
  };
}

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
  expanded,
  onChange,
  onToggle,
  onOpenRecord,
}: {
  comparison: MaterialComparison;
  feLabel: string;
  selectedA: string;
  selectedB: string;
  expanded: Record<ComparisonSide, boolean>;
  onChange: (side: ComparisonSide, material: string) => void;
  onToggle: (side: ComparisonSide) => void;
  onOpenRecord: (recordId: string) => void;
}) {
  const [openSheet, setOpenSheet] = useState<ComparisonSide | null>(null);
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
  const products = new Set([...materialA.products, ...materialB.products]);
  const productMismatch = products.size > 1;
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
              <i className="material-comparison-dot" aria-hidden="true" />
              <span className="material-comparison-select-copy">
                <small>材料 {side.toUpperCase()}</small>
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

      {!productMismatch && hasPoints ? (
        <>
          <div className="chart-box material-comparison-chart" role="img" aria-label={`材料 A ${materialA.material} 与材料 B ${materialB.material} 的 ${feLabel}–电位对比图`}>
            <ResponsiveContainer>
              <ScatterChart margin={{ left: 0, right: 10, top: 8, bottom: 4 }}>
                <CartesianGrid stroke="var(--line)" />
                <XAxis
                  type="number"
                  dataKey="potential"
                  name="电位"
                  unit=" V"
                  tickLine={false}
                  tickFormatter={(value) => formatCompact(Number(value), 3)}
                />
                <YAxis
                  type="number"
                  dataKey="mean"
                  name={feLabel}
                  unit="%"
                  tickLine={false}
                  tickFormatter={(value) => formatCompact(Number(value), 2)}
                />
                <Tooltip cursor={{ strokeDasharray: "3 3" }} />
                {pointsA.length ? (
                  <Scatter name={`材料 A · ${materialA.material}`} data={pointsA} fill={seriesColor.a} stroke={seriesColor.a} shape={comparisonDot(seriesColor.a)}>
                    <ErrorBar dataKey="sd" width={5} stroke={seriesColor.a} direction="y" />
                  </Scatter>
                ) : null}
                {pointsB.length ? (
                  <Scatter name={`材料 B · ${materialB.material}`} data={pointsB} fill={seriesColor.b} stroke={seriesColor.b} shape={comparisonDot(seriesColor.b)}>
                    <ErrorBar dataKey="sd" width={5} stroke={seriesColor.b} direction="y" />
                  </Scatter>
                ) : null}
              </ScatterChart>
            </ResponsiveContainer>
          </div>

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
          <p className="material-comparison-chart-note">
            图表每个电位显示该电位下的最佳条件均值（沿用单材料核心分析口径）；历史记录逐条保留每次独立实验，同电位不合并。
          </p>
        </>
      ) : null}

      <div className="material-comparison-history-actions">
        {(["a", "b"] as const).map((side) => {
          const material = side === "a" ? materialA : materialB;
          const isOpen = expanded[side];
          return (
            <button
              key={side}
              type="button"
              className={`material-comparison-history-toggle series-${side}`}
              aria-expanded={isOpen}
              aria-controls={`comparison-history-${side}`}
              aria-label={`材料 ${side.toUpperCase()} 的历史记录：${material.material}`}
              onClick={() => onToggle(side)}
            >
              <i className="material-comparison-dot" aria-hidden="true" />
              <span className="material-comparison-history-toggle-copy">
                <strong>材料 {side.toUpperCase()} · 历史记录</strong>
                <small title={material.material}>{material.material}</small>
              </span>
              <ChevronDown size={16} className={isOpen ? "expanded" : ""} aria-hidden="true" />
            </button>
          );
        })}
      </div>

      {(["a", "b"] as const).map((side) => {
        if (!expanded[side]) return null;
        const material = side === "a" ? materialA : materialB;
        return (
          <section
            id={`comparison-history-${side}`}
            className="material-comparison-history"
            aria-label={`材料 ${side.toUpperCase()} 历史记录：${material.material}`}
            key={side}
          >
            <div className="material-comparison-history-heading">
              <h3>材料 {side.toUpperCase()} 历史记录</h3>
              <span>{material.history.length} 条实验</span>
            </div>
            {material.history.length ? (
              <div className="material-comparison-history-list">
                {material.history.map((row) => (
                  <button
                    type="button"
                    className="material-comparison-history-row"
                    key={row.id}
                    data-record-id={row.id}
                    data-material={material.material}
                    onClick={() => onOpenRecord(row.id)}
                  >
                    <span className="material-comparison-history-main">
                      <strong>{row.potentialLabel} · FE {row.feLabel}</strong>
                      <small>{row.reactionLabel} · {row.electrolyteLabel}</small>
                    </span>
                    <span className="material-comparison-history-date">{row.dateLabel}</span>
                    <ChevronRight size={16} aria-hidden="true" />
                  </button>
                ))}
              </div>
            ) : (
              <p className="empty-state">当前筛选下没有该材料的保存实验。</p>
            )}
          </section>
        );
      })}

      {openSheet ? (
        <SingleSelectSheet
          title={`选择材料 ${openSheet.toUpperCase()}`}
          options={optionsFor(openSheet)}
          value={openSheet === "a" ? materialA.material : materialB.material}
          onSelect={(material) => onChange(openSheet, material)}
          onClose={() => setOpenSheet(null)}
        />
      ) : null}
    </section>
  );
}

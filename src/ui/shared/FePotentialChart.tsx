"use client";

import { CartesianGrid, ErrorBar, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from "recharts";
import { formatCompact } from "@/src/utils/format";

interface FePoint { potential: number; mean: number | null; sd: number | null; count?: number }
interface FeSeries { name: string; color: string; points: FePoint[]; errorWidth?: number }

function pointShape(fill: string) {
  return function FeDot({ cx, cy }: { cx?: number; cy?: number }) {
    if (typeof cx !== "number" || typeof cy !== "number") return <g />;
    return <circle cx={cx} cy={cy} r={4.5} fill={fill} stroke="var(--card)" strokeWidth={1.5} />;
  };
}

/** Layout only: saved aggregate points and errors pass through without recalculation. */
export function FePotentialChart({ series, feLabel, ariaLabel, className = "", unit = "%", animate }: {
  series: FeSeries[]; feLabel: string; ariaLabel: string; className?: string; unit?: string; animate?: boolean;
}) {
  return <div className={`chart-box fe-potential-chart ${className}`} role="img" aria-label={ariaLabel}>
    {unit && unit !== "%" ? <span className="fe-potential-unit">{unit}</span> : null}
    <ResponsiveContainer>
      <ScatterChart margin={{ left: 2, right: 12, top: 12, bottom: 6 }}>
        <CartesianGrid stroke="var(--line)" />
        <XAxis type="number" dataKey="potential" name="电位" tickLine={false}
          height={40} tickMargin={6} tickCount={5} minTickGap={14} interval="preserveStartEnd"
          padding={{ left: 8, right: 8 }} tick={{ fontSize: 12, fill: "var(--muted)" }}
          tickFormatter={(value) => formatCompact(Number(value), 3)}
          label={{ value: "电位 / V", position: "insideBottomRight", offset: 0, fontSize: 12, fill: "var(--muted)" }} />
        <YAxis type="number" dataKey="mean" name={feLabel} unit={unit === "%" ? unit : undefined} tickLine={false}
          width="auto" tickMargin={4} padding={{ top: 7, bottom: 7 }}
          tick={{ fontSize: 12, fill: "var(--muted)" }} tickFormatter={(value) => formatCompact(Number(value), 2)} />
        <Tooltip cursor={{ strokeDasharray: "3 3" }}
          formatter={(value, name, entry) => name === feLabel && typeof value === "number" && entry.payload?.count != null
            ? [`${formatCompact(value, 4)}${unit ? (unit === "%" ? "%" : ` ${unit}`) : ""} · n=${entry.payload.count}`, name]
            : [value, name]} />
        {series.filter(item => item.points.length).map(item => <Scatter key={item.name} name={item.name}
          data={item.points} fill={item.color} stroke={item.color} shape={pointShape(item.color)} isAnimationActive={animate}>
          <ErrorBar dataKey="sd" width={item.errorWidth ?? 5} stroke={item.color} direction="y" />
        </Scatter>)}
      </ScatterChart>
    </ResponsiveContainer>
  </div>;
}

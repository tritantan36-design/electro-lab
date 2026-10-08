import { curveEquationLabel } from "@/src/calculations/standardCurve";
import { normalizeStandardCurve } from "@/src/features/standardCurves/curves";
import type { StandardCurve } from "@/src/types/domain";
import { formatCompact } from "@/src/utils/format";

/** Presentation must not manufacture missing persisted limits or R². */
export function curveForDisplay(curve: StandardCurve): StandardCurve {
  return { ...normalizeStandardCurve(curve), validMin: curve.validMin, validMax: curve.validMax, rSquared: curve.rSquared ?? null };
}
export function curveNumber(value: number | null | undefined, digits = 5) {
  return value == null || !Number.isFinite(value) ? "—" : formatCompact(value, digits);
}
export function formatCurveEquation(curve: Pick<StandardCurve, "type" | "slope" | "intercept">) {
  return `${curveEquationLabel(curve.type ?? "ammonia")} = ${formatCompact(curve.slope, 5)}C ${curve.intercept >= 0 ? "+" : "-"} ${formatCompact(Math.abs(curve.intercept), 5)}`;
}
export function curveDisplayCode(curve: StandardCurve) {
  const date = curve.createdAt?.match(/^\d{4}-\d{2}/)?.[0] ?? "—";
  return `${date} · v${curve.version ?? "—"}`;
}
export function curveRange(curve: StandardCurve) {
  return curve.validMin == null && curve.validMax == null ? "—" : `${curveNumber(curve.validMin, 4)}–${curveNumber(curve.validMax, 4)} ${curve.concentrationUnit}`;
}

export function CalibrationSummary({ curve: raw, showQuality = true }: { curve: StandardCurve; showQuality?: boolean }) {
  const curve = curveForDisplay(raw);
  return <>
    <div className="calibration-summary-heading"><strong>{curve.name}</strong><span>{curveDisplayCode(curve)}</span></div>
    <code className="calibration-summary-equation">{formatCurveEquation(curve)}</code>
    {showQuality ? <div className="calibration-summary-quality"><span>R² <strong>{curveNumber(curve.rSquared)}</strong></span><span>范围 <strong>{curveRange(curve)}</strong></span></div> : null}
  </>;
}
export function CalibrationSummaryCard({ curve, onOpen }: { curve: StandardCurve; onOpen: () => void }) {
  return <button type="button" className="curve-card calibration-summary-card" aria-label={`查看${curve.name} v${curve.version}`} onClick={onOpen}><CalibrationSummary curve={curve} /></button>;
}

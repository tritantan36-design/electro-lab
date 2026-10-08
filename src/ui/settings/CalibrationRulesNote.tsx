import { curveSignalLabel } from "@/src/calculations/standardCurve";
import type { StandardCurveType } from "@/src/types/domain";

/** Shared non-interactive footer; presentation only, never a calculation source. */
export function CalibrationRulesNote({ type, unit }: { type?: StandardCurveType; unit?: string }) {
  const concentrationUnit = unit || (type === "oxime" ? "mmol/L" : "mg-N/L");
  return <p className="muted-copy calibration-rules-note">坐标与计算规则：横轴为浓度{type ? `（${concentrationUnit}）` : ""}，纵轴为{type ? curveSignalLabel(type) : "检测信号（吸光度或 NMR 相对积分面积）"}。信号 = k × 浓度 + b；浓度 =（信号 − b）÷ k。</p>;
}

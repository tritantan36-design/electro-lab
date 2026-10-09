import type { StandardCurveType } from "@/src/types/domain";

/** Only units whose interpretation is implemented by the existing calculations. No conversion here. */
export const CALIBRATION_UNITS: Record<StandardCurveType, readonly string[]> = {
  ammonia: ["mg-N/L"],
  oxime: ["mmol/L"],
  nitrite: ["mg-N/L", "mg-NO2/L", "mg-NO₂⁻/L", "mmol/L"],
};

export function isSupportedCalibrationUnit(type: StandardCurveType, unit: string): boolean {
  return CALIBRATION_UNITS[type].includes(unit);
}

export function assertCalibrationUnit(type: StandardCurveType, unit: string): void {
  if (!isSupportedCalibrationUnit(type, unit)) {
    throw new Error(`不支持的${type === "ammonia" ? "氨" : type === "oxime" ? "肟" : "亚硝酸根"}标曲浓度单位：${unit}；请重新选择有效标曲（${CALIBRATION_UNITS[type].join(" / ")}）`);
  }
}

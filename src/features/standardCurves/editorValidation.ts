export function validateCurveRange(min: number | null, max: number | null, pointMin?: number | null, pointMax?: number | null): string | null {
  if ((min !== null && !Number.isFinite(min)) || (max !== null && !Number.isFinite(max))) return "有效范围必须是有效数值";
  if (min !== null && max !== null && min > max) return "有效下限不能高于有效上限";
  if (pointMin != null && ((min !== null && min < pointMin) || (max !== null && max < pointMin))) return "有效下限不能低于标准点最低浓度";
  if (pointMax != null && ((max !== null && max > pointMax) || (min !== null && min > pointMax))) return "有效上限不能高于标准点最高浓度";
  return null;
}

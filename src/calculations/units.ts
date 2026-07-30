export const FARADAY_CONSTANT = 96485;
export const NITROGEN_MOLAR_MASS = 14;

export function secondsToHours(seconds: number): number {
  assertPositive(seconds, "测试时间必须大于0");
  return seconds / 3600;
}

export function mlToL(volumeMl: number): number {
  assertFiniteNumber(volumeMl, "体积必须是有效数值");
  return volumeMl / 1000;
}

export function mmolLToMolL(value: number): number {
  assertFiniteNumber(value, "浓度必须是有效数值");
  return value / 1000;
}

export function assertFiniteNumber(value: number, message: string): void {
  if (!Number.isFinite(value)) {
    throw new Error(message);
  }
}

export function assertPositive(value: number, message: string): void {
  assertFiniteNumber(value, message);
  if (value <= 0) {
    throw new Error(message);
  }
}

export function formatDuration(seconds: number | null): string {
  if (!seconds || seconds <= 0) return "";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const parts = [];
  if (h) parts.push(`${h} h`);
  if (m) parts.push(`${m} min`);
  if (s || parts.length === 0) parts.push(`${s} s`);
  return parts.join(" ");
}

/** Date-only metadata is encoded at UTC midnight, never at local midnight. */
export function encodeDateOnly(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error("建立日期无效，请使用 YYYY-MM-DD");
  const date = new Date(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().substring(0, 10) !== value) throw new Error("建立日期无效");
  return date.toISOString();
}

export function decodeDateOnly(value: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  // New date-only encodings and old builtin UTC-midnight dates retain the calendar date.
  if (/T00:00:00(?:\.000)?Z$/.test(value)) return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
  // Legacy editors saved local midnight as ISO. Decode locally; do not rewrite the record.
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

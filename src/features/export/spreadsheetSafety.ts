const SPREADSHEET_FORMULA_PREFIX = /^[\u0000-\u0020]*[=+\-@]/;

/** Prevents user-authored text from being interpreted as a formula by spreadsheet apps. */
export function sanitizeSpreadsheetText(value: string): string {
  return SPREADSHEET_FORMULA_PREFIX.test(value) ? `'${value}` : value;
}

export function quoteCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? "" : String(value);
  const text = typeof value === "string" ? sanitizeSpreadsheetText(raw) : raw;
  return `"${text.replaceAll('"', '""')}"`;
}

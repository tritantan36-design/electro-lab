const numberFormatters = new Map<number, Intl.NumberFormat>();

export function formatNumber(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  // Cache only the bounded integer precision used by UI callers; unusual public
  // arguments retain the original Intl coercion/error behavior.
  if (!Number.isInteger(digits) || digits < 0 || digits > 20) {
    return value.toLocaleString("zh-CN", { maximumFractionDigits: digits, minimumFractionDigits: digits });
  }
  let formatter = numberFormatters.get(digits);
  if (!formatter) {
    formatter = new Intl.NumberFormat("zh-CN", { maximumFractionDigits: digits, minimumFractionDigits: digits });
    numberFormatters.set(digits, formatter);
  }
  return formatter.format(value);
}

export function formatCompact(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return Number.parseFloat(value.toFixed(digits)).toString();
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Owned by one synchronous derivation; never retained across restore or timezone changes. */
export function createDateTimeFormatter(): typeof formatDateTime {
  const formatter = new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  });
  const labels = new Map<string, string>();
  return (iso) => {
    const cached = labels.get(iso);
    if (cached !== undefined) return cached;
    const date = new Date(iso);
    // Date.toLocaleString returns "Invalid Date"; Intl.format alone would throw.
    const label = Number.isNaN(date.getTime()) ? date.toLocaleString("zh-CN") : formatter.format(date);
    labels.set(iso, label);
    return label;
  };
}

export function parseOptionalNumber(value: string): number | null {
  if (value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

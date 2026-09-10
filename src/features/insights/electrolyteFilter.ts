import { recordElectrolyte } from "@/src/features/experiments/electrolytes";
import type { OximeElectrolyteTemplate } from "@/src/features/experiments/electrolytes";
import type { ExperimentRecord } from "@/src/types/domain";

export interface InsightElectrolyteOption {
  value: string;
  label: string;
}

const SUBSCRIPT_DIGITS: Record<string, string> = {
  "₀": "0",
  "₁": "1",
  "₂": "2",
  "₃": "3",
  "₄": "4",
  "₅": "5",
  "₆": "6",
  "₇": "7",
  "₈": "8",
  "₉": "9",
};

/**
 * Produces an Insights-only comparison key. It deliberately does not parse,
 * reorder, or write back chemistry text stored by experiments or Settings.
 */
export function normalizeElectrolyteKey(text: string): string {
  return text
    .trim()
    .normalize("NFKC")
    .replace(/[₀-₉]/g, (digit) => SUBSCRIPT_DIGITS[digit] ?? digit)
    .replace(/[μµu]\s*[lL](?=\s|\b|$)/g, "uL")
    .replace(/\s+/g, " ")
    .replace(/\s*\+\s*/g, "+")
    .trim();
}

function formatElectrolyteLabel(text: string): string {
  return text
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\s*\+\s*/g, " + ")
    .replace(/[μµu]\s*[lL](?=\s|\b|$)/g, "μL");
}

export function buildInsightElectrolyteOptions(
  records: readonly ExperimentRecord[],
  currentTemplates: readonly OximeElectrolyteTemplate[] = [],
): InsightElectrolyteOption[] {
  const options = new Map<string, InsightElectrolyteOption>();

  // Current Settings labels win and retain their configured order.
  currentTemplates.forEach((template) => {
    const value = normalizeElectrolyteKey(template.text);
    if (!value || options.has(value)) return;
    options.set(value, { value, label: formatElectrolyteLabel(template.text) });
  });

  // Historical-only conditions keep the first non-empty raw label encountered.
  records.forEach((record) => {
    if (record.parameterSnapshot.template.product !== "oxime") return;
    const raw = recordElectrolyte(record);
    if (!raw) return;
    const value = normalizeElectrolyteKey(raw);
    if (!value || options.has(value)) return;
    options.set(value, { value, label: formatElectrolyteLabel(raw) });
  });

  return Array.from(options.values());
}

export function recordMatchesElectrolyteKey(record: ExperimentRecord, selectedValue: string): boolean {
  const raw = recordElectrolyte(record);
  return raw !== undefined && normalizeElectrolyteKey(raw) === normalizeElectrolyteKey(selectedValue);
}

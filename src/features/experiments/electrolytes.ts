import type { ExperimentRecord, ExperimentalConditions } from "@/src/types/domain";

export interface OximeElectrolyteTemplate {
  id: string;
  name: string;
  text: string;
  /** Deleted system defaults remain recoverable; custom templates are removed. */
  hidden?: boolean;
}

export type ElectrolyteTemplateOwnerId = "no2-to-oxime" | "no3-to-oxime" | "no2-to-nh3" | "no3-to-nh3";
export type ReactionElectrolyteTemplateMap = Record<ElectrolyteTemplateOwnerId, OximeElectrolyteTemplate[]>;

export interface ElectrolyteTemplateGroupDefinition {
  reactionTemplateId: "no2-to-oxime" | "no3-to-oxime" | "no2-to-nh3" | "no3-to-nh3";
  enabled: boolean;
  title: string;
  description: string;
}

export const OXIME_ELECTROLYTE_TEMPLATES_STORAGE_KEY = "electro-oxime-electrolyte-templates";
export const REACTION_ELECTROLYTE_TEMPLATES_STORAGE_KEY = "electro-reaction-electrolyte-templates";
export const AMMONIA_ELECTROLYTE_DEFAULTS_SEEDED_KEY = "electro-ammonia-electrolyte-defaults-seeded-v1";

export const DEFAULT_OXIME_ELECTROLYTE_TEMPLATES: readonly OximeElectrolyteTemplate[] = [
  { id: "oxime-electrolyte-1", name: "NaOH / NaNO₂（1 M）", text: "1 M NaOH + 0.1 M NaNO₂ + 60 μL CYC" },
  { id: "oxime-electrolyte-2", name: "NaOH / NaNO₂（0.5 M）", text: "0.5 M NaOH + 0.5 M NaNO₂ + 60 μL CYC" },
  { id: "oxime-electrolyte-3", name: "PBS / KNO₂", text: "0.5 M PBS + 0.1 M KNO₂ + 60 μL CYC" },
  { id: "oxime-electrolyte-4", name: "K₂CO₃ / KNO₃", text: "0.5 M K₂CO₃ + 0.02 M KNO₃ + 60 μL CYC" },
] as const;

export const DEFAULT_OXIME_ELECTROLYTES = DEFAULT_OXIME_ELECTROLYTE_TEMPLATES.map((item) => item.text);

/** User-provided recipes; keep concentrations and order exactly as supplied. */
export const DEFAULT_NITRATE_AMMONIA_ELECTROLYTE_TEMPLATES: readonly OximeElectrolyteTemplate[] = [
  { id: "no3-nh3-electrolyte-1", name: "KOH / KNO₃（1 M）", text: "1 M KOH + 0.1 M KNO₃" },
  { id: "no3-nh3-electrolyte-2", name: "KOH / KNO₃（0.1 M）", text: "0.1 M KOH + 0.01 M KNO₃" },
  { id: "no3-nh3-electrolyte-3", name: "K₂SO₄ / KNO₃", text: "0.1 M K₂SO₄ + 0.5 M KNO₃" },
  { id: "no3-nh3-electrolyte-4", name: "Na₂SO₄ / NaNO₃", text: "0.1 M Na₂SO₄ + 0.05 M NaNO₃" },
  { id: "no3-nh3-electrolyte-5", name: "PBS / NaNO₃", text: "PBS + 0.1 M NaNO₃" },
];

export const DEFAULT_NITRITE_AMMONIA_ELECTROLYTE_TEMPLATES: readonly OximeElectrolyteTemplate[] = [
  { id: "no2-nh3-electrolyte-1", name: "KOH / KNO₂（1 M）", text: "1 M KOH + 0.1 M KNO₂" },
];

export const ELECTROLYTE_TEMPLATE_GROUPS: readonly ElectrolyteTemplateGroupDefinition[] = [
  { reactionTemplateId: "no2-to-oxime", enabled: true, title: "亚硝酸根 → 肟 电解液模板", description: "用于 NO₂⁻ 还原制肟实验的常用电解液母版。" },
  { reactionTemplateId: "no3-to-oxime", enabled: true, title: "硝酸根 → 肟 电解液模板", description: "用于 NO₃⁻ 还原制肟实验的常用电解液母版。" },
  { reactionTemplateId: "no2-to-nh3", enabled: true, title: "亚硝酸根 → 氨 电解液模板", description: "用于 NO₂⁻ 还原制氨实验的常用电解液母版。" },
  { reactionTemplateId: "no3-to-nh3", enabled: true, title: "硝酸根 → 氨 电解液模板", description: "用于 NO₃⁻ 还原制氨实验的常用电解液母版。" },
] as const;

export const CUSTOM_ELECTROLYTE_VALUE = "__custom__";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isElectrolyteTemplateOwnerId(value: string): value is ElectrolyteTemplateOwnerId {
  return ELECTROLYTE_TEMPLATE_GROUPS.some((group) => group.reactionTemplateId === value);
}

export function isElectrolyteTemplateEnabled(templateId: string): templateId is ElectrolyteTemplateOwnerId {
  return isElectrolyteTemplateOwnerId(templateId);
}

function cloneDefaultTemplates(): OximeElectrolyteTemplate[] {
  return DEFAULT_OXIME_ELECTROLYTE_TEMPLATES.map((template) => ({ ...template }));
}

export function defaultReactionElectrolyteTemplates(): ReactionElectrolyteTemplateMap {
  return {
    "no2-to-oxime": cloneDefaultTemplates(),
    "no3-to-oxime": cloneDefaultTemplates(),
    "no2-to-nh3": defaultTemplatesForReaction("no2-to-nh3"),
    "no3-to-nh3": defaultTemplatesForReaction("no3-to-nh3"),
  };
}

export function normalizeElectrolyteTemplates(value: unknown): OximeElectrolyteTemplate[] {
  if (!Array.isArray(value) || value.length !== DEFAULT_OXIME_ELECTROLYTE_TEMPLATES.length) return cloneDefaultTemplates();
  return DEFAULT_OXIME_ELECTROLYTE_TEMPLATES.map((fallback, index) => {
    const source = value[index];
    if (!source || typeof source !== "object") return { ...fallback };
    const record = source as Partial<OximeElectrolyteTemplate>;
    return {
      id: fallback.id,
      name: typeof record.name === "string" && record.name.trim() ? record.name.trim() : fallback.name,
      text: typeof record.text === "string" && record.text.trim() ? record.text.trim() : fallback.text,
    };
  });
}

/** Copies legacy shared Oxime edits into both new reaction-owned groups. */
export function normalizeReactionElectrolyteTemplates(value: unknown, legacyValue?: unknown): ReactionElectrolyteTemplateMap {
  const legacy = normalizeElectrolyteTemplates(legacyValue);
  const result = defaultReactionElectrolyteTemplates();
  for (const group of ELECTROLYTE_TEMPLATE_GROUPS) {
    const owner = group.reactionTemplateId;
    const source = isRecord(value) ? value[owner] : undefined;
    result[owner] = Array.isArray(source)
      ? normalizeOwnedElectrolyteTemplates(source)
      : owner.endsWith("oxime") ? structuredClone(legacy) : [];
  }
  return result;
}

/** Variable-length, ordered lists. Explicitly empty lists must stay empty. */
export function normalizeOwnedElectrolyteTemplates(value: readonly unknown[]): OximeElectrolyteTemplate[] {
  const seen = new Set<string>();
  return value.flatMap((item) => {
    if (!isRecord(item) || typeof item.id !== "string" || !item.id.trim()
      || typeof item.name !== "string" || !item.name.trim()
      || typeof item.text !== "string" || !item.text.trim() || seen.has(item.id.trim())) return [];
    const id = item.id.trim();
    seen.add(id);
    return [{ id, name: item.name.trim(), text: item.text.trim(), ...(item.hidden === true ? { hidden: true } : {}) }];
  });
}

export function defaultTemplatesForReaction(owner: ElectrolyteTemplateOwnerId): OximeElectrolyteTemplate[] {
  const defaults = owner.endsWith("oxime") ? DEFAULT_OXIME_ELECTROLYTE_TEMPLATES
    : owner === "no3-to-nh3" ? DEFAULT_NITRATE_AMMONIA_ELECTROLYTE_TEMPLATES
      : DEFAULT_NITRITE_AMMONIA_ELECTROLYTE_TEMPLATES;
  return defaults.map((item) => ({ ...item }));
}

/** Startup-only additive migration, not backup normalization. Preserve edits, hidden IDs and order. */
export function seedAmmoniaElectrolyteDefaults(state: ReactionElectrolyteTemplateMap): ReactionElectrolyteTemplateMap {
  const result = { ...state };
  for (const owner of ["no3-to-nh3", "no2-to-nh3"] as const) {
    const ids = new Set(state[owner].map((item) => item.id));
    result[owner] = [...state[owner], ...defaultTemplatesForReaction(owner).filter((item) => !ids.has(item.id))];
  }
  return result;
}

export function electrolyteTemplatesForReaction(templates: ReactionElectrolyteTemplateMap | null | undefined, reactionTemplateId: string): readonly OximeElectrolyteTemplate[] | undefined {
  if (!isElectrolyteTemplateEnabled(reactionTemplateId)) return undefined;
  return (templates?.[reactionTemplateId] ?? defaultReactionElectrolyteTemplates()[reactionTemplateId]).filter((item) => !item.hidden);
}

export function defaultOximeElectrolyte(templates: readonly OximeElectrolyteTemplate[]): string {
  return templates[1]?.text ?? DEFAULT_OXIME_ELECTROLYTE_TEMPLATES[1].text;
}

export function defaultElectrolyteForReaction(templates: ReactionElectrolyteTemplateMap, reactionTemplateId: string): string | undefined {
  const group = electrolyteTemplatesForReaction(templates, reactionTemplateId);
  if (!group) return undefined;
  return (reactionTemplateId.endsWith("oxime") ? group.find((item) => item.id === "oxime-electrolyte-2") : undefined)?.text
    ?? group[0]?.text;
}

/** Rebuild conditions on reaction changes; never carry a previous reaction's choice. */
export function electrolyteConditionsForReaction(templates: ReactionElectrolyteTemplateMap, reactionTemplateId: string): ExperimentalConditions {
  const electrolyte = defaultElectrolyteForReaction(templates, reactionTemplateId);
  return electrolyte ? { electrolyte } : {};
}

export function normalizeElectrolyte(value: string | null | undefined): string | undefined {
  const normalized = value?.trim();
  return normalized || undefined;
}

export function recordElectrolyte(record: ExperimentRecord): string | undefined {
  return normalizeElectrolyte(record.experimentalConditions?.electrolyte ?? record.inputSnapshot.experimentalConditions?.electrolyte);
}

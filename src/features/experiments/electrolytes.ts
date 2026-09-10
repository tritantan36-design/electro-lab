import type { ExperimentRecord } from "@/src/types/domain";

export interface OximeElectrolyteTemplate {
  id: string;
  name: string;
  text: string;
}

export type ElectrolyteTemplateOwnerId = "no2-to-oxime" | "no3-to-oxime";
export type ReactionElectrolyteTemplateMap = Record<ElectrolyteTemplateOwnerId, OximeElectrolyteTemplate[]>;

export interface ElectrolyteTemplateGroupDefinition {
  reactionTemplateId: "no2-to-oxime" | "no3-to-oxime" | "no2-to-nh3" | "no3-to-nh3";
  enabled: boolean;
  title: string;
  description: string;
}

export const OXIME_ELECTROLYTE_TEMPLATES_STORAGE_KEY = "electro-oxime-electrolyte-templates";
export const REACTION_ELECTROLYTE_TEMPLATES_STORAGE_KEY = "electro-reaction-electrolyte-templates";

export const DEFAULT_OXIME_ELECTROLYTE_TEMPLATES: readonly OximeElectrolyteTemplate[] = [
  { id: "oxime-electrolyte-1", name: "NaOH / NaNO₂（1 M）", text: "1 M NaOH + 0.1 M NaNO₂ + 60 μL CYC" },
  { id: "oxime-electrolyte-2", name: "NaOH / NaNO₂（0.5 M）", text: "0.5 M NaOH + 0.5 M NaNO₂ + 60 μL CYC" },
  { id: "oxime-electrolyte-3", name: "PBS / KNO₂", text: "0.5 M PBS + 0.1 M KNO₂ + 60 μL CYC" },
  { id: "oxime-electrolyte-4", name: "K₂CO₃ / KNO₃", text: "0.5 M K₂CO₃ + 0.02 M KNO₃ + 60 μL CYC" },
] as const;

export const DEFAULT_OXIME_ELECTROLYTES = DEFAULT_OXIME_ELECTROLYTE_TEMPLATES.map((item) => item.text);

export const ELECTROLYTE_TEMPLATE_GROUPS: readonly ElectrolyteTemplateGroupDefinition[] = [
  { reactionTemplateId: "no2-to-oxime", enabled: true, title: "亚硝酸根 → 肟 电解液模板", description: "用于 NO₂⁻ 还原制肟实验的常用电解液母版。" },
  { reactionTemplateId: "no3-to-oxime", enabled: true, title: "硝酸根 → 肟 电解液模板", description: "用于 NO₃⁻ 还原制肟实验的常用电解液母版。" },
  { reactionTemplateId: "no2-to-nh3", enabled: false, title: "亚硝酸根 → 氨 电解液模板", description: "暂未启用；不会显示在计算页面，也不会写入草稿、记录或备份。" },
  { reactionTemplateId: "no3-to-nh3", enabled: false, title: "硝酸根 → 氨 电解液模板", description: "暂未启用；不会显示在计算页面，也不会写入草稿、记录或备份。" },
] as const;

export const CUSTOM_ELECTROLYTE_VALUE = "__custom__";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isElectrolyteTemplateOwnerId(value: string): value is ElectrolyteTemplateOwnerId {
  return value === "no2-to-oxime" || value === "no3-to-oxime";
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
  if (!isRecord(value)) {
    return {
      "no2-to-oxime": structuredClone(legacy),
      "no3-to-oxime": structuredClone(legacy),
    };
  }
  return {
    "no2-to-oxime": Array.isArray(value["no2-to-oxime"]) ? normalizeElectrolyteTemplates(value["no2-to-oxime"]) : structuredClone(legacy),
    "no3-to-oxime": Array.isArray(value["no3-to-oxime"]) ? normalizeElectrolyteTemplates(value["no3-to-oxime"]) : structuredClone(legacy),
  };
}

export function electrolyteTemplatesForReaction(templates: ReactionElectrolyteTemplateMap | null | undefined, reactionTemplateId: string): readonly OximeElectrolyteTemplate[] | undefined {
  if (!isElectrolyteTemplateEnabled(reactionTemplateId)) return undefined;
  return templates?.[reactionTemplateId] ?? defaultReactionElectrolyteTemplates()[reactionTemplateId];
}

export function defaultOximeElectrolyte(templates: readonly OximeElectrolyteTemplate[]): string {
  return templates[1]?.text ?? DEFAULT_OXIME_ELECTROLYTE_TEMPLATES[1].text;
}

export function defaultElectrolyteForReaction(templates: ReactionElectrolyteTemplateMap, reactionTemplateId: string): string | undefined {
  const group = electrolyteTemplatesForReaction(templates, reactionTemplateId);
  return group ? defaultOximeElectrolyte(group) : undefined;
}

export function normalizeElectrolyte(value: string | null | undefined): string | undefined {
  const normalized = value?.trim();
  return normalized || undefined;
}

export function recordElectrolyte(record: ExperimentRecord): string | undefined {
  return normalizeElectrolyte(record.experimentalConditions?.electrolyte ?? record.inputSnapshot.experimentalConditions?.electrolyte);
}

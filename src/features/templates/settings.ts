import type { ExperimentInput, ExperimentParameterOverrides, ReactionTemplate } from "@/src/types/domain";

export type TemplateDefaultsPatch = Pick<
  Partial<ReactionTemplate>,
  | "dilutionFactor"
  | "nitriteByproductDilutionFactor"
  | "electrolyteVolumeMl"
  | "electrodeAreaCm2"
  | "voltageReference"
  | "replicateRsdWarningPercent"
  | "parallelFeAllowedDeviation"
>;

export function templateDefaultFields(template: ReactionTemplate): ExperimentParameterOverrides & TemplateDefaultsPatch {
  return {
    dilutionFactor: template.dilutionFactor,
    nitriteByproductDilutionFactor: template.nitriteByproductDilutionFactor,
    electrolyteVolumeMl: template.electrolyteVolumeMl,
    electrodeAreaCm2: template.electrodeAreaCm2,
    voltageReference: template.voltageReference,
    replicateRsdWarningPercent: template.replicateRsdWarningPercent,
  };
}

export function buildUpdatedTemplateDefaults(
  current: ReactionTemplate,
  patch: TemplateDefaultsPatch,
  updatedAt: string,
): ReactionTemplate {
  return { ...current, ...patch, version: current.version + 1, updatedAt };
}

export function buildRestoredTemplateDefaults(
  current: ReactionTemplate,
  defaults: ReactionTemplate,
  updatedAt: string,
): ReactionTemplate {
  return buildUpdatedTemplateDefaults(current, { ...templateDefaultFields(defaults), parallelFeAllowedDeviation: defaults.parallelFeAllowedDeviation }, updatedAt);
}

export function freezeExistingDraftDefaults(
  input: ExperimentInput,
  currentTemplate: ReactionTemplate,
): ExperimentInput {
  if (input.reactionTemplateId !== currentTemplate.id || input.parameterOverrides) return input;
  return { ...input, parameterOverrides: templateDefaultFields(currentTemplate) };
}

export const SHOW_TEST_NOTE_KEY = "electro-show-test-note";

export const UI_PREFERENCE_KEYS = [
  SHOW_TEST_NOTE_KEY,
  "electro-record-filters",
  "electro-insight-catalyst",
  "electro-insight-reaction",
  "electro-insight-range",
  "electro-insight-start",
  "electro-insight-end",
  "electro-theme",
  "curve-r2-warning-threshold",
] as const;

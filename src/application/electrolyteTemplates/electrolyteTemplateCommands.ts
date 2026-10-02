import {
  defaultTemplatesForReaction,
  normalizeOwnedElectrolyteTemplates,
  type ElectrolyteTemplateOwnerId,
  type OximeElectrolyteTemplate,
  type ReactionElectrolyteTemplateMap,
} from "@/src/features/experiments/electrolytes";

/** The owner key is the aggregate boundary; no command can move a template between reactions. */
export function replaceReactionElectrolyteTemplates(state: ReactionElectrolyteTemplateMap, owner: ElectrolyteTemplateOwnerId, list: OximeElectrolyteTemplate[]): ReactionElectrolyteTemplateMap {
  const normalized = normalizeOwnedElectrolyteTemplates(list);
  if (normalized.length !== list.length) throw new Error("母版名称、文本或 ID 无效，或 ID 重复");
  return { ...state, [owner]: normalized };
}

export function saveElectrolyteTemplate(state: ReactionElectrolyteTemplateMap, owner: ElectrolyteTemplateOwnerId, item: OximeElectrolyteTemplate): ReactionElectrolyteTemplateMap {
  const list = state[owner];
  const exists = list.some((entry) => entry.id === item.id);
  return replaceReactionElectrolyteTemplates(state, owner, exists
    ? list.map((entry) => entry.id === item.id ? { ...entry, name: item.name, text: item.text } : entry)
    : [...list, { id: item.id, name: item.name, text: item.text }]);
}

export function copyElectrolyteTemplate(state: ReactionElectrolyteTemplateMap, owner: ElectrolyteTemplateOwnerId, id: string, newId: string): ReactionElectrolyteTemplateMap {
  const item = state[owner].find((entry) => entry.id === id && !entry.hidden);
  if (!item || state[owner].some((entry) => entry.id === newId)) throw new Error("无法复制母版");
  return saveElectrolyteTemplate(state, owner, { id: newId, name: `${item.name} 副本`, text: item.text });
}

export function deleteElectrolyteTemplate(state: ReactionElectrolyteTemplateMap, owner: ElectrolyteTemplateOwnerId, id: string): ReactionElectrolyteTemplateMap {
  const isDefault = defaultTemplatesForReaction(owner).some((item) => item.id === id);
  return { ...state, [owner]: isDefault
    ? state[owner].map((item) => item.id === id ? { ...item, hidden: true } : item)
    : state[owner].filter((item) => item.id !== id) };
}

export function reorderElectrolyteTemplate(state: ReactionElectrolyteTemplateMap, owner: ElectrolyteTemplateOwnerId, id: string, targetId: string): ReactionElectrolyteTemplateMap {
  const list = [...state[owner]];
  const from = list.findIndex((item) => item.id === id && !item.hidden);
  const to = list.findIndex((item) => item.id === targetId && !item.hidden);
  if (from < 0 || to < 0 || from === to) return state;
  const [item] = list.splice(from, 1);
  list.splice(to, 0, item);
  return { ...state, [owner]: list };
}

export function restoreReactionElectrolyteDefaults(state: ReactionElectrolyteTemplateMap, owner: ElectrolyteTemplateOwnerId): ReactionElectrolyteTemplateMap {
  const defaults = defaultTemplatesForReaction(owner);
  const defaultIds = new Set(defaults.map((item) => item.id));
  return { ...state, [owner]: [...defaults, ...state[owner].filter((item) => !defaultIds.has(item.id))] };
}

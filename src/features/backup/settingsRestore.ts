import {
  normalizeReactionElectrolyteTemplates,
  REACTION_ELECTROLYTE_TEMPLATES_STORAGE_KEY,
  type ReactionElectrolyteTemplateMap,
} from "@/src/features/experiments/electrolytes";
import type { BackupSettings } from "@/src/features/backup/backup";

const THEME_KEY = "electro-theme";
const CURVE_R2_KEY = "curve-r2-warning-threshold";
const SETTINGS_KEYS = [THEME_KEY, CURVE_R2_KEY, REACTION_ELECTROLYTE_TEMPLATES_STORAGE_KEY];

export function snapshotBackupSettings(storage: BackupSettingsStorage) {
  return new Map(SETTINGS_KEYS.map((key) => [key, storage.getItem(key)]));
}

export function restoreSettingsSnapshot(snapshot: Map<string, string | null>, storage: BackupSettingsStorage) {
  const failures: unknown[] = [];
  for (const [key, value] of snapshot) {
    try { if (value === null) storage.removeItem(key); else storage.setItem(key, value); }
    catch (error) { failures.push(error); }
  }
  if (failures.length) throw new AggregateError(failures, "应用设置回退未完全完成");
}

export interface BackupSettingsStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface RestoredBackupSettings {
  theme?: BackupSettings["theme"];
  curveR2WarningThreshold?: number;
  electrolyteTemplates: ReactionElectrolyteTemplateMap;
}

/**
 * Persists all settings keys as one recoverable operation. If a later key fails,
 * keys already written by this operation are restored to their prior values.
 */
export function restoreBackupSettings(settings: BackupSettings, storage: BackupSettingsStorage): RestoredBackupSettings {
  const previous = snapshotBackupSettings(storage);
  const restoredElectrolytes = normalizeReactionElectrolyteTemplates(
    settings.reactionElectrolyteTemplates,
    settings.oximeElectrolyteTemplates,
  );
  try {
    if (settings.theme) storage.setItem(THEME_KEY, settings.theme);
    if (typeof settings.curveR2WarningThreshold === "number") storage.setItem(CURVE_R2_KEY, String(settings.curveR2WarningThreshold));
    storage.setItem(REACTION_ELECTROLYTE_TEMPLATES_STORAGE_KEY, JSON.stringify(restoredElectrolytes));
  } catch (error) {
    try { restoreSettingsSnapshot(previous, storage); }
    catch (rollbackError) { console.warn("设置补偿失败", rollbackError); }
    throw error;
  }
  return {
    theme: settings.theme,
    curveR2WarningThreshold: settings.curveR2WarningThreshold,
    electrolyteTemplates: restoredElectrolytes,
  };
}

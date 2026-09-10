import type {
  ExperimentDraft,
  ExperimentRecord,
  ExperimentRevision,
  ReactionTemplate,
  StandardCurve,
} from "@/src/types/domain";
import type { OximeElectrolyteTemplate, ReactionElectrolyteTemplateMap } from "@/src/features/experiments/electrolytes";

export const BACKUP_FORMAT = "electrocatalysis-app-backup";
export const BACKUP_SCHEMA_VERSION = 1;
export const BACKUP_APP = "electro-lab";
export const BACKUP_VERSION = 1;
export const DATABASE_NAME = "electrocatalysis_lab_db";
export const DATABASE_VERSION = 6;

export interface BackupSettings {
  theme?: "system" | "light" | "dark";
  curveR2WarningThreshold?: number;
  reactionElectrolyteTemplates?: ReactionElectrolyteTemplateMap;
  /** Legacy shared Oxime mother templates, retained for imports from 1.0.39 and earlier. */
  oximeElectrolyteTemplates?: OximeElectrolyteTemplate[];
}

export interface BackupData {
  experiments: ExperimentRecord[];
  standardCurves: StandardCurve[];
  experimentRevisions: ExperimentRevision[];
  settings: BackupSettings;
  reactionTemplates: ReactionTemplate[];
  drafts?: ExperimentDraft[];
}

export interface BackupPayload {
  app: typeof BACKUP_APP;
  backupVersion: number;
  format: typeof BACKUP_FORMAT;
  schemaVersion: number;
  appVersion: string;
  versionCode: number;
  buildId: string;
  databaseName: typeof DATABASE_NAME;
  databaseVersion: number;
  createdAt: string;
  includeDrafts: boolean;
  data: BackupData;
}

export interface BackupValidation {
  ok: boolean;
  errors: string[];
  warnings: string[];
  payload?: BackupPayload;
}

export interface BackupMergeReport {
  added: number;
  replaced: number;
  skipped: number;
  conflicts: number;
  failed: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function finiteNumbersOnly(value: unknown, path = "data"): string[] {
  if (typeof value === "number") return Number.isFinite(value) ? [] : [`${path} 包含非有限数值`];
  if (Array.isArray(value)) return value.flatMap((item, index) => finiteNumbersOnly(item, `${path}[${index}]`));
  if (!isRecord(value)) return [];
  return Object.entries(value).flatMap(([key, item]) => finiteNumbersOnly(item, `${path}.${key}`));
}

function hasIds(items: unknown, label: string): string[] {
  if (!Array.isArray(items)) return [`data.${label} 必须是数组`];
  const ids = items.map((item) => (isRecord(item) ? item.id : undefined));
  const errors = ids.map((id, index) => (typeof id === "string" && id.trim() ? "" : `data.${label}[${index}].id 无效`)).filter(Boolean);
  const duplicates = ids.filter((id, index) => typeof id === "string" && ids.indexOf(id) !== index);
  if (duplicates.length) errors.push(`data.${label} 存在重复 ID：${Array.from(new Set(duplicates)).join(", ")}`);
  return errors;
}

function normalizeLegacyBackup(value: unknown): BackupPayload | null {
  if (!isRecord(value)) return null;
  if (value.format === BACKUP_FORMAT && isRecord(value.data)) {
    return {
      ...(value as unknown as BackupPayload),
      app: typeof value.app === "string" ? value.app as typeof BACKUP_APP : BACKUP_APP,
      backupVersion: typeof value.backupVersion === "number" ? value.backupVersion : BACKUP_VERSION,
    };
  }
  if (value.dataVersion !== undefined && Array.isArray(value.records)) {
    return {
      app: BACKUP_APP,
      backupVersion: BACKUP_VERSION,
      format: BACKUP_FORMAT,
      schemaVersion: 1,
      appVersion: "legacy",
      versionCode: 0,
      buildId: "legacy",
      databaseName: DATABASE_NAME,
      databaseVersion: Number(value.dataVersion) || 1,
      createdAt: typeof value.exportedAt === "string" ? value.exportedAt : new Date().toISOString(),
      includeDrafts: Array.isArray(value.drafts) && value.drafts.length > 0,
      data: {
        experiments: value.records as ExperimentRecord[],
        standardCurves: Array.isArray(value.curves) ? value.curves as StandardCurve[] : [],
        experimentRevisions: Array.isArray(value.revisions) ? value.revisions as ExperimentRevision[] : [],
        settings: {},
        reactionTemplates: Array.isArray(value.templates) ? value.templates as ReactionTemplate[] : [],
        drafts: Array.isArray(value.drafts) ? value.drafts as ExperimentDraft[] : undefined,
      },
    };
  }
  return null;
}

export function validateBackup(value: unknown): BackupValidation {
  const errors: string[] = [];
  const warnings: string[] = [];
  const payload = normalizeLegacyBackup(value);
  if (!payload) return { ok: false, errors: ["不是可识别的电催化实验备份文件"], warnings };
  if (payload.app !== BACKUP_APP) errors.push(`app 必须为 ${BACKUP_APP}`);
  if (payload.backupVersion !== BACKUP_VERSION) errors.push(`不支持 backupVersion ${payload.backupVersion ?? "未知"}`);
  if (payload.format !== BACKUP_FORMAT) errors.push(`format 必须为 ${BACKUP_FORMAT}`);
  if (payload.schemaVersion > BACKUP_SCHEMA_VERSION) errors.push(`备份 schemaVersion ${payload.schemaVersion} 高于当前支持版本 ${BACKUP_SCHEMA_VERSION}`);
  if (!Number.isInteger(payload.schemaVersion) || payload.schemaVersion < 1) errors.push("schemaVersion 无效");
  if (!payload.createdAt || Number.isNaN(Date.parse(payload.createdAt))) errors.push("createdAt 不是有效 ISO 日期");
  if (payload.databaseName !== DATABASE_NAME) warnings.push(`数据库名称为 ${payload.databaseName ?? "未知"}，当前数据库为 ${DATABASE_NAME}`);
  if (!isRecord(payload.data)) errors.push("data 必须是对象");
  if (isRecord(payload.data)) {
    for (const label of ["experiments", "standardCurves", "experimentRevisions", "reactionTemplates"] as const) {
      errors.push(...hasIds(payload.data[label], label));
    }
    if (payload.includeDrafts) errors.push(...hasIds(payload.data.drafts, "drafts"));
    errors.push(...finiteNumbersOnly(payload.data));
    const curveIds = new Set(payload.data.standardCurves.map((curve) => curve.id));
    const templateIds = new Set(payload.data.reactionTemplates.map((template) => template.id));
    payload.data.reactionTemplates.forEach((template, index) => {
      if (!curveIds.has(template.standardCurveId)) errors.push(`data.reactionTemplates[${index}] 引用了不存在的标曲 ${template.standardCurveId}`);
    });
    payload.data.experiments.forEach((record, index) => {
      if (!templateIds.has(record.reactionTemplateId)) errors.push(`data.experiments[${index}] 引用了不存在的反应模板 ${record.reactionTemplateId}`);
    });
    const recordExperimentIds = payload.data.experiments
      .map((record) => record.experimentId?.trim())
      .filter((id): id is string => Boolean(id));
    const duplicateExperimentIds = recordExperimentIds.filter((id, index) => recordExperimentIds.indexOf(id) !== index);
    if (duplicateExperimentIds.length) errors.push(`data.experiments 存在重复实验编号：${Array.from(new Set(duplicateExperimentIds)).join(", ")}`);
    const experimentIds = new Set(payload.data.experiments.map((record) => record.id));
    payload.data.experimentRevisions.forEach((revision, index) => {
      if (!experimentIds.has(revision.experimentId)) errors.push(`data.experimentRevisions[${index}] 引用了不存在的实验 ${revision.experimentId}`);
    });
    if (!payload.data.standardCurves.length) warnings.push("备份中没有标准曲线");
    if (!payload.data.experiments.length) warnings.push("备份中没有实验记录");
  }
  return { ok: errors.length === 0, errors, warnings, payload: errors.length === 0 ? payload : undefined };
}

export function createBackupPayload(params: {
  appVersion: string;
  versionCode: number;
  buildId: string;
  records: ExperimentRecord[];
  curves: StandardCurve[];
  revisions: ExperimentRevision[];
  templates: ReactionTemplate[];
  drafts?: ExperimentDraft[];
  settings: BackupSettings;
  includeDrafts?: boolean;
  createdAt?: string;
}): BackupPayload {
  const includeDrafts = params.includeDrafts === true;
  return {
    app: BACKUP_APP,
    backupVersion: BACKUP_VERSION,
    format: BACKUP_FORMAT,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    appVersion: params.appVersion,
    versionCode: params.versionCode,
    buildId: params.buildId,
    databaseName: DATABASE_NAME,
    databaseVersion: DATABASE_VERSION,
    createdAt: params.createdAt ?? new Date().toISOString(),
    includeDrafts,
    data: {
      experiments: params.records,
      standardCurves: params.curves,
      experimentRevisions: params.revisions,
      settings: params.settings,
      reactionTemplates: params.templates,
      ...(includeDrafts ? { drafts: params.drafts ?? [] } : {}),
    },
  };
}

export function sameJson(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function summarizeBackup(payload: BackupPayload) {
  return {
    experiments: payload.data.experiments.length,
    standardCurves: payload.data.standardCurves.length,
    revisions: payload.data.experimentRevisions.length,
    drafts: payload.data.drafts?.length ?? 0,
    databaseVersion: payload.databaseVersion,
    createdAt: payload.createdAt,
    appVersion: payload.appVersion,
  };
}

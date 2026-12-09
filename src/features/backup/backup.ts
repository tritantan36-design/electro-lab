import type {
  ExperimentDraft,
  ExperimentRecord,
  ExperimentRevision,
  ReactionTemplate,
  StandardCurve,
} from "@/src/types/domain";
import type { OximeElectrolyteTemplate, ReactionElectrolyteTemplateMap } from "@/src/features/experiments/electrolytes";
import { validateInput } from "@/src/validation/nestedValidation";
import { hasString, hasFiniteNumber, hasBoolean, hasIsoDate, validateCurve, validateTemplate, validateRecord, normalizeHistoricalRecordContainer } from "@/src/validation/recordValidation";
export { validateRecord, normalizeHistoricalRecordContainer } from "@/src/validation/recordValidation";
import { inferCurveType, oximeNmrPeakForCurve } from "@/src/features/standardCurves/curves";
import { defaultStandardCurves } from "@/src/features/templates/templates";

export const BACKUP_FORMAT = "electrocatalysis-app-backup";
export const BACKUP_SCHEMA_VERSION = 2;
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

function validateSettings(value: unknown): string[] {
  if (!isRecord(value)) return ["data.settings 必须是对象"];
  const errors: string[] = [];
  if (value.theme !== undefined && value.theme !== "system" && value.theme !== "light" && value.theme !== "dark") {
    errors.push("data.settings.theme 无效");
  }
  if (value.curveR2WarningThreshold !== undefined) {
    errors.push(...hasFiniteNumber(value.curveR2WarningThreshold, "data.settings.curveR2WarningThreshold"));
    if (typeof value.curveR2WarningThreshold === "number" && (value.curveR2WarningThreshold <= 0 || value.curveR2WarningThreshold > 1)) {
      errors.push("data.settings.curveR2WarningThreshold 必须大于 0 且不超过 1");
    }
  }
  for (const [key, legacy = false] of [["reactionElectrolyteTemplates", false], ["oximeElectrolyteTemplates", true]] as const) {
    const templates = value[key];
    if (templates === undefined) continue;
    if (legacy) {
      if (!Array.isArray(templates)) {
        errors.push(`data.settings.${key} 必须是数组`);
        continue;
      }
      templates.forEach((item, index) => {
        if (!isRecord(item)) {
          errors.push(`data.settings.${key}[${index}] 必须是对象`);
          return;
        }
        errors.push(...hasString(item.id, `data.settings.${key}[${index}].id`));
        errors.push(...hasString(item.name, `data.settings.${key}[${index}].name`));
        errors.push(...hasString(item.text, `data.settings.${key}[${index}].text`));
      });
      continue;
    }
    if (!isRecord(templates)) {
      errors.push(`data.settings.${key} 必须是对象`);
      continue;
    }
    for (const owner of Object.keys(templates)) {
      if (!["no2-to-oxime", "no3-to-oxime", "no2-to-nh3", "no3-to-nh3"].includes(owner)) errors.push(`data.settings.${key}.${owner} 不是受支持的母版归属`);
    }
    for (const ownerId of ["no2-to-oxime", "no3-to-oxime", "no2-to-nh3", "no3-to-nh3"] as const) {
      const ownerTemplates = templates[ownerId];
      // Supported older backups contain only the two Oxime groups.
      if (ownerTemplates === undefined && ownerId.endsWith("nh3")) continue;
      if (!Array.isArray(ownerTemplates)) {
        errors.push(`data.settings.${key}.${ownerId} 必须是数组`);
        continue;
      }
      ownerTemplates.forEach((item, index) => {
        if (!isRecord(item)) {
          errors.push(`data.settings.${key}.${ownerId}[${index}] 必须是对象`);
          return;
        }
        errors.push(...hasString(item.id, `data.settings.${key}.${ownerId}[${index}].id`));
        errors.push(...hasString(item.name, `data.settings.${key}.${ownerId}[${index}].name`));
        errors.push(...hasString(item.text, `data.settings.${key}.${ownerId}[${index}].text`));
        if (item.hidden !== undefined) errors.push(...hasBoolean(item.hidden, `data.settings.${key}.${ownerId}[${index}].hidden`));
      });
      const ids = ownerTemplates.flatMap((item) => isRecord(item) && typeof item.id === "string" ? [item.id.trim()] : []);
      if (new Set(ids).size !== ids.length) errors.push(`data.settings.${key}.${ownerId} 存在重复母版 ID`);
    }
  }
  return errors;
}

function validateRevision(value: unknown, index: number): string[] {
  const path = `data.experimentRevisions[${index}]`;
  if (!isRecord(value)) return [`${path} 必须是对象`];
  const errors = [
    ...hasString(value.id, `${path}.id`),
    ...hasString(value.experimentId, `${path}.experimentId`),
    ...hasIsoDate(value.changedAt, `${path}.changedAt`),
  ];
  if (value.revisionNumber !== undefined) {
    if (typeof value.revisionNumber !== "number" || !Number.isInteger(value.revisionNumber) || value.revisionNumber < 1) errors.push(`${path}.revisionNumber 必须是正整数`);
  }
  if (value.noteUseSequence !== undefined && (!Number.isSafeInteger(value.noteUseSequence) || Number(value.noteUseSequence) < 1)) errors.push(`${path}.noteUseSequence 必须是安全正整数`);
  if (value.changedFields !== undefined && (!Array.isArray(value.changedFields) || value.changedFields.some((item) => typeof item !== "string"))) errors.push(`${path}.changedFields 必须是字符串数组`);
  if (value.actionType !== undefined && !["created", "edited", "restored", "imported"].includes(String(value.actionType))) errors.push(`${path}.actionType 无效`);
  for (const key of ["beforeSnapshot", "afterSnapshot", "previousData", "newData"] as const) {
    if (value[key] !== undefined) {
      errors.push(...validateRecord(value[key], 0, `${path}.${key}`));
      if (isRecord(value[key]) && value[key].id !== value.experimentId) errors.push(`${path}.${key}.id 与实验不匹配`);
    }
  }
  return errors;
}

export function normalizeSupportedBackup(value: unknown): BackupPayload | null {
  if (!isRecord(value)) return null;
  if (value.format === BACKUP_FORMAT && isRecord(value.data)) {
    return {
      ...(value as unknown as BackupPayload),
      data: {
        ...value.data,
        // Modern exports can still contain revision snapshots created by older builds.
        experimentRevisions: normalizeHistoricalRevisions(value.data.experimentRevisions),
      } as unknown as BackupData,
      // Early app exports omitted these two markers; the format itself is still
      // enough to identify the same backup contract. Explicit wrong values fail
      // validation below.
      app: value.app === undefined ? BACKUP_APP : value.app as typeof BACKUP_APP,
      backupVersion: value.backupVersion === undefined ? BACKUP_VERSION : value.backupVersion as number,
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
      databaseVersion: value.dataVersion as number,
      createdAt: typeof value.exportedAt === "string" ? value.exportedAt : new Date().toISOString(),
      includeDrafts: Array.isArray(value.drafts) && value.drafts.length > 0,
      data: {
        experiments: value.records.map(normalizeHistoricalRecordContainer) as ExperimentRecord[],
        standardCurves: (value.curves === undefined ? [] : value.curves) as StandardCurve[],
        experimentRevisions: normalizeHistoricalRevisions(value.revisions === undefined ? [] : value.revisions) as ExperimentRevision[],
        settings: {},
        reactionTemplates: (value.templates === undefined ? [] : value.templates) as ReactionTemplate[],
        drafts: value.drafts as ExperimentDraft[] | undefined,
      },
    };
  }
  return null;
}

function normalizeHistoricalRevisions(value: unknown): unknown {
  return Array.isArray(value) ? value.map((revision) => {
    if (!isRecord(revision)) return revision;
    return Object.fromEntries(Object.entries(revision).map(([key, snapshot]) => [key, ["beforeSnapshot", "afterSnapshot", "previousData", "newData"].includes(key) ? normalizeHistoricalRecordContainer(snapshot) : snapshot]));
  }) : value;
}

export function validateBackup(value: unknown): BackupValidation {
  const errors: string[] = [];
  const warnings: string[] = [];
  const payload = normalizeSupportedBackup(value);
  if (!payload) return { ok: false, errors: ["不是可识别的电催化实验备份文件"], warnings };
  if (payload.app !== BACKUP_APP) errors.push(`app 必须为 ${BACKUP_APP}`);
  if (payload.backupVersion !== BACKUP_VERSION) errors.push(`不支持 backupVersion ${payload.backupVersion ?? "未知"}`);
  if (payload.format !== BACKUP_FORMAT) errors.push(`format 必须为 ${BACKUP_FORMAT}`);
  if (payload.schemaVersion > BACKUP_SCHEMA_VERSION) errors.push(`备份 schemaVersion ${payload.schemaVersion} 高于当前支持版本 ${BACKUP_SCHEMA_VERSION}`);
  if (!Number.isInteger(payload.schemaVersion) || payload.schemaVersion < 1) errors.push("schemaVersion 无效");
  if (!payload.createdAt || Number.isNaN(Date.parse(payload.createdAt))) errors.push("createdAt 不是有效 ISO 日期");
  if (typeof payload.databaseVersion !== "number" || !Number.isInteger(payload.databaseVersion) || payload.databaseVersion < 1) errors.push("databaseVersion 无效");
  else if (payload.databaseVersion > DATABASE_VERSION) errors.push(`该备份来自更高版本的数据格式（databaseVersion ${payload.databaseVersion}），当前版本无法安全恢复`);
  if (typeof payload.includeDrafts !== "boolean") errors.push("includeDrafts 必须是布尔值");
  if (payload.databaseName !== DATABASE_NAME) warnings.push(`数据库名称为 ${payload.databaseName ?? "未知"}，当前数据库为 ${DATABASE_NAME}`);
  if (!isRecord(payload.data)) errors.push("data 必须是对象");
  if (isRecord(payload.data)) {
    if (payload.schemaVersion < 2 && containsPulseData(payload.data.experiments, payload.data.experimentRevisions, payload.data.drafts)) errors.push("包含脉冲配置的备份需要 schemaVersion 2，禁止降级丢失结构化字段");
    errors.push(...validateSettings(payload.data.settings));
    const labels = ["experiments", "standardCurves", "experimentRevisions", "reactionTemplates"] as const;
    const arraysValid = labels.every((label) => Array.isArray(payload.data[label])) && (!payload.includeDrafts || Array.isArray(payload.data.drafts));
    for (const label of labels) errors.push(...hasIds(payload.data[label], label));
    if (payload.data.drafts !== undefined || payload.includeDrafts) {
      errors.push(...hasIds(payload.data.drafts, "drafts"));
      if (Array.isArray(payload.data.drafts)) payload.data.drafts.forEach((draft, index) => errors.push(...validateInput(draft, `data.drafts[${index}]`, true)));
    }
    errors.push(...finiteNumbersOnly(payload.data));
    if (!arraysValid) return { ok: false, errors, warnings };
    const experiments = payload.data.experiments as ExperimentRecord[];
    const curves = payload.data.standardCurves as StandardCurve[];
    const revisions = payload.data.experimentRevisions as ExperimentRevision[];
    const templates = payload.data.reactionTemplates as ReactionTemplate[];
      experiments.forEach((record, index) => errors.push(...validateRecord(record, index)));
      curves.forEach((curve, index) => errors.push(...validateCurve(curve, index)));
    const currentGroups = new Set<string>();
    for (const curve of curves) {
      if (!isRecord(curve)) continue;
      const type = inferCurveType(curve);
      // Preserve legacy builtin current inference, without rewriting incoming curves.
      const current = curve.isDefault ?? curve.id === defaultStandardCurves.find(item => item.type === type)?.id;
      if (!current) continue;
      const peak = type === "oxime" ? oximeNmrPeakForCurve({ ...curve, type }) : null;
      if (type === "oxime" && peak === null) {
        errors.push("当前肟标曲缺少可识别的峰位，无法确定 selection group");
        continue;
      }
      const group = `${type}:${peak ?? ""}`;
      if (currentGroups.has(group)) errors.push(`标曲组 ${group} 存在多个 current/当前标曲，无法安全恢复`);
      currentGroups.add(group);
    }
      revisions.forEach((revision, index) => errors.push(...validateRevision(revision, index)));
      templates.forEach((template, index) => errors.push(...validateTemplate(template, index)));
    const curveIds = new Set(curves.filter(isRecord).map((curve) => curve.id));
    const templateIds = new Set(templates.filter(isRecord).map((template) => template.id));
    if (Array.isArray(payload.data.drafts)) payload.data.drafts.forEach((draft, index) => {
      if (!isRecord(draft)) return;
      if (!templateIds.has(draft.reactionTemplateId)) errors.push(`data.drafts[${index}].reactionTemplateId 引用了不存在的反应模板`);
      if (draft.standardCurveId !== undefined && !curveIds.has(draft.standardCurveId)) errors.push(`data.drafts[${index}].standardCurveId 引用了不存在的标曲`);
    });
    templates.forEach((template, index) => {
      if (isRecord(template) && typeof template.standardCurveId === "string" && !curveIds.has(template.standardCurveId)) errors.push(`data.reactionTemplates[${index}] 引用了不存在的标曲 ${template.standardCurveId}`);
    });
    experiments.forEach((record, index) => {
      if (isRecord(record) && typeof record.reactionTemplateId === "string" && !templateIds.has(record.reactionTemplateId)) errors.push(`data.experiments[${index}] 引用了不存在的反应模板 ${record.reactionTemplateId}`);
    });
    const recordExperimentIds = experiments
      .map((record) => (isRecord(record) && typeof record.experimentId === "string" ? record.experimentId.trim() : undefined))
      .filter((id): id is string => Boolean(id));
    const duplicateExperimentIds = recordExperimentIds.filter((id, index) => recordExperimentIds.indexOf(id) !== index);
    if (duplicateExperimentIds.length) errors.push(`data.experiments 存在重复实验编号：${Array.from(new Set(duplicateExperimentIds)).join(", ")}`);
    const experimentIds = new Set(experiments.filter(isRecord).map((record) => record.id));
    revisions.forEach((revision, index) => {
      if (isRecord(revision) && typeof revision.experimentId === "string" && !experimentIds.has(revision.experimentId)) errors.push(`data.experimentRevisions[${index}] 引用了不存在的实验 ${revision.experimentId}`);
    });
    const revisionKeys = revisions
      .map((revision) => isRecord(revision) && revision.revisionNumber !== undefined ? `${revision.experimentId}:${revision.revisionNumber}` : null)
      .filter((key): key is string => Boolean(key));
    const duplicateRevisionKeys = revisionKeys.filter((key, index) => revisionKeys.indexOf(key) !== index);
    if (duplicateRevisionKeys.length) errors.push(`data.experimentRevisions 存在重复实验版本号：${Array.from(new Set(duplicateRevisionKeys)).join(", ")}`);
    if (!curves.length) warnings.push("备份中没有标准曲线");
    if (!experiments.length) warnings.push("备份中没有实验记录");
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
    schemaVersion: containsPulseData(params.records, params.revisions, includeDrafts ? params.drafts : undefined) ? BACKUP_SCHEMA_VERSION : 1,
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

/** Schema 2 makes schema-1 readers fail closed, including when pulse data survives only in revisions. */
function containsPulseData(records: unknown, revisions: unknown, drafts: unknown): boolean {
  const hasPulse = (record: unknown): boolean => isRecord(record) && (record.pulseConfig !== undefined || isRecord(record.inputSnapshot) && record.inputSnapshot.pulseConfig !== undefined || isRecord(record.calculationSnapshot) && isRecord(record.calculationSnapshot.inputs) && record.calculationSnapshot.inputs.pulseConfig !== undefined);
  return Array.isArray(records) && records.some(hasPulse)
    || Array.isArray(revisions) && revisions.some(revision => isRecord(revision) && ["beforeSnapshot", "afterSnapshot", "previousData", "newData"].some(key => hasPulse(revision[key])))
    || Array.isArray(drafts) && drafts.some(hasPulse);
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

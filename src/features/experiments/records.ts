import { calculateNitriteByproduct, nitriteCurveFromSnapshot, nitriteSnapshotFromCurve } from "@/src/calculations/nitriteByproduct";
import { calculateExperimentReplicates, getInputSignalValues, normalizeLegacyRecord, signalStatistics, validSignalValues } from "@/src/calculations/replicates";
import { buildParameterSnapshot } from "@/src/features/experiments/snapshots";
import type { ExperimentInput, ExperimentRecord, ExperimentRevision } from "@/src/types/domain";

export type RevisionActionType = NonNullable<ExperimentRevision["actionType"]>;

const FIELD_LABELS: Record<string, string> = {
  catalystName: "催化剂名称",
  reactionTemplateId: "反应类型",
  potentialV: "测试电位",
  durationSeconds: "测试时间",
  chargeC: "总电荷 Q",
  signalValues: "检测信号",
  nitriteSignalValues: "NO₂⁻检测信号",
  dilutionFactor: "稀释倍数",
  electrolyteVolumeMl: "电解液体积",
  electrodeAreaCm2: "电极面积",
  standardCurve: "标准曲线",
  result: "计算结果",
};

export const calculationRevisionFields = new Set([
  "reactionTemplateId",
  "potentialV",
  "durationSeconds",
  "chargeC",
  "signalValues",
  "nitriteSignalValues",
  "dilutionFactor",
  "electrolyteVolumeMl",
  "electrodeAreaCm2",
  "standardCurve",
]);

export function cloneExperimentSnapshot(record: ExperimentRecord): ExperimentRecord {
  return JSON.parse(JSON.stringify(record)) as ExperimentRecord;
}

function valueChanged(before: unknown, after: unknown): boolean {
  return JSON.stringify(before) !== JSON.stringify(after);
}

export function changedExperimentFields(before: ExperimentRecord, after: ExperimentRecord): string[] {
  const fields: string[] = [];
  if (valueChanged(before.catalystName, after.catalystName)) fields.push("catalystName");
  if (valueChanged(before.reactionTemplateId, after.reactionTemplateId)) fields.push("reactionTemplateId");
  if (valueChanged(before.potentialV, after.potentialV)) fields.push("potentialV");
  if (valueChanged(before.durationSeconds, after.durationSeconds)) fields.push("durationSeconds");
  if (valueChanged(before.chargeC, after.chargeC)) fields.push("chargeC");
  if (valueChanged(before.signalValues, after.signalValues)) fields.push("signalValues");
  if (valueChanged(before.nitriteByproduct?.signalValues, after.nitriteByproduct?.signalValues)) fields.push("nitriteSignalValues");
  if (valueChanged(before.parameterSnapshot.template.dilutionFactor, after.parameterSnapshot.template.dilutionFactor)) fields.push("dilutionFactor");
  if (valueChanged(before.parameterSnapshot.template.electrolyteVolumeMl, after.parameterSnapshot.template.electrolyteVolumeMl)) fields.push("electrolyteVolumeMl");
  if (valueChanged(before.parameterSnapshot.template.electrodeAreaCm2, after.parameterSnapshot.template.electrodeAreaCm2)) fields.push("electrodeAreaCm2");
  if (valueChanged(before.parameterSnapshot.standardCurveSnapshot, after.parameterSnapshot.standardCurveSnapshot)) fields.push("standardCurve");
  if (valueChanged(before.resultSnapshot, after.resultSnapshot) || valueChanged(before.resultSummary, after.resultSummary)) fields.push("result");
  return fields;
}

export function displayChangedFields(fields: string[] | undefined): string[] {
  return (fields ?? []).map((field) => FIELD_LABELS[field] ?? field);
}

export function requiresRevisionReason(fields: string[] | undefined): boolean {
  return (fields ?? []).some((field) => calculationRevisionFields.has(field));
}

export function revisionBelongsToExperiment(revision: ExperimentRevision, experimentId: string): boolean {
  return revision.experimentId === experimentId;
}

export function buildCopiedExperimentInput(record: ExperimentRecord, standardCurveId?: string): ExperimentInput {
  const source = normalizeLegacyRecord(record);
  return {
    reactionTemplateId: source.reactionTemplateId,
    standardCurveId,
    catalystName: source.catalystName,
    potentialV: source.potentialV,
    durationSeconds: source.durationSeconds,
    chargeC: null,
    signalValues: [null],
    signalValue: null,
    nitriteByproduct: source.inputSnapshot.nitriteByproduct
      ? { ...source.inputSnapshot.nitriteByproduct, signalValues: [null], signalValue: null }
      : undefined,
    sourceExperimentId: source.id,
    parameterOverrides: {
      dilutionFactor: source.parameterSnapshot.dilutionFactor ?? source.parameterSnapshot.template.dilutionFactor,
      electrolyteVolumeMl: source.parameterSnapshot.electrolyteVolumeMl ?? source.parameterSnapshot.template.electrolyteVolumeMl,
      electrodeAreaCm2: source.parameterSnapshot.electrodeAreaCm2 ?? source.parameterSnapshot.template.electrodeAreaCm2,
      voltageReference: source.parameterSnapshot.voltageReference ?? source.parameterSnapshot.template.voltageReference,
      nitriteByproductDilutionFactor: source.parameterSnapshot.template.nitriteByproductDilutionFactor,
    },
  };
}

export function buildRevision(params: {
  id: string;
  experimentId: string;
  revisionNumber: number;
  actionType: RevisionActionType;
  changedAt: string;
  changeReason?: string;
  beforeSnapshot?: ExperimentRecord;
  afterSnapshot: ExperimentRecord;
  changedFields?: string[];
  appVersion?: string;
  buildId?: string;
}): ExperimentRevision {
  const before = params.beforeSnapshot ? cloneExperimentSnapshot(params.beforeSnapshot) : undefined;
  const after = cloneExperimentSnapshot(params.afterSnapshot);
  return {
    id: params.id,
    experimentId: params.experimentId,
    revisionNumber: params.revisionNumber,
    actionType: params.actionType,
    changedAt: params.changedAt,
    changeReason: params.changeReason?.trim() || undefined,
    changedFields: params.changedFields ?? [],
    beforeSnapshot: before,
    afterSnapshot: after,
    previousData: before,
    newData: after,
    appVersion: params.appVersion,
    buildId: params.buildId,
  };
}

export function validateCompleteInput(input: ExperimentInput): string {
  if (!input.catalystName.trim()) return "请输入催化剂名称";
  if (input.potentialV === null) return "请输入测试电压";
  if (input.durationSeconds === null) return "请输入测试时间";
  if (input.chargeC === null) return "请输入总电荷量";
  return "";
}

function getNitriteValues(input: ExperimentInput): number[] {
  const nitrite = input.nitriteByproduct;
  if (!nitrite?.enabled) return [];
  const values = validSignalValues(nitrite.signalValues);
  if (values.length) return values;
  return nitrite.signalValue === null || nitrite.signalValue === undefined ? [] : [nitrite.signalValue];
}

export function buildUpdatedRecord(params: {
  previous: ExperimentRecord;
  nextInput: ExperimentInput;
  now: string;
  revisionId: string;
  revisionNumber?: number;
  changeReason?: string;
  appVersion?: string;
  buildId?: string;
}): { updated: ExperimentRecord; revision: ExperimentRevision } {
  const { previous, nextInput, now, revisionId, revisionNumber = previous.revisionCount + 2, changeReason, appVersion, buildId } = params;
  const validationError = validateCompleteInput(nextInput);
  if (validationError) throw new Error(validationError);
  if (nextInput.potentialV === null || nextInput.durationSeconds === null || nextInput.chargeC === null) {
    throw new Error("请补全实验数据");
  }

  const hasPrimarySignal = getInputSignalValues(nextInput).length > 0;
  const nitriteValues = getNitriteValues(nextInput);
  if (!hasPrimarySignal && !nitriteValues.length) throw new Error("请至少输入 NH₃或NO₂⁻检测信号");

  const calculation = hasPrimarySignal
    ? calculateExperimentReplicates({
        input: nextInput,
        template: previous.parameterSnapshot.template,
        standardCurve: previous.parameterSnapshot.standardCurve,
      })
    : null;
  if (hasPrimarySignal && !calculation) throw new Error("请检查 NH₃检测输入");

  const catalystName = nextInput.catalystName.trim();
  const nitriteInput = nextInput.nitriteByproduct;
  const nitriteCurve =
    nitriteCurveFromSnapshot(previous.parameterSnapshot.nitriteCurveSnapshot) ??
    nitriteCurveFromSnapshot(previous.nitriteByproduct?.standardCurveSnapshot);
  const nitriteByproduct =
    previous.parameterSnapshot.template.id === "no3-to-nh3" && nitriteInput?.enabled
      ? calculateNitriteByproduct({
          signalValues: nitriteValues,
          signalStatistics: signalStatistics(nitriteValues),
          chargeC: nextInput.chargeC ?? previous.chargeC,
          template: previous.parameterSnapshot.template,
          curve: nitriteCurve,
          dilutionFactor:
            nitriteInput.dilutionFactor ??
            previous.parameterSnapshot.nitriteByproductSnapshot?.dilutionFactor ??
            previous.parameterSnapshot.template.nitriteByproductDilutionFactor ??
            1,
          nh3FaradaicEfficiencyPercent: calculation?.result.faradaicEfficiencyPercent ?? null,
        })
      : undefined;
  if (nitriteInput?.enabled && nitriteValues.length && !nitriteByproduct?.resultSummary) {
    throw new Error(nitriteByproduct?.errorMessage ?? "请检查 NO₂⁻检测输入");
  }
  const anomalyFlags = Array.from(new Set([...(calculation?.result.anomalyFlags ?? []), ...(nitriteByproduct?.anomalies ?? [])]));
  const nitriteByproductSnapshot = nitriteInput?.enabled
    ? nitriteSnapshotFromCurve({
        enabled: true,
        dilutionFactor: nitriteByproduct?.dilutionFactor ?? nitriteInput.dilutionFactor ?? 1,
        curve: nitriteCurve,
      })
    : undefined;
  const updated: ExperimentRecord = {
    ...previous,
    catalystName,
    potentialV: nextInput.potentialV,
    durationSeconds: nextInput.durationSeconds,
    chargeC: nextInput.chargeC,
    signalValues: calculation?.signalValues ?? [],
    signalValue: calculation?.signalValues[0],
    signalStatistics: calculation?.signalStatistics ?? signalStatistics([]),
    replicateResults: calculation?.replicateResults ?? [],
    resultSummary: calculation?.resultSummary,
    updatedAt: now,
    status: anomalyFlags.length ? "needsReview" : "normal",
    anomalyFlags,
    inputSnapshot: {
      ...nextInput,
      catalystName,
      signalValues: calculation?.signalValues ?? [],
      signalValue: calculation?.signalValues[0] ?? null,
    },
    parameterSnapshot: buildParameterSnapshot({
      template: previous.parameterSnapshot.template,
      standardCurve: previous.parameterSnapshot.standardCurve,
      calculatedAt: now,
      nitriteCurve,
      nitriteByproductSnapshot,
    }),
    resultSnapshot: calculation?.result ?? null,
    nitriteByproduct,
    revisionCount: previous.revisionCount + 1,
  };

  const fields = changedExperimentFields(previous, updated);
  return {
    updated,
    revision: buildRevision({
      id: revisionId,
      experimentId: previous.id,
      revisionNumber,
      actionType: "edited",
      changedAt: now,
      changeReason,
      beforeSnapshot: previous,
      afterSnapshot: updated,
      changedFields: fields,
      appVersion,
      buildId,
    }),
  };
}

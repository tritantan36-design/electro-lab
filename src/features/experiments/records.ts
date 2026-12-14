import { calculateNitriteByproduct, nitriteCurveFromSnapshot, nitriteSnapshotFromCurve } from "@/src/calculations/nitriteByproduct";
import { calculateExperimentReplicates, getInputSignalValues, normalizeLegacyRecord, signalStatistics, validSignalValues } from "@/src/calculations/replicates";
import { buildCalculationSnapshot, buildParameterSnapshot } from "@/src/features/experiments/snapshots";
import type { ExperimentInput, ExperimentRecord, ExperimentRevision, ExperimentTestMode, NitriteByproductInput } from "@/src/types/domain";
import { buildExperimentProvenance } from "@/src/versioning/provenance";
import { isPulseConfig, samePulse, recordPulseError } from "./pulse";

export function normalizeTestNote(value: string | undefined): string | undefined {
  return value?.trim() ? value : undefined;
}

export type RevisionActionType = NonNullable<ExperimentRevision["actionType"]>;

const FIELD_LABELS: Record<string, string> = {
  catalystName: "催化剂名称",
  testNote: "测试备注",
  pulseConfig: "脉冲设定",
  reactionTemplateId: "反应类型",
  potentialV: "测试电位",
  durationSeconds: "测试时间",
  chargeC: "总电荷 Q",
  signalValues: "检测信号",
  nitriteSignalValues: "NO₂⁻检测信号",
  additionalAnalytes: "附加分析物",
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
  "additionalAnalytes",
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
  if (normalizeTestNote(before.testNote) !== normalizeTestNote(after.testNote)) fields.push("testNote");
  if (!samePulse(before.pulseConfig, after.pulseConfig)) fields.push("pulseConfig");
  if (valueChanged(before.catalystName, after.catalystName)) fields.push("catalystName");
  if (valueChanged(before.reactionTemplateId, after.reactionTemplateId)) fields.push("reactionTemplateId");
  if (valueChanged(before.potentialV, after.potentialV)) fields.push("potentialV");
  if (valueChanged(before.durationSeconds, after.durationSeconds)) fields.push("durationSeconds");
  if (valueChanged(before.chargeC, after.chargeC)) fields.push("chargeC");
  if (valueChanged(before.signalValues, after.signalValues)) fields.push("signalValues");
  if (valueChanged(before.nitriteByproduct?.signalValues, after.nitriteByproduct?.signalValues)) fields.push("nitriteSignalValues");
  if (valueChanged(before.additionalAnalytes, after.additionalAnalytes)) fields.push("additionalAnalytes");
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
  if (recordPulseError(source)) throw new Error("原脉冲配置损坏，请先修复");
  return {
    reactionTemplateId: source.reactionTemplateId,
    testMode: source.testMode ?? source.inputSnapshot.testMode,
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
    additionalAnalytes: source.inputSnapshot.additionalAnalytes?.map((item) => ({
      ...item,
      signalValues: [null],
      signalValue: null,
    })),
    sourceExperimentId: source.id,
    testNote: source.testNote,
    pulseConfig: source.pulseConfig ? { ...source.pulseConfig } : undefined,
    experimentalConditions: structuredClone(source.experimentalConditions ?? source.inputSnapshot.experimentalConditions ?? {}),
    parameterOverrides: {
      dilutionFactor: source.parameterSnapshot.dilutionFactor ?? source.parameterSnapshot.template.dilutionFactor,
      electrolyteVolumeMl: source.parameterSnapshot.electrolyteVolumeMl ?? source.parameterSnapshot.template.electrolyteVolumeMl,
      electrodeAreaCm2: source.parameterSnapshot.electrodeAreaCm2 ?? source.parameterSnapshot.template.electrodeAreaCm2,
      voltageReference: source.parameterSnapshot.voltageReference ?? source.parameterSnapshot.template.voltageReference,
      nitriteByproductDilutionFactor: source.parameterSnapshot.template.nitriteByproductDilutionFactor,
    },
  };
}

/** Builds a clean next-experiment draft without carrying any measured or calculated values. */
export function buildContinuationExperimentInput(
  record: ExperimentRecord,
  testMode: ExperimentTestMode,
): ExperimentInput {
  const source = normalizeLegacyRecord(record);
  const snapshot = source.inputSnapshot;
  const saved = source.parameterSnapshot;
  const nitrite = saved.nitriteByproductSnapshot;
  return {
    reactionTemplateId: source.reactionTemplateId,
    testMode,
    standardCurveId: snapshot.standardCurveId ?? source.parameterSnapshot.standardCurveSnapshot?.standardCurveId ?? source.parameterSnapshot.standardCurveId ?? source.parameterSnapshot.standardCurve?.id,
    parameterOverrides: {
      dilutionFactor: source.parameterSnapshot.dilutionFactor ?? source.parameterSnapshot.template.dilutionFactor,
      electrolyteVolumeMl: source.parameterSnapshot.electrolyteVolumeMl ?? source.parameterSnapshot.template.electrolyteVolumeMl,
      electrodeAreaCm2: source.parameterSnapshot.electrodeAreaCm2 ?? source.parameterSnapshot.template.electrodeAreaCm2,
      voltageReference: source.parameterSnapshot.voltageReference ?? source.parameterSnapshot.template.voltageReference,
      replicateRsdWarningPercent: saved.template.replicateRsdWarningPercent,
      nitriteByproductDilutionFactor: nitrite?.dilutionFactor ?? saved.nitriteDilutionFactor ?? saved.template.nitriteByproductDilutionFactor,
      ...structuredClone(snapshot.parameterOverrides ?? {}),
    },
    testNote: source.testNote ?? snapshot.testNote,
    catalystName: source.catalystName,
    potentialV: null,
    durationSeconds: testMode === "constant_time" ? snapshot.durationSeconds ?? null : null,
    chargeC: testMode === "constant_charge" ? snapshot.chargeC ?? null : null,
    signalValues: [null],
    signalValue: null,
    nitriteByproduct: snapshot.nitriteByproduct
      ? {
          ...snapshot.nitriteByproduct,
          standardCurveId: snapshot.nitriteByproduct.standardCurveId ?? nitrite?.standardCurveId ?? saved.nitriteCurveId,
          dilutionFactor: snapshot.nitriteByproduct.dilutionFactor ?? nitrite?.dilutionFactor ?? saved.nitriteDilutionFactor,
          signalValues: [null], signalValue: null,
        }
      : undefined,
    additionalAnalytes: snapshot.additionalAnalytes?.map((item) => {
      const effective = saved.additionalAnalyteSnapshots?.find(entry => entry.analyte === item.analyte);
      return {
        ...item,
        standardCurveId: item.standardCurveId ?? effective?.standardCurveId ?? effective?.standardCurveSnapshot?.standardCurveId,
        dilutionFactor: item.dilutionFactor ?? effective?.dilutionFactor,
        signalValues: [null], signalValue: null,
      };
    }),
    experimentalConditions: structuredClone(source.experimentalConditions ?? snapshot.experimentalConditions ?? {}),
  };
}

/** Builds a new draft from a record without changing the source record or its revisions. */
export function buildDerivedExperimentInput(record: ExperimentRecord): ExperimentInput {
  const source = normalizeLegacyRecord(record);
  if (recordPulseError(source)) throw new Error("原脉冲配置损坏，请先通过统一编辑修复");
  const saved = source.parameterSnapshot;
  const savedTemplate = saved.template;
  const curveId = saved.standardCurveSnapshot?.standardCurveId ?? saved.standardCurveId ?? saved.standardCurve?.id;
  if (!curveId || !savedTemplate) throw new Error("原实验缺少保存时的标曲或模板参数，不能自动派生；请重新选择参数创建实验");
  return {
    ...source.inputSnapshot,
    reactionTemplateId: source.reactionTemplateId,
    testMode: source.testMode ?? source.inputSnapshot.testMode,
    catalystName: source.catalystName,
    potentialV: source.potentialV,
    durationSeconds: source.durationSeconds,
    chargeC: source.chargeC,
    signalValues: [...source.signalValues],
    signalValue: source.signalValues[0] ?? null,
    sourceExperimentId: source.id,
    testNote: source.testNote,
    pulseConfig: source.pulseConfig ? { ...source.pulseConfig } : undefined,
    standardCurveId: curveId,
    parameterOverrides: {
      dilutionFactor: saved.dilutionFactor ?? savedTemplate.dilutionFactor,
      electrolyteVolumeMl: saved.electrolyteVolumeMl ?? savedTemplate.electrolyteVolumeMl,
      electrodeAreaCm2: saved.electrodeAreaCm2 ?? savedTemplate.electrodeAreaCm2,
      voltageReference: saved.voltageReference ?? savedTemplate.voltageReference,
      replicateRsdWarningPercent: savedTemplate.replicateRsdWarningPercent,
      nitriteByproductDilutionFactor: saved.nitriteByproductSnapshot?.dilutionFactor ?? saved.nitriteDilutionFactor ?? savedTemplate.nitriteByproductDilutionFactor,
    },
    nitriteByproduct: source.inputSnapshot.nitriteByproduct ? {
      ...structuredClone(source.inputSnapshot.nitriteByproduct),
      standardCurveId: saved.nitriteCurveSnapshot?.standardCurveId ?? saved.nitriteByproductSnapshot?.standardCurveId ?? saved.nitriteCurveId ?? source.inputSnapshot.nitriteByproduct.standardCurveId,
      dilutionFactor: saved.nitriteByproductSnapshot?.dilutionFactor ?? saved.nitriteDilutionFactor ?? source.inputSnapshot.nitriteByproduct.dilutionFactor,
    } : undefined,
    additionalAnalytes: source.inputSnapshot.additionalAnalytes?.map(item => {
      const snapshot = saved.additionalAnalyteSnapshots?.find(snapshot => snapshot.analyte === item.analyte);
      return { ...structuredClone(item), standardCurveId: snapshot?.standardCurveSnapshot?.standardCurveId ?? snapshot?.standardCurveId ?? item.standardCurveId, dilutionFactor: snapshot?.dilutionFactor ?? item.dilutionFactor };
    }),
    experimentalConditions: structuredClone(source.inputSnapshot.experimentalConditions ?? source.experimentalConditions ?? {}),
  };
}

/** Enables NO₂⁻ input while retaining values carried by a legacy or derived draft. */
export function enableNitriteByproductInput(
  current: NitriteByproductInput | undefined,
  standardCurveId?: string,
): NitriteByproductInput {
  return {
    enabled: true,
    signalValues: current?.signalValues ?? [null],
    signalValue: current?.signalValue ?? null,
    dilutionFactor: current?.dilutionFactor ?? 1000,
    standardCurveId: current?.standardCurveId ?? standardCurveId,
  };
}

export type SourceRecordResolution =
  | { state: "none" }
  | { state: "available"; record: ExperimentRecord }
  | { state: "missing" };

/** Resolves only the direct parent so derived records can be traced one level at a time. */
export function resolveSourceRecord(record: ExperimentRecord, records: ExperimentRecord[]): SourceRecordResolution {
  if (!record.derivedFromRecordId) return { state: "none" };
  const source = records.find((item) => item.id === record.derivedFromRecordId);
  return source && !source.deletedAt ? { state: "available", record: source } : { state: "missing" };
}

/** Opens only a resolved direct parent and preserves the current detail for Back navigation. */
export function openSourceRecordDetail(params: {
  current: ExperimentRecord;
  stack: ExperimentRecord[];
  sourceId: string;
  records: ExperimentRecord[];
}): { selected: ExperimentRecord; stack: ExperimentRecord[] } | null {
  const source = params.records.find((item) => item.id === params.sourceId && !item.deletedAt);
  return source ? { selected: source, stack: [...params.stack, params.current] } : null;
}

/** Pops one detail level; a null selection means return to the Records list. */
export function backFromRecordDetail(stack: ExperimentRecord[]): { selected: ExperimentRecord | null; stack: ExperimentRecord[] } {
  const selected = stack.at(-1) ?? null;
  return { selected, stack: selected ? stack.slice(0, -1) : stack };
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
  if (input.pulseConfig !== undefined && (!isPulseConfig(input.pulseConfig) || input.pulseConfig.reductionPotentialV !== input.potentialV)) return "请检查脉冲参数与主测试电位";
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
          durationSeconds: nextInput.durationSeconds ?? previous.durationSeconds,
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
  const inputSnapshot: ExperimentInput = {
    ...nextInput,
    catalystName,
    signalValues: calculation?.signalValues ?? [],
    signalValue: calculation?.signalValues[0] ?? null,
  };
  const parameterSnapshot = buildParameterSnapshot({
    template: previous.parameterSnapshot.template,
    standardCurve: previous.parameterSnapshot.standardCurve,
    calculatedAt: now,
    nitriteCurve,
    nitriteByproductSnapshot,
  });
  const calculationSnapshot = buildCalculationSnapshot({
    inputSnapshot,
    parameterSnapshot,
    resultSnapshot: calculation?.result ?? null,
    resultSummary: calculation?.resultSummary,
    nitriteByproduct,
    additionalAnalytes: previous.additionalAnalytes,
    sourceSnapshot: previous.sourceSnapshot,
    calculatedAt: now,
  });
  const updated: ExperimentRecord = {
    ...previous,
    testNote: normalizeTestNote(nextInput.testNote),
    pulseConfig: nextInput.pulseConfig ? { ...nextInput.pulseConfig } : undefined,
    creationProvenance: previous.creationProvenance ?? previous.provenance,
    calculationProvenance: buildExperimentProvenance(previous.parameterSnapshot.template.product),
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
    inputSnapshot,
    parameterSnapshot,
    resultSnapshot: calculation?.result ?? null,
    calculationSnapshot,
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

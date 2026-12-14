import { additionalAnalyteSnapshot, getAdditionalAnalyteInput, getAdditionalAnalyteSignalValues } from "@/src/calculations/additionalAnalytes";
import { nitriteSnapshotFromCurve } from "@/src/calculations/nitriteByproduct";
import { getInputSignalValues, signalStatistics, validSignalValues } from "@/src/calculations/replicates";
import {
  persistNewExperimentRecord,
  runExperimentRestoreTransaction,
  reviseExperimentRecord,
} from "@/src/database/repositories/experimentRepository";
import { normalizeElectrolyte } from "@/src/features/experiments/electrolytes";
import { attachContinuationPulse } from "@/src/application/pulseDraft";
import { isPulseConfig, samePulse, recordPulseError } from "@/src/features/experiments/pulse";
import type { PulseConfig } from "@/src/types/domain";
import { normalizeHistoricalRecordContainer, validateRecord } from "@/src/validation/recordValidation";
import {
  buildContinuationExperimentInput,
  buildDerivedExperimentInput,
  buildRevision,
  changedExperimentFields,
  cloneExperimentSnapshot,
  normalizeTestNote,
  revisionBelongsToExperiment,
  validateCompleteInput,
} from "@/src/features/experiments/records";
import { buildCalculationSnapshot, buildParameterSnapshot, buildSourceSnapshot } from "@/src/features/experiments/snapshots";
import type {
  AdditionalAnalyteResult,
  AdditionalAnalyteInput,
  AnomalyFlag,
  CalculationResult,
  ExperimentInput,
  ExperimentRecord,
  ExperimentTestMode,
  NitriteByproductResult,
  ReactionTemplate,
  ReplicateResult,
  ResultSummary,
  SignalStatistics,
  StandardCurve,
} from "@/src/types/domain";
import { createId } from "@/src/utils/id";
import { buildExperimentProvenance } from "@/src/versioning/provenance";

export interface ApplicationCommandResult {
  ok: boolean;
  message: string;
  record?: ExperimentRecord;
}

export interface ExperimentReplicateCalculation {
  signalValues: number[];
  signalStatistics: SignalStatistics;
  replicateResults: ReplicateResult[];
  resultSummary: ResultSummary;
  result: CalculationResult;
}

export interface SaveExperimentCommand {
  input: ExperimentInput;
  template: ReactionTemplate;
  curve: StandardCurve;
  nitriteCurve: StandardCurve | null;
  records: ExperimentRecord[];
  replicateCalculation: ExperimentReplicateCalculation | null;
  result: CalculationResult | null;
  calculationError: string | null;
  nitriteByproductCalculation: NitriteByproductResult | null;
  ammoniaAdditionalInput: AdditionalAnalyteInput | undefined;
  ammoniaAdditionalCalculation: AdditionalAnalyteResult | null;
  isNitriteByproductApplicable: boolean;
  isAmmoniaAdditionalAnalyteApplicable: boolean;
  appVersion: string;
  buildId: string;
  draftId: string;
}

function nitriteSignalValues(input: ExperimentInput): number[] {
  const nitrite = input.nitriteByproduct;
  if (!nitrite?.enabled) return [];
  const values = validSignalValues(nitrite.signalValues);
  if (values.length) return values;
  return nitrite.signalValue === null || nitrite.signalValue === undefined ? [] : [nitrite.signalValue];
}

function hasAnyDetectedProductSignal(input: ExperimentInput, template: ReactionTemplate): boolean {
  return getInputSignalValues(input).length > 0 ||
    (template.id === "no3-to-nh3" && nitriteSignalValues(input).length > 0) ||
    (template.product === "oxime" && getAdditionalAnalyteSignalValues(getAdditionalAnalyteInput(input, "ammonia")).length > 0);
}

function uniqueFlags(flags: AnomalyFlag[]): AnomalyFlag[] {
  return Array.from(new Set(flags));
}

/** Saves the immutable experiment snapshot and initial revision. This service has no React or UI dependencies. */
export async function saveExperiment(command: SaveExperimentCommand): Promise<ApplicationCommandResult> {
  const validationError = validateCompleteInput(command.input);
  const catalystName = command.input.catalystName.trim();
  if (validationError) return { ok: false, message: validationError };
  if (command.input.potentialV === null) return { ok: false, message: "请输入测试电压" };
  if (command.input.durationSeconds === null) return { ok: false, message: "请输入测试时间" };
  if (command.input.chargeC === null) return { ok: false, message: "请输入总电荷量" };
  if (!hasAnyDetectedProductSignal(command.input, command.template)) return { ok: false, message: "请至少输入一种产物检测信号" };

  const hasPrimarySignal = getInputSignalValues(command.input).length > 0;
  const nitriteHasSignal = nitriteSignalValues(command.input).length > 0;
  const ammoniaHasSignal = getAdditionalAnalyteSignalValues(command.ammoniaAdditionalInput).length > 0;
  if (hasPrimarySignal && (!command.replicateCalculation || !command.result)) return { ok: false, message: command.calculationError || "请检查主产物检测输入" };
  if (nitriteHasSignal && command.input.nitriteByproduct?.enabled && !command.nitriteByproductCalculation?.resultSummary) {
    return { ok: false, message: command.nitriteByproductCalculation?.errorMessage || "请检查 NO₂⁻检测输入" };
  }
  if (ammoniaHasSignal && command.ammoniaAdditionalInput?.enabled && !command.ammoniaAdditionalCalculation?.resultSummary) {
    return { ok: false, message: command.ammoniaAdditionalCalculation?.errorMessage || "请检查 NH₃ 检测输入" };
  }

  const nitriteEnabled = Boolean(command.isNitriteByproductApplicable && command.input.nitriteByproduct?.enabled);
  const ammoniaEnabled = Boolean(command.isAmmoniaAdditionalAnalyteApplicable && command.ammoniaAdditionalInput?.enabled);
  const allAnomalyFlags = uniqueFlags([
    ...(command.result?.anomalyFlags ?? []),
    ...(command.nitriteByproductCalculation?.anomalies ?? []),
    ...(command.ammoniaAdditionalCalculation?.anomalies ?? []),
  ]);
  const now = new Date().toISOString();
  const nitriteParameterSnapshot = nitriteEnabled
    ? nitriteSnapshotFromCurve({
        enabled: true,
        dilutionFactor: command.nitriteByproductCalculation?.dilutionFactor ?? command.template.nitriteByproductDilutionFactor ?? 1,
        curve: command.nitriteCurve,
      })
    : undefined;
  const sourceRecord = command.input.sourceExperimentId
    ? command.records.find((item) => item.id === command.input.sourceExperimentId)
    : undefined;
  const sourceSnapshot = sourceRecord ? buildSourceSnapshot(sourceRecord, now) : undefined;
  const inputSnapshot: ExperimentInput = {
    ...command.input,
    testMode: command.input.testMode ?? "constant_time",
    standardCurveId: command.curve.id,
    catalystName,
    signalValues: command.replicateCalculation?.signalValues ?? [],
    signalValue: command.replicateCalculation?.signalValues[0] ?? null,
    additionalAnalytes: ammoniaEnabled && command.ammoniaAdditionalCalculation
      ? [{
          ...command.ammoniaAdditionalInput!,
          signalValues: command.ammoniaAdditionalCalculation.signalValues,
          signalValue: command.ammoniaAdditionalCalculation.signalValues[0] ?? null,
        }]
      : undefined,
    experimentalConditions: { electrolyte: normalizeElectrolyte(command.input.experimentalConditions?.electrolyte) },
  };
  const parameterSnapshot = buildParameterSnapshot({
    template: command.template,
    standardCurve: command.curve,
    calculatedAt: now,
    nitriteCurve: command.nitriteCurve,
    nitriteByproductSnapshot: nitriteParameterSnapshot,
    additionalAnalyteSnapshots: ammoniaEnabled && command.ammoniaAdditionalCalculation
      ? [additionalAnalyteSnapshot(command.ammoniaAdditionalCalculation)]
      : undefined,
  });
  const calculationSnapshot = buildCalculationSnapshot({
    inputSnapshot,
    parameterSnapshot,
    resultSnapshot: command.result,
    resultSummary: command.replicateCalculation?.resultSummary,
    nitriteByproduct: nitriteEnabled ? command.nitriteByproductCalculation ?? undefined : undefined,
    additionalAnalytes: ammoniaEnabled && command.ammoniaAdditionalCalculation ? [command.ammoniaAdditionalCalculation] : undefined,
    sourceSnapshot,
    calculatedAt: now,
  });
  const provenance = buildExperimentProvenance(command.template.product);
  const unsavedRecord: ExperimentRecord = {
    id: createId("exp"),
    testMode: command.input.testMode ?? "constant_time",
    reactionTemplateId: command.template.id,
    reactionTemplateName: command.template.name,
    experimentalConditions: inputSnapshot.experimentalConditions,
    testNote: normalizeTestNote(command.input.testNote),
    pulseConfig: command.input.pulseConfig ? { ...command.input.pulseConfig } : undefined,
    catalystName,
    potentialV: command.input.potentialV,
    durationSeconds: command.input.durationSeconds,
    chargeC: command.input.chargeC,
    signalValues: command.replicateCalculation?.signalValues ?? [],
    signalValue: command.replicateCalculation?.signalValues[0],
    signalStatistics: command.replicateCalculation?.signalStatistics ?? signalStatistics([]),
    replicateResults: command.replicateCalculation?.replicateResults ?? [],
    resultSummary: command.replicateCalculation?.resultSummary,
    signalType: command.template.signalType,
    createdAt: now,
    updatedAt: now,
    status: allAnomalyFlags.length ? "needsReview" : "normal",
    anomalyFlags: allAnomalyFlags,
    deletedAt: null,
    inputSnapshot,
    parameterSnapshot,
    resultSnapshot: command.result,
    calculationSnapshot,
    creationProvenance: provenance,
    calculationProvenance: provenance,
    provenance,
    nitriteByproduct: nitriteEnabled ? command.nitriteByproductCalculation ?? undefined : undefined,
    additionalAnalytes: ammoniaEnabled && command.ammoniaAdditionalCalculation ? [command.ammoniaAdditionalCalculation] : undefined,
    revisionCount: 0,
    sourceExperimentId: command.input.sourceExperimentId,
    derivedFromRecordId: command.input.sourceExperimentId,
    sourceSnapshot,
  };
  const record = await persistNewExperimentRecord({
    record: unsavedRecord,
    revisionId: createId("rev"),
    appVersion: command.appVersion,
    buildId: command.buildId,
  });
  return { ok: true, message: "实验记录已保存", record };
}

export async function saveExperimentTestNote(params: {
  recordId: string;
  value: string;
  expectedNote: string | undefined;
  pulseConfig?: PulseConfig;
  expectedPulseConfig?: PulseConfig;
  appVersion: string;
  buildId: string;
}): Promise<ApplicationCommandResult> {
  return reviseExperimentRecord<ApplicationCommandResult>(params.recordId, (current, revisions) => {
    if (!current || current.deletedAt) return { result: { ok: false, message: "实验记录不存在或已删除" } };
    const previousNote = normalizeTestNote(current.testNote);
    if (previousNote !== normalizeTestNote(params.expectedNote)) {
      return { result: { ok: false, message: "备注已在其他位置更新，请关闭后重新打开" } };
    }
    const editingPulse = "pulseConfig" in params;
    if (editingPulse && !samePulse(current.pulseConfig, params.expectedPulseConfig)) {
      // An invalid original can be explicitly repaired, but not silently discarded.
      if (JSON.stringify(current.pulseConfig) !== JSON.stringify(params.expectedPulseConfig)) return { result: { ok: false, message: "脉冲参数已更新，请重新打开" } };
    }
    if (editingPulse && params.pulseConfig !== undefined && !isPulseConfig(params.pulseConfig)) return { result: { ok: false, message: "脉冲参数无效" } };
    if (recordPulseError(current) && (!editingPulse || !isPulseConfig(params.pulseConfig))) return { result: { ok: false, message: "原脉冲配置损坏，修复后才能保存" } };
    const pulseChanged = editingPulse && (!samePulse(current.pulseConfig, params.pulseConfig) || Boolean(recordPulseError(current)));
    const testNote = normalizeTestNote(params.value);
    if (testNote === previousNote && !pulseChanged) return { result: { ok: true, message: "测试备注未更改", record: current } };
    const now = new Date().toISOString();
    const pulseConfig = editingPulse ? params.pulseConfig : current.pulseConfig;
    const updated: ExperimentRecord = { ...current, testNote, updatedAt: now, revisionCount: (current.revisionCount ?? 0) + 1 };
    if (pulseChanged) {
      updated.pulseConfig = pulseConfig ? { ...pulseConfig } : undefined;
      updated.potentialV = pulseConfig?.reductionPotentialV ?? current.potentialV;
      updated.inputSnapshot = { ...current.inputSnapshot, pulseConfig: updated.pulseConfig, potentialV: updated.potentialV, testNote };
      if (current.calculationSnapshot) updated.calculationSnapshot = { ...current.calculationSnapshot, inputs: { ...current.calculationSnapshot.inputs, pulseConfig: updated.pulseConfig, potentialV: updated.potentialV, testNote } };
    }
    const revision = buildRevision({
      id: createId("rev"), experimentId: current.id,
      revisionNumber: Math.max(revisions.length, ...revisions.map(item => item.revisionNumber ?? 0)) + 1,
      actionType: "edited", changedAt: now, changedFields: [...(testNote !== previousNote ? ["testNote"] : []), ...(pulseChanged ? ["pulseConfig"] : []), ...(current.potentialV !== updated.potentialV ? ["potentialV"] : [])],
      beforeSnapshot: current, afterSnapshot: updated, appVersion: params.appVersion, buildId: params.buildId,
    });
    return { result: { ok: true, message: "测试备注已保存", record: updated }, change: { record: updated, revision } };
  });
}

export async function restoreExperimentRevision(params: {
  experimentId: string;
  revisionId: string;
  changeReason: string;
  appVersion: string;
  buildId: string;
}): Promise<ApplicationCommandResult> {
  if (!params.changeReason.trim()) return { ok: false, message: "恢复历史版本需要填写恢复原因" };
  return runExperimentRestoreTransaction(async (repository) => {
    const { current: sourceCurrent, target } = await repository.getSource(params.experimentId, params.revisionId);
    const sourceSnapshot = target?.afterSnapshot ?? target?.newData;
    const current = sourceCurrent ? normalizeHistoricalRecordContainer(sourceCurrent) as ExperimentRecord : undefined;
    const targetSnapshot = sourceSnapshot ? normalizeHistoricalRecordContainer(sourceSnapshot) as ExperimentRecord : undefined;
    if (!current || current.deletedAt || !target || !revisionBelongsToExperiment(target, params.experimentId) || !targetSnapshot || targetSnapshot.id !== current.id) {
      return { ok: false, message: "历史版本不存在或无法恢复" };
    }
    if (validateRecord(current, 0, "current").length || validateRecord(targetSnapshot, 0, "target").length) {
      return { ok: false, message: "历史版本数据无效，无法恢复" };
    }
    const now = new Date().toISOString();
    const existingRevisions = await repository.listRevisions(params.experimentId);
    const creationProvenance =
      current.creationProvenance ?? current.provenance ?? targetSnapshot.creationProvenance ?? targetSnapshot.provenance;
    const restored: ExperimentRecord = {
      ...cloneExperimentSnapshot(targetSnapshot),
      creationProvenance,
      provenance: current.provenance ?? targetSnapshot.provenance ?? creationProvenance,
      id: current.id,
      experimentId: current.experimentId ?? targetSnapshot.experimentId,
      createdAt: current.createdAt,
      updatedAt: now,
      revisionCount: (sourceCurrent?.revisionCount ?? existingRevisions.filter((item) => item.actionType !== "created").length) + 1,
    };
    const revision = buildRevision({
      id: createId("rev"),
      experimentId: params.experimentId,
      revisionNumber: Math.max(existingRevisions.length, ...existingRevisions.map((item) => item.revisionNumber ?? 0)) + 1,
      actionType: "restored",
      changedAt: now,
      changeReason: params.changeReason,
      beforeSnapshot: current,
      afterSnapshot: restored,
      changedFields: changedExperimentFields(current, restored),
      appVersion: params.appVersion,
      buildId: params.buildId,
  });
  await repository.persist(restored, revision);
  return { ok: true, message: `已恢复版本 ${target.revisionNumber ?? "历史"}，并创建当前版本 ${revision.revisionNumber}`, record: restored };
  });
}

export function createDerivedExperimentDraft(record: ExperimentRecord): ExperimentInput {
  return buildDerivedExperimentInput(record);
}

export function createContinuationExperimentDraft(record: ExperimentRecord, testMode: ExperimentTestMode): ExperimentInput {
  return attachContinuationPulse(buildContinuationExperimentInput(record, testMode), record);
}

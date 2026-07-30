import { calculateExperimentReplicates, getInputSignalValues } from "@/src/calculations/replicates";
import type { ExperimentInput, ExperimentRecord, ExperimentRevision } from "@/src/types/domain";

export function validateCompleteInput(input: ExperimentInput): string {
  if (!input.catalystName.trim()) return "请输入催化剂名称";
  if (input.potentialV === null) return "请输入测试电压";
  if (input.durationSeconds === null) return "请输入测试时间";
  if (input.chargeC === null) return "请输入总电荷量";
  if (!getInputSignalValues(input).length) return "请输入检测信号";
  return "";
}

export function buildUpdatedRecord(params: {
  previous: ExperimentRecord;
  nextInput: ExperimentInput;
  now: string;
  revisionId: string;
}): { updated: ExperimentRecord; revision: ExperimentRevision } {
  const { previous, nextInput, now, revisionId } = params;
  const validationError = validateCompleteInput(nextInput);
  if (validationError) throw new Error(validationError);

  const calculation = calculateExperimentReplicates({
    input: nextInput,
    template: previous.parameterSnapshot.template,
    standardCurve: previous.parameterSnapshot.standardCurve,
  });
  if (!calculation) throw new Error("请检查输入参数");

  const catalystName = nextInput.catalystName.trim();
  const updated: ExperimentRecord = {
    ...previous,
    catalystName,
    potentialV: nextInput.potentialV,
    durationSeconds: nextInput.durationSeconds,
    chargeC: nextInput.chargeC,
    signalValues: calculation.signalValues,
    signalValue: calculation.signalValues[0],
    signalStatistics: calculation.signalStatistics,
    replicateResults: calculation.replicateResults,
    resultSummary: calculation.resultSummary,
    updatedAt: now,
    status: calculation.result.anomalyFlags.length ? "needsReview" : "normal",
    anomalyFlags: calculation.result.anomalyFlags,
    inputSnapshot: { ...nextInput, catalystName },
    resultSnapshot: calculation.result,
    revisionCount: previous.revisionCount + 1,
  };

  return {
    updated,
    revision: {
      id: revisionId,
      experimentId: previous.id,
      previousData: previous,
      newData: updated,
      changedAt: now,
    },
  };
}

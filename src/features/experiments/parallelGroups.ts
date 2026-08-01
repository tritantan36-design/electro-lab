import type { ExperimentRecord } from "@/src/types/domain";
import { createId } from "@/src/utils/id";

export function buildExperimentParallelGroup(params: {
  records: ExperimentRecord[];
  label?: string;
  now: string;
}): ExperimentRecord[] {
  const groupId = createId("parallel");
  const label = params.label?.trim() || `实验平行组 ${params.now.slice(0, 10)}`;
  return params.records.map((record, index) => ({
    ...record,
    parallelGroupId: groupId,
    parallelGroupLabel: label,
    parallelIndex: index + 1,
    updatedAt: params.now,
  }));
}

export function clearExperimentParallelGroup(record: ExperimentRecord, now: string): ExperimentRecord {
  return {
    ...record,
    parallelGroupId: null,
    parallelGroupLabel: null,
    parallelIndex: null,
    updatedAt: now,
  };
}

export function canBeExperimentParallel(a: ExperimentRecord, b: ExperimentRecord): boolean {
  return (
    !a.deletedAt &&
    !b.deletedAt &&
    a.reactionTemplateId === b.reactionTemplateId &&
    a.catalystName.trim().toLowerCase() === b.catalystName.trim().toLowerCase() &&
    Math.abs(a.potentialV - b.potentialV) < 0.001 &&
    a.parameterSnapshot.yieldUnit === b.parameterSnapshot.yieldUnit
  );
}

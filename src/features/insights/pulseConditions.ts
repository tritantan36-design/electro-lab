import type { ExperimentRecord, PulseConfig } from "@/src/types/domain";
import { isPulseConfig, pulseNumber, recordPulseError } from "@/src/features/experiments/pulse";

/** MC is an owner naming convention, never a source of inferred scientific parameters. */
export function isMcMaterial(name: string): boolean { return /^mc(?:\s|$)/i.test(name.trim()); }
/** QC identity is independent of the MC-only insights UI eligibility convention. */
export function requiresPulseIdentity(record: ExperimentRecord): boolean {
  return /(?:^|[^\p{L}\p{N}])mc(?=$|[^\p{L}\p{N}])/iu.test(record.catalystName) ||
    record.pulseConfig !== undefined || record.inputSnapshot?.pulseConfig !== undefined || record.calculationSnapshot?.inputs?.pulseConfig !== undefined;
}

export function pulseConditionIssue(record: ExperimentRecord): string | null {
  if (record.pulseConfig === undefined && record.inputSnapshot?.pulseConfig === undefined && record.calculationSnapshot?.inputs?.pulseConfig === undefined) return "未记录结构化脉冲参数";
  const issue = recordPulseError(record);
  if (issue) return issue;
  if (record.inputSnapshot.potentialV !== record.potentialV || record.calculationSnapshot && record.calculationSnapshot.inputs.potentialV !== record.potentialV) return "脉冲主电位与保存的输入快照不一致";
  return null;
}
export function trustedPulse(record: ExperimentRecord): PulseConfig | null {
  return isPulseConfig(record.pulseConfig) && !pulseConditionIssue(record) ? record.pulseConfig : null;
}
export function pulseConditionKey(config: PulseConfig): string {
  // JSON normalizes signed zero; actual distinct doubles are never display-rounded or tolerance-merged.
  return JSON.stringify([config.reductionPotentialV, config.reductionDurationS, config.recoveryPotentialV, config.recoveryDurationS]);
}
export function mcPulseIdentity(record: ExperimentRecord): string {
  const config = trustedPulse(record);
  return config ? pulseConditionKey(config) : JSON.stringify(["unknown-pulse-record", record.id]);
}
export function shortPulseLabel(config: PulseConfig): string {
  return `${pulseNumber(config.reductionDurationS)} s / ${pulseNumber(config.recoveryPotentialV)} V · ${pulseNumber(config.recoveryDurationS)} s`;
}

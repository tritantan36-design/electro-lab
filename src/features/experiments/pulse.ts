import type { ExperimentInput, ExperimentRecord, ExperimentRevision, PulseConfig } from "@/src/types/domain";

export interface TestNoteConfig { testNote?: string; pulseConfig?: PulseConfig }
export const pulseFields = ["reductionPotentialV", "reductionDurationS", "recoveryPotentialV", "recoveryDurationS"] as const;

/** Metadata validation only. Never changes charge, total time or calculation results. */
export function pulseConfigError(value: unknown): string {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return "脉冲参数必须包含四项有效数值";
  const item = value as Record<string, unknown>;
  if (pulseFields.some(key => typeof item[key] !== "number" || !Number.isFinite(item[key]))) return "请完整填写四项有限数值";
  const config = value as PulseConfig;
  if (config.reductionDurationS <= 0 || config.recoveryDurationS <= 0) return "两个阶段时间必须大于 0";
  const { periodSeconds, reductionDutyPercent } = pulseMetrics(config);
  if (!Number.isFinite(periodSeconds) || !Number.isFinite(reductionDutyPercent)) return "周期或占空比超出可表示范围";
  return "";
}
export function isPulseConfig(value: unknown): value is PulseConfig { return !pulseConfigError(value); }
export function pulseMetrics(config: PulseConfig) {
  const periodSeconds = config.reductionDurationS + config.recoveryDurationS;
  return { periodSeconds, reductionDutyPercent: config.reductionDurationS / periodSeconds * 100 };
}
export function pulseNumber(value: number): string { return Object.is(value, -0) ? "0" : String(value); }
export function pulseMetricNumber(value: number): string { return pulseNumber(Number(value.toPrecision(12))); }
export function pulseSummary(config: PulseConfig): string {
  return `${pulseNumber(config.reductionPotentialV)} V ${pulseNumber(config.reductionDurationS)} s / ${pulseNumber(config.recoveryPotentialV)} V ${pulseNumber(config.recoveryDurationS)} s`;
}
export function testNotePreview(value: TestNoteConfig): string {
  return [isPulseConfig(value.pulseConfig) ? pulseSummary(value.pulseConfig) : value.pulseConfig !== undefined ? "脉冲参数无效，请修复" : "", value.testNote?.trim()].filter(Boolean).join("；");
}
export function noteConfigKey(value: TestNoteConfig): string {
  return JSON.stringify([value.testNote?.trim() ?? "", value.pulseConfig === undefined ? null : isPulseConfig(value.pulseConfig) ? pulseFields.map(key => value.pulseConfig![key] || 0) : value.pulseConfig]);
}
export function samePulse(a: unknown, b: unknown): boolean {
  if (a === undefined || b === undefined) return a === b;
  return isPulseConfig(a) && isPulseConfig(b) && pulseFields.every(key => a[key] === b[key]);
}
/** Only successful persisted revision events establish recency. Opening or cancelling never does. */
export function recentTestNotes(revisions: ExperimentRevision[]): TestNoteConfig[] {
  const seen = new Set<string>();
  const recent: TestNoteConfig[] = [];
  for (const revision of [...revisions].sort((a, b) => (b.noteUseSequence ?? 0) - (a.noteUseSequence ?? 0) || b.changedAt.localeCompare(a.changedAt) || (a.experimentId === b.experimentId ? (b.revisionNumber ?? 0) - (a.revisionNumber ?? 0) : 0) || b.id.localeCompare(a.id))) {
    if (revision.actionType !== "created" && !revision.changedFields?.some(key => key === "testNote" || key === "pulseConfig")) continue;
    const record = revision.afterSnapshot ?? revision.newData;
    if (!record || recordPulseError(record)) continue;
    if (!record.testNote?.trim() && !record.pulseConfig) continue;
    const key = noteConfigKey(record);
    if (seen.has(key)) continue;
    seen.add(key);
    recent.push({ testNote: record.testNote, ...(record.pulseConfig ? { pulseConfig: { ...record.pulseConfig } } : {}) });
    if (recent.length === 3) break;
  }
  return recent;
}
export function patchExperimentInput(current: ExperimentInput, patch: Partial<ExperimentInput>): ExperimentInput {
  const next = { ...current, ...patch };
  if ("pulseConfig" in patch) {
    if (isPulseConfig(patch.pulseConfig)) next.potentialV = patch.pulseConfig.reductionPotentialV;
  } else if (isPulseConfig(current.pulseConfig) && "potentialV" in patch && typeof patch.potentialV === "number" && Number.isFinite(patch.potentialV)) {
    next.pulseConfig = { ...current.pulseConfig, reductionPotentialV: patch.potentialV };
  }
  return next;
}
export function recordPulseError(record: ExperimentRecord): string {
  if (record.pulseConfig === undefined && record.inputSnapshot?.pulseConfig === undefined && record.calculationSnapshot?.inputs?.pulseConfig === undefined) return "";
  return pulseConfigError(record.pulseConfig) || (!samePulse(record.pulseConfig, record.inputSnapshot?.pulseConfig) || record.calculationSnapshot && !samePulse(record.pulseConfig, record.calculationSnapshot.inputs?.pulseConfig) || record.pulseConfig?.reductionPotentialV !== record.potentialV ? "脉冲参数与记录电位/快照不一致，请修复后保存" : "");
}

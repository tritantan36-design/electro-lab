import { createRecordNormalizer } from "@/src/utils/recordDerivation";
import { recordElectrolyte } from "@/src/features/experiments/electrolytes";
import { normalizeElectrolyteKey } from "@/src/features/insights/electrolyteFilter";
import type { PotentialAggregatePoint } from "@/src/features/insights/material";
import { mean, sampleStandardDeviation } from "@/src/statistics";
import type { ExperimentRecord } from "@/src/types/domain";
import { formatCompact } from "@/src/utils/format";
import { createScientificAssessor, DEFAULT_PARALLEL_FE_DEVIATION, exceedsComputedBoundary, type ScientificIssue } from "@/src/features/experiments/scientificValidity";
import type { ReactionTemplate } from "@/src/types/domain";
import { isMcMaterial, requiresPulseIdentity, mcPulseIdentity, pulseConditionIssue, trustedPulse } from "./pulseConditions";
import { pulseSummary } from "@/src/features/experiments/pulse";

export function savedReferenceLabel(record: ExperimentRecord) {
  const saved = record.parameterSnapshot.voltageReference ?? record.parameterSnapshot.template.voltageReference;
  const label = typeof saved === "string" ? saved.trim().replace(/^(?:V\s*)?vs\.?\s*/i, "").replace(/\s+/g, " ").trim() : "";
  return !label || /^(?:未知|未记录|unknown|n\/?a|—|-)$/i.test(label) ? null : label;
}

export interface ConditionAggregatePoint extends PotentialAggregatePoint {
  conditionKey: string;
  conditionRows: Array<{ label: string; value: string }>;
}

function conditionFor(record: ExperimentRecord, comparedDimension?: "electrolyte" | "pulse") {
  const snapshot = record.parameterSnapshot;
  const mode = record.testMode ?? record.inputSnapshot.testMode;
  const electrolyte = recordElectrolyte(record);
  const voltageReference = snapshot.voltageReference ?? snapshot.template.voltageReference;
  const volume = snapshot.electrolyteVolumeMl ?? snapshot.template.electrolyteVolumeMl;
  const area = snapshot.electrodeAreaCm2 ?? snapshot.template.electrodeAreaCm2;
  // CYC and reactant concentrations currently exist only inside the saved free text.
  // Do not infer a concentration or use current mother templates to rewrite history.
  const values = [
    record.reactionTemplateId, record.catalystName.trim(), snapshot.template.product,
    record.potentialV, voltageReference, volume, area,
    comparedDimension === "electrolyte" ? null : electrolyte ? normalizeElectrolyteKey(electrolyte) : null,
    mode ?? "legacy", mode === "constant_charge" ? null : record.durationSeconds,
    mode === "constant_charge" ? record.chargeC : null,
  ];
  const mc = isMcMaterial(record.catalystName);
  const key = JSON.stringify(requiresPulseIdentity(record) && comparedDimension !== "pulse" ? [...values, mcPulseIdentity(record)] : values);
  const rows = [
    { label: "电位", value: `${formatCompact(record.potentialV, 3)} V vs ${voltageReference.replace(/^(?:V\s*)?vs\s*/i, "")}` },
    { label: "电解液 / 反应物条件", value: electrolyte ?? "未记录" },
    { label: "电解液体积", value: `${formatCompact(volume, 3)} mL` },
    { label: "电极面积", value: `${formatCompact(area, 3)} cm²` },
    ...(mode !== "constant_charge" ? [{ label: "测试时间", value: `${formatCompact(record.durationSeconds, 3)} s` }] : []),
    ...(mode === "constant_charge" ? [{ label: "恒库伦电荷", value: `${formatCompact(record.chargeC, 3)} C` }] : []),
    ...(!mode ? [{ label: "测试模式", value: "未记录（按保存的时间分组）" }] : []),
  ];
  const scopedQuantity = mode === "constant_charge" ? record.chargeC : record.durationSeconds;
  if (mc) {
    const config = trustedPulse(record);
    rows.push({ label: "脉冲参数", value: config ? pulseSummary(config) : `${pulseConditionIssue(record)}；按独立记录分析` });
  }
  const complete = Boolean(record.reactionTemplateId && record.catalystName.trim() && snapshot.template.product && electrolyte && savedReferenceLabel(record)) &&
    Number.isFinite(record.potentialV) && [volume, area, scopedQuantity].every(value => Number.isFinite(value) && value > 0);
  return { key, rows, complete };
}

/** Shared identity for coverage counts and best-condition comparisons; no new grouping definition. */
export function getCompleteConditionKey(record: ExperimentRecord): string {
  return conditionFor(record).key;
}

/** The exact same controlled fields as complete-condition grouping; omit only the compared dimension. */
export function getComparisonControl(record: ExperimentRecord, dimension: "electrolyte" | "pulse") {
  return conditionFor(record, dimension);
}

/** Complete-condition FE groups shared by reaction-scoped comparisons. */
export function aggregateFeByCompleteCondition(records: ExperimentRecord[], normalize = createRecordNormalizer()): ConditionAggregatePoint[] {
  const groups = new Map<string, { point: ConditionAggregatePoint; values: number[] }>();
  const assess = createScientificAssessor(normalize);
  for (const record of records) {
    if (record.deletedAt || !Number.isFinite(record.potentialV)) continue;
    const fe = assess(record).metrics.fe;
    if (fe === null) continue;
    const condition = conditionFor(record);
    const group = groups.get(condition.key) ?? {
      point: { potential: record.potentialV, conditionKey: condition.key, conditionRows: condition.rows, mean: 0, sd: null, count: 0, recordIds: [] },
      values: [],
    };
    group.values.push(fe);
    group.point.recordIds.push(record.id);
    groups.set(condition.key, group);
  }
  return Array.from(groups.values()).map(({ point, values }) => ({
    ...point, mean: mean(values)!, sd: sampleStandardDeviation(values) ?? null, count: values.length,
  })).sort((a, b) => a.potential - b.potential || a.conditionKey.localeCompare(b.conditionKey));
}

export function buildScientificStatus(records: ExperimentRecord[], templates: ReactionTemplate[], assess = createScientificAssessor()) {
  const groups = new Map<string, { members: Map<string, number>; reaction: string }>();
  const deviations = new Map(templates.map(template => [template.id, template.parallelFeAllowedDeviation]));
  const result = new Map<string, ScientificIssue[]>();
  for (const record of records) {
    const assessment = assess(record);
    result.set(record.id, [...assessment.issues]);
    if (record.deletedAt || assessment.metrics.fe === null) continue;
    const condition = conditionFor(record);
    if (!condition.complete) continue;
    const group = groups.get(condition.key) ?? { members: new Map(), reaction: record.reactionTemplateId };
    group.members.set(record.id, assessment.metrics.fe);
    groups.set(condition.key, group);
  }
  for (const { members, reaction } of groups.values()) {
    if (members.size < 2) continue;
    let min = Infinity, max = -Infinity;
    for (const fe of members.values()) { min = Math.min(min, fe); max = Math.max(max, fe); }
    const range = max - min;
    const limit = deviations.get(reaction) ?? DEFAULT_PARALLEL_FE_DEVIATION;
    if (!exceedsComputedBoundary(range, limit, Math.max(Math.abs(max), Math.abs(min)))) continue;
    const issue: ScientificIssue = { code: "parallel", detail: `同条件电解平行 FE 偏差 ${formatCompact(range, 2)} pp（阈值 ${limit} pp，n=${members.size}）` };
    for (const id of members.keys()) result.get(id)!.push(issue);
  }
  return result;
}

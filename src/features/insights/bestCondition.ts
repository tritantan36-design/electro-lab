import { createRecordNormalizer } from "@/src/utils/recordDerivation";
import { recordElectrolyte } from "@/src/features/experiments/electrolytes";
import { normalizeElectrolyteKey } from "@/src/features/insights/electrolyteFilter";
import type { PotentialAggregatePoint } from "@/src/features/insights/material";
import { mean, sampleStandardDeviation } from "@/src/statistics";
import type { ExperimentRecord } from "@/src/types/domain";
import { formatCompact } from "@/src/utils/format";

export interface ConditionAggregatePoint extends PotentialAggregatePoint {
  conditionKey: string;
  conditionRows: Array<{ label: string; value: string }>;
}

function conditionFor(record: ExperimentRecord) {
  const snapshot = record.parameterSnapshot;
  const mode = record.testMode ?? record.inputSnapshot.testMode;
  const electrolyte = recordElectrolyte(record);
  const voltageReference = snapshot.voltageReference ?? snapshot.template.voltageReference;
  const volume = snapshot.electrolyteVolumeMl ?? snapshot.template.electrolyteVolumeMl;
  const area = snapshot.electrodeAreaCm2 ?? snapshot.template.electrodeAreaCm2;
  // CYC and reactant concentrations currently exist only inside the saved free text.
  // Do not infer a concentration or use current mother templates to rewrite history.
  const key = JSON.stringify([
    record.reactionTemplateId, record.catalystName.trim(), snapshot.template.product,
    record.potentialV, voltageReference, volume, area,
    electrolyte ? normalizeElectrolyteKey(electrolyte) : null,
    mode ?? "legacy", mode === "constant_charge" ? null : record.durationSeconds,
    mode === "constant_charge" ? record.chargeC : null,
  ]);
  const rows = [
    { label: "电位", value: `${formatCompact(record.potentialV, 3)} V vs ${voltageReference.replace(/^(?:V\s*)?vs\s*/i, "")}` },
    { label: "电解液 / 反应物条件", value: electrolyte ?? "未记录" },
    { label: "电解液体积", value: `${formatCompact(volume, 3)} mL` },
    { label: "电极面积", value: `${formatCompact(area, 3)} cm²` },
    ...(mode !== "constant_charge" ? [{ label: "测试时间", value: `${formatCompact(record.durationSeconds, 3)} s` }] : []),
    ...(mode === "constant_charge" ? [{ label: "恒库伦电荷", value: `${formatCompact(record.chargeC, 3)} C` }] : []),
    ...(!mode ? [{ label: "测试模式", value: "未记录（按保存的时间分组）" }] : []),
  ];
  return { key, rows };
}

/** Shared identity for coverage counts and best-condition comparisons; no new grouping definition. */
export function getCompleteConditionKey(record: ExperimentRecord): string {
  return conditionFor(record).key;
}

/** Complete-condition FE groups shared by reaction-scoped comparisons. */
export function aggregateFeByCompleteCondition(records: ExperimentRecord[], normalize = createRecordNormalizer()): ConditionAggregatePoint[] {
  const groups = new Map<string, { point: ConditionAggregatePoint; values: number[] }>();
  for (const record of records) {
    if (record.deletedAt || !Number.isFinite(record.potentialV)) continue;
    const fe = normalize(record).resultSummary?.faradaicEfficiencyMean;
    if (typeof fe !== "number" || !Number.isFinite(fe)) continue;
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

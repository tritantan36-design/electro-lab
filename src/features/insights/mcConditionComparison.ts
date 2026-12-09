import type { ExperimentRecord } from "@/src/types/domain";
import { recordElectrolyte } from "@/src/features/experiments/electrolytes";
import { createRecordNormalizer } from "@/src/utils/recordDerivation";
import { aggregateFeByCompleteCondition, getComparisonControl, savedReferenceLabel } from "./bestCondition";
import { isMcMaterial, pulseConditionKey, shortPulseLabel, trustedPulse } from "./pulseConditions";
import { normalizeElectrolyteKey, buildInsightElectrolyteOptions } from "./electrolyteFilter";
import type { ElectrolyteComparisonInsight, ElectrolyteComparisonRow } from "./electrolyteComparison";

export interface McConditionComparison {
  electrolyte: ElectrolyteComparisonInsight | null;
  pulse: ElectrolyteComparisonInsight | null;
}

/** Historical best complete-condition Mean FE per display variant, not a controlled-variable experiment. */
export function buildMcConditionComparison(records: readonly ExperimentRecord[], normalize = createRecordNormalizer()): McConditionComparison | null {
  const eligible = records.filter(record => !record.deletedAt && isMcMaterial(record.catalystName) && getComparisonControl(record, "pulse").complete);
  const labels = new Map(buildInsightElectrolyteOptions(eligible).map(option => [option.value, option.label]));
  const build = (dimension: "electrolyte" | "pulse"): ElectrolyteComparisonInsight | null => {
    const buckets = new Map<string, { sample: ExperimentRecord; variants: Map<string, ExperimentRecord[]> }>();
    for (const record of eligible) {
      const config = trustedPulse(record);
      if (dimension === "pulse" && !config) continue;
      const key = JSON.stringify([record.reactionTemplateId, record.catalystName.trim(), record.parameterSnapshot.template.product, record.potentialV, savedReferenceLabel(record)]);
      const bucket = buckets.get(key) ?? { sample: record, variants: new Map<string, ExperimentRecord[]>() };
      const variant = dimension === "pulse" ? pulseConditionKey(config!) : normalizeElectrolyteKey(recordElectrolyte(record)!);
      bucket.variants.set(variant, [...(bucket.variants.get(variant) ?? []), record]);
      buckets.set(key, bucket);
    }
    const groups = [...buckets].map(([key, { sample, variants }]) => ({
      key, potential: sample.potentialV, reference: savedReferenceLabel(sample)!,
      rows: [...variants].flatMap(([variant, members]): ElectrolyteComparisonRow[] => {
        // The shared aggregator keeps electrolyte, all saved controls and exact MC pulse identity separate.
        const best = aggregateFeByCompleteCondition(members, normalize).sort((a, b) => b.mean - a.mean)[0];
        if (!best) return [];
        return [{ electrolyteKey: variant, electrolyteLabel: dimension === "pulse" ? shortPulseLabel(trustedPulse(members[0])!) : labels.get(variant) ?? recordElectrolyte(members[0])!,
          meanFe: best.mean, sd: best.sd, n: best.count, recordIds: best.recordIds, allRecordIds: members.map(record => record.id), conditionRows: best.conditionRows }];
      }).sort((a, b) => b.meanFe - a.meanFe || a.electrolyteLabel.localeCompare(b.electrolyteLabel, "zh-CN") || a.electrolyteKey.localeCompare(b.electrolyteKey)),
    })).filter(group => group.rows.length >= 2).sort((a, b) => a.potential - b.potential || a.key.localeCompare(b.key));
    if (!groups.length) return null;
    const best = groups.reduce((selected, group) => group.rows.length > selected.rows.length ? group : selected);
    return { groups, defaultPotential: best.potential, defaultGroupKey: best.key };
  };
  const electrolyte = build("electrolyte"), pulse = build("pulse");
  return electrolyte || pulse ? { electrolyte, pulse } : null;
}

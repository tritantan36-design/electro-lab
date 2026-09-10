import { recordElectrolyte, type OximeElectrolyteTemplate } from "@/src/features/experiments/electrolytes";
import { buildInsightElectrolyteOptions, normalizeElectrolyteKey } from "@/src/features/insights/electrolyteFilter";
import { aggregateAmmoniaFeByPotential } from "@/src/features/insights/material";
import type { ExperimentRecord } from "@/src/types/domain";

export interface ElectrolyteComparisonRow {
  electrolyteKey: string;
  electrolyteLabel: string;
  meanFe: number;
  sd: number | null;
  n: number;
}

export interface ElectrolyteComparisonGroup {
  potential: number;
  rows: ElectrolyteComparisonRow[];
}

export interface ElectrolyteComparisonInsight {
  groups: ElectrolyteComparisonGroup[];
  defaultPotential: number;
}

export function buildElectrolyteComparisonInsight(
  records: readonly ExperimentRecord[],
  currentTemplates: readonly OximeElectrolyteTemplate[] = [],
): ElectrolyteComparisonInsight | null {
  const labels = new Map(
    buildInsightElectrolyteOptions(records, currentTemplates).map((option) => [option.value, option.label]),
  );
  const potentialGroups = new Map<string, { potential: number; electrolytes: Map<string, ExperimentRecord[]> }>();

  records.forEach((record) => {
    if (record.parameterSnapshot.template.product !== "oxime" || !Number.isFinite(record.potentialV)) return;
    const rawElectrolyte = recordElectrolyte(record);
    if (!rawElectrolyte) return;
    const electrolyteKey = normalizeElectrolyteKey(rawElectrolyte);
    if (!electrolyteKey) return;
    const potentialKey = record.potentialV.toPrecision(12);
    const potentialGroup = potentialGroups.get(potentialKey) ?? {
      potential: record.potentialV,
      electrolytes: new Map<string, ExperimentRecord[]>(),
    };
    potentialGroup.electrolytes.set(electrolyteKey, [
      ...(potentialGroup.electrolytes.get(electrolyteKey) ?? []),
      record,
    ]);
    potentialGroups.set(potentialKey, potentialGroup);
  });

  const groups = Array.from(potentialGroups.values())
    .map(({ potential, electrolytes }) => {
      const rows = Array.from(electrolytes.entries()).flatMap(([electrolyteKey, groupRecords]) => {
        const aggregate = aggregateAmmoniaFeByPotential(groupRecords)[0];
        if (!aggregate) return [];
        return [{
          electrolyteKey,
          electrolyteLabel: labels.get(electrolyteKey) ?? recordElectrolyte(groupRecords[0]) ?? electrolyteKey,
          meanFe: aggregate.mean,
          sd: aggregate.sd,
          n: aggregate.count,
        }];
      }).sort((a, b) => b.meanFe - a.meanFe || a.electrolyteLabel.localeCompare(b.electrolyteLabel, "zh-CN"));
      return { potential, rows };
    })
    .filter((group) => group.rows.length >= 2)
    .sort((a, b) => a.potential - b.potential);

  if (!groups.length) return null;
  const defaultGroup = groups.reduce((selected, group) => group.rows.length > selected.rows.length ? group : selected);
  return { groups, defaultPotential: defaultGroup.potential };
}

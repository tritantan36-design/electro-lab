import type { ExperimentRecord } from "@/src/types/domain";

export interface ParallelGroup {
  key: string;
  reactionTemplateId: string;
  reactionLabel: string;
  catalystName: string;
  potentialV: number;
  firstDate: string;
  count: number;
  avgFe: number;
  stdFe: number;
  avgYield: number;
  stdYield: number;
  recordIds: string[];
  hasAnomaly: boolean;
}

function mean(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function sampleStd(values: number[]): number {
  if (values.length < 2) return 0;
  const avg = mean(values);
  const variance = values.reduce((sum, value) => sum + (value - avg) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
}

function dayIndex(date: string): number {
  return Math.floor(new Date(date).getTime() / 86_400_000);
}

export function calculateParallelGroups(records: ExperimentRecord[], dayWindow = 2): ParallelGroup[] {
  const active = records.filter((record) => !record.deletedAt);
  const groups = new Map<string, ExperimentRecord[]>();

  active.forEach((record) => {
    const bucket = Math.floor(dayIndex(record.createdAt) / Math.max(dayWindow, 1));
    const potential = record.potentialV.toFixed(3);
    const catalyst = record.catalystName.trim().toLowerCase();
    const key = `${record.reactionTemplateId}|${catalyst}|${potential}|${bucket}`;
    groups.set(key, [...(groups.get(key) ?? []), record]);
  });

  return Array.from(groups.entries())
    .map(([key, group]) => {
      const feValues = group.map((record) => record.resultSnapshot.faradaicEfficiencyPercent);
      const yieldValues = group.map((record) => record.resultSnapshot.yieldRate);
      const first = group.sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
      return {
        key,
        reactionTemplateId: first.reactionTemplateId,
        reactionLabel: first.parameterSnapshot.template.shortName,
        catalystName: first.catalystName,
        potentialV: first.potentialV,
        firstDate: first.createdAt,
        count: group.length,
        avgFe: mean(feValues),
        stdFe: sampleStd(feValues),
        avgYield: mean(yieldValues),
        stdYield: sampleStd(yieldValues),
        recordIds: group.map((record) => record.id),
        hasAnomaly: group.some((record) => record.status === "needsReview"),
      };
    })
    .filter((group) => group.count >= 2)
    .sort((a, b) => b.count - a.count || b.avgFe - a.avgFe);
}

import type { ExperimentRecord } from "@/src/types/domain";
import { normalizeLegacyRecord } from "@/src/calculations/replicates";
import { mean, sampleStandardDeviation } from "@/src/statistics";
import { requiresPulseIdentity } from "./pulseConditions";
import { getCompleteConditionKey } from "./bestCondition";

export interface ParallelGroup {
  key: string;
  source: "manual" | "suggested";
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

function dayIndex(date: string): number {
  return Math.floor(new Date(date).getTime() / 86_400_000);
}

export function calculateParallelGroups(records: ExperimentRecord[], dayWindow = 2): ParallelGroup[] {
  const active = records.filter((record) => !record.deletedAt);
  const groups = new Map<string, ExperimentRecord[]>();

  active.forEach((record) => {
    if (record.parallelGroupId) return;
    const bucket = Math.floor(dayIndex(record.createdAt) / Math.max(dayWindow, 1));
    const potential = record.potentialV.toFixed(3);
    const catalyst = record.catalystName.trim().toLowerCase();
    const key = `${record.reactionTemplateId}|${catalyst}|${potential}|${bucket}${requiresPulseIdentity(record) ? `|${getCompleteConditionKey(record)}` : ""}`;
    groups.set(key, [...(groups.get(key) ?? []), record]);
  });

  active
    .filter((record) => record.parallelGroupId)
    .forEach((record) => {
      const key = `manual|${record.parallelGroupId}${requiresPulseIdentity(record) ? `|${getCompleteConditionKey(record)}` : ""}`;
      groups.set(key, [...(groups.get(key) ?? []), record]);
    });

  return Array.from(groups.entries())
    .map(([key, group]) => {
      const normalized = group.map(normalizeLegacyRecord);
      const feValues = normalized
        .map((record) => record.resultSummary?.faradaicEfficiencyMean)
        .filter((value): value is number => typeof value === "number" && Number.isFinite(value));
      const yieldValues = normalized
        .map((record) => record.resultSummary?.yieldRateMean)
        .filter((value): value is number => typeof value === "number" && Number.isFinite(value));
      const first = group.sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
      return {
        key,
        source: (key.startsWith("manual|") ? "manual" : "suggested") as ParallelGroup["source"],
        reactionTemplateId: first.reactionTemplateId,
        reactionLabel: first.parameterSnapshot.template.shortName,
        catalystName: first.catalystName,
        potentialV: first.potentialV,
        firstDate: first.createdAt,
        count: group.length,
        avgFe: mean(feValues) ?? Number.NaN,
        // ParallelGroup has a legacy numeric SD API; preserve n=1 as 0 for callers that already depend on it.
        stdFe: feValues.length ? sampleStandardDeviation(feValues) ?? 0 : Number.NaN,
        avgYield: mean(yieldValues) ?? Number.NaN,
        stdYield: yieldValues.length ? sampleStandardDeviation(yieldValues) ?? 0 : Number.NaN,
        recordIds: group.map((record) => record.id),
        hasAnomaly: group.some((record) => record.status === "needsReview"),
      };
    })
    .filter((group) => group.count >= 2 && Number.isFinite(group.avgFe))
    .sort((a, b) => b.count - a.count || b.avgFe - a.avgFe);
}

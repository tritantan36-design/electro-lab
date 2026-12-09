import type { ExperimentRecord, ReactionTemplate } from "@/src/types/domain";
import { formatCompact } from "@/src/utils/format";
import { isPulseConfig, recordPulseError } from "./pulse";

export function localExperimentDateKey(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}${month}${day}`;
}

export function nextExperimentId(records: Pick<ExperimentRecord, "experimentId">[], date: Date): string {
  const dateKey = localExperimentDateKey(date);
  const pattern = new RegExp(`^${dateKey}-(\\d{2,})$`);
  const maxSequence = records.reduce((max, record) => {
    const match = record.experimentId?.match(pattern);
    if (!match) return max;
    const sequence = Number(match[1]);
    return Number.isSafeInteger(sequence) ? Math.max(max, sequence) : max;
  }, 0);
  return `${dateKey}-${String(maxSequence + 1).padStart(2, "0")}`;
}

export function sanitizeFilenamePart(value: string): string {
  return value
    .trim()
    .replace(/[\\/:*?"<>|]+/g, "-")
    .replace(/\s+/g, "_")
    .replace(/-+/g, "-")
    .replace(/_+/g, "_")
    .replace(/^[._-]+|[._-]+$/g, "");
}

export function reactionFilenameLabel(template: ReactionTemplate): string {
  if (template.product === "oxime") return "Oxime";
  return template.substrate === "NO2-" ? "NO2RR" : "NO3RR";
}

export function recommendedExperimentFilename(record: ExperimentRecord): string | null {
  if (!record.experimentId) return null;
  if (recordPulseError(record)) return null;
  const parts = [
    sanitizeFilenamePart(record.catalystName),
    ...(isPulseConfig(record.pulseConfig) && !/(?:^|[^\p{L}\p{N}])Pulse(?=$|[^\p{L}\p{N}])/iu.test(record.catalystName) ? ["Pulse"] : []),
    `${formatCompact(record.potentialV, 4)}V`,
    reactionFilenameLabel(record.parameterSnapshot.template),
    sanitizeFilenamePart(record.experimentId),
  ].filter(Boolean);
  return parts.join("_") || null;
}

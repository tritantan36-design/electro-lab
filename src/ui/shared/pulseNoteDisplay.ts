import type { PulseConfig } from "@/src/types/domain";
import { isPulseConfig } from "@/src/features/experiments/pulse";

const number = "([+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:e[+-]?\\d+)?)";
const stage = `${number}\\s*v\\s*(?:·\\s*)?${number}\\s*s`;
const twoStages = new RegExp(`^\\s*${stage}(?:\\s*[/·]\\s*|\\s+)${stage}[ \\t]*`, "i");

/** UI presentation only. Never used for persistence, MRU, exports or mode inference. */
export function calculateFreeNote(note: string | undefined, config: PulseConfig | undefined): string | undefined {
  if (!note || !isPulseConfig(config)) return note;
  const match = twoStages.exec(note.replace(/[−﹣－]/g, "-"));
  if (!match || [config.reductionPotentialV, config.reductionDurationS, config.recoveryPotentialV, config.recoveryDurationS]
    .some((value, index) => !Number.isFinite(Number(match[index + 1])) || Number(match[index + 1]) !== value)) return note;
  const tail = note.slice(match[0].length);
  if (!tail.trim()) return undefined;
  // Only a complete standalone parameter line/prefix with an explicit boundary is removable.
  const boundary = /^(?:[;；][ \t]*|\r?\n)/.exec(tail);
  return boundary ? tail.slice(boundary[0].length).trim() || undefined : note;
}

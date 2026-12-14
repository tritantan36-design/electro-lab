import type { ExperimentInput, ExperimentRecord, PulseConfig } from '@/src/types/domain';
import { isPulseConfig, patchExperimentInput, pulseFields, recordPulseError } from '@/src/features/experiments/pulse';

interface EditorState { pending?: string[]; sourceNote?: { note: string | undefined; config: PulseConfig } }
// UI-only editing state. Never a field of ExperimentInput, a DB draft, a snapshot or a backup.
// Restart restores the existing valid persisted draft; incomplete pulse editing is intentionally not persisted.
const editors = new WeakMap<ExperimentInput, EditorState>();
export const pendingPulseFields = (input: ExperimentInput) => editors.get(input)?.pending;
export function continuationNoteConfig(input: ExperimentInput) {
  const source = editors.get(input)?.sourceNote;
  return source?.note === input.testNote ? source?.config : undefined;
}
export function carryPulseEditor(current: ExperimentInput, next: ExperimentInput) {
  const state = editors.get(current); if (state) editors.set(next, state); return next;
}
export function attachContinuationPulse(input: ExperimentInput, record: ExperimentRecord) {
  if (isPulseConfig(record.pulseConfig) && !recordPulseError(record)) editors.set(input, {
    pending: pulseFields.map((key, i) => i === 0 ? '' : String(record.pulseConfig![key])),
    sourceNote: { note: input.testNote, config: { ...record.pulseConfig } },
  });
  return input;
}
export function patchEditableInput(current: ExperimentInput, patch: Partial<ExperimentInput>) {
  const state = editors.get(current);
  if ('pulseConfig' in patch) {
    const next = patchExperimentInput(current, patch);
    if (isPulseConfig(next.pulseConfig) && state?.sourceNote && next.testNote === state.sourceNote.note) {
      editors.set(next, { sourceNote: state.sourceNote });
    }
    return next;
  }
  if ('potentialV' in patch && (isPulseConfig(current.pulseConfig) || state?.pending)) {
    const fields = state?.pending ?? pulseFields.map(k => String(current.pulseConfig![k]));
    if (typeof patch.potentialV === 'number' && Number.isFinite(patch.potentialV)) {
      const config = { reductionPotentialV: patch.potentialV, reductionDurationS: Number(fields[1]), recoveryPotentialV: Number(fields[2]), recoveryDurationS: Number(fields[3]) };
      const next = patchExperimentInput(current, { ...patch, pulseConfig: config });
      if (state?.sourceNote) editors.set(next, { sourceNote: state.sourceNote });
      return next;
    }
    const next = patchExperimentInput(current, { ...patch, pulseConfig: undefined });
    const sourceNote = state?.sourceNote ?? (isPulseConfig(current.pulseConfig)
      ? { note: current.testNote, config: { ...current.pulseConfig } } : undefined);
    editors.set(next, { sourceNote, pending: ['', ...fields.slice(1)] });
    return next;
  }
  return carryPulseEditor(current, patchExperimentInput(current, patch));
}

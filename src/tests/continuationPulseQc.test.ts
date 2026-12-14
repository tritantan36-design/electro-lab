import 'fake-indexeddb/auto';
import { db } from '@/src/database/db';
import { createBackupPayload, validateBackup } from '@/src/features/backup/backup';
import { replaceDatabaseFromBackup } from '@/src/features/backup/restore';
import { defaultStandardCurves } from '@/src/features/templates/templates';
import { describe, expect, it } from 'vitest';
import { buildContinuationExperimentInput } from '@/src/features/experiments/records';
import { buildScientificStatus } from '@/src/features/insights/bestCondition';
import { defaultTemplates } from '@/src/features/templates/templates';
import { insightFixture } from './fixtures/phase7eData';
import type { ExperimentRecord, PulseConfig } from '@/src/types/domain';
import { createContinuationExperimentDraft } from '@/src/application/experiments/experimentCommands';
import { pendingPulseFields, patchEditableInput } from '@/src/application/pulseDraft';
import { inputFromDraft } from '@/src/application/draftInput';
import { getCompleteConditionKey } from '@/src/features/insights/bestCondition';
import { isMcMaterial } from '@/src/features/insights/pulseConditions';
import { buildRecordDetailViewModel } from '@/src/viewmodels/recordDetailViewModel';
export const pulse: PulseConfig = { reductionPotentialV: -1.5, reductionDurationS: 75, recoveryPotentialV: 0, recoveryDurationS: 10 };
function record(id: string, fe: number, config: PulseConfig | undefined, name = '非空烧 MC 1-3 BiCe-CNT'): ExperimentRecord {
  const r = structuredClone(insightFixture(id, fe));
  r.catalystName = name;
  r.potentialV = -1.5;
  r.durationSeconds = 3600;
  r.chargeC = 122.16;
  r.testMode = 'constant_time';
  r.testNote = '原文\n观察';
  r.pulseConfig = config;
  r.inputSnapshot = { ...r.inputSnapshot, catalystName: name, potentialV: -1.5, durationSeconds: 3600, chargeC: 122.16, testMode: 'constant_time', testNote: r.testNote, pulseConfig: config };
  if (r.calculationSnapshot)
    r.calculationSnapshot.inputs = { ...r.calculationSnapshot.inputs, ...r.inputSnapshot };
  return r;
}
const statuses = (r: ExperimentRecord[], limit = 15) => buildScientificStatus(r, defaultTemplates.map(t => ({ ...t, parallelFeAllowedDeviation: limit })));
const parallel = (r: ExperimentRecord[], limit = 15) => [...statuses(r, limit)].map(([id, issues]) => [id, issues.filter(i => i.code === 'parallel')]);
describe('continuation and real scientific QC regression', () => {
  it('refreshes QC after validated backup replacements without persisting derived warnings', async () => {
    await db.delete();
    await db.open();
    try {
      for (const recoveryDurationS of [10, 40]) {
        const records = [record('a', 10, pulse), record('b', 30, { ...pulse, recoveryDurationS })];
        const payload = createBackupPayload({ appVersion: 'test', versionCode: 65, buildId: 'test', records, curves: defaultStandardCurves, revisions: [], templates: defaultTemplates, settings: {} });
        const valid = validateBackup(JSON.parse(JSON.stringify(payload)));
        expect(valid.errors).toEqual([]);
        await replaceDatabaseFromBackup(valid.payload!);
        const restored = await db.experimentRecords.toArray();
        expect(restored).toHaveLength(2);
        expect(statuses(restored).get('a')?.some(i => i.code === 'parallel')).toBe(recoveryDurationS === 10);
        expect(restored.every(r => !r.anomalyFlags.length)).toBe(true);
      }
    }
    finally {
      db.close();
    }
  });
  it('uses only an ephemeral editor state, rehydrates a complete pulse, and never persists an invalid pulse', () => {
    const r = record('saved', 30, pulse), n = createContinuationExperimentDraft(r, 'constant_time');
    expect(pendingPulseFields(n)).toEqual(['', '75', '0', '10']);
    expect(n.pulseConfig).toBeUndefined();
    const same = patchEditableInput(n, { chargeC: 200 });
    expect(pendingPulseFields(same)).toEqual(['', '75', '0', '10']);
    const next = patchEditableInput(same, { potentialV: -1.45 });
    expect(next.pulseConfig).toEqual({ ...pulse, reductionPotentialV: -1.45 });
    expect(pendingPulseFields(next)).toBeUndefined();
    const blank = patchEditableInput(next, { potentialV: null });
    expect(blank.pulseConfig).toBeUndefined();
    expect(pendingPulseFields(blank)).toEqual(['', '75', '0', '10']);
    const restored = inputFromDraft({ ...JSON.parse(JSON.stringify(blank)), id: 'active', updatedAt: new Date().toISOString() });
    expect(restored.potentialV).toBeNull();
    expect(restored.pulseConfig).toBeUndefined();
    expect(pendingPulseFields(restored)).toBeUndefined();
    expect(patchEditableInput(n, { pulseConfig: undefined }).pulseConfig).toBeUndefined();
  });
  it.each(defaultTemplates.map(t => t.id))('clears every measurement channel across %s while retaining saved configuration', id => {
    const r = record('saved', 30, pulse);
    r.reactionTemplateId = id;
    r.parameterSnapshot.template = defaultTemplates.find(t => t.id === id)!;
    r.inputSnapshot.additionalAnalytes = [{ analyte: 'ammonia', enabled: true, signalValues: [.2, .3], signalValue: .2, standardCurveId: 'saved-nh3', dilutionFactor: 99 }];
    r.inputSnapshot.nitriteByproduct = { enabled: true, signalValues: [.2, .3], signalValue: .2, standardCurveId: 'saved-no2', dilutionFactor: 77 };
    for (const mode of ['constant_time', 'constant_charge'] as const) {
      const n = createContinuationExperimentDraft(r, mode);
      expect(n.additionalAnalytes?.[0]).toMatchObject({ enabled: true, standardCurveId: 'saved-nh3', dilutionFactor: 99, signalValues: [null], signalValue: null });
      expect(n.nitriteByproduct).toMatchObject({ standardCurveId: 'saved-no2', signalValues: [null], signalValue: null });
      for (const key of ['resultSummary', 'id', 'experimentId'])
        expect(n).not.toHaveProperty(key);
    }
  });
  it.each([undefined, '', '旧文字 -1.5 V 75 s / 0 V 10 s'])('retains plain note exactly without parsing %s', note => {
    const r = record('r', 20, undefined);
    r.testNote = note;
    r.inputSnapshot.testNote = note;
    const n = createContinuationExperimentDraft(r, 'constant_time');
    expect(n.testNote).toBe(note);
    expect(n.pulseConfig).toBeUndefined();
    expect(pendingPulseFields(n)).toBeUndefined();
  });
  it('keeps the actual saved secondary calibration when its selection was implicit', () => {
    const r = record('implicit', 30, pulse);
    r.inputSnapshot.nitriteByproduct = { enabled: true, signalValues: [0.5] };
    r.parameterSnapshot.nitriteCurveId = 'previous-no2';
    r.parameterSnapshot.nitriteDilutionFactor = 17;
    const n = createContinuationExperimentDraft(r, 'constant_charge');
    expect(n.nitriteByproduct).toMatchObject({ standardCurveId: 'previous-no2', dilutionFactor: 17, signalValues: [null] });
  });
  it('does not invent missing termination values', () => {
    const r = record('r', 20, pulse);
    r.inputSnapshot.durationSeconds = null;
    r.inputSnapshot.chargeC = null;
    expect(buildContinuationExperimentInput(r, 'constant_time').durationSeconds).toBeNull();
    expect(buildContinuationExperimentInput(r, 'constant_charge').chargeC).toBeNull();
  });
  it.each(['constant_time', 'constant_charge'] as const)('inherits saved %s input conditions without measurements', mode => {
    const r = record('saved', 30, pulse);
    r.inputSnapshot.standardCurveId = 'selected-peak';
    r.inputSnapshot.parameterOverrides = { electrodeAreaCm2: 2 };
    const before = structuredClone(r), n = buildContinuationExperimentInput(r, mode);
    expect(n.testNote).toBe(r.testNote);
    expect(n.standardCurveId).toBe('selected-peak');
    expect(n.parameterOverrides?.electrodeAreaCm2).toBe(2);
    expect(n.durationSeconds).toBe(mode === 'constant_time' ? 3600 : null);
    expect(n.chargeC).toBe(mode === 'constant_charge' ? 122.16 : null);
    expect(n.potentialV).toBeNull();
    expect(n.signalValues).toEqual([null]);
    expect(n.sourceExperimentId).toBeUndefined();
    expect(r).toEqual(before);
  });
  it('does not compare four distinct pulse programs, including non-leading MC', () => {
    const rs = [pulse, { ...pulse, recoveryPotentialV: -.25 }, { ...pulse, recoveryPotentialV: .25 }, { ...pulse, reductionDurationS: 300 }].map((c, i) => record('p' + i, 10 + i * 20, c));
    expect(parallel(rs).every(([, issues]) => (issues as unknown[]).length === 0)).toBe(true);
  });
  it('keeps structured pulse identity for non-MC and exact repeat n only', () => {
    const rs = [record('a', 10, pulse, 'BiCe'), record('b', 30, pulse, 'BiCe'), record('c', 70, { ...pulse, recoveryDurationS: 40 }, 'BiCe')];
    const s = statuses(rs);
    expect(s.get('a')?.find(i => i.code === 'parallel')?.detail).toContain('n=2');
    expect(s.get('c')?.some(i => i.code === 'parallel')).toBe(false);
  });
  it('formats only display precision, keeps threshold comparison at full precision', () => {
    const rs = [record('a', 10, pulse), record('b', 65.136420620026996, pulse)];
    expect(statuses(rs).get('a')?.find(i => i.code === 'parallel')?.detail).toContain('55.14 pp');
    expect(statuses(rs, 55.1364).get('a')?.some(i => i.code === 'parallel')).toBe(true);
  });
  it('keeps unknown MC independent, ordinary records retain original checks', () => {
    expect(parallel([record('a', 10, undefined), record('b', 70, undefined)]).every(([, issues]) => (issues as unknown[]).length === 0)).toBe(true);
    expect(statuses([record('a', 10, undefined, '普通材料'), record('b', 70, undefined, '普通材料')]).get('a')?.some(i => i.code === 'parallel')).toBe(true);
  });
  it.each([{ ...pulse, recoveryPotentialV: -.25 }, { ...pulse, recoveryPotentialV: .25 }, { ...pulse, reductionDurationS: 300 }, { ...pulse, recoveryDurationS: 40 }, { ...pulse, reductionDurationS: 150, recoveryDurationS: 20 }, { ...pulse, reductionDurationS: 75.00000000001 }])('separates full precision pulse %j', p => {
    const rs = [record('a', 10, pulse), record('b', 70, p)];
    expect(statuses(rs).get('a')?.some(i => i.code === 'parallel')).toBe(false);
    expect(getCompleteConditionKey(rs[0])).not.toBe(getCompleteConditionKey(rs[1]));
  });
  it('normalizes signed zero, preserves the threshold boundary and leaves MC UI eligibility unchanged', () => {
    const rs = [record('a', 10, pulse), record('b', 25, { ...pulse, recoveryPotentialV: -0, reductionDurationS: 75.0 })];
    expect(getCompleteConditionKey(rs[0])).toBe(getCompleteConditionKey(rs[1]));
    expect(statuses(rs).get('a')?.some(i => i.code === 'parallel')).toBe(false);
    expect(isMcMaterial(rs[0].catalystName)).toBe(false);
  });
  it('rederives groups on edits, trash/restore and threshold changes, keeping detail consistent', () => {
    const a = record('a', 10, pulse), b = record('b', 30, pulse), rs = [a, b];
    expect(statuses(rs).get('a')?.some(i => i.code === 'parallel')).toBe(true);
    b.deletedAt = new Date().toISOString();
    expect(statuses(rs).get('a')?.some(i => i.code === 'parallel')).toBe(false);
    b.deletedAt = null;
    expect(statuses(rs).get('a')?.some(i => i.code === 'parallel')).toBe(true);
    expect(statuses(rs, 20).get('a')?.some(i => i.code === 'parallel')).toBe(false);
    b.pulseConfig = { ...pulse, recoveryDurationS: 40 };
    b.inputSnapshot.pulseConfig = b.pulseConfig;
    expect(statuses(rs).get('a')?.some(i => i.code === 'parallel')).toBe(false);
    expect(buildRecordDetailViewModel(a, rs, defaultTemplates).hero.needsReview).toBe(false);
    b.pulseConfig = pulse;
    b.inputSnapshot.pulseConfig = pulse;
    expect(buildRecordDetailViewModel(a, rs, defaultTemplates).hero.needsReview).toBe(true);
  });
  it('isolates broken/snapshot-inconsistent strategies and keeps independent scientific issues', () => {
    const a = record('a', 120, pulse), b = record('b', 20, pulse);
    b.inputSnapshot.pulseConfig = { ...pulse, recoveryPotentialV: 1 };
    expect(statuses([a, b]).get('a')?.some(i => i.code === 'parallel')).toBe(false);
    expect(statuses([a, b]).get('a')?.some(i => i.code === 'single-fe')).toBe(true);
  });
});

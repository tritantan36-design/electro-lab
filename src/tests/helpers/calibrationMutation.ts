import type { Plugin } from 'vite';
import { existsSync, writeFileSync } from 'node:fs';
import { resolve, relative, isAbsolute } from 'node:path';
import { createHash } from 'node:crypto';

// Test-only negative control. Normal canonical runs apply NO source transform.
// No product module imports this helper, no journal/network/production bypass.
export function calibrationMutation(): Plugin {
  const mode = process.env.P4_MUTATION;
  const mutations: Record<string, [string, string, string]> = {
    unit: ['ManualStandardCurveEditorPage.tsx', 'assertCalibrationUnit(type, unit);', '/* deliberate invalid unit acceptance */'],
    storage: ['ManualStandardCurveEditorPage.tsx', 'await lab.saveStandardCurve(curve, setAsDefault)', 'await lab.saveStandardCurve({ ...curve, slope: 999 }, setAsDefault)'],
    duplicate: ['useCurveEditorSession.tsx', 'if (lock.current) return;', '/* deliberately remove synchronous lock */'],
    focus: ['modalFocus.ts', 'if (event.key !== "Tab") return;', 'if (event.key === "Tab") { event.preventDefault(); return; }'],
    layout: ['globals.css', '.calibration-summary-quality {', '.calibration-summary-quality { grid-auto-flow: row; grid-template-columns: 1fr !important;'],
    reorder: ['CalibrationSummaryCard.tsx', 'className="curve-card calibration-summary-card"', 'className="calibration-summary-card curve-card"'],
  };
  if (mode && !mutations[mode]) throw Error('Unknown deliberate calibration mutation');
  return { name: 'phase4-test-only-negative-control', enforce: 'pre', transform(code, id) {
    if (!mode || !id.split('?')[0].endsWith(mutations[mode][0])) return;
    const [,before,after] = mutations[mode];
    if (!code.includes(before)) throw Error('Mutation target unavailable; never claim a killed mutation');
    console.info(`PHASE4 MUTATION APPLIED: ${mode}`);
    const transformed = code.replaceAll(before, after);
    const directory = resolve(process.env.P4_VISUAL_DIR ?? 'outputs/audits/development-friction-phase4-20261019/negative-control');
    const part = relative(resolve('outputs'), directory);
    if (part.startsWith('..') || isAbsolute(part)) throw Error('Mutation evidence outside project outputs');
    const file = resolve(directory, 'MUTATION_APPLIED.json');
    if (!existsSync(file)) writeFileSync(file, JSON.stringify({ mode, module: id, beforeSha256: createHash('sha256').update(code).digest('hex'), afterSha256: createHash('sha256').update(transformed).digest('hex') }, null, 2)+'\n', { flag: 'wx' });
    return transformed;
  } };
}

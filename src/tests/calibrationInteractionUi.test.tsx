import { describe, expect, it } from 'vitest';
import { defaultStandardCurves } from '@/src/features/templates/templates';
import { curveForDisplay, curveRange, formatCurveEquation } from '@/src/ui/settings/CalibrationSummaryCard';

// Presentation-data semantics stay cheap and independent. DOM composition,
// content hierarchy and footer ordering are exercised by the real browser suite,
// not HTML/class-order regexes. Scientific engine tests remain unchanged.
describe('Calibration persisted presentation semantics', () => {
  it.each(defaultStandardCurves)('does not manufacture missing R² or limits for $id', source => {
    const raw = { ...source, rSquared: undefined, validMin: undefined, validMax: undefined };
    const before = structuredClone(raw), displayed = curveForDisplay(raw);
    expect(displayed.rSquared).toBeNull();
    expect(displayed.validMin).toBeUndefined(); expect(displayed.validMax).toBeUndefined();
    expect(curveRange(displayed)).toBe('—'); expect(raw).toEqual(before);
  });
  it('preserves persisted zero limits and R² instead of treating them as absent', () => {
    const source = { ...defaultStandardCurves[0], validMin: 0, validMax: 0, rSquared: 0 };
    expect(curveForDisplay(source)).toMatchObject({ validMin: 0, validMax: 0, rSquared: 0 });
    expect(curveRange(curveForDisplay(source))).toBe('0–0 mg-N/L');
  });
  it('presents a missing bound honestly without filling in a builtin limit', () => {
    const source = { ...defaultStandardCurves[0], validMin: undefined, validMax: 2 };
    expect(curveRange(curveForDisplay(source))).toBe('—–2 mg-N/L');
  });
  it('uses I for NMR and A for absorbance without changing numeric coefficients', () => {
    expect(formatCurveEquation({ type: 'oxime', slope: .09107, intercept: -.00359 })).toBe('I = 0.09107C - 0.00359');
    expect(formatCurveEquation({ type: 'ammonia', slope: .2929, intercept: .0481 })).toBe('A = 0.2929C + 0.0481');
  });
});

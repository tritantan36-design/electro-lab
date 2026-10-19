import { createRoot } from 'react-dom/client';
import { useState } from 'react';
import { StandardCurveEditorPage } from '@/src/ui/settings/SettingsPageContent';
import { StandardCurveManagerPage } from '@/src/ui/settings/calibration/StandardCurveManagerPage';
import { CalibrationCreationFlow } from '@/src/ui/settings/calibration/CalibrationCreationFlow';
import { StandardCurveDetailPage } from '@/src/ui/settings/StandardCurveDetailPage';
import { defaultStandardCurves } from '@/src/features/templates/templates';
import type { StandardCurve, StandardCurveType } from '@/src/types/domain';
import '@/app/globals.css';

// Presentation/session contract only. Real persistence/transactions stay covered
// by the unmodified phase7eWorkflow and calculateManagementWorkflow fixtures.
const params = new URLSearchParams(location.search), screen = params.get('screen') ?? 'manager';
const type = (params.get('type') ?? 'ammonia') as StandardCurveType;
const saved: StandardCurve[] = [];
let release: (() => void) | undefined;
window.calibrationContract = { saved: () => structuredClone(saved), release: () => release?.() };
declare global { interface Window { calibrationContract: { saved: () => StandardCurve[]; release: () => void } } }
const base = defaultStandardCurves.find(c => c.type === type)!;
const curve: StandardCurve = { ...base, ...(params.has('long') ? { name: '非常长的标曲名称用于自然换行与多行信息布局'.repeat(3), slope: 123456.789, intercept: -.000001 } : {}),
  ...((screen === 'fitted' && params.has('edit')) || params.has('points') ? { sourceType: 'fitted' as const, points: [0, 1, 2].map((concentration, index) => ({ id: `fixture-${index}`, concentration, signal: .1 + .3 * concentration, isBlank: concentration === 0 })) } : {}),
  ...(params.has('history') ? { isDefault: false, parentCurveId: 'fixture-missing-parent', version: 2 } : {}),
  ...(params.has('missing') ? { rSquared: undefined, validMin: undefined, validMax: undefined, note: '' } : {}),
  ...(params.has('invalid-unit') ? { concentrationUnit: 'mg/L' } : {}) };

function Fixture() {
  const [message, toast] = useState('');
  const [closed, close] = useState(false);
  const lab = { curves: defaultStandardCurves.map(c => c.id === base.id ? curve : c), records: [], curveR2WarningThreshold: .99, setCurveR2WarningThreshold: () => {},
    setDefaultStandardCurve: async () => ({ ok: true, message: 'fixture switched' }),
    saveStandardCurve: async (value: StandardCurve) => { saved.push(structuredClone(value)); if (params.has('hold')) await new Promise<void>(resolve => { release = resolve; }); return { ok: true, message: 'fixture saved' }; },
  };
  return <div className="app-shell"><div className="app-content">
    {closed ? <main>fixture returned</main> : screen === 'manager' ? <StandardCurveManagerPage lab={lab as never} onBack={() => close(true)} onToast={toast} EditorPage={StandardCurveEditorPage} CreationFlow={CalibrationCreationFlow} />
      : screen === 'detail' ? <StandardCurveDetailPage curve={curve} curves={[curve]} onBack={() => close(true)} onEdit={() => {}} onSetCurrent={lab.setDefaultStandardCurve} onToast={toast} />
      : <StandardCurveEditorPage lab={lab as never} type={type} mode={params.has('edit') ? 'edit' : 'new'} sourceMode={screen === 'fitted' ? 'fitted' : 'manual'} sourceCurve={params.has('edit') ? curve : undefined} onBack={() => close(true)} onToast={toast} />}
    <output aria-label="fixture feedback">{message}</output>
  </div></div>;
}
createRoot(document.getElementById('root')!).render(<Fixture />);

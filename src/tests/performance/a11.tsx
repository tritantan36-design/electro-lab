import { createRoot } from "react-dom/client";
import { ElectroCatalysisApp } from "@/src/app/ElectroCatalysisApp";
import { db, ensureSeedData } from "@/src/database/db";
import { defaultStandardCurves } from "@/src/features/templates/templates";
import { linearRegression, validCurvePoints } from "@/src/calculations/standardCurve";
import { curveForDisplay } from "@/src/ui/settings/CalibrationSummaryCard";
import type { StandardCurve, StandardCurvePoint } from "@/src/types/domain";
import { createBackupPayload, validateBackup } from "@/src/features/backup/backup";
import "@/app/globals.css";

const params = new URLSearchParams(location.search);
const size = Number(params.get("n") ?? 100);
const count = Number(params.get("points") ?? 5);
const heavy = params.get("heavy") === "1";
if (![100, 500, 1000].includes(size) || ![5, 50, 200].includes(count)) throw new Error("Unsupported matrix");
await db.delete(); await db.open(); await ensureSeedData();
const versions = [0, 0, 0, 0];
const curves: StandardCurve[] = Array.from({ length: size }, (_, i) => {
  const group = heavy ? (i < size * 0.7 ? 0 : 1 + i % 3) : i % 4;
  const base = defaultStandardCurves[group];
  const version = ++versions[group];
  const fitted = version > 1;
  const points: StandardCurvePoint[] = fitted ? Array.from({ length: count }, (_, j) => ({ id: `point-a11-${i}-${j}`, concentration: j / (count - 1), signal: base.intercept + base.slope * j / (count - 1) + (j % 2) * 0.00001, isBlank: j === 0 })) : [];
  const fit = fitted ? linearRegression(points) : null;
  if (fit && !fit.ok) throw new Error("Invalid fixture fit");
  return { ...base, id: version === 1 ? base.id : `curve-a11-${group}-v${version}`, parentCurveId: version > 1 ? base.id : undefined, name: `A11 ${group} v${version}`, version, sourceType: fitted ? "fitted" : "manual", isDefault: version === 1, points, pointCount: points.length, includesBlank: fitted, slope: fit?.slope ?? base.slope, intercept: fit?.intercept ?? base.intercept, rSquared: fit?.rSquared ?? null, validMin: fit?.validMin ?? base.validMin, validMax: fit?.validMax ?? base.validMax };
});
await db.standardCurves.clear(); await db.standardCurves.bulkPut(curves);
if (await db.standardCurves.count() !== size || versions.some(v => v < 2)) throw new Error("Fixture shape invalid");
const validation = validateBackup(createBackupPayload({ appVersion: "1.0.61", versionCode: 62, buildId: "a11-measurement-only", records: [], curves, revisions: [], templates: await db.reactionTemplates.toArray(), settings: {}, createdAt: "2026-10-10T00:00:00.000Z" }));
if (!validation.ok) throw new Error(`Canonical fixture validation: ${validation.errors.join("; ")}`);
const mixed = [{ concentration: null, signal: null }, { concentration: 1, signal: null }, { concentration: null, signal: 0.2 }, ...curves.find(c => c.points?.length)!.points!];
if (validCurvePoints(mixed).length !== count || !linearRegression(mixed).ok) throw new Error("Partial/empty row semantics invalid");
const micro = () => {
  const normalized = curves.map(curveForDisplay);
  const filtered = normalized.filter(c => c.type === "ammonia");
  const tasks: Record<string, () => unknown> = {
    normalizeMap: () => curves.map(curveForDisplay),
    pipeline: () => { const group = curves.map(curveForDisplay).filter(c => c.type === "ammonia"); return { current: group.find(c => c.isDefault), past: group.filter(c => !c.isDefault).sort((a, b) => b.version - a.version) }; },
    validPoints: () => validCurvePoints(mixed), regression: () => linearRegression(mixed),
    chartData: () => validCurvePoints(mixed).map(p => ({ concentration: p.concentration, signal: p.signal })),
    filterOnly: () => normalized.filter(c => c.type === "ammonia"),
    sortOnly: () => [...filtered].sort((a, b) => b.version - a.version),
    currentHistorySplit: () => ({ current: filtered.find(c => c.isDefault), past: filtered.filter(c => !c.isDefault) }),
  };
  return Object.fromEntries(Object.entries(tasks).map(([key, fn]) => { for (let i = 0; i < 3; i++) fn(); const samples = Array.from({ length: 10 }, () => { const start = performance.now(); fn(); return performance.now() - start; }); return [key, samples]; }));
};
const perf = { ready: true, size, count, heavy, versions, micro, validation: { ok: validation.ok, errors: validation.errors }, snapshot: () => db.standardCurves.toArray() };
declare global { interface Window { a11: typeof perf } }
window.a11 = perf;
createRoot(document.getElementById("root")!).render(<ElectroCatalysisApp />);

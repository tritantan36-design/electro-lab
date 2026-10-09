import { createRoot } from "react-dom/client";
import { useState } from "react";
import { db, ensureSeedData } from "@/src/database/db";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import { buildParameterSnapshot } from "@/src/features/experiments/snapshots";
import { calculateExperiment } from "@/src/calculations";
import { createBackupPayload } from "@/src/features/backup/backup";
import { useElectroLab } from "@/src/hooks/useElectroLab";
import type { ExperimentInput, ExperimentRecord } from "@/src/types/domain";

await db.delete(); await db.open(); await ensureSeedData();
const variant = new URLSearchParams(location.search).get("variant");
const isOxime = variant === "peak" || variant === "oxime195";
const template = { ...defaultTemplates.find(t => t.id === (isOxime ? "no2-to-oxime" : "no3-to-nh3"))!, dilutionFactor: 37, electrolyteVolumeMl: 17, electrodeAreaCm2: 2, replicateRsdWarningPercent: 4, voltageReference: "saved reference" };
const builtinCurve = defaultStandardCurves.find(c => isOxime ? c.oximeNmrPeak === "1.95" : c.type === "ammonia")!;
const curve = { ...builtinCurve, id: "phase1-source-curve" };
const input: ExperimentInput = { reactionTemplateId: template.id, catalystName: "synthetic legacy", potentialV: -1, durationSeconds: 3600, chargeC: 100, signalValues: [.4], signalValue: .4 };
const result = calculateExperiment({ input, template, standardCurve: curve });
const source: ExperimentRecord = { id: "phase1-legacy-source", reactionTemplateId: template.id, reactionTemplateName: template.name, catalystName: input.catalystName, potentialV: -1, durationSeconds: 3600, chargeC: 100, signalValues: [.4], signalValue: .4, signalType: template.signalType, createdAt: "2026-10-01T00:00:00.000Z", updatedAt: "2026-10-01T00:00:00.000Z", status: "normal", anomalyFlags: [], revisionCount: 0, inputSnapshot: input, parameterSnapshot: buildParameterSnapshot({ template, standardCurve: curve, calculatedAt: "2026-10-01T00:00:00.000Z" }), resultSnapshot: result };
await db.experimentRecords.put(source);
await db.standardCurves.update(builtinCurve.id, { isDefault: false });
await db.reactionTemplates.put({ ...template, dilutionFactor: 999, electrolyteVolumeMl: 99, electrodeAreaCm2: 9, voltageReference: "current reference", replicateRsdWarningPercent: 50, version: 3 });
await db.standardCurves.put({ ...curve, isDefault: false,
  ...(variant === "invalid" ? { qualityStatus: "invalid" as const } : {}),
  ...(variant === "type" ? { type: "nitrite" as const } : {}),
  ...(variant === "peak" ? { oximeNmrPeak: "1.35" as const } : {}),
});
await db.standardCurves.put({ ...curve, id: "phase1-current-v3", version: 3, slope: curve.slope * 3, isDefault: true });
if (variant === "missing") await db.standardCurves.delete(curve.id);

const phase1Integrity = {
  readData: async () => ({ curves: await db.standardCurves.toArray(), records: await db.experimentRecords.toArray(), templates: await db.reactionTemplates.toArray(), revisions: await db.experimentRevisions.toArray(), storage: { ...localStorage } }),
};
declare global { interface Window { phase1Integrity: typeof phase1Integrity } }
window.phase1Integrity = phase1Integrity;

function Harness() {
  const lab = useElectroLab();
  const [response, setResponse] = useState("");
  return <main>
    <output id="state">{JSON.stringify({ ready: lab.ready, input: lab.input, template: lab.template, curve: lab.curve, result: lab.result, error: lab.calculationError, theme: lab.theme, response })}</output>
    <button onClick={() => setResponse(lab.prepareDerivedRecord(source).message)}>derive</button>
    <button onClick={() => void lab.saveRecord().then(result => setResponse(result.message))}>save</button>
    <button onClick={() => lab.updateInput({ standardCurveId: "phase1-current-v3" })}>reselect</button>
    <button onClick={async () => {
      const curves = structuredClone(lab.curves);
      curves.push({ ...curves.find(c => c.id === "phase1-current-v3")!, id: "duplicate-current" });
      const payload = createBackupPayload({ appVersion: "test", versionCode: 62, buildId: "phase1", records: [], revisions: [], curves, templates: lab.templates, settings: { theme: "dark" } });
      try { await lab.importBackup(payload); setResponse("UNEXPECTED RESTORE SUCCESS"); }
      catch (error) { setResponse((error as Error).message); }
    }}>invalid restore</button>
  </main>;
}
createRoot(document.getElementById("root")!).render(<Harness />);

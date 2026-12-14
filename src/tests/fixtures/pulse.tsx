import { createRoot } from "react-dom/client";
import { ElectroCatalysisApp } from "@/src/app/ElectroCatalysisApp";
import { db, ensureSeedData } from "@/src/database/db";
import { readDatabaseSnapshot } from "@/src/features/backup/databaseSnapshot";
import { appBackController } from "@/src/navigation/backController";
import { writePreference } from "@/src/platform/preferences";
import { experimentInput, insightFixture } from "./phase7eData";
import { SHOW_TEST_NOTE_KEY } from "@/src/features/templates/settings";
import type { PulseConfig } from "@/src/types/domain";
import "@/app/globals.css";

// Only used on a fresh, isolated Playwright origin/context. Reload deliberately retains that test database.
await db.open(); await ensureSeedData();
if (!(await db.experimentRecords.count()) && !(await db.experimentDrafts.count())) {
  await db.experimentDrafts.put({ ...experimentInput, id: "active", catalystName: "MC 1-3 BiCe-CNT", potentialV: -1.5, durationSeconds: 3600, chargeC: 269.37, updatedAt: new Date().toISOString() });
  writePreference(SHOW_TEST_NOTE_KEY, "1");
}
let failSave = false;
let copiedText = "";
db.experimentRecords.hook("creating", () => { if (failSave) throw new Error("intentional isolated pulse save failure"); });
const fixture = {
  seedQcRecords: async (repeat = false) => {
    await db.experimentRecords.clear();
    const pulse = { reductionPotentialV: -1.5, reductionDurationS: 75, recoveryPotentialV: 0, recoveryDurationS: 10 };
    const configs = [pulse, { ...pulse, recoveryPotentialV: -.25 }, { ...pulse, recoveryPotentialV: .25 }, { ...pulse, reductionDurationS: 300 }, ...(repeat ? [pulse] : [])];
    await db.experimentRecords.bulkPut(configs.map((pulseConfig, i) => {
      const r = insightFixture(`qc-${i}`, [10, 30, 50, 70, 65.136420620026996][i], '0.5 M NaOH + 0.5 M NaNO₂ + 120 μL CYC', '非空烧 MC 1-3 BiCe-CNT');
      return { ...r, createdAt: new Date().toISOString(), potentialV: -1.5, pulseConfig,
        inputSnapshot: { ...r.inputSnapshot, potentialV: -1.5, pulseConfig } };
    }));
  },
  snapshot: () => readDatabaseSnapshot(),
  failSave: (value: boolean) => { failSave = value; },
  mockClipboard: () => { Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (text: string) => { copiedText = text; } } }); },
  copiedText: () => copiedText,
  seedRecentNotes: async (notes: string[], configs?: Array<PulseConfig | undefined>) => {
    const record = (await db.experimentRecords.toArray())[0];
    if (!record) throw new Error("Isolated fixture record required");
    for (const [index, testNote] of notes.entries()) {
      const pulseConfig = configs ? configs[index] : record.pulseConfig;
      const potentialV = pulseConfig?.reductionPotentialV ?? record.potentialV;
      const afterSnapshot = { ...record, testNote, pulseConfig, potentialV,
        inputSnapshot: { ...record.inputSnapshot, testNote, pulseConfig, potentialV },
        ...(record.calculationSnapshot ? { calculationSnapshot: { ...record.calculationSnapshot, inputs: { ...record.calculationSnapshot.inputs, testNote, pulseConfig, potentialV } } } : {}) };
      await db.experimentRevisions.add({
      id: `ui-v2-note-${index}`, experimentId: record.id, actionType: "edited", changedFields: ["testNote"],
      changedAt: new Date().toISOString(), noteUseSequence: index + 2, afterSnapshot,
    });
    }
  },
  back: () => appBackController.handle(async () => { throw new Error("unexpected fixture exit"); }),
};
declare global { interface Window { pulseFixture: typeof fixture } }
window.pulseFixture = fixture;
createRoot(document.getElementById("root")!).render(<ElectroCatalysisApp />);

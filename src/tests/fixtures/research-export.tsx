import { createRoot } from "react-dom/client";
import { useState } from "react";
import { db, ensureSeedData } from "@/src/database/db";
import { useElectroLab } from "@/src/hooks/useElectroLab";
import { RecordsPage } from "@/src/ui/pages/RecordsPage";
import { researchRecord } from "../helpers/researchExportFixture";
import { recordsToXlsxInWorker } from "@/src/features/export/researchExportClient";
import "@/app/globals.css";

declare global { interface Window { researchExport: { large: () => Promise<{ bytes: number; ticks: number; elapsedMs: number }> } } }
await ensureSeedData();
await db.experimentRecords.bulkPut([researchRecord("browser-a", "材料 A", -1), researchRecord("browser-b", "材料 B", -1.6, true)]);
window.researchExport = { large: async () => {
  let ticks = 0; const timer = setInterval(() => ticks++, 16), start = performance.now();
  try {
    const blob = await recordsToXlsxInWorker(Array.from({ length: 1000 }, (_, i) => researchRecord(`large-${i}`, `材料 ${i % 10}`)));
    return { bytes: blob.size, ticks, elapsedMs: performance.now() - start };
  } finally { clearInterval(timer); }
} };
function Harness() {
  const lab = useElectroLab(), [toast, setToast] = useState("");
  return <div className="app-shell" data-ready={lab.records.length === 2}>
    <output id="export-toast">{toast}</output><RecordsPage lab={lab} onToast={setToast} onOpenCalculator={() => {}} />
  </div>;
}
createRoot(document.getElementById("root")!).render(<Harness />);

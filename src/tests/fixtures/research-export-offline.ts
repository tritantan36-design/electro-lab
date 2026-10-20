import { recordsToXlsxInWorker } from "@/src/features/export/researchExportClient";
import { researchRecord } from "../helpers/researchExportFixture";
declare global { interface Window { researchOfflineExport: () => Promise<number[]> } }
window.researchOfflineExport = async () => Array.from(new Uint8Array(await (await recordsToXlsxInWorker([researchRecord()])).arrayBuffer()));
document.body.dataset.ready = "true";

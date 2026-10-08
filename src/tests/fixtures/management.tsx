import { createRoot } from "react-dom/client";
import { ElectroCatalysisApp } from "@/src/app/ElectroCatalysisApp";
import { db, ensureSeedData } from "@/src/database/db";
import { appBackController } from "@/src/navigation/backController";
import { defaultStandardCurves } from "@/src/features/templates/templates";
import { experimentInput } from "./phase7eData";
import "@/app/globals.css";

await db.delete();
await db.open();
await ensureSeedData();
const params = new URLSearchParams(location.search);
const reactionTemplateId = params.get("template") ?? "no3-to-nh3";
await db.standardCurves.put({ ...defaultStandardCurves.find((curve) => curve.oximeNmrPeak === "1.95")!, id: "shortcut-historical-195", name: "快捷历史1.95", slope: 0.12345, version: 99, isDefault: false, isActive: true, status: "active" });
await db.experimentDrafts.put({ ...experimentInput, reactionTemplateId, id: "active", updatedAt: new Date().toISOString(), signalValues: [0.2, 0.3], experimentalConditions: { electrolyte: "已填写实验条件，不能被母版覆盖" }, ...(params.has("historical") ? { standardCurveId: "shortcut-historical-195" } : {}) });

const managementTest = {
  draft: () => db.experimentDrafts.get("active"),
  curves: () => db.standardCurves.toArray(),
  failNextCurveSave: () => {
    const fail = () => { db.standardCurves.hook("creating").unsubscribe(fail); throw new Error("injected UI curve save failure"); };
    db.standardCurves.hook("creating").subscribe(fail);
  },
  back: () => appBackController.handle(async () => { throw new Error("unexpected exit"); }),
  invalidateCurve: () => db.standardCurves.update("shortcut-historical-195", { isActive: false, status: "archived", isDefault: false }),
  removeReaction: (id: string) => db.reactionTemplates.delete(id),
  renameReaction: (id: string) => db.reactionTemplates.update(id, { shortName: "已刷新模板" }),
};
declare global { interface Window { managementTest: typeof managementTest } }
window.managementTest = managementTest;
createRoot(document.getElementById("root")!).render(<ElectroCatalysisApp />);

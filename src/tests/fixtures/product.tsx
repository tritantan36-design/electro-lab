import type { ExperimentRecord, StandardCurve } from "@/src/types/domain";
import { createRoot } from "react-dom/client";
import { ElectroCatalysisApp } from "@/src/app/ElectroCatalysisApp";
import { db, ensureSeedData } from "@/src/database/db";
import { writePreference } from "@/src/platform/preferences";
import { defaultStandardCurves } from "@/src/features/templates/templates";
import { experimentInput, insightFixture, insightFixtures } from "./phase7eData";
import { readDatabaseSnapshot } from "@/src/features/backup/databaseSnapshot";
import { appBackController } from "@/src/navigation/backController";
import "@/app/globals.css";
await db.delete();
await db.open();
await ensureSeedData();
await db.experimentRecords.bulkPut(insightFixtures());
const comparisonAuditCase = new URLSearchParams(location.search).get("comparisonAuditCase");
if (comparisonAuditCase) {
  const records = await db.experimentRecords.toArray();
  await db.experimentRecords.bulkPut(records.map(record => ({ ...record, parameterSnapshot: {
    ...record.parameterSnapshot, voltageReference: comparisonAuditCase === "unknown" && record.catalystName === "B" ? "未知"
      : comparisonAuditCase === "internal" && record.id === "a" || comparisonAuditCase === "cross" && record.catalystName === "B"
        ? "V vs Ag/AgCl" : "V vs Hg/HgO" } })));
  if (comparisonAuditCase === "orphans") {
    const missing = insightFixture("missing-other-potential", 20); missing.potentialV = -1.5;
    missing.resultSnapshot = null; missing.resultSummary = undefined;
    const invalid = insightFixture("invalid-potential", 30); invalid.potentialV = Number.NaN;
    await db.experimentRecords.bulkPut([missing, invalid]);
  }
}
if (new URLSearchParams(location.search).has("hierarchyUi")) {
  const second = insightFixture("hierarchy-13", 75, "0.5 M NaOH + 0.5 M NaNO₂ + 60 μL CYC + 长电解液配方用于视觉验收");
  const third = insightFixture("hierarchy-14", 45);
  second.potentialV = second.inputSnapshot.potentialV = -1.3;
  third.potentialV = third.inputSnapshot.potentialV = -1.4;
  await db.experimentRecords.bulkPut([second, third, insightFixture("hierarchy-long-material", 35, "KOH", "new 3-1 BiCe-CNT 长材料名称用于窄屏验收")]);
}
if (new URLSearchParams(location.search).has("comparisonPolishNames")) {
  await db.experimentRecords.bulkPut([
    "铋铈复合碳纳米管催化剂超长中文名称用于双行验收",
    "BiCeCNTUnbrokenCatalystNameForTwoLineResponsiveAcceptance",
    "new 3-1 BiCe-CNT 长材料名称混合文字用于双行验收",
  ].map((name, index) => insightFixture(`polish-name-${index}`, 10 + index * 30, "KOH", name)));
}
if (new URLSearchParams(location.search).has("comparisonSingle")) {
  const all = await db.experimentRecords.toArray();
  await db.experimentRecords.clear();
  await db.experimentRecords.bulkPut(all.filter((record) => record.catalystName === "A"));
}
if (new URLSearchParams(location.search).has("comparisonMismatch")) {
  const all = await db.experimentRecords.toArray();
  await db.experimentRecords.bulkPut(all.map((record) => record.catalystName === "A" ? record : {
    ...record,
    parameterSnapshot: { ...record.parameterSnapshot, reactionTemplateProduct: "ammonia" as const },
  }));
}
if (new URLSearchParams(location.search).has("comparisonInvalid")) {
  const all = await db.experimentRecords.toArray();
  await db.experimentRecords.bulkPut(all.map((record) => record.catalystName === "B"
    ? { ...record, resultSnapshot: null, resultSummary: undefined }
    : record));
}
if (new URLSearchParams(location.search).has("comparisonNumeric")) {
  const extras = [[-1.0, 40], [-1.5, 30]].map(([potentialV, fe], index) => {
    const record = insightFixture(`numeric-b-${index}`, fe, "KOH", "B");
    record.potentialV = potentialV;
    record.inputSnapshot.potentialV = potentialV;
    return record;
  });
  await db.experimentRecords.bulkPut(extras);
}
if (new URLSearchParams(location.search).has("chartEdges")) {
  // Synthetic saved points only: exercise long signed X labels, Y=0 and a high boundary.
  await db.experimentRecords.bulkPut(["A", "B"].flatMap(material =>
    [[-12.34567, 0], [-0.0001, 99.999], [2.56789, 98.55], [3, 115.55]].map(([potentialV, fe], index) => {
      const record = insightFixture(`chart-edge-${material}-${index}`, fe, "KOH", material);
      return { ...record, potentialV, inputSnapshot: { ...record.inputSnapshot, potentialV } };
    })));
}
if (new URLSearchParams(location.search).has("expandedUi")) {
  const long = insightFixture("long-ui", 75, "0.5 M NaOH + 0.5 M NaNO₂ + 60 μL CYC + 长电解液条件文本用于窄屏检查，不裁剪保存配方");
  long.potentialV = -1.3;
  long.inputSnapshot.potentialV = -1.3;
  // Synthetic historical missing fields: the UI must not infer snapshot values.
  delete (long as Partial<ExperimentRecord>).chargeC;
  delete (long as Partial<ExperimentRecord>).durationSeconds;
  await db.experimentRecords.put(long);
}
const requestedTemplate = new URLSearchParams(location.search).get("template");
const fixtureTemplate = ["no2-to-oxime", "no3-to-oxime", "no2-to-nh3", "no3-to-nh3"].includes(requestedTemplate ?? "") ? requestedTemplate! : experimentInput.reactionTemplateId;
await db.experimentDrafts.put({ ...experimentInput, reactionTemplateId: fixtureTemplate, id: "active", updatedAt: new Date().toISOString() });
await db.standardCurves.put({ ...defaultStandardCurves.find((curve) => curve.oximeNmrPeak === "1.95")!, id: "7e-historical-195", name: "7E 1.95 历史标曲", slope: 0.12345, version: 99, isDefault: false, isActive: true, status: "active" });
writePreference("electro-insight-reaction", "no2-to-oxime");
writePreference("electro-insight-catalyst", "A");
writePreference("electro-insight-range", "all");
declare global { interface Window { phase7eRecords: () => Promise<ExperimentRecord[]>; phase7eCurves: () => Promise<StandardCurve[]> } }
window.phase7eRecords = () => db.experimentRecords.toArray();
window.phase7eCurves = () => db.standardCurves.toArray();
const referenceTest = {
  snapshot: async () => ({ database: await readDatabaseSnapshot(), preferences: Object.fromEntries(Object.keys(localStorage).sort().map(key => [key, localStorage.getItem(key)])) }),
  back: () => appBackController.handle(async () => { throw new Error("unexpected reference root exit"); }),
};
declare global { interface Window { phase7eReference: typeof referenceTest } }
window.phase7eReference = referenceTest;
createRoot(document.getElementById("root")!).render(<ElectroCatalysisApp />);

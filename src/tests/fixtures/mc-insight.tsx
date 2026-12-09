import { createRoot } from "react-dom/client";
import { ElectroCatalysisApp } from "@/src/app/ElectroCatalysisApp";
import { db, ensureSeedData } from "@/src/database/db";
import { readDatabaseSnapshot } from "@/src/features/backup/databaseSnapshot";
import { writePreference } from "@/src/platform/preferences";
import { appBackController } from "@/src/navigation/backController";
import { mcRecord, mcExampleRecords, mcName, mcElectrolyteA, mcElectrolyteB, pulseA, pulseB } from "./mcInsightData";
import "@/app/globals.css";

// Dedicated HTML used only by fresh Playwright contexts, never by the production application entry.
const scenario = new URLSearchParams(location.search).get("scenario");
const liquid = (record: ReturnType<typeof mcRecord>, electrolyte: string) => ({ ...record, experimentalConditions: { electrolyte }, inputSnapshot: { ...record.inputSnapshot, experimentalConditions: { electrolyte } } });
let records = [...mcExampleRecords(), liquid(mcRecord("E1", 48, pulseA), mcElectrolyteB), liquid(mcRecord("E2", 50, pulseA), mcElectrolyteB),
  mcRecord("P2", 28, { ...pulseA, reductionPotentialV: -1.2 }),
  mcRecord("P3", 30, { ...pulseA, reductionPotentialV: -1.4 }),mcRecord("P4", 32, { ...pulseB, reductionPotentialV: -1.4 }),mcRecord("P5", 28, { ...pulseA, reductionPotentialV: -1.45 }), mcRecord("U1", 20), mcRecord("U2", 22), mcRecord("broken", 25, { ...pulseA, recoveryDurationS: 0 }),
  mcRecord("ordinary1", 50, undefined, "BiCe-CNT"), liquid(mcRecord("ordinary2", 52, undefined, "BiCe-CNT"), mcElectrolyteB),
  mcRecord("not-mc1", 40, pulseA, "MCCNT"), liquid(mcRecord("not-mc2", 42, pulseB, "MCCNT"), mcElectrolyteB)];
if (scenario === "long") records = records.map(record => record.experimentalConditions?.electrolyte === mcElectrolyteA
  ? liquid(record, mcElectrolyteA + " · 反应物与电解液长文本条件 Long electrolyte condition CYC 60 μL") : record);
if (scenario === "one" || scenario === "no-yield") records = [mcRecord("solo", 38, pulseA)];
if (scenario === "no-yield") records[0].resultSummary!.yieldRateMean = Number.NaN;
if (scenario === "unknown") records = [mcRecord("legacy1", 30), liquid(mcRecord("legacy2", 32), mcElectrolyteB)];
if (scenario === "unknown") records[0].testNote = "-1.5v 300s 0v 40s";
if (scenario === "electrolyte") records = [mcRecord("a",30,pulseA),liquid(mcRecord("b",40,pulseA),mcElectrolyteB)];
if (scenario === "pulse") records = [mcRecord("a",30,pulseA),mcRecord("b",40,pulseB)];
await db.open(); await ensureSeedData();
if (!(await db.experimentRecords.count())) await db.experimentRecords.bulkPut(records);
writePreference("electro-insight-catalyst", mcName);
writePreference("electro-insight-reaction", "no2-to-oxime");
writePreference("electro-insight-range", "all");
const fixture = { snapshot: () => readDatabaseSnapshot(), back: () => appBackController.handle(async () => { throw new Error("Unexpected test app exit"); }) };
declare global { interface Window { mcInsightFixture: typeof fixture } }
window.mcInsightFixture = fixture;
createRoot(document.getElementById("root")!).render(<ElectroCatalysisApp />);

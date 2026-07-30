import Dexie, { type Table } from "dexie";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import type {
  ExperimentDraft,
  ExperimentRecord,
  ExperimentRevision,
  ReactionTemplate,
  StandardCurve,
} from "@/src/types/domain";

class ElectroLabDatabase extends Dexie {
  reactionTemplates!: Table<ReactionTemplate, string>;
  standardCurves!: Table<StandardCurve, string>;
  experimentRecords!: Table<ExperimentRecord, string>;
  experimentDrafts!: Table<ExperimentDraft, string>;
  experimentRevisions!: Table<ExperimentRevision, string>;

  constructor() {
    super("electrocatalysis_lab_db");
    this.version(1).stores({
      reactionTemplates: "id, product, signalType, updatedAt",
      standardCurves: "id, analyte, signalType, isActive, updatedAt",
      experimentRecords:
        "id, reactionTemplateId, catalystName, potentialV, createdAt, updatedAt, status, deletedAt",
      experimentDrafts: "id, reactionTemplateId, updatedAt",
      experimentRevisions: "id, experimentId, changedAt",
    });
  }
}

export const db = new ElectroLabDatabase();

export async function ensureSeedData(): Promise<void> {
  const templateCount = await db.reactionTemplates.count();
  if (templateCount === 0) {
    await db.reactionTemplates.bulkPut(defaultTemplates);
  }

  const curveCount = await db.standardCurves.count();
  if (curveCount === 0) {
    await db.standardCurves.bulkPut(defaultStandardCurves);
  }
}

export async function getTemplates(): Promise<ReactionTemplate[]> {
  await ensureSeedData();
  return db.reactionTemplates.toArray();
}

export async function getCurves(): Promise<StandardCurve[]> {
  await ensureSeedData();
  return db.standardCurves.toArray();
}

export async function getActiveRecords(includeDeleted = false): Promise<ExperimentRecord[]> {
  const all = await db.experimentRecords.orderBy("createdAt").reverse().toArray();
  return includeDeleted ? all : all.filter((record) => !record.deletedAt);
}

export async function getCatalystSuggestions(): Promise<string[]> {
  const records = await db.experimentRecords.toArray();
  return Array.from(
    new Set(records.map((record) => record.catalystName.trim()).filter(Boolean)),
  ).slice(0, 8);
}

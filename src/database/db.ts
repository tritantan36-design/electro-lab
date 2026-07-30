import Dexie, { type Table } from "dexie";
import { normalizeLegacyRecord } from "@/src/calculations/replicates";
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
    this.version(2)
      .stores({
        reactionTemplates: "id, product, signalType, updatedAt",
        standardCurves: "id, analyte, signalType, isActive, updatedAt",
        experimentRecords:
          "id, reactionTemplateId, catalystName, potentialV, createdAt, updatedAt, status, deletedAt",
        experimentDrafts: "id, reactionTemplateId, updatedAt",
        experimentRevisions: "id, experimentId, changedAt",
      })
      .upgrade(async (tx) => {
        await tx
          .table("experimentRecords")
          .toCollection()
          .modify((record) => {
            const normalized = normalizeLegacyRecord(record as ExperimentRecord);
            Object.assign(record, normalized);
          });
        await tx
          .table("experimentDrafts")
          .toCollection()
          .modify((draft) => {
            if (!Array.isArray(draft.signalValues)) {
              draft.signalValues =
                draft.signalValue === null || draft.signalValue === undefined ? [] : [draft.signalValue];
            }
          });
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

  const templates = await db.reactionTemplates.toArray();
  const templatesMissingRsd = templates.filter((template) => template.replicateRsdWarningPercent === undefined);
  if (templatesMissingRsd.length) {
    await db.reactionTemplates.bulkPut(
      templatesMissingRsd.map((template) => ({
        ...template,
        replicateRsdWarningPercent: 5,
        updatedAt: template.updatedAt,
      })),
    );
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
  const normalized = all.map(normalizeLegacyRecord);
  return includeDeleted ? normalized : normalized.filter((record) => !record.deletedAt);
}

export async function getCatalystSuggestions(): Promise<string[]> {
  const records = await db.experimentRecords.toArray();
  return Array.from(
    new Set(records.map((record) => record.catalystName.trim()).filter(Boolean)),
  ).slice(0, 8);
}

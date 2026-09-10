import { normalizeLegacyRecord } from "@/src/calculations/replicates";
import { db } from "@/src/database/db";
import { validateBackup } from "@/src/features/backup/backup";

export interface BackupReplaceReport {
  records: number;
  curves: number;
  revisions: number;
  templates: number;
  drafts: number;
}

export async function replaceDatabaseFromBackup(value: unknown): Promise<BackupReplaceReport> {
  const validation = validateBackup(value);
  if (!validation.ok || !validation.payload) {
    throw new Error(validation.errors.join("；") || "备份文件校验失败");
  }
  const payload = validation.payload;
  const incoming = payload.data;
  const tables = [db.reactionTemplates, db.standardCurves, db.experimentRecords, db.experimentDrafts, db.experimentRevisions];

  await db.transaction("rw", tables, async () => {
    await Promise.all(tables.map((table) => table.clear()));
    await db.reactionTemplates.bulkPut(incoming.reactionTemplates);
    await db.standardCurves.bulkPut(incoming.standardCurves);
    await db.experimentRecords.bulkPut(incoming.experiments.map(normalizeLegacyRecord));
    if (payload.includeDrafts && incoming.drafts) await db.experimentDrafts.bulkPut(incoming.drafts);
    await db.experimentRevisions.bulkPut(incoming.experimentRevisions);
  });

  return {
    records: incoming.experiments.length,
    curves: incoming.standardCurves.length,
    revisions: incoming.experimentRevisions.length,
    templates: incoming.reactionTemplates.length,
    drafts: payload.includeDrafts ? incoming.drafts?.length ?? 0 : 0,
  };
}

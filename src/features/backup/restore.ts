import { normalizeExperimentRecord } from "@/src/compatibility/experimentRecord";
import { db } from "@/src/database/db";
import { validateBackup } from "@/src/features/backup/backup";

export interface BackupReplaceReport {
  records: number;
  curves: number;
  revisions: number;
  templates: number;
  drafts: number;
}

export type BackupRestorePhase = "validation" | "database" | "post-restore";

export class BackupRestoreError extends Error {
  constructor(
    message: string,
    readonly phase: BackupRestorePhase,
    readonly cause?: unknown,
  ) {
    super(message);
    this.name = "BackupRestoreError";
  }
}

export async function replaceDatabaseFromBackup(value: unknown): Promise<BackupReplaceReport> {
  const validation = validateBackup(value);
  if (!validation.ok || !validation.payload) {
    throw new BackupRestoreError(validation.errors.join("；") || "备份文件校验失败", "validation");
  }
  const payload = validation.payload;
  const incoming = payload.data;
  const tables = [db.reactionTemplates, db.standardCurves, db.experimentRecords, db.experimentDrafts, db.experimentRevisions];

  try {
    await db.transaction("rw", tables, async () => {
      await Promise.all(tables.map((table) => table.clear()));
      await db.reactionTemplates.bulkPut(incoming.reactionTemplates);
      await db.standardCurves.bulkPut(incoming.standardCurves);
      // Match backup export's compatibility contract for current and historical records.
      await db.experimentRecords.bulkPut(incoming.experiments.map(normalizeExperimentRecord));
      if (payload.includeDrafts && incoming.drafts) await db.experimentDrafts.bulkPut(incoming.drafts);
      await db.experimentRevisions.bulkPut(incoming.experimentRevisions);
      const [templates, curves, records, drafts, revisions] = await Promise.all([
        db.reactionTemplates.count(), db.standardCurves.count(), db.experimentRecords.count(), db.experimentDrafts.count(), db.experimentRevisions.count(),
      ]);
      const expectedDrafts = payload.includeDrafts ? incoming.drafts?.length ?? 0 : 0;
      if (templates !== incoming.reactionTemplates.length || curves !== incoming.standardCurves.length || records !== incoming.experiments.length || drafts !== expectedDrafts || revisions !== incoming.experimentRevisions.length) {
        throw new Error("备份恢复写入校验失败");
      }
    });
  } catch (error) {
    throw new BackupRestoreError("恢复失败，数据库事务已回滚，本地数据未更改。", "database", error);
  }

  return {
    records: incoming.experiments.length,
    curves: incoming.standardCurves.length,
    revisions: incoming.experimentRevisions.length,
    templates: incoming.reactionTemplates.length,
    drafts: payload.includeDrafts ? incoming.drafts?.length ?? 0 : 0,
  };
}

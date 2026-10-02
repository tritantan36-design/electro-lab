import { db } from "@/src/database/db";
import type {
  ExperimentDraft,
  ExperimentRecord,
  ExperimentRevision,
  ReactionTemplate,
  StandardCurve,
} from "@/src/types/domain";

export interface DatabaseSnapshot {
  templates: ReactionTemplate[];
  curves: StandardCurve[];
  records: ExperimentRecord[];
  drafts: ExperimentDraft[];
  revisions: ExperimentRevision[];
}

/**
 * Read every table participating in a backup from one IndexedDB readonly snapshot.
 * Consumers may normalize legacy records after this transaction without mixing DB times.
 */
export async function readDatabaseSnapshot(): Promise<DatabaseSnapshot> {
  return db.transaction(
    "r",
    [db.reactionTemplates, db.standardCurves, db.experimentRecords, db.experimentDrafts, db.experimentRevisions],
    async () => {
      const [templates, curves, records, drafts, revisions] = await Promise.all([
        db.reactionTemplates.toArray(),
        db.standardCurves.toArray(),
        db.experimentRecords.toArray(),
        db.experimentDrafts.toArray(),
        db.experimentRevisions.toArray(),
      ]);
      return { templates, curves, records, drafts, revisions };
    },
  );
}

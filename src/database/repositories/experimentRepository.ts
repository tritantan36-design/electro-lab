import { db } from "@/src/database/db";
import { normalizeExperimentRecord, type CanonicalExperimentRecord } from "@/src/compatibility/experimentRecord";
import { localExperimentDateKey, nextExperimentId } from "@/src/features/experiments/experimentIdentity";
import { buildRevision } from "@/src/features/experiments/records";
import { isPulseConfig } from "@/src/features/experiments/pulse";
import type { ExperimentDraft, ExperimentRecord, ExperimentRevision } from "@/src/types/domain";

/** Called only inside the record+revision write transaction. Millisecond ties cannot reorder successful uses. */
async function withNoteUseOrder(revision: ExperimentRevision): Promise<ExperimentRevision> {
  const record = revision.afterSnapshot ?? revision.newData;
  const used = revision.actionType === "created" || revision.changedFields?.some(key => key === "testNote" || key === "pulseConfig");
  if (!used || !record || !record.testNote?.trim() && !isPulseConfig(record.pulseConfig)) return revision;
  let maximum = 0;
  await db.experimentRevisions.toCollection().each(item => { if (Number.isSafeInteger(item.noteUseSequence)) maximum = Math.max(maximum, item.noteUseSequence!); });
  if (!Number.isSafeInteger(maximum + 1)) throw new Error("备注使用顺序超出存储范围");
  return { ...revision, noteUseSequence: maximum + 1 };
}

export async function persistNewExperimentRecord(params: { record: ExperimentRecord; revisionId: string; appVersion: string; buildId: string }): Promise<ExperimentRecord> {
  const localDate = new Date(params.record.createdAt);
  if (Number.isNaN(localDate.getTime())) throw new Error("实验记录创建时间无效");
  let savedRecord: ExperimentRecord | null = null;
  await db.transaction("rw", db.experimentRecords, db.experimentRevisions, async () => {
    const datePrefix = `${localExperimentDateKey(localDate)}-`;
    const sameDayRecords = await db.experimentRecords.where("experimentId").startsWith(datePrefix).toArray();
    savedRecord = { ...params.record, experimentId: nextExperimentId(sameDayRecords, localDate) };
    await db.experimentRecords.add(savedRecord);
    await db.experimentRevisions.add(await withNoteUseOrder(buildRevision({ id: params.revisionId, experimentId: savedRecord.id, revisionNumber: 1, actionType: "created", changedAt: params.record.createdAt, changedFields: ["initial"], afterSnapshot: savedRecord, appVersion: params.appVersion, buildId: params.buildId })));
  });
  if (!savedRecord) throw new Error("实验记录保存失败");
  return savedRecord;
}

async function getExperimentRestoreSource(experimentId: string, revisionId: string): Promise<{ current?: CanonicalExperimentRecord; target?: ExperimentRevision }> {
  const [current, target] = await Promise.all([db.experimentRecords.get(experimentId), db.experimentRevisions.get(revisionId)]);
  return { current: current ? normalizeExperimentRecord(current) : undefined, target };
}

export async function listExperimentRevisions(experimentId: string): Promise<ExperimentRevision[]> {
  return db.experimentRevisions.where("experimentId").equals(experimentId).toArray();
}

export async function listAllExperimentRevisions(): Promise<ExperimentRevision[]> {
  return db.experimentRevisions.orderBy("changedAt").toArray();
}

export async function getExperimentDraft(draftId: string): Promise<ExperimentDraft | undefined> {
  return db.experimentDrafts.get(draftId);
}

export async function persistExperimentDraft(draft: ExperimentDraft): Promise<void> {
  await db.experimentDrafts.put(draft);
}

export async function deleteExperimentDraft(draftId: string): Promise<void> {
  await db.experimentDrafts.delete(draftId);
}

export async function deleteLocalExperimentDatabase(): Promise<void> {
  await db.delete();
}

export async function setExperimentDeletedAt(experimentId: string, deletedAt: string | null, updatedAt: string): Promise<void> {
  await db.experimentRecords.update(experimentId, { deletedAt, updatedAt });
}

export async function getExperimentRecordsByIds(experimentIds: string[]): Promise<Array<ExperimentRecord | undefined>> {
  return db.experimentRecords.bulkGet(experimentIds);
}

export async function persistExperimentRecords(records: ExperimentRecord[]): Promise<void> {
  await db.experimentRecords.bulkPut(records);
}

export async function getExperimentRecord(experimentId: string): Promise<ExperimentRecord | undefined> {
  return db.experimentRecords.get(experimentId);
}

export async function persistExperimentRecord(record: ExperimentRecord): Promise<void> {
  await db.experimentRecords.put(record);
}

export async function reviseExperimentRecord<T>(id: string, decide: (
  current: ExperimentRecord | undefined,
  revisions: ExperimentRevision[],
) => { result: T; change?: { record: ExperimentRecord; revision: ExperimentRevision } }): Promise<T> {
  return db.transaction("rw", db.experimentRecords, db.experimentRevisions, async () => {
    const current = await db.experimentRecords.get(id);
    const { result, change } = decide(current, await listExperimentRevisions(id));
    if (change) {
      await db.experimentRecords.put(change.record);
      await db.experimentRevisions.add(await withNoteUseOrder(change.revision));
    }
    return result;
  });
}

/** All restore reads, application decisions and writes share the same serializable transaction. */
export async function runExperimentRestoreTransaction<T>(operation: (repository: {
  getSource: typeof getExperimentRestoreSource;
  listRevisions: typeof listExperimentRevisions;
  persist: (record: ExperimentRecord, revision: ExperimentRevision) => Promise<void>;
}) => Promise<T>): Promise<T> {
  return db.transaction("rw", db.experimentRecords, db.experimentRevisions, () => operation({
    getSource: getExperimentRestoreSource,
    listRevisions: listExperimentRevisions,
    persist: async (record, revision) => {
      await db.experimentRecords.put(record);
      await db.experimentRevisions.add(await withNoteUseOrder(revision));
    },
  }));
}

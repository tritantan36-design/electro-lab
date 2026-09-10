import { db } from "@/src/database/db";
import { localExperimentDateKey, nextExperimentId } from "@/src/features/experiments/experimentIdentity";
import { buildRevision } from "@/src/features/experiments/records";
import type { ExperimentRecord } from "@/src/types/domain";

export async function persistNewExperimentRecord(params: {
  record: ExperimentRecord;
  revisionId: string;
  appVersion: string;
  buildId: string;
}): Promise<ExperimentRecord> {
  const localDate = new Date(params.record.createdAt);
  if (Number.isNaN(localDate.getTime())) throw new Error("实验记录创建时间无效");
  let savedRecord: ExperimentRecord | null = null;

  await db.transaction("rw", db.experimentRecords, db.experimentRevisions, async () => {
    const datePrefix = `${localExperimentDateKey(localDate)}-`;
    const sameDayRecords = await db.experimentRecords.where("experimentId").startsWith(datePrefix).toArray();
    savedRecord = { ...params.record, experimentId: nextExperimentId(sameDayRecords, localDate) };
    const initialRevision = buildRevision({
      id: params.revisionId,
      experimentId: savedRecord.id,
      revisionNumber: 1,
      actionType: "created",
      changedAt: params.record.createdAt,
      changedFields: ["initial"],
      afterSnapshot: savedRecord,
      appVersion: params.appVersion,
      buildId: params.buildId,
    });
    await db.experimentRecords.add(savedRecord);
    await db.experimentRevisions.add(initialRevision);
  });

  if (!savedRecord) throw new Error("实验记录保存失败");
  return savedRecord;
}

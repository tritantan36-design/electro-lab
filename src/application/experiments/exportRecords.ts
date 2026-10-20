import { getExperimentRecordsByIds } from "@/src/database/repositories/experimentRepository";
import { recordExportFilename, type RecordExportScope } from "@/src/features/export/recordsExport";
import { recordsToXlsxInWorker } from "@/src/features/export/researchExportClient";
import { saveOrShareFile } from "@/src/platform/fileExport";

/** Scope is chosen by UI IDs; raw repository reads avoid read-time legacy result synthesis. */
export async function exportSavedRecords(ids: string[], scope: RecordExportScope): Promise<void> {
  if (!ids.length) throw new Error("没有可导出的实验记录");
  if (new Set(ids).size !== ids.length) throw new Error("导出范围含重复实验，请刷新后重试");
  const saved = await getExperimentRecordsByIds(ids);
  if (saved.some(record => !record)) throw new Error("部分实验已不存在，请刷新后重新选择导出范围");
  const content = await recordsToXlsxInWorker(saved.filter(record => record !== undefined));
  await saveOrShareFile({ filename: recordExportFilename(scope), content,
    mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", dialogTitle: "保存或分享实验记录" });
}

/// <reference types="vite/client" />
import type { ExperimentRecord } from "@/src/types/domain";
import ResearchExportWorker from "./researchExport.worker?worker&inline";

/** Browser/WebView boundary; projection, XML and ZIP work all run off the UI thread. */
export async function recordsToXlsxInWorker(records: ExperimentRecord[]): Promise<Blob> {
  if (!records.length) throw new Error("没有可导出的实验记录");
  if (typeof Worker === "undefined") throw new Error("当前环境不支持离线 Excel 生成，请使用支持 Worker 的浏览器或 WebView");
  return new Promise((resolve, reject) => {
    // Inline the bundled worker in the cached app JS: first export must not
    // depend on a worker asset that has never been fetched before going offline.
    const worker = new ResearchExportWorker();
    worker.onmessage = (event: MessageEvent<{ bytes?: ArrayBuffer; error?: string }>) => {
      worker.terminate();
      if (event.data.error) reject(new Error(event.data.error));
      else if (event.data.bytes) resolve(new Blob([event.data.bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
      else reject(new Error("Excel 生成器返回空内容"));
    };
    worker.onerror = () => { worker.terminate(); reject(new Error("Excel 离线生成失败，请重试或缩小筛选范围")); };
    try { worker.postMessage(records); } catch (error) { worker.terminate(); reject(error); }
  });
}

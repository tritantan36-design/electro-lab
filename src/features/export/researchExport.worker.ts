import { generateResearchXlsx } from "./recordsExport";
import type { ExperimentRecord } from "@/src/types/domain";

const worker = self as unknown as { onmessage: ((event: MessageEvent<ExperimentRecord[]>) => void) | null;
  postMessage: (data: unknown, transfer?: Transferable[]) => void };
worker.onmessage = async event => {
  try {
    const bytes = await (await generateResearchXlsx(event.data)).arrayBuffer();
    worker.postMessage({ bytes }, [bytes]);
  } catch (error) { worker.postMessage({ error: error instanceof Error ? error.message : "Excel 生成失败" }); }
};

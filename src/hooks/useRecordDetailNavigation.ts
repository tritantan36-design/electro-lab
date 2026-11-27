import { useState } from "react";
import { backFromRecordDetail, openSourceRecordDetail } from "@/src/features/experiments/records";
import type { ExperimentRecord } from "@/src/types/domain";

/** Owns only transient record-detail navigation; it never changes record filters or persisted data. */
export function useRecordDetailNavigation(records: ExperimentRecord[]) {
  const [selection, setSelectedRecord] = useState<ExperimentRecord | null>(null);
  const selectedRecord = selection ? records.find(record => record.id === selection.id) ?? selection : null;
  const [returnStack, setReturnStack] = useState<ExperimentRecord[]>([]);

  function openRecord(record: ExperimentRecord) {
    setReturnStack([]);
    setSelectedRecord(record);
  }

  function openSource(sourceId: string) {
    if (!selectedRecord) return;
    const next = openSourceRecordDetail({ current: selectedRecord, stack: returnStack, sourceId, records });
    if (!next) return;
    setReturnStack(next.stack);
    setSelectedRecord(next.selected);
  }

  function back() {
    const next = backFromRecordDetail(returnStack);
    setReturnStack(next.stack);
    setSelectedRecord(next.selected);
  }

  return { selectedRecord, returnDepth: returnStack.length, openRecord, openSource, back, setSelectedRecord };
}

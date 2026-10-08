import { useRef, useState } from "react";
import { useBackLayer } from "@/src/navigation/useBackLayer";
import { ConfirmSheet } from "@/src/ui/shared/InteractionPrimitives";

/** Same close path for toolbar and Android Back; synchronous lock prevents double submits. */
export function useCurveEditorSession(draft: string, editing: boolean, onBack: () => void, onToast: (message: string) => void) {
  const [initial] = useState(draft);
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [discard, setDiscard] = useState(false);
  const dirty = draft !== initial;
  function requestBack() {
    if (lock.current) return;
    if (dirty) setDiscard(true); else onBack();
  }
  useBackLayer("editor", requestBack);
  async function submit(save: () => Promise<void>) {
    if (lock.current) return;
    if (editing && !dirty) { onToast("没有需要保存的修改"); return; }
    lock.current = true;
    setBusy(true);
    try { await save(); }
    catch { onToast("标曲未能保存，请重试；未保存的输入已保留"); }
    finally { lock.current = false; setBusy(false); }
  }
  const confirmation = discard ? <ConfirmSheet title="放弃未保存的修改？" message="返回将丢弃本次输入，不会修改已保存的标曲。" confirmText="放弃修改" onCancel={() => setDiscard(false)} onConfirm={onBack} /> : null;
  return { busy, requestBack, submit, confirmation };
}

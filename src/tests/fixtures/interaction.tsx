import { installAndroidKeyboardHandling, type AndroidImeState } from "@/src/platform/androidKeyboard";
import { StrictMode, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { BottomSheet } from "@/src/components/shared/BottomSheet";
import { ConfirmSheet } from "@/src/ui/shared/InteractionPrimitives";
import { FilterChip } from "@/src/ui/shared/FilterChip";
import { useTemplatePointerSort } from "@/src/ui/settings/useTemplatePointerSort";
import { useBackLayer } from "@/src/navigation/useBackLayer";
import { appBackController } from "@/src/navigation/backController";
import "@/app/globals.css";

declare global {
  interface Window {
    phase7d: {
      counts: { close: number; clear: number; open: number; secondary: number; exit: number; reorder: number };
      setBusy: (value: boolean) => void;
      back: () => Promise<void>;
      unmount: () => void;
      setIme: (state: AndroidImeState) => void;
      disposeKeyboard: () => void;
    };
  }
}
const counts = { close: 0, clear: 0, open: 0, secondary: 0, exit: 0, reorder: 0 };
const root = createRoot(document.getElementById("root")!);
window.phase7d = { counts, setBusy: () => {}, back: () => appBackController.handle(async () => { counts.exit++; }), unmount: () => root.unmount(),
  disposeKeyboard: installAndroidKeyboardHandling("android"),
  setIme: (state) => {
    const html = document.documentElement;
    html.dataset.runtime = "android";
    // Simulated native provider, independently tested by the compiled Java probe.
    for (const key of ["top", "right", "bottom", "left"] as const) html.style.setProperty(`--safe-area-inset-${key}`, `${state[key]}px`);
    window.__electroLabInsets = state;
    window.dispatchEvent(new CustomEvent("electroLab:ime", { detail: state }));
  },
};

function Harness() {
  const [sheet, setSheet] = useState<"editor" | "explicit" | "empty" | "drag" | "long" | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [active, setActive] = useState(true);
  const initial = useRef<HTMLInputElement>(null);
  const { listRef, handleProps, cardStyle, cancel, draggingId, busy: sortingBusy } = useTemplatePointerSort(() => { counts.reorder++; });
  useBackLayer("secondary", () => { counts.secondary++; });
  useEffect(() => { window.phase7d.setBusy = setBusy; }, []);
  const close = () => { counts.close++; setSheet(null); cancel(); };
  return <main className="app-shell" data-ready="true">
    <button id="trigger" onClick={() => setSheet("editor")}>打开编辑</button>
    <button id="explicit-trigger" onClick={() => setSheet("explicit")}>指定焦点</button>
    <button id="empty-trigger" onClick={() => setSheet("empty")}>空弹层</button>
    <button id="drag-trigger" onClick={() => setSheet("drag")}>排序</button>
    <button id="background">背景操作</button>
    <button id="long-trigger" onClick={() => setSheet("long")}>长输入浮层</button>
    <div style={{ height: 900, display: "flex", alignItems: "flex-end" }}><input id="page-input" aria-label="页面底部输入" /></div>
    <FilterChip label="材料" active={active} onClick={() => { counts.open++; }} onClear={() => { counts.clear++; setActive(false); }} />
    <div className="bottom-nav" id="nav-probe" />

    {sheet ? <BottomSheet title="编辑" onClose={close} initialFocusRef={sheet === "explicit" ? initial : undefined}>
      {sheet !== "empty" && sheet !== "drag" ? <>
        <button id="open-confirm" onClick={() => setConfirm(true)}>确认操作</button>
        <input id="editor-input" ref={initial} aria-label="测试输入" />
        <button id="last-control" onClick={close}>完成</button>
      </> : null}
      {sheet === "long" ? <div style={{ paddingTop: 900 }}><input id="deep-input" aria-label="长浮层底部输入" /></div> : null}
      {sheet === "drag" ? <div ref={listRef} data-dragging={draggingId ?? ""} data-busy={String(sortingBusy)}>
        {["a", "b"].map((id) => <div data-sortable-id={id} key={id} style={{ height: 80, ...cardStyle(id) }}>
          <div className="electrolyte-template-card-heading">
            <button className="electrolyte-drag-handle" id={`handle-${id}`} {...handleProps(id)} aria-label={`移动 ${id}`}>↕</button>
            <button className="electrolyte-template-card-copy" id={`body-${id}`}>母版 {id}</button>
          </div>
        </div>)}
      </div> : null}
    </BottomSheet> : null}
    {confirm ? <ConfirmSheet title="确认" message="测试" confirmText="执行" busy={busy} onCancel={() => setConfirm(false)} onConfirm={() => setConfirm(false)} /> : null}
  </main>;
}
root.render(<StrictMode><Harness /></StrictMode>);

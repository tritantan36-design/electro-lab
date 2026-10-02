"use client";

import { X } from "lucide-react";
import { useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
import { useBackLayer } from "@/src/navigation/useBackLayer";
import { registerModalFocus } from "@/src/components/shared/modalFocus";

export function BottomSheet({ title, children, onClose, variant = "compact", className = "", bodyClassName = "", closeLabel, initialFocusRef, closeDisabled = false }: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  variant?: "compact" | "list";
  className?: string;
  bodyClassName?: string;
  closeLabel?: string;
  initialFocusRef?: RefObject<HTMLElement | null>;
  closeDisabled?: boolean;
}) {
  const backLayerRef = useBackLayer("overlay", onClose);
  const latestClose = useRef(onClose);
  useLayoutEffect(() => { latestClose.current = onClose; });
  useLayoutEffect(() => {
    const root = backLayerRef.current;
    if (root) return registerModalFocus(root, () => latestClose.current(), initialFocusRef?.current);
  }, [backLayerRef, initialFocusRef]);
  return (
    <div ref={backLayerRef} className="sheet-backdrop" role="dialog" aria-modal="true" aria-label={title} aria-busy={closeDisabled || undefined}>
      <button type="button" disabled={closeDisabled} tabIndex={-1} className="sheet-scrim" aria-label={closeLabel ?? `关闭${title}`} onClick={onClose} />
      <div tabIndex={-1} className={`bottom-sheet sheet-${variant} ${className}`}>
        <div className="sheet-handle" />
        <div className="sheet-header">
          <h2>{title}</h2>
          <button type="button" disabled={closeDisabled} className="sheet-close" onClick={onClose} aria-label="关闭"><X size={18} /></button>
        </div>
        <div className={`sheet-body ${bodyClassName}`}>{children}</div>
      </div>
    </div>
  );
}

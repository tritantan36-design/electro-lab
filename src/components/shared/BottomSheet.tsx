"use client";

import { X } from "lucide-react";
import type { ReactNode } from "react";

export function BottomSheet({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  return (
    <div className="sheet-backdrop" role="dialog" aria-modal="true">
      <button className="sheet-scrim" aria-label={`关闭${title}`} onClick={onClose} />
      <div className="bottom-sheet filter-sheet">
        <div className="sheet-handle" />
        <div className="section-heading center-title">
          <h2>{title}</h2>
          <button className="icon-button small" onClick={onClose} aria-label="关闭"><X size={19} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

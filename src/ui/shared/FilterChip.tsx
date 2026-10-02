"use client";

import { ChevronDown, X } from "lucide-react";

/** Shared presentation-only filter pill; callers retain selection state. */
export function FilterChip({ label, active, onClick, onClear, className = "" }: {
  label: string;
  active?: boolean;
  onClick: () => void;
  onClear?: () => void;
  className?: string;
}) {
  return (
    <div className={`filter-chip ${className} ${active ? "active" : ""}`}>
      <button type="button" className="filter-chip-open" onClick={onClick}>
        <span>{label}</span>
        {!(active && onClear) ? <ChevronDown size={16} /> : null}
      </button>
      {active && onClear ? <button type="button" className="filter-chip-clear" aria-label={`清除${label}筛选`} onClick={(event) => { event.stopPropagation(); onClear(); }}><X size={15} /></button> : null}
    </div>
  );
}

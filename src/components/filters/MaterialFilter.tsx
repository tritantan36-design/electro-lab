"use client";

import { Check, ChevronDown, Search, X } from "lucide-react";
import { useState } from "react";

export interface MaterialFilterOption {
  name: string;
  count: number;
  lastUsedAt: string;
}

interface MaterialFilterProps {
  materials: MaterialFilterOption[];
  value: string;
  onChange: (value: string) => void;
  onClear: () => void;
  displayLabel?: string;
  compact?: boolean;
}

/** Shared presentation-only material selector for Records and Insights. */
export function MaterialFilter({ materials, value, onChange, onClear, displayLabel, compact = false }: MaterialFilterProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLowerCase();
  const options = materials.filter((material) => material.name.toLowerCase().includes(normalizedQuery));
  const label = displayLabel ?? (value || "全部材料");

  function select(nextValue: string) {
    if (nextValue) onChange(nextValue);
    else onClear();
    setOpen(false);
    setQuery("");
  }

  return (
    <>
      <button className={`material-selector ${compact ? "compact" : ""} ${value ? "active" : ""}`} onClick={() => setOpen(true)}>
        <span>当前材料</span>
        <strong>{label}</strong>
        <ChevronDown size={18} />
      </button>
      {open ? (
        <div className="sheet-backdrop" role="dialog" aria-modal="true" aria-label="选择材料">
          <button className="sheet-scrim" aria-label="关闭选择材料" onClick={() => setOpen(false)} />
          <div className="bottom-sheet filter-sheet">
            <div className="sheet-handle" />
            <div className="section-heading center-title">
              <h2>选择材料</h2>
              <button className="icon-button small" onClick={() => setOpen(false)} aria-label="关闭">
                <X size={19} />
              </button>
            </div>
            <div className="search-box sheet-search">
              <Search size={17} />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索材料名称" />
            </div>
            <div className="select-list">
              {[{ name: "", count: materials.reduce((total, item) => total + item.count, 0), lastUsedAt: "" }, ...options].map((option) => {
                const selected = option.name === value;
                return (
                  <button className={`select-row ${selected ? "active" : ""}`} key={option.name || "all"} onClick={() => select(option.name)}>
                    <span className="select-check">{selected ? <Check size={17} /> : null}</span>
                    <span>
                      <strong>{option.name || "全部材料"}</strong>
                      <em>{option.count} 条实验{option.lastUsedAt ? ` · 最近 ${option.lastUsedAt.slice(0, 10)}` : ""}</em>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

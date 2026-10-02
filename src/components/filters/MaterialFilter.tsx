"use client";

import { Check, Search } from "lucide-react";
import { useState } from "react";
import { FilterChip } from "@/src/ui/shared/FilterChip";
import { BottomSheet } from "@/src/components/shared/BottomSheet";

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
export function MaterialFilter({ materials, value, onChange, onClear, displayLabel }: MaterialFilterProps) {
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
      <FilterChip label={label} active={Boolean(value)} onClick={() => setOpen(true)} onClear={onClear} />
      {open ? (
        <BottomSheet title="选择材料" onClose={() => setOpen(false)} variant="list">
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
        </BottomSheet>
      ) : null}
    </>
  );
}

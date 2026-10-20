"use client";

import { useState } from "react";
import { CALIBRATION_UNITS } from "@/src/calculations/calibrationUnits";
import { SingleSelectSheet } from "@/src/ui/shared/InteractionPrimitives";
import type { StandardCurveType } from "@/src/types/domain";

export function TextRow({
  label,
  value,
  placeholder,
  suggestions,
  onChange,
}: {
  label: string;
  value: string;
  placeholder?: string;
  suggestions?: string[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="form-row">
      <span className="form-label">{label}</span>
      <span className="form-control">
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          list="catalyst-suggestions"
          type="text"
        />
        <datalist id="catalyst-suggestions">
          {(suggestions ?? []).map((item) => (
            <option key={item} value={item} />
          ))}
        </datalist>
      </span>
    </label>
  );
}


export function CalibrationUnitRow({ type, unit, onChange }: { type: StandardCurveType; unit: string; onChange: (unit: string) => void }) {
  const [open, setOpen] = useState(false);
  const supported = CALIBRATION_UNITS[type].includes(unit);
  return <>
    <div className="form-row calibration-readonly-row">
      <span className="form-label">浓度单位</span>
      <strong>
        {type === "nitrite" ? (
          <button type="button" className="form-select-button" style={{ fontSize: "inherit" }} onClick={() => setOpen(true)} aria-label="浓度单位">
            <span>{unit}</span>
          </button>
        ) : <span>{unit}</span>}
        {!supported ? <span className="calibration-unit-unsupported">（不支持，请重新创建标曲）</span> : null}
      </strong>
    </div>
    {open ? <SingleSelectSheet title="选择浓度单位" options={CALIBRATION_UNITS[type].map(value => ({ value, label: value }))} value={unit} onSelect={onChange} onClose={() => setOpen(false)} /> : null}
  </>;
}

import { Check } from "lucide-react";
import { BottomSheet, type SheetLeadingAction } from "@/src/components/shared/BottomSheet";
import { parseOptionalNumber } from "@/src/utils/format";

export function NumericRow({ label, value, unit, placeholder, allowNegative = false, onChange }: {
  label: string; value: number | null; unit?: string; placeholder?: string; allowNegative?: boolean; onChange: (value: number | null) => void;
}) {
  return <label className="form-row"><span className="form-label">{label}</span><span className="form-control"><input value={value ?? ""} onChange={(event) => onChange(parseOptionalNumber(event.target.value))} inputMode="decimal" pattern={allowNegative ? "-?[0-9]*[.]?[0-9]*" : "[0-9]*[.]?[0-9]*"} placeholder={placeholder} type="number" step="any" />{unit ? <span className="unit">{unit}</span> : null}</span></label>;
}

export function ConfirmSheet({ title, message, confirmText, danger = false, busy = false, onConfirm, onCancel }: { title: string; message: string; confirmText: string; danger?: boolean; busy?: boolean; onConfirm: () => void; onCancel: () => void }) {
  const cancel = () => { if (!busy) onCancel(); };
  return <BottomSheet title={title} onClose={cancel} closeDisabled={busy} closeLabel="取消" className="confirm-sheet"><p>{message}</p><div className="confirm-actions"><button disabled={busy} className="secondary-button" onClick={cancel}>取消</button><button disabled={busy} className={danger ? "primary-button danger" : "primary-button"} onClick={onConfirm}>{busy ? "正在恢复…" : confirmText}</button></div></BottomSheet>;
}

export function SingleSelectSheet<T extends string>({
  title,
  options,
  value,
  onSelect,
  onClose,
  rowClassName = "",
  hideSelectionIndicator = false,
  copyClassName = "",
  leadingAction,
}: {
  title: string;
  options: Array<{ value: T; label: string; description?: string }>;
  value: T;
  onSelect: (value: T) => void | false;
  onClose: () => void;
  rowClassName?: string;
  hideSelectionIndicator?: boolean;
  copyClassName?: string;
  leadingAction?: SheetLeadingAction;
}) {
  return (
    <BottomSheet title={title} onClose={onClose} variant="list" leadingAction={leadingAction}>
      <div className="select-list">
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              className={["select-row", rowClassName, selected ? "active" : ""].filter(Boolean).join(" ")}
              onClick={() => {
                const shouldClose = onSelect(option.value);
                if (shouldClose !== false) onClose();
              }}
            >
              {!hideSelectionIndicator ? <span className="select-check">{selected ? <Check size={17} /> : null}</span> : null}
              <span className={copyClassName || undefined}>
                <strong>{option.label}</strong>
                {option.description ? <em>{option.description}</em> : null}
              </span>
            </button>
          );
        })}
      </div>
    </BottomSheet>
  );
}

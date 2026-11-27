"use client";

import { useState } from "react";
import { BottomSheet } from "@/src/components/shared/BottomSheet";

export function TestNoteEditor({ value, onClose, onSave }: {
  value: string;
  onClose: () => void;
  onSave: (value: string) => boolean | Promise<boolean>;
}) {
  const [draft, setDraft] = useState(value);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  async function save() {
    setSaving(true);
    setError(false);
    try {
      if (await onSave(draft)) onClose();
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  }
  return <BottomSheet title="测试备注" onClose={() => { if (!saving) onClose(); }} closeDisabled={saving}>
    <label className="electrolyte-editor-field">
      <textarea aria-label="测试备注" placeholder="选填" rows={4} value={draft} onChange={event => setDraft(event.target.value)} autoFocus readOnly={saving} />
    </label>
    {error ? <p role="alert">备注保存失败，请重试</p> : null}
    <div className="confirm-actions">
      <button type="button" className="secondary-button" onClick={onClose} disabled={saving}>取消</button>
      <button type="button" className="primary-button" onClick={save} disabled={saving}>保存备注</button>
    </div>
  </BottomSheet>;
}

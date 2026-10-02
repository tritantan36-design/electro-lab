import { Copy, Trash2 } from "lucide-react";

/** Form presentation only; scoped mutations remain in the parent/application commands. */
export function ElectrolyteTemplateEditor({ reactionTitle, status, isExisting, name, text, onNameChange, onTextChange, onCancel, onSave, onCopy, onDelete }: {
  reactionTitle: string; status: string; isExisting: boolean; name: string; text: string;
  onNameChange: (value: string) => void; onTextChange: (value: string) => void;
  onCancel: () => void; onSave: () => void; onCopy: () => void; onDelete: () => void;
}) {
  return (
    <div className="electrolyte-template-edit-form">
      <div className="electrolyte-template-editor-context"><p className="muted-copy">{reactionTitle.replace(/\s*电解液模板$/, "")} · 所属反应固定</p>{isExisting ? <span className="status-chip subtle">{status}</span> : null}</div>
        <label className="template-management-editor-field"><span>母版名称</span><input value={name} onChange={(event) => onNameChange(event.target.value)} aria-label="母版名称" /></label>
        <label className="template-management-editor-field"><span>电解液配方</span><textarea value={text} onChange={(event) => onTextChange(event.target.value)} rows={3} aria-label="电解液配方" /></label>
        <p className="muted-copy">保存不会修改已有实验或历史记录</p>
      <div className="confirm-actions"><button className="secondary-button" onClick={onCancel}>取消</button><button className="primary-button" onClick={onSave}>保存母版</button></div>
      {isExisting ? <section className="electrolyte-template-editor-secondary" aria-label="母版操作">
        <div className="electrolyte-template-editor-actions">
          <button className="secondary-button" onClick={onCopy}><Copy size={16} />复制母版</button>
          <button className="secondary-button danger" onClick={onDelete}><Trash2 size={16} />删除母版</button>
        </div>
      </section> : null}
    </div>
  );
}

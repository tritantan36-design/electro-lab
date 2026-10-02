"use client";

import { useState, type ReactNode } from "react";
import { ChevronRight, GripVertical, Plus, RotateCcw } from "lucide-react";
import { BottomSheet } from "@/src/components/shared/BottomSheet";
import {
  ELECTROLYTE_TEMPLATE_GROUPS,
  defaultTemplatesForReaction,
  electrolyteTemplatesForReaction,
  type ElectrolyteTemplateOwnerId,
  type OximeElectrolyteTemplate,
  type ReactionElectrolyteTemplateMap,
} from "@/src/features/experiments/electrolytes";
import {
  copyElectrolyteTemplate,
  deleteElectrolyteTemplate,
  reorderElectrolyteTemplate,
  restoreReactionElectrolyteDefaults,
  saveElectrolyteTemplate,
} from "@/src/application/electrolyteTemplates/electrolyteTemplateCommands";
import { SettingsSubpageHeader } from "@/src/ui/settings/shared/SettingsPrimitives";
import { ConfirmSheet } from "@/src/ui/shared/InteractionPrimitives";
import { createId } from "@/src/utils/id";
import { useTemplatePointerSort } from "@/src/ui/settings/useTemplatePointerSort";
import { ElectrolyteTemplateEditor } from "@/src/ui/settings/ElectrolyteTemplateEditor";

interface MutationResult { ok: boolean; message: string }
export interface ElectrolyteTemplatesPageProps {
  ownerId?: ElectrolyteTemplateOwnerId;
  electrolyteTemplates: ReactionElectrolyteTemplateMap;
  onUpdateTemplates: (ownerId: ElectrolyteTemplateOwnerId, templates: OximeElectrolyteTemplate[]) => MutationResult;
  onRestoreDefaults: (ownerId: ElectrolyteTemplateOwnerId) => MutationResult;
  onBack: () => void;
  onToast: (message: string) => void;
}

/** Four independent reaction contexts; persistence remains owned by the application hook. */
export function ElectrolyteTemplatesPage({ electrolyteTemplates, onUpdateTemplates, onRestoreDefaults, onBack, onToast, ownerId }: ElectrolyteTemplatesPageProps) {
  const [templates, setTemplates] = useState(() => structuredClone(electrolyteTemplates));
  const [selectedOwner, setSelectedOwner] = useState<ElectrolyteTemplateOwnerId | null>(ownerId ?? null);
  const [confirmRestore, setConfirmRestore] = useState<ElectrolyteTemplateOwnerId | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [draftText, setDraftText] = useState("");
  const selectedGroup = ELECTROLYTE_TEMPLATE_GROUPS.find((group) => group.reactionTemplateId === selectedOwner);
  const selectedTemplates = selectedOwner ? electrolyteTemplatesForReaction(templates, selectedOwner)! : [];
  const editingTemplate = selectedTemplates.find((item) => item.id === editingId);
  const editingDefault = selectedOwner ? defaultTemplatesForReaction(selectedOwner).find((item) => item.id === editingId) : undefined;
  const editingStatus = editingDefault
    ? editingDefault.name === editingTemplate?.name && editingDefault.text === editingTemplate?.text ? "默认母版" : "已自定义"
    : "自定义母版";
  const sort = useTemplatePointerSort((id, targetId) => {
    if (selectedOwner) commit(reorderElectrolyteTemplate(templates, selectedOwner, id, targetId));
  });

  function commit(next: ReactionElectrolyteTemplateMap) {
    if (!selectedOwner) return false;
    const response = onUpdateTemplates(selectedOwner, next[selectedOwner]);
    if (response.ok) setTemplates(next);
    onToast(response.message);
    return response.ok;
  }

  function openEditor(id: string) {
    const item = selectedTemplates.find((entry) => entry.id === id);
    setEditingId(id);
    setDraftName(item?.name ?? "");
    setDraftText(item?.text ?? "");
  }

  function saveEditor() {
    if (!selectedOwner || !editingId) return;
    if (!draftName.trim() || !draftText.trim()) {
      onToast("请补全母版名称和电解液文本");
      return;
    }
    const id = editingId === "__new__" ? createId(`custom-${selectedOwner}`) : editingId;
    if (commit(saveElectrolyteTemplate(templates, selectedOwner, { id, name: draftName, text: draftText }))) setEditingId(null);
  }

  return (
    <div className="stack settings-electrolyte-templates">
      <SettingsSubpageHeader title={ownerId && selectedGroup ? selectedGroup.title : "电解液母版"} onBack={onBack} />
      {!ownerId ? <>
      <p className="muted-copy electrolyte-template-page-copy">每个反应独立管理母版和顺序。选择对应反应后管理常用条件；已保存实验保留当时的条件文本。</p>
      <div className="electrolyte-reaction-template-list">
        {ELECTROLYTE_TEMPLATE_GROUPS.map((group) => (
          <button key={group.reactionTemplateId} className="card electrolyte-reaction-template-card" onClick={() => setSelectedOwner(group.reactionTemplateId)}>
            <div className="electrolyte-reaction-template-copy">
              <div className="electrolyte-template-section-title-row">
                <h2>{group.title}</h2>
                <span className="status-chip">{electrolyteTemplatesForReaction(templates, group.reactionTemplateId)!.length} 个母版</span>
              </div>
              <p>{group.description}</p>
            </div>
            <ChevronRight size={20} className="muted-icon" />
          </button>
        ))}
      </div>
      </> : null}
      {selectedOwner && selectedGroup && (!editingId || ownerId) ? (
        <ElectrolyteListContainer scoped={Boolean(ownerId)} title={selectedGroup.title} onClose={() => { sort.cancel(); setSelectedOwner(null); }}>
          <div className="electrolyte-template-sheet">
            <p className="muted-copy">点击母版编辑，拖动手柄排序。历史实验不受影响。</p>
            <p id="electrolyte-sort-help" className="electrolyte-sort-help">键盘排序：在手柄上按空格或回车选中，使用上下方向键调整顺序，再按空格结束，Escape 退出。</p>
            <div className="electrolyte-template-card-list" ref={sort.listRef}>
              {selectedTemplates.map((item, index) => {
                const defaults = defaultTemplatesForReaction(selectedOwner).find((entry) => entry.id === item.id);
                const isDefault = defaults?.name === item.name && defaults.text === item.text;
                return (
                  <section className={`card electrolyte-template-card${sort.draggingId === item.id ? " is-dragging" : ""}`} data-template-type={defaults ? "default" : "custom"} data-sort-order={index} data-sortable-id={item.id} key={item.id} style={sort.cardStyle(item.id)}>
                    <div className="electrolyte-template-card-heading">
                      <button className="electrolyte-drag-handle" aria-label={`排序 ${item.name}`} aria-describedby="electrolyte-sort-help" {...sort.handleProps(item.id)}><GripVertical size={18} aria-hidden="true" /></button>
                      <button className="electrolyte-template-card-copy" onClick={() => { if (!sort.busy) openEditor(item.id); }} aria-label={`编辑 ${item.name}`}>
                        <div className="electrolyte-template-title-row">
                          <h2>{item.name}</h2>
                          <span className={`status-chip ${isDefault ? "subtle" : ""}`}>{isDefault ? "默认母版" : defaults ? "已自定义" : "自定义母版"}</span>
                        </div>
                        <p className="electrolyte-template-description">{item.text}</p>
                      </button>
                    </div>
                  </section>
                );
              })}
              {!selectedTemplates.length ? <p className="empty-state">暂无电解液母版，可新建当前反应的常用条件。</p> : null}
            </div>
            <button className="secondary-button" disabled={sort.busy} onClick={() => openEditor("__new__")}><Plus size={18} />新建母版</button>
            <button className="secondary-button compact electrolyte-restore-button" disabled={sort.busy} onClick={() => setConfirmRestore(selectedOwner)}><RotateCcw size={16} />恢复默认母版</button>
          </div>
        </ElectrolyteListContainer>
      ) : null}
      {editingId && !confirmDelete ? (
        <BottomSheet title={editingId === "__new__" ? "新建电解液母版" : "编辑电解液母版"} onClose={() => setEditingId(null)}>
          <ElectrolyteTemplateEditor reactionTitle={selectedGroup?.title ?? ""} status={editingStatus} isExisting={Boolean(editingTemplate)} name={draftName} text={draftText}
            onNameChange={setDraftName} onTextChange={setDraftText} onCancel={() => setEditingId(null)} onSave={saveEditor}
            onCopy={() => {
              if (selectedOwner && editingTemplate && commit(copyElectrolyteTemplate(templates, selectedOwner, editingTemplate.id, createId(`custom-${selectedOwner}`)))) setEditingId(null);
            }} onDelete={() => setConfirmDelete(editingId)} />
        </BottomSheet>
      ) : null}
      {confirmDelete && selectedOwner ? (
        <ConfirmSheet title="删除此电解液母版？" message="只影响当前反应的母版列表，历史实验保持不变。系统默认母版可通过恢复默认重新显示。" confirmText="删除"
          onCancel={() => setConfirmDelete(null)} onConfirm={() => {
            if (commit(deleteElectrolyteTemplate(templates, selectedOwner, confirmDelete))) { setConfirmDelete(null); setEditingId(null); }
          }} />
      ) : null}
      {confirmRestore ? (
        <ConfirmSheet title="恢复此反应的默认电解液母版？" message="恢复当前反应默认内容、顺序和已删除的默认母版，保留自定义母版。其他反应、当前草稿和历史实验不变。" confirmText="确认恢复"
          onCancel={() => setConfirmRestore(null)} onConfirm={() => {
            const response = onRestoreDefaults(confirmRestore);
            if (response.ok) {
              setTemplates((current) => restoreReactionElectrolyteDefaults(current, confirmRestore));
              setConfirmRestore(null);
            }
            onToast(response.message);
          }} />
      ) : null}
    </div>
  );
}

/** The same list body serves normal Settings sheets and Calculate's direct secondary page. */
function ElectrolyteListContainer({ scoped, title, onClose, children }: { scoped: boolean; title: string; onClose: () => void; children: ReactNode }) {
  return scoped ? <div>{children}</div> : <BottomSheet title={title} onClose={onClose} variant="list" className="electrolyte-management-sheet">{children}</BottomSheet>;
}

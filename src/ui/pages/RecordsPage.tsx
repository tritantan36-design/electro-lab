"use client";

import {
  ArchiveRestore,
  BookOpen,
  Check,
  ChevronDown,
  FileDown,
  FileSpreadsheet,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState, type CSSProperties } from "react";
import { MaterialFilter } from "@/src/components/filters/MaterialFilter";
import { BottomSheet } from "@/src/components/shared/BottomSheet";
import { useElectroLab } from "@/src/hooks/useElectroLab";
import { useRecordDetailNavigation } from "@/src/hooks/useRecordDetailNavigation";
import { useRecordsPageState } from "@/src/hooks/useRecordsPageState";
import { RecordDetailPage } from "@/src/ui/pages/RecordDetailPage";
import {
  recordExportFilename,
  recordsToFlatCsv,
  recordsToXlsxBlob,
  type RecordExportFormat,
  type RecordExportScope,
} from "@/src/features/export/recordsExport";
import { saveOrShareFile } from "@/src/utils/fileDelivery";
import {
  buildRecordsViewModel,
  recordSortOptions,
  recordTimeOptions,
  type RecordListItemViewModel,
} from "@/src/viewmodels/recordsViewModel";

type LabApi = ReturnType<typeof useElectroLab>;
type RecordQuickFilter = "all" | "needsReview" | "modified";

function FilterChip({
  label,
  active,
  onClick,
  onClear,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  onClear?: () => void;
}) {
  return (
    <button className={`filter-chip ${active ? "active" : ""}`} onClick={onClick}>
      <span>{label}</span>
      {active && onClear ? (
        <X
          size={15}
          onClick={(event) => {
            event.stopPropagation();
            onClear();
          }}
        />
      ) : (
        <ChevronDown size={16} />
      )}
    </button>
  );
}

function SingleSelectSheet<T extends string>({
  title,
  options,
  value,
  onSelect,
  onClose,
}: {
  title: string;
  options: Array<{ value: T; label: string; description?: string }>;
  value: T;
  onSelect: (value: T) => void | false;
  onClose: () => void;
}) {
  return (
    <BottomSheet title={title} onClose={onClose}>
      <div className="select-list">
        {options.map((option) => (
          <button
            key={option.value}
            className={`select-row ${option.value === value ? "active" : ""}`}
            onClick={() => {
              const shouldClose = onSelect(option.value);
              if (shouldClose !== false) onClose();
            }}
          >
            <span className="select-check">{option.value === value ? <Check size={17} /> : null}</span>
            <span>
              <strong>{option.label}</strong>
              {option.description ? <em>{option.description}</em> : null}
            </span>
          </button>
        ))}
      </div>
    </BottomSheet>
  );
}

export function RecordCard({
  item,
  onOpen,
  onDelete,
  onRestore,
}: {
  item: RecordListItemViewModel;
  onOpen: () => void;
  onDelete: () => void;
  onRestore: () => void;
}) {
  return (
    <section
      className="record-card"
      style={{ "--record-template-color": item.reactionAccentColor } as CSSProperties}
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") onOpen();
      }}
    >
      <div className="record-top">
        <div className="record-identity">
          <strong>{item.catalystName}</strong>
          <span className="record-reaction">
            {item.reactionLabel}
          </span>
        </div>
        <span className="record-status-stack">
          <span className={`status-chip ${item.needsReview ? "warn" : ""}`}>
            {item.statusLabel}
          </span>
        </span>
      </div>
      <div className="record-condition">{item.conditionMeta}</div>
      {item.electrolyteMeta ? <div className="record-electrolyte">{item.electrolyteMeta}</div> : null}
      <div className="record-detection">
        <span>{item.detection.label}</span>
        <strong>{item.detection.value}</strong>
      </div>
      <div className="record-results">
        <div className="record-result-metric">
          <span>{item.primaryResult.productLabel} FE</span>
          <strong>{item.primaryResult.feValue}</strong>
        </div>
        <div className="record-result-metric">
          <span>{item.primaryResult.productLabel} Yield</span>
          <strong>{item.primaryResult.yieldValue}</strong>
          {item.primaryResult.yieldUnit ? <em>{item.primaryResult.yieldUnit}</em> : null}
        </div>
      </div>
      <div className="record-bottom">
        <span>{item.createdAtLabel}</span>
        <span className="button-row">
          {item.deleted ? (
            <button
              className="icon-button tiny"
              onClick={(event) => {
                event.stopPropagation();
                onRestore();
              }}
              aria-label="恢复"
            >
              <ArchiveRestore size={15} />
            </button>
          ) : (
            <button
              className="icon-button tiny danger"
              onClick={(event) => {
                event.stopPropagation();
                onDelete();
              }}
              aria-label="删除"
            >
              <Trash2 size={15} />
            </button>
          )}
        </span>
      </div>
    </section>
  );
}

function CustomDateSheet({
  initialStart,
  initialEnd,
  onApply,
  onClose,
}: {
  initialStart: string;
  initialEnd: string;
  onApply: (start: string, end: string) => void;
  onClose: () => void;
}) {
  const [start, setStart] = useState(initialStart);
  const [end, setEnd] = useState(initialEnd);
  return (
    <BottomSheet title="自定义日期范围" onClose={onClose}>
      <div className="date-range-form">
        <label>
          <span>开始日期</span>
          <input value={start} onChange={(event) => setStart(event.target.value)} placeholder="2026-07-01" inputMode="numeric" />
        </label>
        <label>
          <span>结束日期</span>
          <input value={end} onChange={(event) => setEnd(event.target.value)} placeholder="2026-07-31" inputMode="numeric" />
        </label>
      </div>
      <div className="confirm-actions">
        <button className="secondary-button" onClick={() => onApply("", "")}>
          重置
        </button>
        <button className="primary-button" onClick={() => onApply(start.trim(), end.trim())}>
          应用
        </button>
      </div>
    </BottomSheet>
  );
}

export function RecordsPage({
  lab,
  onToast,
  onOpenCalculator,
}: {
  lab: LabApi;
  onToast: (message: string) => void;
  onOpenCalculator: () => void;
}) {
  const { filters, openSheet: openFilter, patchFilters, clearFilters, openFilterSheet, closeFilterSheet } = useRecordsPageState();
  const [showExportSheet, setShowExportSheet] = useState(false);
  const { selectedRecord: selected, openRecord, openSource, back, setSelectedRecord: setSelected } = useRecordDetailNavigation(lab.records);
  const viewModel = useMemo(
    () => buildRecordsViewModel({ records: lab.records, filters, templates: lab.templates }),
    [filters, lab.records, lab.templates],
  );
  const allActiveRecords = useMemo(() => lab.records.filter((record) => !record.deletedAt), [lab.records]);

  async function exportSelection(records: typeof lab.records, scope: RecordExportScope, format: RecordExportFormat) {
    if (!records.length) {
      onToast("没有可导出的实验记录");
      return;
    }
    try {
      const filename = recordExportFilename(scope, format);
      const content = format === "csv" ? recordsToFlatCsv(records) : await recordsToXlsxBlob(records);
      await saveOrShareFile({
        filename,
        content,
        mimeType: format === "csv" ? "text/csv;charset=utf-8" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        dialogTitle: "保存或分享实验记录",
      });
      setShowExportSheet(false);
      onToast(`已导出 ${records.length} 条实验记录`);
    } catch {
      onToast("导出失败，请重试");
    }
  }

  if (selected) {
    return (
      <RecordDetailPage
        record={selected}
        lab={lab}
        onBack={back}
        onOpenSource={openSource}
        onEdit={() => {
          lab.prepareDerivedRecord(selected);
          onToast("已载入为新实验草稿；保存后不会修改原记录");
          onOpenCalculator();
        }}
        onRestoreRevision={async (revisionId, reason) => {
          const response = await lab.restoreRevision(selected.id, revisionId, reason);
          if (response.ok && response.record) setSelected(response.record);
          return response;
        }}
        onDelete={() => {
          lab.softDelete(selected.id);
          onToast("已移入回收站");
          setSelected(null);
        }}
        onRestore={() => {
          lab.restoreRecord(selected.id);
          onToast("已恢复记录");
          setSelected(null);
        }}
        onExport={() => exportSelection([selected], "filtered", "csv")}
        onToast={onToast}
      />
    );
  }

  return (
    <main className="stack">
      <div className="topbar page-header app-topbar">
        <h1 className="page-title">实验记录</h1>
        <span className="button-row">
          <button className="icon-button" onClick={() => setShowExportSheet(true)} aria-label="导出实验记录"><FileDown size={20} /></button>
          <button className="icon-button" onClick={() => patchFilters({ showTrash: !filters.showTrash })} aria-label="回收站">
            {filters.showTrash ? <BookOpen size={20} /> : <Trash2 size={20} />}
          </button>
        </span>
      </div>
      <div className="toolbar">
        <div className="records-filter-grid">
          <MaterialFilter
            materials={viewModel.materialOptions}
            value={filters.materialName}
            displayLabel={viewModel.filterSummary.materialDisplayLabel}
            onChange={(materialName) => patchFilters({ materialName })}
            onClear={() => patchFilters({ materialName: "" })}
          />
          <FilterChip
            label={viewModel.filterSummary.reactionDisplayLabel}
            active={filters.reactionTemplateId !== "all"}
            onClick={() => openFilterSheet("reaction")}
            onClear={() => patchFilters({ reactionTemplateId: "all" })}
          />
          <FilterChip
            label={viewModel.filterSummary.timeDisplayLabel}
            active={filters.timeFilter !== "all"}
            onClick={() => openFilterSheet("time")}
            onClear={() => patchFilters({ timeFilter: "all", customStart: "", customEnd: "" })}
          />
          <FilterChip
            label={viewModel.filterSummary.sortDisplayLabel}
            active={filters.sort !== "createdDesc"}
            onClick={() => openFilterSheet("sort")}
            onClear={() => patchFilters({ sort: "createdDesc" })}
          />
        </div>
        <div className="segmented-filter" aria-label="记录快捷筛选">
          {[
            ["all", "全部"],
            ["needsReview", "异常"],
            ["modified", "已修改"],
          ].map(([key, label]) => (
            <button
              key={key}
              className={filters.quickFilter === key ? "active" : ""}
              onClick={() => patchFilters({ quickFilter: key as RecordQuickFilter })}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="record-count">
        {viewModel.recordCountLabel}
        {viewModel.hasActiveFilters ? (
          <button onClick={clearFilters}>
            清除全部筛选
          </button>
        ) : null}
      </div>
      {viewModel.items.length ? (
        viewModel.items.map((item) => (
          <RecordCard
            key={item.id}
            item={item}
            onOpen={() => openRecord(item.record)}
            onDelete={() => {
              lab.softDelete(item.id);
              onToast("已移入回收站");
            }}
            onRestore={() => {
              lab.restoreRecord(item.id);
              onToast("已恢复记录");
            }}
          />
        ))
      ) : (
        <section className="card">
          <p className="empty-state">{viewModel.emptyState}</p>
          {!filters.showTrash && viewModel.hasActiveFilters ? (
            <button className="secondary-button" onClick={clearFilters}>
              清除全部筛选
            </button>
          ) : null}
        </section>
      )}
      {openFilter === "reaction" ? (
        <SingleSelectSheet
          title="选择反应类型"
          options={viewModel.reactionOptions}
          value={filters.reactionTemplateId}
          onSelect={(value) => patchFilters({ reactionTemplateId: value })}
          onClose={() => closeFilterSheet()}
        />
      ) : null}
      {openFilter === "time" ? (
        <SingleSelectSheet
          title="选择时间范围"
          options={recordTimeOptions}
          value={filters.timeFilter}
          onSelect={(value) => {
            if (value === "custom") {
              patchFilters({ timeFilter: "custom" });
              openFilterSheet("customDate");
              return false;
            }
            patchFilters({ timeFilter: value, customStart: "", customEnd: "" });
          }}
          onClose={() => closeFilterSheet()}
        />
      ) : null}
      {openFilter === "sort" ? (
        <SingleSelectSheet
          title="选择排序方式"
          options={recordSortOptions}
          value={filters.sort}
          onSelect={(value) => patchFilters({ sort: value })}
          onClose={() => closeFilterSheet()}
        />
      ) : null}
      {openFilter === "customDate" ? (
        <CustomDateSheet
          initialStart={filters.customStart}
          initialEnd={filters.customEnd}
          onApply={(customStart, customEnd) => {
            patchFilters({
              timeFilter: customStart && customEnd ? "custom" : "all",
              customStart,
              customEnd,
            });
            closeFilterSheet();
          }}
          onClose={() => closeFilterSheet()}
        />
      ) : null}
      {showExportSheet ? (
        <BottomSheet title="导出实验记录" onClose={() => setShowExportSheet(false)}>
          <div className="saved-record-summary">
            <strong>当前结果 {viewModel.filteredRecords.length} 条 · 全部记录 {allActiveRecords.length} 条</strong>
            <span>CSV 和 Excel 使用相同的扁平字段与当前列表顺序，可继续用于 Excel 或 Origin。</span>
          </div>
          <div className="select-list">
            <button className="select-row" onClick={() => exportSelection(viewModel.filteredRecords, "filtered", "csv")}>
              <span className="select-check"><FileDown size={17} /></span><span><strong>当前结果 · CSV</strong><em>只导出当前筛选和排序后的记录</em></span>
            </button>
            <button className="select-row" onClick={() => exportSelection(viewModel.filteredRecords, "filtered", "xlsx")}>
              <span className="select-check"><FileSpreadsheet size={17} /></span><span><strong>当前结果 · Excel</strong><em>标准 .xlsx，数值保持数字类型</em></span>
            </button>
            <button className="select-row" onClick={() => exportSelection(allActiveRecords, "all", "csv")}>
              <span className="select-check"><FileDown size={17} /></span><span><strong>全部记录 · CSV</strong><em>忽略当前筛选，不改变页面状态</em></span>
            </button>
            <button className="select-row" onClick={() => exportSelection(allActiveRecords, "all", "xlsx")}>
              <span className="select-check"><FileSpreadsheet size={17} /></span><span><strong>全部记录 · Excel</strong><em>单工作表 Records</em></span>
            </button>
          </div>
        </BottomSheet>
      ) : null}
    </main>
  );
}

# Settings Page Architecture

> CURRENT · A10 收尾证据核对：2026-10-10。文档索引见 [CURRENT_DOCUMENTATION_INDEX](CURRENT_DOCUMENTATION_INDEX.md)，发布规则唯一入口为 [RELEASE_GOVERNANCE](RELEASE_GOVERNANCE.md)。

The public page entry remains `src/ui/pages/SettingsPage.tsx`. It is intentionally a stable composition/export boundary for the App Shell. `SettingsPageContent.tsx` composes the major Settings sections; the electrolyte template manager is a separate business page module with its own editor state, save and restore actions.

## A10 current boundary

A10 RESOLVED。SettingsHomeSections 为 props-only；calibration 子域持有 manager/type-list、creation flow、Manual/Fitted editor 的局部 UI/session；reaction-templates 子域持有列表/详情纯 UI。BackupRestorePresentation 仅 data rows/counts 和 preview body，fileRef/input、parse/validation、preview/confirm state、export/restore/toast 仍由 SettingsPageContent 协调。ElectrolyteTemplatesPage/Editor/useTemplatePointerSort 已独立，A10-4 无需额外迁出。公共 entry/dispatcher 保留兼容导出，不是第二业务实现。

LabApi/useElectroLab、application commands、repository、RestoreCoordinator/draft pause-drain/DB-settings-UI compensation 未被复制到 UI。无子文件反向依赖父实现；依赖图验证见 [A10 closeout](A10_ARCHITECTURE_REFACTOR_CLOSEOUT_REVIEW.md)。当前状态及未来边界以 [工程基线](CURRENT_ENGINEERING_BASELINE.md) 为准；宽 props/薄 dispatcher 等接受为非阻断，不继续为减少行数拆分。

## Settings domains

2026-10-16：实验速查使用 `experiment-reference/ExperimentQuickReferencePage` 的无状态两层视图和 `features/experiment-reference/experimentReferenceData` 静态 readonly 常量。现有 useSettingsPageState 仅增加 section/referenceModule 与返回动作；共享 header 注册当前一级 secondary Back。新 UI 不接收 LabApi，不导入存储或 mutation；不进入 backup payload/restore schema。数据内容和验收见 [功能报告](EXPERIMENT_QUICK_REFERENCE_FEATURE_REPORT.md)。A10 RESOLVED 不重开。

| Domain | UI owner | State ownership | Business dependency |
| --- | --- | --- | --- |
| Reaction templates | `TemplateDetailPage` | editor fields local; section/edit selection in `useSettingsPageState` | `lab.updateTemplateSettings`, template feature |
| Standard curves | `StandardCurveManagerPage` and editor pages | curve editor state local; manager visibility in `useSettingsPageState` | `lab` standard-curve commands, curve features |
| Electrolytes | `ElectrolyteTemplatesPage.tsx` | selection/editor/restore confirmation local | narrow update/restore callbacks supplied by `SettingsPageContent` |
| Backup/restore | Settings data section | file ref and confirmation local; preview/validation in `useSettingsPageState` | backup feature and `lab.createBackup`/`lab.importBackup` |
| App/about | Settings advanced/about sections | no new persistent UI state | existing theme, install and build metadata APIs |

`useSettingsPageState` remains deliberately small: it owns page section navigation plus cross-render backup preview state. It does not implement domain business rules. `NumericRow`, `ConfirmSheet`, and `SingleSelectSheet` live in `src/ui/shared/InteractionPrimitives.tsx` and are consumed by Settings, Calculate, Insights, and Records; the selector's optional style/indicator props cover Insights' existing variant. `SettingsRow` and `SettingsSubpageHeader` remain settings-specific in `src/ui/settings/shared/SettingsPrimitives.tsx`. Equivalent local copies were removed.

No settings component reads Dexie directly. The composition page passes only the electrolyte template data and update/restore callbacks to its child; persistence remains behind `useElectroLab` and repository boundaries.

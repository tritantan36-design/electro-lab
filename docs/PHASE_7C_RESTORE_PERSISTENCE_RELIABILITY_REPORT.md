# Phase 7C — 恢复编排与持久化可靠性报告

日期：2026-10-01
项目：D:/GPT/projects/electrocatalysis-lab

## 1. Scope

处理 A09（草稿、偏好、导出失败反馈）、A10（恢复与当前输入同步），验证 A18（跨存储补偿边界）。保留 Phase 7A/7B 和已有工作区改动。

本轮 12 个源码/测试文件：

- src/application/draftPersistence.ts
- src/application/draftInput.ts
- src/features/backup/orchestration.ts
- src/features/backup/settingsRestore.ts
- src/hooks/useElectroLab.ts
- src/platform/preferences.ts
- src/hooks/useRecordsPageState.ts
- src/ui/pages/InsightsPage.tsx（仅偏好）
- src/app/ElectroCatalysisApp.tsx（现有 toast）
- src/ui/settings/SettingsPageContent.tsx
- src/ui/shared/InteractionPrimitives.tsx（恢复 busy）
- src/tests/phase7cPersistence.test.ts

调用链：

```text
Calculate input → Hook effect → DraftPersistence → draft repository → IndexedDB
Settings JSON → validateBackup → RestoreCoordinator
  → pause/drain → rollback snapshot → DB restore → settings restore
  → repository refresh → restored input → React layout commit
  → effect-driven autosave resume → success toast
```

## 2. A09

草稿使用单写入串行队列，保留最新待写值。慢 A 完成后才能写 C，中间待写 B 可以合并。put rejection 被捕获，通过 toast 提示“草稿保存失败，当前输入仍保留，请继续编辑重试”，不清空输入；后续编辑重试。手动保存会暂停/排空队列，避免删除后旧草稿再次写回。

卸载和恢复暂停丢弃未开始的待写值，等待已开始的写入结束；已提交的写入不能撤销，不启动后续旧写入。恢复必须等待排空才替换数据库。

Records、Insights、主题、R²阈值、电解液母版、一次性母版标记、界面偏好重置/移除均使用安全适配器。缺失值默认；读取异常/坏 JSON 另外记录并轻量提示。quota/security/不可用/序列化失败不逃逸到 React 事件循环，内存 UI 修改保留；母版/重置不返回虚假保存成功。通知通过微任务避免 render 期间更新其他组件；Insights 仅初始化读取偏好。

模板隐藏/排序元数据使用数据库命令，相关模板/标曲设置命令恢复时拒绝新写入。nativeCacheMigration 已有完整 try/catch 和失败重试标记保持不变。

deliverBackup 覆盖 snapshot read、payload build、JSON stringify、文件交付。任一失败提示“备份导出失败”，不触发成功，不写数据库。

## 3. A10

异步步骤前取得应用内恢复锁，同时暂停偏好/草稿写入、排空旧写入。快照含五表、localStorage 实际原值、当前 input（包括尚未落盘的编辑）。

| 草稿语义 | 恢复后 UI |
| --- | --- |
| includeDrafts=false | 保留完整当前输入 |
| includeDrafts=true + active | 从恢复后数据库读取并转换 |
| includeDrafts=true + 空/非 active | 默认新实验，不改名/制造 active |

刷新完成后选择目标输入，等待匹配 input 引用的 React layout commit，才解除 busy、返回成功。恢复后不会立即重写草稿/更新时间；下一次编辑才保存。无草稿备份保留的是当前会话输入，不承诺恢复时已落盘。

快照/DB 提交前失败：数据未替换，input 保留。DB 提交后设置或后续同步失败：分别尝试数据库、原始设置、UI 补偿；一项补偿失败仍尝试其他项。完全补偿恢复原数据库/设置快照及恢复前 UI；未落盘输入仍在 UI，不称为已持久化。部分补偿失败明确提示“自动回退未完全完成”，暂停 autosave/手动保存，防止旧 UI 覆盖不确定 DB；允许重新恢复或重启检查，不能承诺部分失败后的 UI=DB。

恢复确认浮层 busy 时取消、关闭及 Back 回调不关闭，不重复启动操作；没有改 Android Back Controller。

## 4. A18

IndexedDB 五表替换是单事务，localStorage 操作不在该 ACID 事务内。设置原值补偿逐键尝试并独立报告失败。使用应用内互斥、队列屏障、偏好锁、快照补偿和诚实反馈；没有引入 journal、两阶段提交、BroadcastChannel、navigator.locks。

限制：

- multi-tab restore atomicity NOT GUARANTEED；另一窗口/标签/独立 Hook 实例不受本实例恢复锁约束。
- 跨存储恢复不是严格崩溃原子；DB 提交后、设置/补偿前关闭或崩溃，内存协调器不能完成补偿。
- localStorage 无多键事务；持续 quota/security 故障可能使补偿失败。
- 部分失败可能保留与 DB 不同的未保存 UI，通过阻断写入及明确反馈管理。
- 未模拟真实浏览器/手机进程崩溃，不声称 fully atomic restore。

A18 为 ACCEPTED LIMITATION，限于单实例协调和本轮可执行验证范围。

## 5. 数据结构

NO schema change。Dexie schema、backup schema/version、domain 未变；APP_VERSION=1.0.58、versionCode=59 未变。草稿字段兼容转换从原 Hook 机械抽出。历史实验、修订和参数快照没有重算或迁移。

## 6. 测试

新增 src/tests/phase7cPersistence.test.ts：25 项，使用 fake-indexeddb、真实读写/replaceDatabaseFromBackup，不是 source-string 测试。

| 场景 | 证明 |
| --- | --- |
| put reject + retry | rejection 被捕获，input 保留，下次真实保存成功 |
| 慢 A + 快速 B/C | 先 A 后最新 C，无旧写覆盖新写 |
| pause/dispose | 排空已开始写入，丢弃后续旧请求 |
| active B + 立即编辑 | UI=恢复 B，下一次保存 B 的变体 |
| 不含草稿 | UI A 保留，不在恢复时制造 active |
| 空/非 active 两例 | 默认 UI，不改变非 active 身份 |
| 恢复暂停 + 重复恢复 | 拒绝旧请求和第二恢复 |
| 真实慢旧写 + 恢复 | replace 等旧写结束，最终 B 未被覆盖 |
| bulkPut 中途 rejection | 五表真实回滚、UI 不变、设置从未写入 |
| snapshot rejection | 不执行 replace、不误报成功 |
| DB 成功 + 第二设置键故障 | 五表/设置/UI 补偿 |
| 同步逻辑故障 | 先补偿再报告失败 |
| DB/settings/UI 补偿故障三例 | 部分失败明确，autosave 阻断 |
| 逐键设置补偿故障 | 每个键均尝试、独立报告 |
| set/remove quota/security | 不逃逸，有业务反馈 |
| getItem 异常/缺失/坏 JSON | 区分默认与异常反馈 |
| preference lock | 不调用真实 set/remove |
| export read/serialize/delivery 三例 | 无成功、DB 不变 |
| 实际 BigInt stringify 故障 | 不交付、不误报成功 |
| 正常导出 | 交付后才报告成功 |

Hook 与测试使用同一个输入转换/选择 helper 和 coordinator。当前无 DOM mount，本轮未引入框架；React commit 接线通过 typecheck/build、原有 UI/SSR 回归验证，仍需真机验收。Phase 7A 51 项、Phase 7B 22 项和所有其他回归通过。

## 7. Quality Gates

| 命令 | 修改前 | 最终修改后 |
| --- | --- | --- |
| npm test | PASS：46 文件 / 439 测试 | PASS：47 文件 / 464 测试 |
| npm run lint | PASS | PASS |
| npm run typecheck | PASS | PASS |
| npm run build | PASS | PASS |
| npm run build:mobile | PASS | PASS |
| git diff --check | PASS | PASS |
| npm run android:debug | 上阶段稳定，本轮前未重复 Android 门禁 | PASS：BUILD SUCCESSFUL |

最终 Android：184 actionable tasks，27 executed / 157 up-to-date。
APK：android/app/build/outputs/apk/debug/app-debug.apk
SHA256：CDC078BC8365AC18352F959FE86B7A74085B6FF65E85587B628DC916F83A2096

仅构建 debug 门禁产物，未生成归档副本或发布。既有非阻塞警告：chunk >500 kB、vinext route Unknown、Gradle flatDir/deprecated features、Git LF/CRLF。未升级依赖。

## 8. Finding 状态

| Finding | 状态 |
| --- | --- |
| A09 | CLOSED |
| A10 | CLOSED |
| A18 | ACCEPTED LIMITATION |

## 9. Regression Notes

A01–A03、A04/A05/A11/A13 未回归。严格校验、修订事务、seed/read 分离、完整条件统计、精确标曲绑定、无静默 fallback、本地日期回归一并通过。

本轮前后 src SHA256 对比仅 Scope 的 12 个文件改变。数据库 schema、backup/restore 校验实现、domain、calculations、statistics、Insights 统计实现、appMeta、Android Back/SafeArea 本轮未变。InsightsPage 仅偏好读写修改，未改变统计/信息布局。

历史实验未重算；FE/yield/标曲数学/Oxime/平行 SD/best-condition 含义未改。工作区原有大量此前阶段改动，下面 status 是整个工作区状态，不等于本轮变更集合。

## 10. Git

未 commit；未 push；未 tag；未 release。保留此前文件，没有回滚无关修改。

git status --short：

```text
 M .gitignore
 M android/app/build.gradle
 M android/app/capacitor.build.gradle
 M android/capacitor.settings.gradle
 M app/globals.css
 M capacitor.config.json
 M db/index.ts
 M docs/ARCHITECTURE.md
 M docs/DATA_FLOW.md
 M docs/DESIGN.md
 M docs/ui/CALCULATE_PAGE_SPEC.md
 M docs/ui/GLOBAL_UI_SPEC.md
 M docs/ui/INSIGHTS_PAGE_SPEC.md
 M docs/ui/RECORDS_PAGE_SPEC.md
 M docs/ui/SETTINGS_PAGE_SPEC.md
 M docs/ui/UI_SPEC_AUDIT.md
 M package-lock.json
 M package.json
 M src/app/ElectroCatalysisApp.tsx
 M src/calculations/nitriteByproduct.ts
 M src/calculations/replicates.ts
 M src/calculations/standardCurve.ts
 M src/components/filters/MaterialFilter.tsx
 M src/components/shared/BottomSheet.tsx
 M src/config/appMeta.ts
 M src/database/db.ts
 M src/database/experimentRecords.ts
 M src/features/backup/backup.ts
 M src/features/backup/restore.ts
 M src/features/experiments/electrolytes.ts
 M src/features/experiments/records.ts
 M src/features/export/recordsExport.ts
 M src/features/insights/electrolyteComparison.ts
 M src/features/insights/electrolyteFilter.ts
 M src/features/insights/material.ts
 M src/features/insights/parallel.ts
 M src/features/standardCurves/curves.ts
 M src/hooks/useCalculatePageState.ts
 M src/hooks/useElectroLab.ts
 M src/hooks/useRecordsPageState.ts
 M src/hooks/useSettingsPageState.ts
 M src/mobile/main.tsx
 M src/mobile/nativeCacheMigration.ts
 M src/tests/additionalAnalytes.test.ts
 M src/tests/appStartup.test.tsx
 M src/tests/backup.test.ts
 M src/tests/calculateViewModel.test.ts
 M src/tests/electrolytes.test.ts
 M src/tests/indexeddb-revisions.test.ts
 M src/tests/insightsTraceability.test.ts
 M src/tests/insightsViewModel.test.ts
 M src/tests/nativeCacheMigration.test.ts
 M src/tests/records.test.ts
 M src/tests/recordsExport.test.ts
 M src/tests/recordsViewModel.test.ts
 M src/tests/replicates.test.ts
 M src/tests/settingsPageState.test.ts
 M src/tests/uiContracts.test.ts
 M src/types/domain.ts
 M src/ui/pages/CalculatePage.tsx
 M src/ui/pages/InsightsPage.tsx
 M src/ui/pages/RecordDetailPage.tsx
 M src/ui/pages/RecordsPage.tsx
 M src/ui/pages/SettingsPage.tsx
 M src/utils/export.ts
 D src/utils/fileDelivery.ts
 M src/viewmodels/calculateViewModel.ts
 M src/viewmodels/insightsViewModel.ts
 M src/viewmodels/recordDetailViewModel.ts
 M src/viewmodels/recordsViewModel.ts
 M worker/index.ts
?? .github/
?? docs/ANDROID_BACK_NAVIGATION_REPORT_2026-09-30.md
?? docs/ANDROID_SAFE_AREA_AUDIT_FIX_REPORT_2026-09-30.md
?? docs/APK_HISTORY_AUDIT_2026-09-30.md
?? docs/APPLICATION_LAYER.md
?? docs/APPLICATION_LAYER_REFACTOR_REPORT.md
?? docs/BACKUP_RESTORE_HARDENING_REPORT.md
?? docs/BACKUP_RESTORE_INTEGRITY.md
?? docs/BOTTOM_SHEET_UI_OPTIMIZATION_REPORT_2026-09-30.md
?? docs/CALCULATE_COMPACT_INPUT_UI_REPORT_2026-09-30.md
?? docs/CALCULATION_VERSIONING.md
?? docs/CODE_QUALITY_CLOSEOUT_2026-09-30.md
?? docs/CODE_QUALITY_STORAGE_AUDIT_2026-09-23.md
?? docs/DATABASE_ACCESS_ARCHITECTURE.md
?? docs/DEPENDENCY_AUDIT_2026-09-30.md
?? docs/DOMAIN_COMPATIBILITY_ARCHITECTURE.md
?? docs/DOMAIN_COMPATIBILITY_REFACTOR_REPORT.md
?? docs/ELECTROLYTE_EDIT_DRAG_SORT_REPORT_2026-09-30.md
?? docs/ELECTROLYTE_TEMPLATE_UI_REFINE_REPORT_2026-09-30.md
?? docs/INSIGHTS_BEST_CONDITION_REACTION_TEMPLATES_REPORT_2026-09-30.md
?? docs/INSIGHTS_CONTEXTUAL_OVERVIEW_REPORT_2026-09-30.md
?? docs/INSIGHTS_CORE_DUAL_MODE_REPORT_2026-09-30.md
?? docs/PHASE_7A_DATA_TRANSACTION_HARDENING_REPORT.md
?? docs/PHASE_7B_SCIENTIFIC_SEMANTICS_CALIBRATION_REPORT.md
?? docs/PHASE_7C_RESTORE_PERSISTENCE_RELIABILITY_REPORT.md
?? docs/REPOSITORY_REFACTOR_REPORT.md
?? docs/SETTINGS_APPINFO_FAB_REFACTOR_REPORT_2026-09-30.md
?? docs/SETTINGS_PAGE_ARCHITECTURE.md
?? docs/SETTINGS_PAGE_REFACTOR_REPORT.md
?? docs/SINGLE_MATERIAL_TEMPLATE_EDITOR_CLEANUP_REPORT_2026-09-30.md
?? docs/STATISTICS_ARCHITECTURE.md
?? docs/STATISTICS_REFACTOR_REPORT.md
?? docs/TOP_SPACING_MATERIAL_RANKING_UI_REPORT_2026-09-30.md
?? docs/UI_CONSISTENCY_OPTIMIZATION_REPORT_2026-09-30.md
?? docs/VERSIONING_REFACTOR_REPORT.md
?? docs/WHOLE_APP_AUDIT_2026-09-30.md
?? docs/releases/
?? scripts/analyze_steps.mjs
?? src/application/
?? src/compatibility/
?? src/database/repositories/
?? src/features/backup/databaseSnapshot.ts
?? src/features/backup/nestedValidation.ts
?? src/features/backup/orchestration.ts
?? src/features/backup/settingsRestore.ts
?? src/features/insights/bestCondition.ts
?? src/navigation/
?? src/platform/
?? src/statistics/
?? src/tests/androidBack.test.ts
?? src/tests/androidSafeArea.test.ts
?? src/tests/applicationCommands.test.ts
?? src/tests/electrolyteTemplateEditor.test.tsx
?? src/tests/experimentCompatibility.test.ts
?? src/tests/insightCoreSummary.test.tsx
?? src/tests/insightsBestCondition.test.ts
?? src/tests/phase7aHardening.test.ts
?? src/tests/phase7bSemantics.test.tsx
?? src/tests/phase7cPersistence.test.ts
?? src/tests/provenance.test.ts
?? src/tests/provenanceLifecycle.test.ts
?? src/tests/reactionElectrolyteTemplates.test.ts
?? src/tests/runtime.test.ts
?? src/tests/settingsInformationUi.test.tsx
?? src/tests/standardCurveCommands.test.ts
?? src/tests/statistics.test.ts
?? src/tests/templatePointerSort.test.ts
?? src/tests/uiConsistency.test.tsx
?? src/ui/settings/
?? src/ui/shared/
?? src/utils/localDate.ts
?? src/versioning/
?? worker/cloudflare-env.d.ts
```

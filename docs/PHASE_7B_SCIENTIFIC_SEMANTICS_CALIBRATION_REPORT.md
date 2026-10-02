# Phase 7B 科学语义与标曲参数契约报告

日期：2026-10-01（Asia/Shanghai）
项目：D:\GPT\projects\electrocatalysis-lab
依据：electrocatalysis_lab_phase_7b_scientific_semantics_calibration_prompt.md；WHOLE_APP_AUDIT_2026-09-30.md；PHASE_7A_DATA_TRANSACTION_HARDENING_REPORT.md。

## 1. Scope

本轮直接执行 A04、A05、A13、A11 的源码修复及验证。仅修改统计分组、当前计算选曲、缺失标曲状态、业务日期归组和必要 UI 适配。

未修改科学公式、数据库 schema、备份 schema/version、domain.ts、APP_VERSION/versionCode、Android Safe Area/Back、依赖。未重构 Insights 整体 UI、Bottom Sheet 或完整标曲生命周期。未重算已保存实验；未 commit/push/tag/release。

## 2. A04：完整条件统计

旧 aggregateByPotential 仅使用电位 key，导致不同电解液/CYC/控制模式的记录在同一电位混算 Mean/SD/n，而 coverage 使用完整条件 key。

现在 FE 和 yield 的趋势聚合复用现有 getCompleteConditionKey，不定义第二套条件身份。完整条件 key 包括反应、材料、电位、参比、体积、面积、历史电解液/反应物全文、testMode 和该模式控制量。CYC 和反应物浓度只存在于保存的文本，不用当前母版推断或改写历史。

严格沿用已有控制量语义：恒时间/历史模式按 duration 分组，恒库伦按 charge 分组；恒时间实验的实测 charge、恒库伦实验的实际 duration 是结果量，不额外改写原 complete-condition key。模式未知仍保留 legacy 身份，不假装成已声明的当前模式。

趋势图采用文档优先方案：同一 x 电位可显示多个独立条件点，继续使用现有 Scatter，不按电位选择单一代表。每点 Mean、sample SD、n 和 recordIds 仅来自同一个完整条件组。point 增加视图层 conditionKey，raw-detail/React key 不再仅依赖电位，避免相同 x 对应详情混淆。n=1 保持 sd=null，核心 FE 文案不显示 ±0，单点图保留。

单材料最佳电位取当前筛选范围中最高完整条件组 Mean FE；显示的 SD/n 来自该组，raw records 也只来自该组。不同参比/面积/体积条件可作为独立点，仍保留原比较警告，不再因为存在不同条件把合法独立点全部隐藏。混反应仍不生成统一 FE 趋势；产率单位混合仍不画同一产率轴。

coverage 继续按当前筛选范围唯一电位数，以及完整条件一致且记录数 >=2 的组数统计。显式电解液 filter 在分组之前执行。

原数据概览/月度描述性平均指标保持其原汇总含义，不将其标为平行实验均值或附加 SD/n。本轮统一的是趋势点、最佳条件、平行覆盖及电解液对比的组内统计。

### 电解液对比

发现同根因：它先按电位/电解液聚合，再只取第一条聚合结果。改为每个电位、每种电解液在完整条件组中选择 Mean FE 最高的组作为该电解液代表；n/SD 只来自所选组，不跨 duration/mode/control quantity 池化。标题增加“各电解液最佳完整条件”，让代表点语义明确。原排名/卡片风格未改变。

## 3. A05：精确选曲与稀释 UI 契约

新增共享 resolveCalculationCurve：

- 有具体 curveId：仅返回同类型、可用、合法峰位的 exact ID；找不到/停用/归档/无效时返回 null，不再降级为该峰的 current。
- 没有 curveId：按 type/peak 选择可用 current；默认肟峰为原默认 1.35。
- peak-only 调用传入 1.35 或 1.95，获得对应峰的 current 对象。页面峰按钮在点击时解析该峰 current，并把其真实 ID 绑定本次输入；没有 current 的峰按钮禁用。此后该输入的 ID 是确定选择，不会被后台 current 切换替换。
- 高级参数具体选曲保存 curveId，本次 preview/计算/saveExperiment 共用 hook 的同一个解析结果。

移除原“selected ID → resolve peak → 再取 current”的肟路径。肟双峰高级参数摘要中，选中峰展示实际本次曲线对象，另一个峰展示其 current，避免明确选了历史 B 却仍在摘要展示 A。

新保存的 inputSnapshot、parameterSnapshot.standardCurve、standardCurveSnapshot、calculationSnapshot.inputs/parameters/outputs 与实际曲线一致；保留真实 slope/intercept/R²/峰位/metadata。测试用同 peak 的 current A 与非 current B，B 的斜率不同，直接断言计算浓度、结果差异和真实 Dexie 保存快照。

Oxime 主产物隐藏稀释倍数 NumericRow，也移除高级摘要里的无效稀释参数行。主产物高级参数提交仅提交 curveId，不再写入无效 dilutionFactor override。NH3 主产物、NO2 副产物、附加 NH3 的有效稀释编辑保留。历史 dilution 字段不删除；科学公式不乘入该参数。真实 SSR 渲染与数值不变测试均通过。

## 4. A13：没有可用标曲时诚实阻止

defaultCurveForType / oximeCalibrationForPeak 不再从内置常量返回一条隐藏曲线；没有可用 current 时抛出包含 NO_ACTIVE_CALIBRATION 的业务错误。正常业务 UI 使用 nullable resolveCalculationCurve，不让页面因上述严格 helper 抛错而崩溃。

选择过程尊重原始 isActive=false / archived / draft，先排除这些状态，再执行旧字段规范化；不会因为 isDefault 标记误将停用曲线复活。历史 active 标曲只能通过显式 ID 用于新计算，不能在缺 current 时偷偷成为默认。

useElectroLab 的 primary、nitrite、additional-ammonia 都走同一 resolver。显式失效 ID 不回退到另一 current。primary 无曲线时 replicateCalculation=null，calculationError 明确提示先设置/启用当前标曲；输入检测区显示提示，主保存按钮禁用，performSaveRecord 再做防护，避免绕过按钮直接保存。

副产物与附加检测保留已有缺曲线错误模型：不产生有效结果，不静默使用常量。启用这些检测且输入了信号时，saveExperiment 的已有结果完整性验证仍阻止保存失败检测。

Settings 标曲类型卡片改为展示实际 current，没有 current 时显示“暂无当前标曲”，不再调用内置 fallback 来显示虚假公式。第一次安装的默认曲线仍由 Phase 7A 的显式事务 seed 写入数据库；本轮未删除或迁移默认曲线。

## 5. A11：设备本地日期

新增 src/utils/localDate.ts 的 toLocalDateKey(Date)，使用 getFullYear/getMonth/getDate 生成 YYYY-MM-DD。业务日期为设备本地日期，存储时间戳保持原值。

同一 helper 用于：

- Insights 日历格子；
- viewmodel.calendarRecordGroups 的记录时间戳日期；
- aggregateExperimentCountByDate；
- 月度汇总由同一 Date 的本地 year/month 分组；
- records CSV/XLSX 导出文件名日期。

自定义日期范围原本已使用本地日的起止，继续保留。Records 的 formatDateTime 原本按本地时间显示，无需修改。

平面导出的 Recorded Time 原先是截断后的 UTC 字符串但无时区标记。本轮改成完整 ISO timestamp（含 Z），明确是 UTC 时间点，不把它冒充本地日；CSV 和 XLSX 使用相同导出行。完整 ISO timestamp 不是日期-only 业务字段，因此不做本地日替换。

搜索后剩余 backup.createdAt.slice 属于备份自身 UTC 元数据/文件命名，不是实验日历日期归组；保持备份流程原语义，不扩成全时间系统重写。未改保存 timestamp、experiment ID 和历史实验内容。

## 6. 数据结构

| 项目 | 结果 |
| --- | --- |
| Dexie schema / databaseVersion | 未改，6 |
| backup format/schemaVersion/backupVersion | 未改 |
| domain.ts | 未改 |
| APP_VERSION / APP_VERSION_CODE | 未改，1.0.58 / 59 |
| 科学 FE/产率/肟公式 | 未改 |
| 视图数据类型 | PotentialAggregatePoint 新增可选 conditionKey；Calculate viewmodel 接受 nullable curve |
| 导出 Recorded Time | 明确 UTC 的完整 ISO 表示，不改存储值 |

核对科学源文件哈希：oxime.ts、ammonia.ts、nitriteByproduct.ts、replicates.ts 与本轮前一致；appMeta.ts、domain.ts 也未改。没有历史记录批量更新操作。

## 7. 测试

新增 src/tests/phase7bSemantics.test.tsx：22 个实例。

| 范围 | 场景与证明 |
| --- | --- |
| A04，8 个参数化案例 | 同材料/同电位的不同电解液、CYC、mode、duration、恒库伦 charge、reference、area、volume 分为独立点；最佳组 Mean FE=80、n=1；raw IDs 对齐 |
| A04 | 同电位两个完整条件 n=2，最佳选条件均值 65 而非最高单值 80；sample SD 正确，coverage=1 电位/2 平行组；电解液 filter 优先；历史对象不变 |
| A04 对比 | 同电解液不同 duration 不平均为 50，选择其最佳完整条件 80、n=1、sd=null |
| A05 | 同 peak 的 A/B 精确选 B，浓度来自 B 的斜率；preview 与真实 Dexie 保存 curveId/参数/峰位/结果一致 |
| A05/A13，两个峰 | 1.35/1.95 peak-only 使用对应 current；缺峰不回退内置 |
| A05 UI/公式 | SSR 无肟稀释编辑，输入 patch 不写无效 override，dilution=999 时肟公式数值保持不变 |
| A13，NH3/NO2 | 空曲线、全部归档曲线、显式 missing ID 无 fallback；严格 helper 返回业务错误 |
| A13 副产物/UI | NO2 缺曲线报错，附加 NH3 不产生 summary，primary 缺曲线 viewmodel 显示明确提示 |
| A13 seed | 显式种子后 NH3/NO2/两峰都有真实可用对象 |
| A11，4 个时区案例 | Shanghai 正时区、LA 夏令 UTC-7/冬令 UTC-8；月底/年底；日历 cell key 等于记录 key；过滤/月度/导出文件名一致；导出原 ISO 时间点不变 |

更新原测试不是删除回归要求：

- insightsBestCondition.test.ts 的“单材料仍按电位混算”改为本阶段要求的独立完整条件点。
- insightsViewModel.test.ts 的 coverage/趋势冲突断言改为一致的独立点。
- uiContracts.test.ts 更新峰按钮的受保护 resolver 调用，并断言缺峰按钮 disabled。
- recordsExport.test.ts 更新 UTC 字符串为明确带 Z 的 ISO 时间戳。

原全部材料最佳完整条件、单点图、样本 SD、Oxime 双峰 golden calculations、Phase 7A 事务/备份/seed 测试保留并通过。

## 8. Quality Gates

每条命令独立记录真实退出码；均在项目根目录执行。

| 命令 | 修改前 | 最终 |
| --- | --- | --- |
| npm test | PASS，45 files / 417 tests | PASS，46 files / 439 tests |
| npm run lint | PASS | PASS，0 errors / 0 warnings |
| npm run typecheck | PASS | PASS |
| npm run build | PASS | PASS |
| npm run build:mobile | PASS | PASS |
| git diff --check | PASS | PASS |
| npm run android:debug | 本轮未单独跑 Android 基线 | PASS，BUILD SUCCESSFUL in 9s；184 tasks：27 executed / 157 up-to-date |

已有 Vite 大 chunk、vinext Unknown 路由、Gradle flatDir/弃用警告保留。未用 dependency upgrade 或排除测试绕过。

Android 构建仅产出正常 debug 验证文件 android/app/build/outputs/apk/debug/app-debug.apk；SHA-256：
4637FC80FC1C7615DFA6052E61A7D4BF4EBAFF21FFBF3AC0FDCB7E0F6116B851。
未生成归档副本、未发布、未做真机验收。

## 9. Finding 状态

| Finding | 状态 | 闭环依据 |
| --- | --- | --- |
| A04 | CLOSED | 完整条件 key 复用；同 x 独立点；最佳 FE/SD/n/IDs/coverage 一致；电解液对比同根因修复 |
| A05 | CLOSED | exact ID 的 preview/计算/真实保存快照一致；双峰 current 模式；无效 dilution UI 隐藏；科学公式未改 |
| A13 | CLOSED | 无 hidden builtin fallback；正常 UI 显示缺失/阻止保存；主副/附加检测缺失及真实 seed 回归 |
| A11 | CLOSED | local date key 全链路一致；正负时区/月年边界实际执行通过；导出明确 ISO UTC |

A09/A10 和其他非本轮 Finding 保持既有状态，不声明完成。

## 10. Regression Notes

没有批量重算/写回历史实验；旧 FE、yield、标曲 snapshot、timestamp 原值不变。全材料最佳完整条件逻辑仍使用原 helper，只有修正过时注释，没有换成第二套 key。Oxime 双峰计算核心与 golden 测试保持不变。Phase 7A A01–A03 的 51 个新增测试与既有数据完整性测试全部通过。

最小 UI 改动限于：肟无效稀释行、实际当前标曲/缺失状态、禁用缺峰/缺曲线保存、日历 key、电解液对比语义说明。没有新增视觉组件/颜色/布局系统或 Android 原生改动。

## 11. Git 与交付

开始时已有大量未提交/未跟踪改动；本轮只在相关逻辑局部编辑，未清理或回退用户已有内容。下列状态包含之前多阶段改动，不能当成本轮 diff 范围。

未 commit、未 push、未 tag、未 release。原整 App 审计报告和 Phase 7A 报告未修改。

最终 git status --short（含本报告）：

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
?? docs/PHASE_7B_SCIENTIFIC_SEMANTICS_CALIBRATION_REPORT.md
```

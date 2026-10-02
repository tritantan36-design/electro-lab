# 催化剂最佳条件对比与分反应电解液母版实现报告

日期：2026-09-30。范围为本次独立功能要求，与 F01–F09 审计收尾分开记录。

## 1. 洞察功能

旧规则为每个材料按电位聚合保存的主产物 FE，再选最高电位 Mean。新规则仅在具体反应 + 全部材料模式使用：先在当前筛选范围中按完整已保存条件分组，再复用既有 mean / sample SD 函数计算各组代表值，最后选择每个材料最高 Mean FE 的条件，按 Mean FE 降序排名。不会取最高单次 FE；n 为有效实验记录数，n=1 时 SD=null。

完整条件键包含 reaction、material、product、电位、参比、电解液体积、电极面积、normalized 保存的电解液文本、测试模式和控制量。恒时间只用时间作为控制量，测得 Q 不分组；恒库伦只用 Q，测得时间不分组。旧记录缺失模式时使用已保存时间，并明确展示模式未记录，不补写历史模式。

现有模型没有独立的 CYC/反应物浓度字段，这些条件在 `experimentalConditions.electrolyte` 完整文本中保存。复用现有文本格式归一化，不解析配方、不推断浓度、不从当前母版回填历史条件。不同浓度文本属于不同条件；未记录的条件无法凭空还原。

反应、时间、材料和已有电解液筛选先执行，最佳条件只在剩余记录内选择。现有电解液筛选可限制包含 CYC 浓度的完整条件；未增加新浓度解析器或独立浓度筛选器。并列 Mean 使用稳定的电位/条件键顺序。

材料主行显示名称与最佳 FE，展开显示 Mean ± SD（n>1）、n、电位/参比、实际条件、体积/面积及控制量。对应原始实验只映射最佳完整条件的 recordIds，继续打开共享 RecordDetailPage。

单材料继续使用原 `buildMaterialInsight` 同电位聚合、趋势、平行统计及电解液对比算法。本轮只将其日历移动到电解液对比和原始实验之后；没有新增独立平行实验模块。

## 2. 电解液母版

业务模型继续采用现有 `ReactionElectrolyteTemplateMap`，扩展为四个互相独立的聚合：`no2-to-oxime`、`no3-to-oxime`、`no2-to-nh3`、`no3-to-nh3`。不存在跨反应全局母版列表或全局排序。

- 查询由 `electrolyteTemplatesForReaction(map, reactionId)` 在 feature 层返回当前反应的可见列表。
- 新增/编辑/复制/删除/排序/恢复由 application commands 明确接收 owner；UI 不提供更改 reaction 归属的字段。
- 每组数组顺序即排序，持久化在既有 reaction-keyed localStorage 键中。桌面原生 HTML 拖动和菜单上移/下移使用同一作用域命令。
- 系统默认由本反应内置 ID 识别；删除时保留 `hidden:true`，自定义项真正从本组数组移除。复制生成新的本反应 custom ID。
- 恢复默认只重置该组默认内容/默认顺序/隐藏状态，随后保留该组 custom 及其相对顺序，完全不修改其他组。
- 两组肟保留原四项配方及默认顺序。项目无可靠 NH₃ 系统母版定义，两组氨系统默认为空；用户可独立新增。
- 设置页保留四张反应大卡与二级 Sheet 的从属关系，肟在上、氨在下；所有四组均可管理。每项右侧菜单提供编辑/复制/上移/下移/删除；删除和恢复使用 ConfirmSheet。

计算页四种反应均提供本组母版和手动修改。原模型没有持久化 electrolyte templateId，选择一直由实际条件文本表示；切换反应调用 `electrolyteConditionsForReaction` 重建目标反应条件，目标为空时为 `{}`，不携带原反应文本。肟优先原第二默认项，删除后退回本组首个可见项；氨使用本组首项或空条件。

保存氨实验也会保存实际条件到 Record、inputSnapshot、calculationSnapshot；派生和继续实验复制自己的文本快照。记录卡、详情、两条 CSV/表格导出路径可展示有条件的氨记录；无条件的旧氨记录保持空。后续编辑/排序/恢复母版不改变当前草稿或历史记录。

## 3. 修改文件

以下为本轮实际修改清单；Git 最终状态还包含此前各阶段未提交的变更。

| 文件 | 修改目的与核心变化 |
| --- | --- |
| `src/features/insights/bestCondition.ts`（新增） | 完整条件键、条件内保存 FE Mean/样本 SD/n 与可追溯条件行。 |
| `src/viewmodels/insightsViewModel.ts` | 全材料排名接入完整条件聚合，保留最佳记录与条件行；电解液候选按反应范围读取。 |
| `src/ui/pages/InsightsPage.tsx` | 最佳条件展开显示与原始记录；日历移至页尾。 |
| `src/features/experiments/electrolytes.ts` | 四 owner 独立 map、可变长度有序列表、hidden、兼容归一化和本反应查询/默认条件。 |
| `src/application/electrolyteTemplates/electrolyteTemplateCommands.ts`（新增） | owner-scoped 新增/编辑/复制/删除/排序/恢复默认命令。 |
| `src/hooks/useElectroLab.ts` | 调用作用域命令，成功持久化后更新状态；切换反应重建目标条件。 |
| `src/ui/settings/ElectrolyteTemplatesPage.tsx` | 四组管理、新增编辑 Sheet、菜单操作、拖动与触屏排序、恢复/删除确认、错误时保留本地状态。 |
| `src/ui/settings/SettingsPageContent.tsx` | 母版入口文案改为按反应独立管理。 |
| `src/application/experiments/experimentCommands.ts` | 氨也保存实际电解液文本快照，不触碰计算结果/provenance。 |
| `src/features/experiments/records.ts` | 氨派生/继续实验保留并独立复制实际条件。 |
| `src/viewmodels/recordDetailViewModel.ts` | 有条件的氨记录显示电解液；旧氨无字段时不补写。 |
| `src/viewmodels/recordsViewModel.ts` | 有条件的氨记录可显示实际电解液。 |
| `src/features/export/recordsExport.ts` | 表格导出保留氨实际条件。 |
| `src/utils/export.ts` | 既有 CSV 路径同样保留氨实际条件。 |
| `src/features/backup/backup.ts` | 校验新增氨组与可选 hidden/组内重复 ID；合法旧两组备份仍接受。 |
| `app/globals.css` | 条件详情紧凑行；拖动提示/信息/菜单三列，防止窄屏菜单掉入底部操作行。 |
| `src/tests/insightsBestCondition.test.ts`（新增） | A1–A5 和真实条件维度/控制量/旧模式回归。 |
| `src/tests/reactionElectrolyteTemplates.test.ts`（新增） | B1–B7、编辑复制、备份往返、旧数据兼容与 settings 回滚。 |
| `src/tests/provenanceLifecycle.test.ts` | B8 实际 save command 保存氨条件、母版编辑历史隔离、详情与导出。 |
| `src/tests/applicationCommands.test.ts` | 氨派生/继续条件不共享可变对象。 |
| `src/tests/electrolytes.test.ts` | 更新四反应启用语义，保留旧记录空字段与 legacy 四项兼容验证。 |
| `src/tests/uiContracts.test.ts` | 更新母版新建/管理/删除确认与四组契约。 |
| `src/tests/insightsTraceability.test.ts` | 电解液对比、原始实验、日历顺序回归。 |
| `docs/ui/GLOBAL_UI_SPEC.md` | 全局日历位置和最佳完整条件约束。 |
| `docs/ui/INSIGHTS_PAGE_SPEC.md` | 新聚合定义、完整条件维度、记录追溯与单材料保留边界。 |
| `docs/ui/SETTINGS_PAGE_SPEC.md` | 四组母版启用、可变长度/独立排序/删除恢复的新冻结契约。 |
| `docs/ui/CALCULATE_PAGE_SPEC.md` | 四反应选择与切换清除条件契约。 |
| `docs/ui/RECORDS_PAGE_SPEC.md` | 实际氨条件展示与旧记录兼容。 |
| `docs/ui/UI_SPEC_AUDIT.md` | 标明本次契约取代旧禁用/固定四项规则，记录自动与浏览器证据。 |
| 本报告 | 功能、结构、测试、文件与 Git 状态收尾。 |

## 4. 数据结构与兼容

只新增可选母版字段 `hidden?: boolean`，扩充 feature 层 `ElectrolyteTemplateOwnerId` / `ReactionElectrolyteTemplateMap` 的四组定义。现有母版结构仅 name/text/id，旧 `OximeElectrolyteTemplate` 类型名称保留以兼容已有调用，其结构也适用于氨。没有新增反应归属字段、排序字段或实验条件字段；归属由 map key、顺序由组内数组表达。

本轮未修改 `src/types/domain.ts`、IndexedDB schema/version、backup schema/version 或 provenance 语义。完整备份自然携带四个列表和可选 hidden，现有 settingsRestore 保存整个 map，其回滚会恢复旧完整 map。历史单组母版在产品历史上明确属于肟，只复制到两组肟；旧两组 map 补两个空氨集合，不把肟配方映射给氨。

## 5. 测试与验证

基线：35 files / 280 tests，test、lint、typecheck、web build、mobile build 全部 PASS。

本次新增 21 项测试（两个新增测试文件与已有文件扩展），最终：

| 命令 | 实际结果 |
| --- | --- |
| `npm test` | PASS — 37 files / 301 tests |
| `npm run lint` | PASS |
| `npm run typecheck` | PASS — 0 errors |
| `npm run build` | PASS |
| `npm run build:mobile` | PASS |
| `git diff --check` | PASS |

Insight best-condition tests：不同浓度不平均；平行 36/38/40 → Mean 38/SD 2/n3；最佳 Mean 而非最高单条；显式浓度条件/日期筛选优先；单材料仍按同电位聚合；参比/体积/面积/反应物文本/时间/未记录条件独立；恒时间不把测得 Q 当条件，恒库伦不把测得时间当条件；旧模式按保存时间聚合。

Reaction-scoped template tests：四组隔离、新建绑定、独立排序/编辑/复制/删除/恢复；恢复默认保留 custom、还原 hidden 系统项；切换目标反应重新选择或空条件；四组/顺序/hidden/custom/空数组备份恢复；合法旧两组和共享旧肟兼容；畸形 hidden/重复 ID 拒绝；设置恢复中途失败回滚；B8 保存氨条件后母版编辑不改变历史完整快照。

## 6. 浏览器验证

使用独立 origin `http://127.0.0.1:41956/` 的生产 Mobile bundle，测试数据为 `UI-Smoke-A` 与明确标为测试文本的氨母版，未访问用户原浏览器应用数据。

实际完成：氨空列表 → 新增 → 复制 → 上移 → 恢复默认保留两项 → 刷新 → 计算页仅出现当前氨两项 → 选择并保存实验 → 全材料最佳条件展开显示保存文本和支撑记录 → 单材料原始实验位于日历之前。额外实测原生拖动成功改变顺序。两个肟仍各四项，另一氨仍为空。

360px viewport 检查：页面 clientWidth/scrollWidth 均 345（含竖向滚动条），无横向溢出；检查期间修正了拖动提示加入后菜单换到下一行的问题，以及电位参比重复 `V vs` 的文案。浏览器 error logs 为空。

截图：

- `outputs/ui-checks/best-condition-2026-09-30/insights-best-condition-360.jpg`
- `outputs/ui-checks/best-condition-2026-09-30/reaction-templates-360.jpg`

未执行真机验证。Vite >500KB chunk 警告及 vinext 路由静态分类提示仍为非阻断提示，本轮不扩大处理依赖或拆包。

## 7. 版本与 Git

应用版本仍为 1.0.56，Android versionCode 57，package version 0.1.0。本轮未生成 APK，未 commit，未 push。

工作树原先已经 DIRTY，包含前序阶段变更；本轮保留这些变更。以下为完成本报告后的 `git status --short` 快照：

<!-- FINAL_GIT_STATUS -->

```text
 M .gitignore
 M android/app/build.gradle
 M app/globals.css
 M db/index.ts
 M docs/ARCHITECTURE.md
 M docs/DATA_FLOW.md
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
 M src/config/appMeta.ts
 M src/database/experimentRecords.ts
 M src/features/backup/backup.ts
 M src/features/backup/restore.ts
 M src/features/experiments/electrolytes.ts
 M src/features/experiments/records.ts
 M src/features/export/recordsExport.ts
 M src/features/insights/material.ts
 M src/features/insights/parallel.ts
 M src/hooks/useElectroLab.ts
 M src/mobile/nativeCacheMigration.ts
 M src/tests/backup.test.ts
 M src/tests/electrolytes.test.ts
 M src/tests/indexeddb-revisions.test.ts
 M src/tests/insightsTraceability.test.ts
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
 M src/ui/pages/RecordsPage.tsx
 M src/ui/pages/SettingsPage.tsx
 M src/utils/export.ts
 D src/utils/fileDelivery.ts
 M src/viewmodels/insightsViewModel.ts
 M src/viewmodels/recordDetailViewModel.ts
 M src/viewmodels/recordsViewModel.ts
 M worker/index.ts
?? .github/
?? docs/APK_HISTORY_AUDIT_2026-09-30.md
?? docs/APPLICATION_LAYER.md
?? docs/APPLICATION_LAYER_REFACTOR_REPORT.md
?? docs/BACKUP_RESTORE_HARDENING_REPORT.md
?? docs/BACKUP_RESTORE_INTEGRITY.md
?? docs/CALCULATION_VERSIONING.md
?? docs/CODE_QUALITY_CLOSEOUT_2026-09-30.md
?? docs/CODE_QUALITY_STORAGE_AUDIT_2026-09-23.md
?? docs/DATABASE_ACCESS_ARCHITECTURE.md
?? docs/DEPENDENCY_AUDIT_2026-09-30.md
?? docs/DOMAIN_COMPATIBILITY_ARCHITECTURE.md
?? docs/DOMAIN_COMPATIBILITY_REFACTOR_REPORT.md
?? docs/INSIGHTS_BEST_CONDITION_REACTION_TEMPLATES_REPORT_2026-09-30.md
?? docs/REPOSITORY_REFACTOR_REPORT.md
?? docs/SETTINGS_PAGE_ARCHITECTURE.md
?? docs/SETTINGS_PAGE_REFACTOR_REPORT.md
?? docs/STATISTICS_ARCHITECTURE.md
?? docs/STATISTICS_REFACTOR_REPORT.md
?? docs/VERSIONING_REFACTOR_REPORT.md
?? docs/releases/
?? scripts/analyze_steps.mjs
?? src/application/
?? src/compatibility/
?? src/database/repositories/
?? src/features/backup/databaseSnapshot.ts
?? src/features/backup/settingsRestore.ts
?? src/features/insights/bestCondition.ts
?? src/platform/
?? src/statistics/
?? src/tests/applicationCommands.test.ts
?? src/tests/experimentCompatibility.test.ts
?? src/tests/insightsBestCondition.test.ts
?? src/tests/provenance.test.ts
?? src/tests/provenanceLifecycle.test.ts
?? src/tests/reactionElectrolyteTemplates.test.ts
?? src/tests/runtime.test.ts
?? src/tests/standardCurveCommands.test.ts
?? src/tests/statistics.test.ts
?? src/ui/settings/
?? src/ui/shared/
?? src/versioning/
?? worker/cloudflare-env.d.ts
```

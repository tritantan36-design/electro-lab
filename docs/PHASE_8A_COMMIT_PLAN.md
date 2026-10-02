# Phase 8A proposed commit plan

2026-10-02 · **PROPOSED / NOT EXECUTED**。没有git add/commit/push/tag；没有交互hunk拆分、reset/restore/clean/stash。
当前准备程度：READY FOR USER-AUTHORIZED COMMIT（不是Stable Release）。

## Why two groups, not six artificial phase commits

从HEAD累积的useElectroLab、UI页面、globals.css、domain/replicates、package/lock、平台/native/config是跨阶段整文件差异。repository/application/compatibility/statistics/UI调用图跨7A–7J；强行将这些文件拆到六个“历史漂亮”的commit会出现未导入模块、测试与实现错配或遗漏native asset。
因此建议两个较大、可审计的完整文件组；history docs独立。不追造Phase6/7A/7B逐hunk历史。

## Mandatory pre-execution approval boundary

用户授权必须明确批准下列commit分组及本地scratch处理方式；**8A-C执行前先解决analyze_steps.mjs的保留位置/精确忽略选择**，否则工作区不可能clean。
这个决定不是本轮执行授权。无产品行为修改；未来scratch/.gitignore输入集合变化必须重算digest，解释为何与7J不同，不绕过source gate。
如未来授权scratch精确ignore，.gitignore纳入Commit1；如授权保留迁移，仅准确scratch源/目的执行，不删除，不将ignored副本stage。独立批准前都不动。

## Proposed commit 1

Title: `feat: consolidate application integrity, interaction and verified source baseline`

Purpose: 将Phase5H后已经运行验证的所有相互依赖执行源码、测试、平台/build/依赖与治理工具完整落盘到Git，不进行额外产品重构。

Files/groups: inventory中**169个非Documentation候选dirty路径**（包括已确认fileDelivery删除，不含analyze_steps.mjs）；完整路径见下表。
保持clean tracked构建输入原样；不stage它们的“重写副本”。.github与package/lock与Gradle/Capacitor必须和对应platform代码一起提交。
Why grouped: 科学模块、数据命令、Hook/UI、types、native/IME/Back、share/runtime以及相关回归互相依赖；整文件提交避免危险hunk拆分。
Dependencies: HEAD `2a0916408c491b61c56ae74da5985911d13274fb`；前置scratch保留方案获批并执行/复核。
Risk: large mixed-phase diff须用户review；不宣称单一阶段origin；不能把@capacitor-app Gradle依赖和AndroidBack模块拆开；不能漏掉source assets/fixtures；依赖Low/Moderate保留且必须审查。
Gate: 查看准确staged文件/差异，无secret/generated/APK；test/lint/typecheck/Web/mobile/Android/diff/npm ls/audits/release full/image harness；受批准输入集合的新digest必须说明；必要时在完整新checkout验证，而非只依赖仍包含untracked文件的原工作区。本轮只验证当前worktree，**没有创建/认证未来commit**。

| Path | Candidate status |
| --- | --- |
| `.github/workflows/quality.yml` | whole-file include |
| `.gitignore` | whole-file include |
| `android/app/build.gradle` | whole-file include |
| `android/app/capacitor.build.gradle` | whole-file include |
| `android/app/src/main/AndroidManifest.xml` | whole-file include |
| `android/app/src/main/assets/native-cache-cleanup.js` | whole-file include |
| `android/app/src/main/java/cn/minc/electrocatalysislab/AndroidImeInsets.java` | whole-file include |
| `android/app/src/main/java/cn/minc/electrocatalysislab/AndroidImeViewport.java` | whole-file include |
| `android/app/src/main/java/cn/minc/electrocatalysislab/MainActivity.java` | whole-file include |
| `android/app/src/main/java/cn/minc/electrocatalysislab/NativeCacheMigrationResult.java` | whole-file include |
| `android/capacitor.settings.gradle` | whole-file include |
| `app/globals.css` | whole-file include |
| `capacitor.config.json` | whole-file include |
| `db/index.ts` | whole-file include |
| `package-lock.json` | whole-file include |
| `package.json` | whole-file include |
| `scripts/analyze-performance-validation.mjs` | whole-file include |
| `scripts/apk-audit.mjs` | whole-file include |
| `scripts/benchmark-profile-plugin.mjs` | whole-file include |
| `scripts/bundle-inventory.mjs` | whole-file include |
| `scripts/check-local-images.mjs` | whole-file include |
| `scripts/check-performance-budget.mjs` | whole-file include |
| `scripts/performance-budget.mjs` | whole-file include |
| `scripts/prepare-mobile-build.mjs` | whole-file include |
| `scripts/release-manifest.mjs` | whole-file include |
| `scripts/release-metadata.mjs` | whole-file include |
| `scripts/release-preflight.mjs` | whole-file include |
| `scripts/run-performance-validation.mjs` | whole-file include |
| `src/app/ElectroCatalysisApp.tsx` | whole-file include |
| `src/application/draftInput.ts` | whole-file include |
| `src/application/draftPersistence.ts` | whole-file include |
| `src/application/electrolyteTemplates/electrolyteTemplateCommands.ts` | whole-file include |
| `src/application/experiments/experimentCommands.ts` | whole-file include |
| `src/application/standardCurves/standardCurveCommands.ts` | whole-file include |
| `src/benchmarks/capacity.benchmark.ts` | whole-file include |
| `src/benchmarks/capacityMeasurements.ts` | whole-file include |
| `src/benchmarks/capacityProfile.ts` | whole-file include |
| `src/calculations/anomalies.ts` | whole-file include |
| `src/calculations/nitriteByproduct.ts` | whole-file include |
| `src/calculations/replicates.ts` | whole-file include |
| `src/calculations/standardCurve.ts` | whole-file include |
| `src/compatibility/experimentRecord.ts` | whole-file include |
| `src/components/filters/MaterialFilter.tsx` | whole-file include |
| `src/components/shared/BottomSheet.tsx` | whole-file include |
| `src/components/shared/modalFocus.ts` | whole-file include |
| `src/config/appMeta.ts` | whole-file include |
| `src/database/db.ts` | whole-file include |
| `src/database/experimentRecords.ts` | whole-file include |
| `src/database/repositories/experimentRepository.ts` | whole-file include |
| `src/database/repositories/reactionTemplateRepository.ts` | whole-file include |
| `src/database/repositories/standardCurveRepository.ts` | whole-file include |
| `src/features/backup/backup.ts` | whole-file include |
| `src/features/backup/databaseSnapshot.ts` | whole-file include |
| `src/features/backup/nestedValidation.ts` | whole-file include |
| `src/features/backup/orchestration.ts` | whole-file include |
| `src/features/backup/restore.ts` | whole-file include |
| `src/features/backup/settingsRestore.ts` | whole-file include |
| `src/features/experiments/electrolytes.ts` | whole-file include |
| `src/features/experiments/filters.ts` | whole-file include |
| `src/features/experiments/records.ts` | whole-file include |
| `src/features/experiments/reliability.ts` | whole-file include |
| `src/features/export/recordsExport.ts` | whole-file include |
| `src/features/insights/bestCondition.ts` | whole-file include |
| `src/features/insights/electrolyteComparison.ts` | whole-file include |
| `src/features/insights/electrolyteFilter.ts` | whole-file include |
| `src/features/insights/material.ts` | whole-file include |
| `src/features/insights/parallel.ts` | whole-file include |
| `src/features/standardCurves/curves.ts` | whole-file include |
| `src/hooks/useCalculatePageState.ts` | whole-file include |
| `src/hooks/useElectroLab.ts` | whole-file include |
| `src/hooks/useRecordsPageState.ts` | whole-file include |
| `src/hooks/useSettingsPageState.ts` | whole-file include |
| `src/mobile/main.tsx` | whole-file include |
| `src/mobile/nativeCacheMigration.ts` | whole-file include |
| `src/navigation/backController.ts` | whole-file include |
| `src/navigation/useBackLayer.ts` | whole-file include |
| `src/platform/androidBack.ts` | whole-file include |
| `src/platform/androidKeyboard.ts` | whole-file include |
| `src/platform/fileExport.ts` | whole-file include |
| `src/platform/preferences.ts` | whole-file include |
| `src/platform/runtime.ts` | whole-file include |
| `src/statistics/descriptive.ts` | whole-file include |
| `src/statistics/index.ts` | whole-file include |
| `src/statistics/regression.ts` | whole-file include |
| `src/statistics/validation.ts` | whole-file include |
| `src/tests/additionalAnalytes.test.ts` | whole-file include |
| `src/tests/androidBack.test.ts` | whole-file include |
| `src/tests/androidIme.test.ts` | whole-file include |
| `src/tests/androidSafeArea.test.ts` | whole-file include |
| `src/tests/applicationCommands.test.ts` | whole-file include |
| `src/tests/appStartup.test.tsx` | whole-file include |
| `src/tests/backup.test.ts` | whole-file include |
| `src/tests/calculateViewModel.test.ts` | whole-file include |
| `src/tests/dataTraceability.test.ts` | whole-file include |
| `src/tests/electrolytes.test.ts` | whole-file include |
| `src/tests/electrolyteTemplateEditor.test.tsx` | whole-file include |
| `src/tests/experimentCompatibility.test.ts` | whole-file include |
| `src/tests/fixtures/AndroidImeProbe.java` | whole-file include |
| `src/tests/fixtures/frozenRecordCard.css` | whole-file include |
| `src/tests/fixtures/interaction.html` | whole-file include |
| `src/tests/fixtures/interaction.tsx` | whole-file include |
| `src/tests/fixtures/phase7eData.ts` | whole-file include |
| `src/tests/fixtures/product.html` | whole-file include |
| `src/tests/fixtures/product.tsx` | whole-file include |
| `src/tests/indexeddb-revisions.test.ts` | whole-file include |
| `src/tests/insightCoreSummary.test.tsx` | whole-file include |
| `src/tests/insights.test.ts` | whole-file include |
| `src/tests/insightsBestCondition.test.ts` | whole-file include |
| `src/tests/insightsTraceability.test.ts` | whole-file include |
| `src/tests/insightsViewModel.test.ts` | whole-file include |
| `src/tests/nativeCacheMigration.test.ts` | whole-file include |
| `src/tests/performanceHarness.test.ts` | whole-file include |
| `src/tests/phase7aHardening.test.ts` | whole-file include |
| `src/tests/phase7bSemantics.test.tsx` | whole-file include |
| `src/tests/phase7cPersistence.test.ts` | whole-file include |
| `src/tests/phase7dInteraction.test.ts` | whole-file include |
| `src/tests/phase7dNative.test.ts` | whole-file include |
| `src/tests/phase7eConsistency.test.tsx` | whole-file include |
| `src/tests/phase7eProduct.test.tsx` | whole-file include |
| `src/tests/phase7eWorkflow.test.ts` | whole-file include |
| `src/tests/phase7gFormatting.test.ts` | whole-file include |
| `src/tests/phase7jPerformance.test.ts` | whole-file include |
| `src/tests/provenance.test.ts` | whole-file include |
| `src/tests/provenanceLifecycle.test.ts` | whole-file include |
| `src/tests/reactionElectrolyteTemplates.test.ts` | whole-file include |
| `src/tests/records.test.ts` | whole-file include |
| `src/tests/recordsExport.test.ts` | whole-file include |
| `src/tests/recordsViewModel.test.ts` | whole-file include |
| `src/tests/releaseGovernance.test.ts` | whole-file include |
| `src/tests/replicates.test.ts` | whole-file include |
| `src/tests/runtime.test.ts` | whole-file include |
| `src/tests/settingsInformationUi.test.tsx` | whole-file include |
| `src/tests/settingsPageState.test.ts` | whole-file include |
| `src/tests/standardCurveCommands.test.ts` | whole-file include |
| `src/tests/statistics.test.ts` | whole-file include |
| `src/tests/templatePointerSort.test.ts` | whole-file include |
| `src/tests/uiConsistency.test.tsx` | whole-file include |
| `src/tests/uiContracts.test.ts` | whole-file include |
| `src/types/domain.ts` | whole-file include |
| `src/ui/pages/CalculatePage.tsx` | whole-file include |
| `src/ui/pages/InsightsPage.tsx` | whole-file include |
| `src/ui/pages/RecordDetailPage.tsx` | whole-file include |
| `src/ui/pages/RecordsPage.tsx` | whole-file include |
| `src/ui/pages/SettingsPage.tsx` | whole-file include |
| `src/ui/settings/ElectrolyteTemplateEditor.tsx` | whole-file include |
| `src/ui/settings/ElectrolyteTemplatesPage.tsx` | whole-file include |
| `src/ui/settings/SettingsPageContent.tsx` | whole-file include |
| `src/ui/settings/shared/SettingsPrimitives.tsx` | whole-file include |
| `src/ui/settings/useTemplatePointerSort.ts` | whole-file include |
| `src/ui/shared/CurveSummary.tsx` | whole-file include |
| `src/ui/shared/ExpandableListRow.tsx` | whole-file include |
| `src/ui/shared/FilterChip.tsx` | whole-file include |
| `src/ui/shared/InsightCoreSummary.tsx` | whole-file include |
| `src/ui/shared/InteractionPrimitives.tsx` | whole-file include |
| `src/utils/export.ts` | whole-file include |
| `src/utils/fileDelivery.ts` | intentional deletion |
| `src/utils/format.ts` | whole-file include |
| `src/utils/localDate.ts` | whole-file include |
| `src/utils/recordDerivation.ts` | whole-file include |
| `src/versioning/provenance.ts` | whole-file include |
| `src/viewmodels/calculateViewModel.ts` | whole-file include |
| `src/viewmodels/insightsViewModel.ts` | whole-file include |
| `src/viewmodels/recordDetailViewModel.ts` | whole-file include |
| `src/viewmodels/recordsViewModel.ts` | whole-file include |
| `vite.config.ts` | whole-file include |
| `vite.mobile.config.ts` | whole-file include |
| `vitest.benchmark.config.ts` | whole-file include |
| `worker/cloudflare-env.d.ts` | whole-file include |
| `worker/index.ts` | whole-file include |

## Proposed commit 2

Title: `docs: preserve current contracts and phase audit evidence`

Purpose: 将当前架构/设计/UI/发布治理/矩阵/清单与历史阶段、旧build/manifest/SHA及本轮8A候选材料一起保留，建立可追溯证据。

Files/groups: inventory中**77个Documentation dirty/untracked路径**（25当前合同/计划、52历史证据）；仅docs，不携带APK/raw/keystore/cache。完整路径见inventory；包含：
- 当前ARCHITECTURE/DATA_FLOW/DESIGN、各UI specs、APPLICATION_LAYER等合同、CURRENT_DOCUMENTATION_INDEX、RELEASE_GOVERNANCE、当前matrix/checklist。
- 6/更早及7A–7J的审计/验收/性能/构建证据，docs/releases内文本manifest/SHA/build reports。
- PHASE_8A_WORKTREE_INVENTORY、BASELINE_INCLUDE_LIST、BASELINE_EXCLUDE_LIST、COMMIT_PLAN、STABLE_SOURCE_BASELINE_REPORT。

Why grouped: 文档历史保留事实与当前合同明确分层，方便独立review；不把旧FAIL/hash改写成PASS。F7H-01历史污染保持。
Dependencies: Commit1的实际源码基线；若用户希望一个原子baseline，也可明确授权将两组并为单个commit，不自动改变方案。
Risk: 文档保留绝对本机路径/旧build身份作为历史；不得拿历史Debug sidecar认证新APK；阶段report不等价于current release。
Gate: diff-check、逐项paths/names/内容与源码校对、旧历史hash不变；docs不会改变executable sourceDigest，但Git dirty/commit身份改变须如实记录。两组完成后再次检查index/worktree/HEAD，确认没有遗漏scratch或必须源码。

## Restore/review strategy — not executed

批准后记录每个真实commit hash、完整文件集合和quality evidence。整组回滚需检查Commit2与Commit1依赖，不能把依赖Commit1的测试/platform移除一半。
本轮没有创建worktree/临时分支，没有stash/reset/restore。回滚方案说明不是当前执行授权。

## After user-authorized commits

必须在干净已知commit上重新生成source/build identity；7J/8A旧dirty摘要不能替代。确认scratch保留、不在staged/dirty集合；禁止为了“clean”丢弃用户数据。
App仍1.0.58/vc59，后续版本升级/正式签名/release build/归档/tag/push/GitHub Release均需各自授权；commit授权不是发布授权。

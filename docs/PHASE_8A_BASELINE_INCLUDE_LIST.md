# Phase 8A baseline include list

2026-10-02 · **CANDIDATE ONLY / NOT STAGED**。详见 [inventory](PHASE_8A_WORKTREE_INVENTORY.md) 和 [commit plan](PHASE_8A_COMMIT_PLAN.md)。

候选保留358个现存文件（包含现有clean tracked、全部必要untracked、新5份8A docs）；另保留1项有意删除差异。不是只处理git diff --stat，也不意味着本轮提交clean文件。最终dirty候选246路径（247项减本地scratch），未来只按批准的精确变更路径暂存；clean既有文件自然留在树中。

## Inclusion rules

1. 保留现有tracked源码、公共/static资源、Android Gradle wrapper/资源/模板、schema/migrations、配置和package/lock；不删除公共legacy API。
2. 未跟踪application/compatibility/repository/navigation/platform/statistics/UI模块、类型声明、source native资产必须纳入。
3. 所有产品回归测试和fixtures保留，包含7A/B/C/D/E/F/G/I/J；不因“多/相似”删测试。
4. 正式release/benchmark/maintenance脚本与CI workflow保留，profile模式仅诊断、预算模式另走原runner；不执行工具即不算无用。
5. 当前规格、架构、设计、索引、治理和全部阶段/构建历史文档保留。历史FAIL/污染/Debug SHA不能因现在PASS追溯删除或改写。
6. 已tracked Capacitor generated Gradle集成有意KEEP；不是把生成bundle加入Git。

## Intentional deletion candidate

`src/utils/fileDelivery.ts` — 只保留已经存在的删除差异，replacement/import/test边界见inventory。没有本轮新增删除。

## Exact existing-file candidate universe

以下完整目录清单包括clean tracked。8A-C执行应从inventory的dirty状态过滤，不能把它当 `git add .` 的理由。Binary Android wrapper/资源和public icons属于源码构建输入，不是APK。

### .github (1)

- `.github/workflows/quality.yml`

### config / package / existing other inputs (30)

- `.gitignore`
- `.openai/hosting.json`
- `DEVELOPMENT_STATUS.md`
- `README.md`
- `build/sites-vite-plugin.ts`
- `capacitor.config.json`
- `drizzle.config.ts`
- `drizzle/meta/_journal.json`
- `eslint.config.mjs`
- `examples/d1/app/api/notes/route.ts`
- `examples/d1/db/schema.ts`
- `mobile/index.html`
- `next.config.ts`
- `package-lock.json`
- `package.json`
- `postcss.config.mjs`
- `public/favicon.svg`
- `public/file.svg`
- `public/globe.svg`
- `public/icon-192.png`
- `public/icon-512.png`
- `public/manifest.webmanifest`
- `public/sw.js`
- `public/window.svg`
- `tests/rendered-html.test.mjs`
- `tsconfig.json`
- `vite.config.ts`
- `vite.mobile.config.ts`
- `vitest.benchmark.config.ts`
- `vitest.config.ts`

### android (57)

- `android/.gitignore`
- `android/app/.gitignore`
- `android/app/build.gradle`
- `android/app/capacitor.build.gradle`
- `android/app/proguard-rules.pro`
- `android/app/src/androidTest/java/com/getcapacitor/myapp/ExampleInstrumentedTest.java`
- `android/app/src/main/AndroidManifest.xml`
- `android/app/src/main/assets/native-cache-cleanup.js`
- `android/app/src/main/java/cn/minc/electrocatalysislab/AndroidImeInsets.java`
- `android/app/src/main/java/cn/minc/electrocatalysislab/AndroidImeViewport.java`
- `android/app/src/main/java/cn/minc/electrocatalysislab/MainActivity.java`
- `android/app/src/main/java/cn/minc/electrocatalysislab/NativeCacheMigrationResult.java`
- `android/app/src/main/res/drawable-land-hdpi/splash.png`
- `android/app/src/main/res/drawable-land-mdpi/splash.png`
- `android/app/src/main/res/drawable-land-xhdpi/splash.png`
- `android/app/src/main/res/drawable-land-xxhdpi/splash.png`
- `android/app/src/main/res/drawable-land-xxxhdpi/splash.png`
- `android/app/src/main/res/drawable-port-hdpi/splash.png`
- `android/app/src/main/res/drawable-port-mdpi/splash.png`
- `android/app/src/main/res/drawable-port-xhdpi/splash.png`
- `android/app/src/main/res/drawable-port-xxhdpi/splash.png`
- `android/app/src/main/res/drawable-port-xxxhdpi/splash.png`
- `android/app/src/main/res/drawable-v24/ic_launcher_foreground.xml`
- `android/app/src/main/res/drawable/ic_launcher_background.xml`
- `android/app/src/main/res/drawable/splash.png`
- `android/app/src/main/res/layout/activity_main.xml`
- `android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml`
- `android/app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml`
- `android/app/src/main/res/mipmap-hdpi/ic_launcher.png`
- `android/app/src/main/res/mipmap-hdpi/ic_launcher_foreground.png`
- `android/app/src/main/res/mipmap-hdpi/ic_launcher_round.png`
- `android/app/src/main/res/mipmap-mdpi/ic_launcher.png`
- `android/app/src/main/res/mipmap-mdpi/ic_launcher_foreground.png`
- `android/app/src/main/res/mipmap-mdpi/ic_launcher_round.png`
- `android/app/src/main/res/mipmap-xhdpi/ic_launcher.png`
- `android/app/src/main/res/mipmap-xhdpi/ic_launcher_foreground.png`
- `android/app/src/main/res/mipmap-xhdpi/ic_launcher_round.png`
- `android/app/src/main/res/mipmap-xxhdpi/ic_launcher.png`
- `android/app/src/main/res/mipmap-xxhdpi/ic_launcher_foreground.png`
- `android/app/src/main/res/mipmap-xxhdpi/ic_launcher_round.png`
- `android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png`
- `android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_foreground.png`
- `android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_round.png`
- `android/app/src/main/res/values/ic_launcher_background.xml`
- `android/app/src/main/res/values/strings.xml`
- `android/app/src/main/res/values/styles.xml`
- `android/app/src/main/res/xml/file_paths.xml`
- `android/app/src/test/java/com/getcapacitor/myapp/ExampleUnitTest.java`
- `android/build.gradle`
- `android/capacitor.settings.gradle`
- `android/gradle.properties`
- `android/gradle/wrapper/gradle-wrapper.jar`
- `android/gradle/wrapper/gradle-wrapper.properties`
- `android/gradlew`
- `android/gradlew.bat`
- `android/settings.gradle`
- `android/variables.gradle`

### app (4)

- `app/chatgpt-auth.ts`
- `app/globals.css`
- `app/layout.tsx`
- `app/page.tsx`

### db (2)

- `db/index.ts`
- `db/schema.ts`

### docs (88)

- `docs/ANDROID_BACK_NAVIGATION_REPORT_2026-09-30.md`
- `docs/ANDROID_SAFE_AREA_AUDIT_FIX_REPORT_2026-09-30.md`
- `docs/APK_HISTORY_AUDIT_2026-09-30.md`
- `docs/APPLICATION_LAYER.md`
- `docs/APPLICATION_LAYER_REFACTOR_REPORT.md`
- `docs/APP_ARCHITECTURE_AND_FEATURES.md`
- `docs/ARCHITECTURE.md`
- `docs/ARCHITECTURE_STABILITY_AUDIT.md`
- `docs/BACKUP_RESTORE_HARDENING_REPORT.md`
- `docs/BACKUP_RESTORE_INTEGRITY.md`
- `docs/BEGINNER_GUIDE.md`
- `docs/BOTTOM_SHEET_UI_OPTIMIZATION_REPORT_2026-09-30.md`
- `docs/CALCULATE_COMPACT_INPUT_UI_REPORT_2026-09-30.md`
- `docs/CALCULATION_VERSIONING.md`
- `docs/CODE_QUALITY_CLOSEOUT_2026-09-30.md`
- `docs/CODE_QUALITY_STORAGE_AUDIT_2026-09-23.md`
- `docs/CURRENT_DOCUMENTATION_INDEX.md`
- `docs/DATABASE_ACCESS_ARCHITECTURE.md`
- `docs/DATABASE_SCHEMA.md`
- `docs/DATA_FLOW.md`
- `docs/DEPENDENCY_AUDIT_2026-09-30.md`
- `docs/DESIGN.md`
- `docs/DEVELOPER_GUIDE.md`
- `docs/DOMAIN_COMPATIBILITY_ARCHITECTURE.md`
- `docs/DOMAIN_COMPATIBILITY_REFACTOR_REPORT.md`
- `docs/ELECTROLYTE_EDIT_DRAG_SORT_REPORT_2026-09-30.md`
- `docs/ELECTROLYTE_TEMPLATE_UI_REFINE_REPORT_2026-09-30.md`
- `docs/INSIGHTS_BEST_CONDITION_REACTION_TEMPLATES_REPORT_2026-09-30.md`
- `docs/INSIGHTS_CONTEXTUAL_OVERVIEW_REPORT_2026-09-30.md`
- `docs/INSIGHTS_CORE_DUAL_MODE_REPORT_2026-09-30.md`
- `docs/PHASE_7A_DATA_TRANSACTION_HARDENING_REPORT.md`
- `docs/PHASE_7B_SCIENTIFIC_SEMANTICS_CALIBRATION_REPORT.md`
- `docs/PHASE_7C_RESTORE_PERSISTENCE_RELIABILITY_REPORT.md`
- `docs/PHASE_7D_ANDROID_IME_BOTTOM_NAV_REPORT.md`
- `docs/PHASE_7D_ANDROID_INTERACTION_RELIABILITY_REPORT.md`
- `docs/PHASE_7D_REAL_DEVICE_ACCEPTANCE_CHECKLIST.md`
- `docs/PHASE_7E_PRODUCT_INFORMATION_ARCHITECTURE_REPORT.md`
- `docs/PHASE_7E_UI_CONSISTENCY_REFINEMENT_REPORT.md`
- `docs/PHASE_7F_APK_AUDIT.md`
- `docs/PHASE_7F_DEBUG_BUILD_MANIFEST.json`
- `docs/PHASE_7F_DEPENDENCY_CLASSIFICATION.md`
- `docs/PHASE_7F_DEPENDENCY_RELEASE_GOVERNANCE_REPORT.md`
- `docs/PHASE_7G_CONSUMER_INVENTORY.md`
- `docs/PHASE_7G_LOW_RISK_CLEANUP_REPORT.md`
- `docs/PHASE_7G_PERFORMANCE_BASELINE.md`
- `docs/PHASE_7H_FINAL_AUDIT_CLOSEOUT.md`
- `docs/PHASE_7I_PERFORMANCE_DIAGNOSTIC_REPORT.md`
- `docs/PHASE_7I_PERFORMANCE_VALIDATION_REPORT.md`
- `docs/PHASE_7J_OPTIMIZATION_EVIDENCE.md`
- `docs/PHASE_7J_TARGETED_PERFORMANCE_REMEDIATION_REPORT.md`
- `docs/PHASE_7_FINAL_FINDING_MATRIX.md`
- `docs/PHASE_8A_BASELINE_EXCLUDE_LIST.md`
- `docs/PHASE_8A_BASELINE_INCLUDE_LIST.md`
- `docs/PHASE_8A_COMMIT_PLAN.md`
- `docs/PHASE_8A_STABLE_SOURCE_BASELINE_REPORT.md`
- `docs/PHASE_8A_WORKTREE_INVENTORY.md`
- `docs/RELEASE_GOVERNANCE.md`
- `docs/REPOSITORY_REFACTOR_REPORT.md`
- `docs/SETTINGS_APPINFO_FAB_REFACTOR_REPORT_2026-09-30.md`
- `docs/SETTINGS_PAGE_ARCHITECTURE.md`
- `docs/SETTINGS_PAGE_REFACTOR_REPORT.md`
- `docs/SINGLE_MATERIAL_TEMPLATE_EDITOR_CLEANUP_REPORT_2026-09-30.md`
- `docs/STABLE_PREPARATION_CHECKLIST.md`
- `docs/STATISTICS_ARCHITECTURE.md`
- `docs/STATISTICS_REFACTOR_REPORT.md`
- `docs/TOP_SPACING_MATERIAL_RANKING_UI_REPORT_2026-09-30.md`
- `docs/UI_CONSISTENCY_OPTIMIZATION_REPORT_2026-09-30.md`
- `docs/VERSIONING_REFACTOR_REPORT.md`
- `docs/WHOLE_APP_AUDIT_2026-09-30.md`
- `docs/android.md`
- `docs/calculation-golden-cases.md`
- `docs/data/DATA_TRACEABILITY_SPEC.md`
- `docs/data/EXPORT_AND_BACKUP_SPEC.md`
- `docs/database.md`
- `docs/formulas.md`
- `docs/releases/1.0.56-vc57-2026-09-30-BUILD_REPORT.md`
- `docs/releases/1.0.56-vc57-2026-09-30-MANIFEST.md`
- `docs/releases/1.0.57-vc58-2026-09-30-BUILD_REPORT.md`
- `docs/releases/1.0.58-vc59-2026-09-30-BUILD_REPORT.md`
- `docs/releases/SHA256SUMS-1.0.56-vc57-2026-09-30.txt`
- `docs/ui/CALCULATE_PAGE_SPEC.md`
- `docs/ui/GLOBAL_UI_SPEC.md`
- `docs/ui/INSIGHTS_PAGE_SPEC.md`
- `docs/ui/RECORDS_PAGE_SPEC.md`
- `docs/ui/RECORD_DETAIL_SPEC.md`
- `docs/ui/REGRESSION_CHECKLIST.md`
- `docs/ui/SETTINGS_PAGE_SPEC.md`
- `docs/ui/UI_SPEC_AUDIT.md`

### scripts (12)

- `scripts/analyze-performance-validation.mjs`
- `scripts/apk-audit.mjs`
- `scripts/benchmark-profile-plugin.mjs`
- `scripts/bundle-inventory.mjs`
- `scripts/check-local-images.mjs`
- `scripts/check-performance-budget.mjs`
- `scripts/performance-budget.mjs`
- `scripts/prepare-mobile-build.mjs`
- `scripts/release-manifest.mjs`
- `scripts/release-metadata.mjs`
- `scripts/release-preflight.mjs`
- `scripts/run-performance-validation.mjs`

### src (162)

- `src/app/ElectroCatalysisApp.tsx`
- `src/application/draftInput.ts`
- `src/application/draftPersistence.ts`
- `src/application/electrolyteTemplates/electrolyteTemplateCommands.ts`
- `src/application/experiments/experimentCommands.ts`
- `src/application/standardCurves/standardCurveCommands.ts`
- `src/benchmarks/capacity.benchmark.ts`
- `src/benchmarks/capacityMeasurements.ts`
- `src/benchmarks/capacityProfile.ts`
- `src/calculations/additionalAnalytes.ts`
- `src/calculations/ammonia.ts`
- `src/calculations/anomalies.ts`
- `src/calculations/index.ts`
- `src/calculations/nitriteByproduct.ts`
- `src/calculations/oxime.ts`
- `src/calculations/replicates.ts`
- `src/calculations/standardCurve.ts`
- `src/calculations/units.ts`
- `src/compatibility/experimentRecord.ts`
- `src/components/filters/MaterialFilter.tsx`
- `src/components/shared/BottomSheet.tsx`
- `src/components/shared/modalFocus.ts`
- `src/config/appMeta.ts`
- `src/config/buildInfo.ts`
- `src/database/db.ts`
- `src/database/experimentRecords.ts`
- `src/database/repositories/experimentRepository.ts`
- `src/database/repositories/reactionTemplateRepository.ts`
- `src/database/repositories/standardCurveRepository.ts`
- `src/features/backup/backup.ts`
- `src/features/backup/databaseSnapshot.ts`
- `src/features/backup/nestedValidation.ts`
- `src/features/backup/orchestration.ts`
- `src/features/backup/restore.ts`
- `src/features/backup/settingsRestore.ts`
- `src/features/experiments/electrolytes.ts`
- `src/features/experiments/experimentIdentity.ts`
- `src/features/experiments/filters.ts`
- `src/features/experiments/parallelGroups.ts`
- `src/features/experiments/records.ts`
- `src/features/experiments/reliability.ts`
- `src/features/experiments/snapshots.ts`
- `src/features/export/recordsExport.ts`
- `src/features/export/spreadsheetSafety.ts`
- `src/features/insights/bestCondition.ts`
- `src/features/insights/electrolyteComparison.ts`
- `src/features/insights/electrolyteFilter.ts`
- `src/features/insights/material.ts`
- `src/features/insights/parallel.ts`
- `src/features/standardCurves/curves.ts`
- `src/features/standardCurves/lifecycle.ts`
- `src/features/templates/settings.ts`
- `src/features/templates/templates.ts`
- `src/hooks/useCalculatePageState.ts`
- `src/hooks/useElectroLab.ts`
- `src/hooks/useRecordDetailNavigation.ts`
- `src/hooks/useRecordsPageState.ts`
- `src/hooks/useSettingsPageState.ts`
- `src/mobile/main.tsx`
- `src/mobile/nativeCacheMigration.ts`
- `src/navigation/backController.ts`
- `src/navigation/useBackLayer.ts`
- `src/platform/androidBack.ts`
- `src/platform/androidKeyboard.ts`
- `src/platform/fileExport.ts`
- `src/platform/preferences.ts`
- `src/platform/runtime.ts`
- `src/statistics/descriptive.ts`
- `src/statistics/index.ts`
- `src/statistics/regression.ts`
- `src/statistics/validation.ts`
- `src/tests/additionalAnalytes.test.ts`
- `src/tests/androidBack.test.ts`
- `src/tests/androidIme.test.ts`
- `src/tests/androidSafeArea.test.ts`
- `src/tests/appStartup.test.tsx`
- `src/tests/applicationCommands.test.ts`
- `src/tests/backup.test.ts`
- `src/tests/calculatePageState.test.ts`
- `src/tests/calculateViewModel.test.ts`
- `src/tests/calculationGolden.test.ts`
- `src/tests/calculations.test.ts`
- `src/tests/dataTraceability.test.ts`
- `src/tests/electrolyteComparison.test.ts`
- `src/tests/electrolyteTemplateEditor.test.tsx`
- `src/tests/electrolytes.test.ts`
- `src/tests/experimentCompatibility.test.ts`
- `src/tests/experimentIdentity.test.ts`
- `src/tests/fixtures/AndroidImeProbe.java`
- `src/tests/fixtures/frozenRecordCard.css`
- `src/tests/fixtures/interaction.html`
- `src/tests/fixtures/interaction.tsx`
- `src/tests/fixtures/phase7eData.ts`
- `src/tests/fixtures/product.html`
- `src/tests/fixtures/product.tsx`
- `src/tests/indexeddb-revisions.test.ts`
- `src/tests/insightCoreSummary.test.tsx`
- `src/tests/insights.test.ts`
- `src/tests/insightsBestCondition.test.ts`
- `src/tests/insightsTraceability.test.ts`
- `src/tests/insightsViewModel.test.ts`
- `src/tests/nativeCacheMigration.test.ts`
- `src/tests/nitriteByproduct.test.ts`
- `src/tests/performanceHarness.test.ts`
- `src/tests/phase7aHardening.test.ts`
- `src/tests/phase7bSemantics.test.tsx`
- `src/tests/phase7cPersistence.test.ts`
- `src/tests/phase7dInteraction.test.ts`
- `src/tests/phase7dNative.test.ts`
- `src/tests/phase7eConsistency.test.tsx`
- `src/tests/phase7eProduct.test.tsx`
- `src/tests/phase7eWorkflow.test.ts`
- `src/tests/phase7gFormatting.test.ts`
- `src/tests/phase7jPerformance.test.ts`
- `src/tests/provenance.test.ts`
- `src/tests/provenanceLifecycle.test.ts`
- `src/tests/reactionElectrolyteTemplates.test.ts`
- `src/tests/recordFilters.test.ts`
- `src/tests/records.test.ts`
- `src/tests/recordsExport.test.ts`
- `src/tests/recordsPageState.test.ts`
- `src/tests/recordsViewModel.test.ts`
- `src/tests/releaseGovernance.test.ts`
- `src/tests/replicates.test.ts`
- `src/tests/runtime.test.ts`
- `src/tests/settingsInformationUi.test.tsx`
- `src/tests/settingsPageState.test.ts`
- `src/tests/settingsTemplateDefaults.test.ts`
- `src/tests/stabilityAudit.test.ts`
- `src/tests/standardCurve.test.ts`
- `src/tests/standardCurveCommands.test.ts`
- `src/tests/statistics.test.ts`
- `src/tests/templatePointerSort.test.ts`
- `src/tests/uiConsistency.test.tsx`
- `src/tests/uiContracts.test.ts`
- `src/types/domain.ts`
- `src/ui/pages/CalculatePage.tsx`
- `src/ui/pages/InsightsPage.tsx`
- `src/ui/pages/RecordDetailPage.tsx`
- `src/ui/pages/RecordsPage.tsx`
- `src/ui/pages/SettingsPage.tsx`
- `src/ui/settings/ElectrolyteTemplateEditor.tsx`
- `src/ui/settings/ElectrolyteTemplatesPage.tsx`
- `src/ui/settings/SettingsPageContent.tsx`
- `src/ui/settings/shared/SettingsPrimitives.tsx`
- `src/ui/settings/useTemplatePointerSort.ts`
- `src/ui/shared/CurveSummary.tsx`
- `src/ui/shared/ExpandableListRow.tsx`
- `src/ui/shared/FilterChip.tsx`
- `src/ui/shared/InsightCoreSummary.tsx`
- `src/ui/shared/InteractionPrimitives.tsx`
- `src/utils/clipboard.ts`
- `src/utils/export.ts`
- `src/utils/format.ts`
- `src/utils/id.ts`
- `src/utils/localDate.ts`
- `src/utils/recordDerivation.ts`
- `src/versioning/provenance.ts`
- `src/viewmodels/calculateViewModel.ts`
- `src/viewmodels/insightsViewModel.ts`
- `src/viewmodels/recordDetailViewModel.ts`
- `src/viewmodels/recordsViewModel.ts`

### worker (2)

- `worker/cloudflare-env.d.ts`
- `worker/index.ts`

## Exclusions / source-identity caveat

`scripts/analyze_steps.mjs`不在候选集合，原地保留。当前sourceDigest算法仍计入它，因为它非忽略；因此此清单**不是已经建立的clean source identity**。
未来如需将它移到ignored scratch或精确忽略，需用户另行批准；不得在8A擅自改.gitignore或移动文件。候选新checkout不含它时摘要会不同，必须明确说明非产品脚本剔除，重新记录该clean commit的真实源码/构建身份，不能冒用7J/8A dirty摘要。
忽略目录/签名材料/历史APK等详见 [exclude](PHASE_8A_BASELINE_EXCLUDE_LIST.md)。docs历史中本机路径/旧hash仅作为证据保留，不作为当前构建来源认证。

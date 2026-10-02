# Phase 8A worktree inventory

2026-10-02（Asia/Shanghai）。只读审计和候选文档；未暂存/提交/恢复/删除/移动任何原文件。以下是一份逐文件清单，不是git add清单。

## Git baseline

HEAD `2a0916408c491b61c56ae74da5985911d13274fb`，`feat: complete app refactor through phase 5h`。App1.0.58/vc59，dirty；index为空。
独立执行rev-parse/log/status/diff stat/name-status/diff-check/ls-files others/deleted/cached，全部exit0。源摘要实际重算 `938c1cdeca5a9c6cc3285822cdaf87e0e8957d04dee16c5baea6e7006cbe5369`，与7J一致。

审计开始：196 tracked entries（含1个删除）、159 untracked、82 tracked modified、1 tracked deleted、0 staged，共242 dirty/untracked项；354个现存非忽略文件。
本轮新增5份docs后：82 modified、1 deleted、164 untracked，共247项；index仍0。分类统计：

| Category | Dirty/untracked count |
| --- | ---: |
| Release governance | 4 |
| Build / tooling | 19 |
| Android native | 7 |
| Generated / reproducible | 2 |
| Worker / Web | 4 |
| Documentation - historical evidence | 52 |
| Documentation - current | 25 |
| Local-only scratch | 1 |
| Production source | 80 |
| Test | 53 |

Unknown production/source category=0；阶段来源UNKNOWN / MULTI-PHASE只表示无法从单一提交准确重建阶段，不是未知用途。长期累积文件没有强行归于单一7A/7B/7E。8A没有调整UI/算法/依赖/治理。

## Row conventions

W/M/T是从Web入口(app/page/layout、Worker)/mobile main/测试入口出发的静态依赖可达性（含type-only）；**不是实测bundle加载证明**。直接消费者和逐文件SHA在忽略的 `.release-work/phase8a-audit-snapshot.json`。
Java/source asset不能用TS import graph判unused；类型声明由tsconfig include纳入。Runtime/release列明确说明这类例外。
KEEP是建议纳入候选（删除项是保留其删除差异），KEEP AS HISTORY是历史证据，KEEP UNTRACKED UNTIL REVIEW是排除候选但原地保留。本清单不执行任何Action。

## Every dirty / untracked path

| Path | Git status | Category | Phase origin | Runtime relevance | Release relevance | Baseline? | Reason | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `.github/workflows/quality.yml` | `??` | Release governance | 7F / 7G (reports) | 构建/手动工具 | 源码/构建可恢复性 | YES | 发布/CI门禁，非发布操作 | KEEP |
| `.gitignore` | ` M` | Build / tooling | UNKNOWN / MULTI-PHASE | 构建/手动工具 | 源码/构建可恢复性 | YES | 产品/构建输入，保持现有约定 | KEEP |
| `android/app/build.gradle` | ` M` | Android native | UNKNOWN / MULTI-PHASE | Android编译/资源 | 源码/构建可恢复性 | YES | 产品/构建输入，保持现有约定 | KEEP |
| `android/app/capacitor.build.gradle` | ` M` | Generated / reproducible | UNKNOWN / MULTI-PHASE | Android插件集成 | 源码/构建可恢复性 | YES | 既有已跟踪Capacitor插件配置，非意外bundle | KEEP |
| `android/app/src/main/AndroidManifest.xml` | ` M` | Android native | UNKNOWN / MULTI-PHASE | Android编译/资源 | 源码/构建可恢复性 | YES | 产品/构建输入，保持现有约定 | KEEP |
| `android/app/src/main/assets/native-cache-cleanup.js` | `??` | Android native | 7D (native/test-backed) | MainActivity.getAssets/open + phase7dNative | 源码/构建可恢复性 | YES | 明确native/类型消费者 | KEEP |
| `android/app/src/main/java/cn/minc/electrocatalysislab/AndroidImeInsets.java` | `??` | Android native | 7D (native/test-backed) | AndroidImeViewport + Java/IME tests | 源码/构建可恢复性 | YES | 明确native/类型消费者 | KEEP |
| `android/app/src/main/java/cn/minc/electrocatalysislab/AndroidImeViewport.java` | `??` | Android native | 7D (native/test-backed) | MainActivity + Android build/IME tests | 源码/构建可恢复性 | YES | 明确native/类型消费者 | KEEP |
| `android/app/src/main/java/cn/minc/electrocatalysislab/MainActivity.java` | ` M` | Android native | UNKNOWN / MULTI-PHASE | Android编译/资源 | 源码/构建可恢复性 | YES | 产品/构建输入，保持现有约定 | KEEP |
| `android/app/src/main/java/cn/minc/electrocatalysislab/NativeCacheMigrationResult.java` | `??` | Android native | 7D (native/test-backed) | MainActivity + phase7dNative Java probe | 源码/构建可恢复性 | YES | 明确native/类型消费者 | KEEP |
| `android/capacitor.settings.gradle` | ` M` | Generated / reproducible | UNKNOWN / MULTI-PHASE | Android插件集成 | 源码/构建可恢复性 | YES | 既有已跟踪Capacitor插件配置，非意外bundle | KEEP |
| `app/globals.css` | ` M` | Worker / Web | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `capacitor.config.json` | ` M` | Build / tooling | UNKNOWN / MULTI-PHASE | 构建/手动工具 | 源码/构建可恢复性 | YES | 产品/构建输入，保持现有约定 | KEEP |
| `db/index.ts` | ` M` | Worker / Web | UNKNOWN / MULTI-PHASE | 无生产入口 | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `docs/ANDROID_BACK_NAVIGATION_REPORT_2026-09-30.md` | `??` | Documentation - historical evidence | UNKNOWN / MULTI-PHASE | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/ANDROID_SAFE_AREA_AUDIT_FIX_REPORT_2026-09-30.md` | `??` | Documentation - historical evidence | UNKNOWN / MULTI-PHASE | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/APK_HISTORY_AUDIT_2026-09-30.md` | `??` | Documentation - historical evidence | UNKNOWN / MULTI-PHASE | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/APPLICATION_LAYER_REFACTOR_REPORT.md` | `??` | Documentation - historical evidence | UNKNOWN / MULTI-PHASE | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/APPLICATION_LAYER.md` | `??` | Documentation - current | UNKNOWN / MULTI-PHASE | 非运行时 | 候选/设计合同 | YES | 当前规格或8A候选合同 | KEEP |
| `docs/ARCHITECTURE.md` | ` M` | Documentation - current | UNKNOWN / MULTI-PHASE | 非运行时 | 候选/设计合同 | YES | 当前规格或8A候选合同 | KEEP |
| `docs/BACKUP_RESTORE_HARDENING_REPORT.md` | `??` | Documentation - historical evidence | UNKNOWN / MULTI-PHASE | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/BACKUP_RESTORE_INTEGRITY.md` | `??` | Documentation - current | UNKNOWN / MULTI-PHASE | 非运行时 | 候选/设计合同 | YES | 当前规格或8A候选合同 | KEEP |
| `docs/BOTTOM_SHEET_UI_OPTIMIZATION_REPORT_2026-09-30.md` | `??` | Documentation - historical evidence | UNKNOWN / MULTI-PHASE | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/CALCULATE_COMPACT_INPUT_UI_REPORT_2026-09-30.md` | `??` | Documentation - historical evidence | UNKNOWN / MULTI-PHASE | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/CALCULATION_VERSIONING.md` | `??` | Documentation - current | UNKNOWN / MULTI-PHASE | 非运行时 | 候选/设计合同 | YES | 当前规格或8A候选合同 | KEEP |
| `docs/CODE_QUALITY_CLOSEOUT_2026-09-30.md` | `??` | Documentation - historical evidence | UNKNOWN / MULTI-PHASE | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/CODE_QUALITY_STORAGE_AUDIT_2026-09-23.md` | `??` | Documentation - historical evidence | UNKNOWN / MULTI-PHASE | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/CURRENT_DOCUMENTATION_INDEX.md` | `??` | Documentation - current | UNKNOWN / MULTI-PHASE | 非运行时 | 候选/设计合同 | YES | 当前规格或8A候选合同 | KEEP |
| `docs/DATA_FLOW.md` | ` M` | Documentation - current | UNKNOWN / MULTI-PHASE | 非运行时 | 候选/设计合同 | YES | 当前规格或8A候选合同 | KEEP |
| `docs/DATABASE_ACCESS_ARCHITECTURE.md` | `??` | Documentation - current | UNKNOWN / MULTI-PHASE | 非运行时 | 候选/设计合同 | YES | 当前规格或8A候选合同 | KEEP |
| `docs/DEPENDENCY_AUDIT_2026-09-30.md` | `??` | Documentation - historical evidence | UNKNOWN / MULTI-PHASE | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/DESIGN.md` | ` M` | Documentation - current | UNKNOWN / MULTI-PHASE | 非运行时 | 候选/设计合同 | YES | 当前规格或8A候选合同 | KEEP |
| `docs/DOMAIN_COMPATIBILITY_ARCHITECTURE.md` | `??` | Documentation - current | UNKNOWN / MULTI-PHASE | 非运行时 | 候选/设计合同 | YES | 当前规格或8A候选合同 | KEEP |
| `docs/DOMAIN_COMPATIBILITY_REFACTOR_REPORT.md` | `??` | Documentation - historical evidence | UNKNOWN / MULTI-PHASE | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/ELECTROLYTE_EDIT_DRAG_SORT_REPORT_2026-09-30.md` | `??` | Documentation - historical evidence | UNKNOWN / MULTI-PHASE | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/ELECTROLYTE_TEMPLATE_UI_REFINE_REPORT_2026-09-30.md` | `??` | Documentation - historical evidence | UNKNOWN / MULTI-PHASE | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/INSIGHTS_BEST_CONDITION_REACTION_TEMPLATES_REPORT_2026-09-30.md` | `??` | Documentation - historical evidence | UNKNOWN / MULTI-PHASE | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/INSIGHTS_CONTEXTUAL_OVERVIEW_REPORT_2026-09-30.md` | `??` | Documentation - historical evidence | UNKNOWN / MULTI-PHASE | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/INSIGHTS_CORE_DUAL_MODE_REPORT_2026-09-30.md` | `??` | Documentation - historical evidence | UNKNOWN / MULTI-PHASE | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/PHASE_7_FINAL_FINDING_MATRIX.md` | `??` | Documentation - current | UNKNOWN / MULTI-PHASE | 非运行时 | 候选/设计合同 | YES | 当前规格或8A候选合同 | KEEP |
| `docs/PHASE_7A_DATA_TRANSACTION_HARDENING_REPORT.md` | `??` | Documentation - historical evidence | Phase 7A (named file) | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/PHASE_7B_SCIENTIFIC_SEMANTICS_CALIBRATION_REPORT.md` | `??` | Documentation - historical evidence | Phase 7B (named file) | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/PHASE_7C_RESTORE_PERSISTENCE_RELIABILITY_REPORT.md` | `??` | Documentation - historical evidence | Phase 7C (named file) | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/PHASE_7D_ANDROID_IME_BOTTOM_NAV_REPORT.md` | `??` | Documentation - historical evidence | Phase 7D (named file) | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/PHASE_7D_ANDROID_INTERACTION_RELIABILITY_REPORT.md` | `??` | Documentation - historical evidence | Phase 7D (named file) | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/PHASE_7D_REAL_DEVICE_ACCEPTANCE_CHECKLIST.md` | `??` | Documentation - historical evidence | Phase 7D (named file) | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/PHASE_7E_PRODUCT_INFORMATION_ARCHITECTURE_REPORT.md` | `??` | Documentation - historical evidence | Phase 7E (named file) | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/PHASE_7E_UI_CONSISTENCY_REFINEMENT_REPORT.md` | `??` | Documentation - historical evidence | Phase 7E (named file) | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/PHASE_7F_APK_AUDIT.md` | `??` | Documentation - historical evidence | Phase 7F (named file) | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/PHASE_7F_DEBUG_BUILD_MANIFEST.json` | `??` | Documentation - historical evidence | Phase 7F (named file) | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/PHASE_7F_DEPENDENCY_CLASSIFICATION.md` | `??` | Documentation - historical evidence | Phase 7F (named file) | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/PHASE_7F_DEPENDENCY_RELEASE_GOVERNANCE_REPORT.md` | `??` | Documentation - historical evidence | Phase 7F (named file) | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/PHASE_7G_CONSUMER_INVENTORY.md` | `??` | Documentation - historical evidence | Phase 7G (named file) | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/PHASE_7G_LOW_RISK_CLEANUP_REPORT.md` | `??` | Documentation - historical evidence | Phase 7G (named file) | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/PHASE_7G_PERFORMANCE_BASELINE.md` | `??` | Documentation - historical evidence | Phase 7G (named file) | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/PHASE_7H_FINAL_AUDIT_CLOSEOUT.md` | `??` | Documentation - historical evidence | Phase 7H (named file) | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/PHASE_7I_PERFORMANCE_DIAGNOSTIC_REPORT.md` | `??` | Documentation - historical evidence | Phase 7I (named file) | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/PHASE_7I_PERFORMANCE_VALIDATION_REPORT.md` | `??` | Documentation - historical evidence | Phase 7I (named file) | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/PHASE_7J_OPTIMIZATION_EVIDENCE.md` | `??` | Documentation - historical evidence | Phase 7J (named file) | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/PHASE_7J_TARGETED_PERFORMANCE_REMEDIATION_REPORT.md` | `??` | Documentation - historical evidence | Phase 7J (named file) | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/PHASE_8A_BASELINE_EXCLUDE_LIST.md` | `??` | Documentation - current | Phase 8A | 非运行时 | 候选/设计合同 | YES | 当前规格或8A候选合同 | KEEP |
| `docs/PHASE_8A_BASELINE_INCLUDE_LIST.md` | `??` | Documentation - current | Phase 8A | 非运行时 | 候选/设计合同 | YES | 当前规格或8A候选合同 | KEEP |
| `docs/PHASE_8A_COMMIT_PLAN.md` | `??` | Documentation - current | Phase 8A | 非运行时 | 候选/设计合同 | YES | 当前规格或8A候选合同 | KEEP |
| `docs/PHASE_8A_STABLE_SOURCE_BASELINE_REPORT.md` | `??` | Documentation - historical evidence | Phase 8A | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/PHASE_8A_WORKTREE_INVENTORY.md` | `??` | Documentation - current | Phase 8A | 非运行时 | 候选/设计合同 | YES | 当前规格或8A候选合同 | KEEP |
| `docs/RELEASE_GOVERNANCE.md` | `??` | Documentation - current | UNKNOWN / MULTI-PHASE | 非运行时 | 候选/设计合同 | YES | 当前规格或8A候选合同 | KEEP |
| `docs/releases/1.0.56-vc57-2026-09-30-BUILD_REPORT.md` | `??` | Documentation - historical evidence | UNKNOWN / MULTI-PHASE | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/releases/1.0.56-vc57-2026-09-30-MANIFEST.md` | `??` | Documentation - historical evidence | UNKNOWN / MULTI-PHASE | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/releases/1.0.57-vc58-2026-09-30-BUILD_REPORT.md` | `??` | Documentation - historical evidence | UNKNOWN / MULTI-PHASE | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/releases/1.0.58-vc59-2026-09-30-BUILD_REPORT.md` | `??` | Documentation - historical evidence | UNKNOWN / MULTI-PHASE | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/releases/SHA256SUMS-1.0.56-vc57-2026-09-30.txt` | `??` | Documentation - historical evidence | UNKNOWN / MULTI-PHASE | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/REPOSITORY_REFACTOR_REPORT.md` | `??` | Documentation - historical evidence | UNKNOWN / MULTI-PHASE | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/SETTINGS_APPINFO_FAB_REFACTOR_REPORT_2026-09-30.md` | `??` | Documentation - historical evidence | UNKNOWN / MULTI-PHASE | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/SETTINGS_PAGE_ARCHITECTURE.md` | `??` | Documentation - current | UNKNOWN / MULTI-PHASE | 非运行时 | 候选/设计合同 | YES | 当前规格或8A候选合同 | KEEP |
| `docs/SETTINGS_PAGE_REFACTOR_REPORT.md` | `??` | Documentation - historical evidence | UNKNOWN / MULTI-PHASE | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/SINGLE_MATERIAL_TEMPLATE_EDITOR_CLEANUP_REPORT_2026-09-30.md` | `??` | Documentation - historical evidence | UNKNOWN / MULTI-PHASE | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/STABLE_PREPARATION_CHECKLIST.md` | `??` | Documentation - current | UNKNOWN / MULTI-PHASE | 非运行时 | 候选/设计合同 | YES | 当前规格或8A候选合同 | KEEP |
| `docs/STATISTICS_ARCHITECTURE.md` | `??` | Documentation - current | UNKNOWN / MULTI-PHASE | 非运行时 | 候选/设计合同 | YES | 当前规格或8A候选合同 | KEEP |
| `docs/STATISTICS_REFACTOR_REPORT.md` | `??` | Documentation - historical evidence | UNKNOWN / MULTI-PHASE | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/TOP_SPACING_MATERIAL_RANKING_UI_REPORT_2026-09-30.md` | `??` | Documentation - historical evidence | UNKNOWN / MULTI-PHASE | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/UI_CONSISTENCY_OPTIMIZATION_REPORT_2026-09-30.md` | `??` | Documentation - historical evidence | UNKNOWN / MULTI-PHASE | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/ui/CALCULATE_PAGE_SPEC.md` | ` M` | Documentation - current | UNKNOWN / MULTI-PHASE | 非运行时 | 候选/设计合同 | YES | 当前规格或8A候选合同 | KEEP |
| `docs/ui/GLOBAL_UI_SPEC.md` | ` M` | Documentation - current | UNKNOWN / MULTI-PHASE | 非运行时 | 候选/设计合同 | YES | 当前规格或8A候选合同 | KEEP |
| `docs/ui/INSIGHTS_PAGE_SPEC.md` | ` M` | Documentation - current | UNKNOWN / MULTI-PHASE | 非运行时 | 候选/设计合同 | YES | 当前规格或8A候选合同 | KEEP |
| `docs/ui/RECORD_DETAIL_SPEC.md` | ` M` | Documentation - current | UNKNOWN / MULTI-PHASE | 非运行时 | 候选/设计合同 | YES | 当前规格或8A候选合同 | KEEP |
| `docs/ui/RECORDS_PAGE_SPEC.md` | ` M` | Documentation - current | UNKNOWN / MULTI-PHASE | 非运行时 | 候选/设计合同 | YES | 当前规格或8A候选合同 | KEEP |
| `docs/ui/REGRESSION_CHECKLIST.md` | ` M` | Documentation - current | UNKNOWN / MULTI-PHASE | 非运行时 | 候选/设计合同 | YES | 当前规格或8A候选合同 | KEEP |
| `docs/ui/SETTINGS_PAGE_SPEC.md` | ` M` | Documentation - current | UNKNOWN / MULTI-PHASE | 非运行时 | 候选/设计合同 | YES | 当前规格或8A候选合同 | KEEP |
| `docs/ui/UI_SPEC_AUDIT.md` | ` M` | Documentation - historical evidence | UNKNOWN / MULTI-PHASE | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/VERSIONING_REFACTOR_REPORT.md` | `??` | Documentation - historical evidence | UNKNOWN / MULTI-PHASE | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `docs/WHOLE_APP_AUDIT_2026-09-30.md` | `??` | Documentation - historical evidence | UNKNOWN / MULTI-PHASE | 非运行时 | 历史追溯 | YES | 阶段/构建历史，保留原始事实 | KEEP AS HISTORY |
| `package-lock.json` | ` M` | Build / tooling | UNKNOWN / MULTI-PHASE | 构建/手动工具 | 源码/构建可恢复性 | YES | 产品/构建输入，保持现有约定 | KEEP |
| `package.json` | ` M` | Build / tooling | UNKNOWN / MULTI-PHASE | 构建/手动工具 | 源码/构建可恢复性 | YES | 产品/构建输入，保持现有约定 | KEEP |
| `scripts/analyze_steps.mjs` | `??` | Local-only scratch | UNKNOWN / MULTI-PHASE | 无生产入口 | EXCLUDE | NO | 本机科研阶跃分析，无生产/package入口 | KEEP UNTRACKED UNTIL REVIEW |
| `scripts/analyze-performance-validation.mjs` | `??` | Build / tooling | 7G / 7I / 7J (reports) | 构建/手动工具 | 源码/构建可恢复性 | YES | 可复现维护/性能工具 | KEEP |
| `scripts/apk-audit.mjs` | `??` | Build / tooling | 7F / 7G (reports) | 构建/手动工具 | 源码/构建可恢复性 | YES | 可复现维护/性能工具 | KEEP |
| `scripts/benchmark-profile-plugin.mjs` | `??` | Build / tooling | 7G / 7I / 7J (reports) | T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `scripts/bundle-inventory.mjs` | `??` | Build / tooling | UNKNOWN / MULTI-PHASE | 构建/手动工具 | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `scripts/check-local-images.mjs` | `??` | Build / tooling | 7F / 7G (reports) | 构建/手动工具 | 源码/构建可恢复性 | YES | 可复现维护/性能工具 | KEEP |
| `scripts/check-performance-budget.mjs` | `??` | Build / tooling | 7G / 7I / 7J (reports) | 构建/手动工具 | 源码/构建可恢复性 | YES | 可复现维护/性能工具 | KEEP |
| `scripts/performance-budget.mjs` | `??` | Build / tooling | 7G / 7I / 7J (reports) | T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `scripts/prepare-mobile-build.mjs` | ` M` | Build / tooling | UNKNOWN / MULTI-PHASE | 构建/手动工具 | 源码/构建可恢复性 | YES | 可复现维护/性能工具 | KEEP |
| `scripts/release-manifest.mjs` | `??` | Release governance | 7F / 7G (reports) | 构建/手动工具 | 源码/构建可恢复性 | YES | 发布/CI门禁，非发布操作 | KEEP |
| `scripts/release-metadata.mjs` | `??` | Release governance | 7F / 7G (reports) | T | 源码/构建可恢复性 | YES | 发布/CI门禁，非发布操作 | KEEP |
| `scripts/release-preflight.mjs` | `??` | Release governance | 7F / 7G (reports) | T | 源码/构建可恢复性 | YES | 发布/CI门禁，非发布操作 | KEEP |
| `scripts/run-performance-validation.mjs` | `??` | Build / tooling | 7G / 7I / 7J (reports) | 构建/手动工具 | 源码/构建可恢复性 | YES | 可复现维护/性能工具 | KEEP |
| `src/app/ElectroCatalysisApp.tsx` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/application/draftInput.ts` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/application/draftPersistence.ts` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/application/electrolyteTemplates/electrolyteTemplateCommands.ts` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/application/experiments/experimentCommands.ts` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/application/standardCurves/standardCurveCommands.ts` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/benchmarks/capacity.benchmark.ts` | `??` | Build / tooling | 7G / 7I / 7J (reports) | 构建/手动工具 | 源码/构建可恢复性 | YES | 受控容量harness | KEEP |
| `src/benchmarks/capacityMeasurements.ts` | `??` | Build / tooling | 7G / 7I / 7J (reports) | T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/benchmarks/capacityProfile.ts` | `??` | Build / tooling | 7G / 7I / 7J (reports) | 构建/手动工具 | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/calculations/anomalies.ts` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/calculations/nitriteByproduct.ts` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/calculations/replicates.ts` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/calculations/standardCurve.ts` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/compatibility/experimentRecord.ts` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/components/filters/MaterialFilter.tsx` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/components/shared/BottomSheet.tsx` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/components/shared/modalFocus.ts` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/config/appMeta.ts` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/database/db.ts` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/database/experimentRecords.ts` | ` M` | Production source | UNKNOWN / MULTI-PHASE | T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/database/repositories/experimentRepository.ts` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/database/repositories/reactionTemplateRepository.ts` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/database/repositories/standardCurveRepository.ts` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/features/backup/backup.ts` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/features/backup/databaseSnapshot.ts` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/features/backup/nestedValidation.ts` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/features/backup/orchestration.ts` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/features/backup/restore.ts` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/features/backup/settingsRestore.ts` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/features/experiments/electrolytes.ts` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/features/experiments/filters.ts` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/features/experiments/records.ts` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/features/experiments/reliability.ts` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/features/export/recordsExport.ts` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/features/insights/bestCondition.ts` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/features/insights/electrolyteComparison.ts` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/features/insights/electrolyteFilter.ts` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/features/insights/material.ts` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/features/insights/parallel.ts` | ` M` | Production source | UNKNOWN / MULTI-PHASE | T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/features/standardCurves/curves.ts` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/hooks/useCalculatePageState.ts` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/hooks/useElectroLab.ts` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/hooks/useRecordsPageState.ts` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/hooks/useSettingsPageState.ts` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/mobile/main.tsx` | ` M` | Production source | UNKNOWN / MULTI-PHASE | M | 源码/构建可恢复性 | YES | 产品/构建输入，保持现有约定 | KEEP |
| `src/mobile/nativeCacheMigration.ts` | ` M` | Production source | UNKNOWN / MULTI-PHASE | M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/navigation/backController.ts` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/navigation/useBackLayer.ts` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/platform/androidBack.ts` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/platform/androidKeyboard.ts` | `??` | Production source | UNKNOWN / MULTI-PHASE | M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/platform/fileExport.ts` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/platform/preferences.ts` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/platform/runtime.ts` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/statistics/descriptive.ts` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/statistics/index.ts` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/statistics/regression.ts` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/statistics/validation.ts` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/tests/additionalAnalytes.test.ts` | ` M` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/androidBack.test.ts` | `??` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/androidIme.test.ts` | `??` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/androidSafeArea.test.ts` | `??` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/applicationCommands.test.ts` | `??` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/appStartup.test.tsx` | ` M` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/backup.test.ts` | ` M` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/calculateViewModel.test.ts` | ` M` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/dataTraceability.test.ts` | ` M` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/electrolytes.test.ts` | ` M` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/electrolyteTemplateEditor.test.tsx` | `??` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/experimentCompatibility.test.ts` | `??` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/fixtures/AndroidImeProbe.java` | `??` | Test | UNKNOWN / MULTI-PHASE | 测试fixture/runner | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/fixtures/frozenRecordCard.css` | `??` | Test | UNKNOWN / MULTI-PHASE | 测试fixture/runner | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/fixtures/interaction.html` | `??` | Test | UNKNOWN / MULTI-PHASE | 测试fixture/runner | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/fixtures/interaction.tsx` | `??` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/fixtures/phase7eData.ts` | `??` | Test | Phase 7E (named file) | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/fixtures/product.html` | `??` | Test | UNKNOWN / MULTI-PHASE | 测试fixture/runner | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/fixtures/product.tsx` | `??` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/indexeddb-revisions.test.ts` | ` M` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/insightCoreSummary.test.tsx` | `??` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/insights.test.ts` | ` M` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/insightsBestCondition.test.ts` | `??` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/insightsTraceability.test.ts` | ` M` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/insightsViewModel.test.ts` | ` M` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/nativeCacheMigration.test.ts` | ` M` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/performanceHarness.test.ts` | `??` | Test | 7G / 7I / 7J (reports) | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/phase7aHardening.test.ts` | `??` | Test | Phase 7A (named file) | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/phase7bSemantics.test.tsx` | `??` | Test | Phase 7B (named file) | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/phase7cPersistence.test.ts` | `??` | Test | Phase 7C (named file) | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/phase7dInteraction.test.ts` | `??` | Test | Phase 7D (named file) | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/phase7dNative.test.ts` | `??` | Test | Phase 7D (named file) | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/phase7eConsistency.test.tsx` | `??` | Test | Phase 7E (named file) | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/phase7eProduct.test.tsx` | `??` | Test | Phase 7E (named file) | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/phase7eWorkflow.test.ts` | `??` | Test | Phase 7E (named file) | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/phase7gFormatting.test.ts` | `??` | Test | Phase 7G (named file) | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/phase7jPerformance.test.ts` | `??` | Test | Phase 7J (named file) | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/provenance.test.ts` | `??` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/provenanceLifecycle.test.ts` | `??` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/reactionElectrolyteTemplates.test.ts` | `??` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/records.test.ts` | ` M` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/recordsExport.test.ts` | ` M` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/recordsViewModel.test.ts` | ` M` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/releaseGovernance.test.ts` | `??` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/replicates.test.ts` | ` M` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/runtime.test.ts` | `??` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/settingsInformationUi.test.tsx` | `??` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/settingsPageState.test.ts` | ` M` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/standardCurveCommands.test.ts` | `??` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/statistics.test.ts` | `??` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/templatePointerSort.test.ts` | `??` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/uiConsistency.test.tsx` | `??` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/tests/uiContracts.test.ts` | ` M` | Test | UNKNOWN / MULTI-PHASE | T | 验收门 | YES | 回归测试/fixture，不做删重 | KEEP |
| `src/types/domain.ts` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/ui/pages/CalculatePage.tsx` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/ui/pages/InsightsPage.tsx` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/ui/pages/RecordDetailPage.tsx` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/ui/pages/RecordsPage.tsx` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/ui/pages/SettingsPage.tsx` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/ui/settings/ElectrolyteTemplateEditor.tsx` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/ui/settings/ElectrolyteTemplatesPage.tsx` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/ui/settings/SettingsPageContent.tsx` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/ui/settings/shared/SettingsPrimitives.tsx` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/ui/settings/useTemplatePointerSort.ts` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/ui/shared/CurveSummary.tsx` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/ui/shared/ExpandableListRow.tsx` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/ui/shared/FilterChip.tsx` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/ui/shared/InsightCoreSummary.tsx` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/ui/shared/InteractionPrimitives.tsx` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/utils/export.ts` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/utils/fileDelivery.ts` | ` D` | Production source | UNKNOWN / MULTI-PHASE | 无生产入口 | 源码/构建可恢复性 | YES | 平台替代已确认；纳入删除差异 | KEEP |
| `src/utils/format.ts` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/utils/localDate.ts` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/utils/recordDerivation.ts` | `??` | Production source | Phase 7J | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/versioning/provenance.ts` | `??` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/viewmodels/calculateViewModel.ts` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/viewmodels/insightsViewModel.ts` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/viewmodels/recordDetailViewModel.ts` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `src/viewmodels/recordsViewModel.ts` | ` M` | Production source | UNKNOWN / MULTI-PHASE | W/M/T | 源码/构建可恢复性 | YES | 被源码静态引用 | KEEP |
| `vite.config.ts` | ` M` | Build / tooling | UNKNOWN / MULTI-PHASE | 构建/手动工具 | 源码/构建可恢复性 | YES | 产品/构建输入，保持现有约定 | KEEP |
| `vite.mobile.config.ts` | ` M` | Build / tooling | UNKNOWN / MULTI-PHASE | 构建/手动工具 | 源码/构建可恢复性 | YES | 产品/构建输入，保持现有约定 | KEEP |
| `vitest.benchmark.config.ts` | `??` | Build / tooling | UNKNOWN / MULTI-PHASE | 构建/手动工具 | 源码/构建可恢复性 | YES | 产品/构建输入，保持现有约定 | KEEP |
| `worker/cloudflare-env.d.ts` | `??` | Worker / Web | UNKNOWN / MULTI-PHASE | tsconfig **/*.ts global declarations; Worker D1 optional binding | 源码/构建可恢复性 | YES | 明确native/类型消费者 | KEEP |
| `worker/index.ts` | ` M` | Worker / Web | UNKNOWN / MULTI-PHASE | W | 源码/构建可恢复性 | YES | 产品/构建输入，保持现有约定 | KEEP |

## Tracked deletion — individually confirmed

仅 `src/utils/fileDelivery.ts`。替代 `src/platform/fileExport.ts::saveOrShareFile` 存在：Web下载/原生Filesystem+Share；RecordsPage和SettingsPageContent已import新路径。搜索旧路径只有历史报告及`uiContracts`的不存在断言，无活动import。
测试名称：`uses shared Settings primitives and routes platform work through one runtime entry`；验证两页新入口及旧文件不存在。7C测试覆盖交付失败反馈/恢复协调，但**不是fileExport原生I/O分支直接测试**。没有发现直接mock saveOrShareFile/真实手机Share验收；保持既有7G“static contract only”边界。删除意图已确认，不自动恢复，纳入Commit1删除差异。

## Untracked production ownership

所有未跟踪JS/TS生产模块都有静态消费者；`src/platform/androidKeyboard.ts`仅mobile入口可达，是合法平台模块。
四项native/source asset所有者：MainActivity→AndroidImeViewport→AndroidImeInsets，MainActivity→NativeCacheMigrationResult；MainActivity读取native-cache-cleanup.js。Java probe、IME测试及assembleDebug验证；不能误把native-cache-cleanup.js和assets/public bundle一起排除。
`worker/cloudflare-env.d.ts`是手写Cloudflare namespace/type引用，tsconfig全局纳入，无mobile runtime字节要求。
application、compatibility、repositories、navigation、platform、statistics、ui/shared、ui/settings及recordDerivation须纳入；少纳入任一个已引用模块都可能使新checkout不完整。

## Reproducible tracked exceptions

`android/app/capacitor.build.gradle` 与 `android/capacitor.settings.gradle`在HEAD已经tracked。差异仅新增capacitor-app插件依赖/include，可由cap sync重建，属于有意版本化的Gradle接线，不是accidental tracked bundle。
KEEP；不修改忽略规则，不移除这两个文件。实际node_modules/dist/dist-mobile/android build/.release-work/.wrangler/签名私钥/APK无tracked条目。

## Ignored / generated / artifact snapshot

非忽略清单与忽略区分开统计：扫描时64816 ignored files（大量SDK/vendor/cache，非dirty源码项）。本轮另新增ignored审计/终检JSON，构建计数是时间点快照，不作永久保证。

| Area | Ignored file count at scan | Category / action |
| --- | ---: | --- |
| `.android-sdk/` | 11793 | Generated/local — GENERATED — DO NOT COMMIT |
| `.jdk/` | 980 | Generated/local — GENERATED — DO NOT COMMIT |
| `.npm-cache/` | 3463 | Generated/local — GENERATED — DO NOT COMMIT |
| `.reasonix/` | 4 | Generated/local — GENERATED — DO NOT COMMIT |
| `.release-work/` | 85 | Generated/local — GENERATED — DO NOT COMMIT |
| `.wrangler/` | 8 | Generated/local — GENERATED — DO NOT COMMIT |
| `android generated/local` | 53 | Generated/local — GENERATED — DO NOT COMMIT |
| `android/app/build/` | 603 | Generated/local — GENERATED — DO NOT COMMIT |
| `android/assets/public/` | 17 | Generated/local — GENERATED — DO NOT COMMIT |
| `dist-mobile/` | 15 | Generated/local — GENERATED — DO NOT COMMIT |
| `dist/` | 54 | Generated/local — GENERATED — DO NOT COMMIT |
| `node_modules/` | 47512 | Generated/local — GENERATED — DO NOT COMMIT |
| `outputs/` | 83 | Artifact/history/local — KEEP AS HISTORY |
| `reasonix.toml/` | 1 | Generated/local — GENERATED — DO NOT COMMIT |
| `tsconfig.tsbuildinfo/` | 1 | Generated/local — GENERATED — DO NOT COMMIT |
| `work/` | 144 | Artifact/history/local — KEEP AS HISTORY |

发现58个项目内APK，全部ignored/untracked于index：1个mutable构建输出、57个outputs历史包/副本。全部原地保留，不以重复或版本号冲突删除；旧manifest/SHA不验证新mutable Debug。详见exclude清单。

## Security / accidental-file review

轻量扫全部354个非忽略现存文件；凭据文件名扫描还覆盖ignored区（vendor/npm-cache不读credential内容）。未发现项目内.env/jks/keystore/key/pem/p12/release signing文件；标准Debug keystore在项目外，已存在，只确认存在和用途，未读私密内容；不可能作为本仓库绝对路径stage。
凭据前缀/私钥header/可疑长literal赋值命中0；未把运行时迁移token、环境变量引用或Debug默认签名配置当泄漏。没有把任何凭据原文写入报告。
merge line-start marker命中0；tmp/bak/old/orig/rej/~、DS_Store/Thumbs.db候选0（排除vendor/npm-cache内部物）。无意外源码删除/未知生产模块。
这是启发式轻量扫描，不等价于专业secret scanner或对外部机器所有凭据的证明。无新产品问题自动修复。

## Scripts decision

12个正式脚本KEEP：prepare-mobile-build、release-preflight/manifest/metadata、apk-audit、bundle-inventory、check-local-images、run-performance-validation、check-performance-budget、performance-budget、analyze-performance-validation、benchmark-profile-plugin。
profile plugin/capacityProfile/capacityMeasurements有明确harness、performanceHarness测试与7I/J报告引用，复现价值明确，不视为一次性垃圾。
唯一local-only：`scripts/analyze_steps.mjs`，包含本机科研绝对路径、独立阶段电流统计，不是App/容量harness入口。Action KEEP UNTRACKED UNTIL REVIEW，不移动/忽略/删除。

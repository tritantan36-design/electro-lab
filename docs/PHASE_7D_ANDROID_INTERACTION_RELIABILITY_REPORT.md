# Phase 7D Android / 交互可靠性报告

日期：2026-10-01。项目：D:\GPT\projects\electrocatalysis-lab。

## 1. Scope

本轮执行 A08、A12、A14、A19。先完成修改前审计和质量门，再修改源码并运行完整回归。保留进入本轮前的未提交修改；下方 Git 状态包含历次任务，不应全部归因于 7D。

本轮源代码范围：MainActivity.java、NativeCacheMigrationResult.java、native-cache-cleanup.js、app/globals.css、BottomSheet.tsx、modalFocus.ts、FilterChip.tsx、InteractionPrimitives.tsx。测试范围：新增 phase7dInteraction、phase7dNative 及交互 fixture；补 androidBack 测试；更新两处旧安全区样式契约。同步 DESIGN.md 和 GLOBAL_UI_SPEC.md 的安全区、焦点及筛选清除规则。

## 2. A08 — Bottom Safe Area

旧链路：MainActivity 将 WindowInsets 原始物理 px 写入自定义 CSS 变量；CSS 又与 env() 取 max，形成单位不一致及双 provider 风险。

最终唯一原生 provider 是当前已安装 Capacitor SystemBars，沿用现有 insetsHandling: css 配置，不升级依赖。删除 MainActivity 自定义 inset 监听与注入。SystemBars 按剩余 systemBars/displayCutout 计算 inset，经 physicalPx / density 转 CSS px；当前上游实现再转整数，采用截断而非四舍五入。父容器已吸收时注入 0，不重复补偿。其 page commit / DOM ready 路径会重新申请 inset。

统一消费 token 为 --app-bottom-safe-space：Android 优先 --safe-area-inset-bottom（含显式 0），没有该变量才回退 env；Web 使用 env。BottomSheet、FAB、bottom-nav、主页面与设置深层页面均消费此 token，不再消费旧 raw native token，也不把两者相加或取 max。

SystemBars 在 IME 可见时将普通 bottom safe area 设为 0；普通安全区不包含键盘高度。自动化编译执行当前安装 Java 的计算代码，覆盖 density 1/2/3、0、非零、2.5 fractional density 和整数截断；使用最小类型适配器执行 IME 分支。这不是 Android 系统 WindowInsets 真机测试。

Android bottom Safe Area real-device verification: NOT VERIFIED

## 3. A12 — Modal / Filter 交互

共享 BottomSheet 增加 initialFocusRef。打开时依次选择有效显式焦点、内容区交互控件、关闭按钮、可聚焦容器。Tab / Shift+Tab 在最上层内循环，focusin 防止焦点进入背景。

关闭时恢复到仍存在的 trigger；不存在或不可聚焦时进入父 Sheet 或安全主内容 fallback。Escape 只调用最上层 close action；嵌套排序复用现有 resolveBackAction 的 DOM 顺序规则，不重写 Android Back Controller。Android Back 继续原 useBackLayer 注册，同一关闭回调。

ConfirmSheet busy 时关闭回调保留不可中断语义，关闭和 scrim 按钮禁用；Escape / Back 不绕过保护。FilterChip 将打开和清除拆为同一胶囊内的两个同级 button，清除有 aria-label、Enter / Space 行为且不触发打开。清除与关闭 hit target 为至少 44 CSS px；拖动手柄通过伪元素扩展到 44 CSS px，FAB 为 54 CSS px。这些是 DOM 尺寸证据，不等同于所有设备物理触控验收。

## 4. A14 — Runtime 证据与边界

先检查项目没有 jsdom / happy-dom 等 DOM mount 能力；复用本机已提供的 Playwright 和 Chromium，配合现有 Vite / React / Vitest，运行隔离的 headless Chromium fixture。没有新增或升级 npm 依赖，没有引入新 E2E 框架配置；测试服务器和浏览器在结束时关闭，不操作用户浏览器。

真实 DOM 测试实际挂载共享组件与现有 hook，而非 SSR 文本匹配，覆盖焦点、键盘、清除、busy、pointer capture/cancel、StrictMode overlay cleanup、CSS computed values。Android 平台 listener 生命周期另外用平台 mock 覆盖迟到注册结果与 remount 清理。

仍保留源码契约测试以证明 wiring / 禁止路径；Java 协议解析和脚本异步执行不等同于实际 Activity / WebView 端到端。手势 Back、OEM、不同 density 的视觉结果、IME、真实覆盖升级、长列表触控仍由用户真机验收。没有声称所有 UI 被自动化证明。

## 5. A19 — Native cache 成功握手

旧逻辑依赖 JS 注入后固定延时写 last_cleared_version_code，未等待真实异步完成。

新逻辑从 APK 独立 assets/native-cache-cleanup.js 注入带 UUID token 的异步脚本。SW unregister 和 CacheStorage delete 全部完成后，脚本提供明确 success；Java 通过 evaluateJavascript 轮询真实结果，由 NativeCacheMigrationResult 严格解析。注入 callback 本身不代表 Promise 完成。仅 SUCCESS 分支写 marker 并 reload。

失败、非法 payload、超时均不写 marker。原生有独立 5 秒 watchdog，超时失效 token、继续应用运行，下次启动仍可重试；迟到结果不能写本次成功标记，旧 token 不能覆盖新尝试。空 SW / 空 cache 幂等成功。document ready 检查也有有界重试。

仅清理 SW、CacheStorage 和 WebView 资源 cache；不清 IndexedDB / localStorage 业务数据，不删除实验、草稿、模板或标曲。

Java marker 是 SharedPreferences 中按 installed versionCode 记录的 last_cleared_version_code，负责原生 WebView 资源迁移。TS marker 是 nativeAssetCacheMigrationVersion 对应的 JS 迁移版本，负责原 TS 清理流程；src/mobile/nativeCacheMigration.ts 和 main.tsx 本轮未改，失败不写 marker / 再次启动重试的已有回归保持通过。二者不互相替代，也不由一方成功直接宣布另一方完成。原生 watchdog 不应被解释为给未修改的整个 TS bootstrap 新增了超时。

版本保持 1.0.58 / vc59。若此前 Java marker 已经是 59，同 versionCode 源码变化不会让该迁移自动重跑；这是 A07 发布治理限制，本轮未清 marker 或擅自升版。

## 6. 数据 / 科学边界

相对于本轮开始的文件内容：数据库 schema、backup schema、FE / yield / curve math、statistics、Insights grouping、backup validation semantics、restore orchestration 均未修改。版本号、versionCode、依赖及 Capacitor 配置均未改。通过本轮前后的源码哈希比较界定范围，而不是把全部 HEAD diff 当作本轮修改。

Phase 7A–7C 回归继续通过；A18 保持 ACCEPTED LIMITATION，没有重新触碰跨数据库 / 设置恢复事务。

## 7. Tests

本轮新增 33 项：16 项 Chromium 运行时、16 项原生单位/协议测试、1 项平台 Back 生命周期测试。总体从 47 文件 / 464 项增加到 49 文件 / 497 项。

| 文件 | 场景 | 证明范围 |
| --- | --- | --- |
| src/tests/phase7dInteraction.test.ts | 打开焦点、显式焦点、Tab / Shift+Tab、背景焦点限制、嵌套 Escape、X / confirm / cancel / Back 焦点恢复、trigger 移除 fallback | 真实 Chromium DOM 中共享 primitive 行为 |
| 同上 | busy 关闭保护、清除 Enter / Space 不打开选择器、close / clear / handle / FAB 尺寸 | DOM 可访问性与忙碌保护，不证明设备触控 |
| 同上 | handle-only pointer capture、pan-y、pointercancel、StrictMode overlay cleanup、inset 0/24/30 的 computed CSS、旧 raw token 不影响布局 | 真实浏览器 hook / CSS 行为 |
| src/tests/phase7dNative.test.ts | density 1/2/3、0、fractional density、整数截断；IME 分支 | 提取已安装 SystemBars Java 运算及方法体，javac 编译实际执行；非 Android WindowInsets 仪器测试 |
| 同上 | success / pending / malformed / timeout，包括 deadline 优先于迟到 success | 实际生产 Java parser 编译执行 |
| 同上 | SW 与 cache 都完成才 success、空缓存成功、各自 reject、不合法 payload、失败后成功重试、过期 token 隔离 | VM 执行实际打包 JS 资产，控制异步 Promise；非真机 WebView |
| 同上 | MainActivity success gate、deadline、无固定延时无条件 marker、无业务删除 | 静态 wiring / 禁止路径契约，不能作为实际 Android migration verified |
| src/tests/androidBack.test.ts | StrictMode-style listener remount、迟到注册清理、旧 callback 忽略、有效 callback 一次、dispose 清理 | 平台 adapter mock 生命周期；已有优先级与一次返回一层测试保留 |
| src/tests/uiConsistency.test.tsx、settingsInformationUi.test.tsx | 新统一安全区 token 契约 | 原源码契约相应更新，不替代运行时测试 |
| 已有 androidSafeArea、nativeCacheMigration、templatePointerSort 与 Phase 7A–7C 测试 | 原逻辑回归 | 全部纳入完整 npm test |

运行环境：现有 Vitest/Vite/React；Playwright 优先项目可用模块，支持 ELECTRO_LAB_PLAYWRIGHT_MODULE 指定路径，否则使用本机 bundled runtime；需其 Chromium 与 PATH 中 JDK javac/java。测试没有安装依赖，native 测试临时产物仅在校验后的专属 tmp 子目录清理。

## 8. Quality Gates

| 命令 | 修改前 | 修改后 |
| --- | --- | --- |
| npm test | PASS，47 文件 / 464 项 | PASS，49 文件 / 497 项 |
| npm run lint | PASS | PASS |
| npm run typecheck | PASS | PASS |
| npm run build | PASS | PASS |
| npm run build:mobile | PASS | PASS |
| npm run android:debug | 非本轮基线要求 | PASS，BUILD SUCCESSFUL，184 tasks |
| git diff --check | PASS | PASS |

现存非阻塞提示包括 bundle 大于 500 kB、vinext route 提示、Gradle flatDir / deprecation 和 Git LF/CRLF；没有以升级依赖处理它们。

Debug APK：android/app/build/outputs/apk/debug/app-debug.apk。
SHA256：EA1F3C967BD434D24934939A0B229F03B282C3D81803A9DF85BD6CC636CB607F。
已读取 APK ZIP 确认 assets/native-cache-cleanup.js 存在且与源码完全一致。仅构建 debug，不是 release，不是归档副本，没有 adb 安装。

## 9. Finding 状态

| Finding | 状态 |
| --- | --- |
| A08 | CODE CLOSED / REAL DEVICE PENDING |
| A12 | CLOSED（本轮共享 primitive 和自动化证据范围） |
| A14 | PARTIAL / USER REAL-DEVICE ACCEPTANCE PENDING |
| A19 | CODE CLOSED / UPGRADE DEVICE TEST PENDING |
| A18 | ACCEPTED LIMITATION |

## 10. Real-device Verification

Real-device acceptance: USER-OWNED / NOT VERIFIED BY CODEX

Android bottom Safe Area: NOT VERIFIED

Android bottom Safe Area real-device verification: NOT VERIFIED

Android real-device verification: NOT VERIFIED

Android system Back gesture: NOT VERIFIED in this phase

IME interaction: NOT VERIFIED

Native cache upgrade behavior: NOT VERIFIED on physical device

没有执行真机安装、多设备测试、手势/三键导航、刘海/挖孔测试。Android build ≠ 真机验证。

## 11. Checklist

参见 [PHASE_7D_REAL_DEVICE_ACCEPTANCE_CHECKLIST.md](PHASE_7D_REAL_DEVICE_ACCEPTANCE_CHECKLIST.md)。初始项目全部 NOT TESTED，由用户记录设备、系统、WebView、density、实际结果及证据。新 versionCode 覆盖升级需要后续明确授权的测试包，不因本轮同 vc59 debug 编译自动具备。

## 12. Git

未 commit；未 push；未 tag；未 release。下列完整 git status --short 包含之前阶段的未提交文件，不表示均由本轮修改。

```text
 M .gitignore
 M android/app/build.gradle
 M android/app/capacitor.build.gradle
 M android/app/src/main/java/cn/minc/electrocatalysislab/MainActivity.java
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
?? android/app/src/main/assets/
?? android/app/src/main/java/cn/minc/electrocatalysislab/NativeCacheMigrationResult.java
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
?? docs/PHASE_7D_REAL_DEVICE_ACCEPTANCE_CHECKLIST.md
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
?? src/components/shared/modalFocus.ts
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
?? src/tests/fixtures/
?? src/tests/insightCoreSummary.test.tsx
?? src/tests/insightsBestCondition.test.ts
?? src/tests/phase7aHardening.test.ts
?? src/tests/phase7bSemantics.test.tsx
?? src/tests/phase7cPersistence.test.ts
?? src/tests/phase7dInteraction.test.ts
?? src/tests/phase7dNative.test.ts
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
?? docs/PHASE_7D_ANDROID_INTERACTION_RELIABILITY_REPORT.md
```

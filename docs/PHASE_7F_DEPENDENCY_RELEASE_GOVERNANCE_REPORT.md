# Phase 7F — Dependency & Release Governance

日期：2026-10-01。执行输入：用户指定 Phase 7F 文档。本轮没有改应用版号（1.0.58 / vc59），没有 commit/push/tag/release。

## 1. Executive Summary / Finding Status

- **A06 PARTIAL**：生产依赖当前 audit 为0；Critical 从1降到0，High 从3降到0。全量工具链审计仍有4个 High（sharp → miniflare → wrangler / @cloudflare/vite-plugin），没有伪称全部消除，也未擅自作为正式 accepted risk 放行 Stable。
- **A07 governance CLOSED**：canonical version、单调版号、含源码指纹的 Build ID、dirty/unknown 标记、Stable clean 检查、APK/SHA/embedded manifest 校验、冲突识别与文档均落实。这不是新 Stable 已发布；当前 dirty Debug 不具备 Stable 条件。
- 科学计算、数据库/backup schema、Insights/Record 业务与 UI 源码未修改。此前工作区改动全部保留。
- 本轮输入文档声明 Phase 7D real-device acceptance: USER VERIFIED / PASS。这是用户所供文档状态引用，不是 Codex 真机测得；没有反向改写旧7D报告历史。7F依赖变更后的包仍需用户验证，不能自动继承旧包真机结论。

## 2. Dependency Baseline

| 命令 | Before退出码 | Before low/moderate/high/critical | After退出码 | After low/moderate/high/critical |
|---|---:|---|---:|---|
| npm audit | 1 | 68 / 19 / 53 / 1（141 entries） | 1 | 84 / 11 / 4 / 0（99 entries） |
| npm audit --omit=dev | 1 | 0 / 1 / 3 / 1（5 entries） | 0 | 0 / 0 / 0 / 0 |

entry数量包含风险向上游传播，不等于独立漏洞/CVE数量。npm install 的短摘要与单独 npm audit 的传播后完整图计数不同；本报告以独立命令结果为准。audit退出1如实保留，不能因为 tests/build PASS 改称审计PASS。

修改前执行 npm ls --depth=0（退出0）与 npm outdated。outdated首次默认缓存写入受限返回EPERM；改用项目内 .npm-cache 后查询成功，退出1表示存在outdated包。仅查询，不按latest批量升级。Dexie/Recharts/Vitest等原先在允许范围内已解析至更新版的包不是本轮主动升级。当前 @cloudflare/workers-types=4.20260702.1，direct devDependency；worker/db以reference types使用，仅声明，不进入JS chunk，当前audit没有该包的漏洞entry，因此不按旧High叙述升级它。

逐项before/after分类、direct/transitive、fixAvailable、节点及advisory链接见 [依赖分类与lock节点清单](PHASE_7F_DEPENDENCY_CLASSIFICATION.md)。每个entry都已列出，而不是只列直接包。

## 3. Changed Packages / Why Compatible

| 包/范围 | 目标 | 理由 |
|---|---|---|
| next | 16.2.6 → 16.3.6 | 同major最小覆盖当前关键advisory的minor；修复其Next服务器漏洞和对应PostCSS/Sharp链 |
| eslint-config-next | 16.2.6 → 16.3.6 | 与Next系列同步配置，不升级ESLint major |
| react-server-dom-webpack | 19.2.6 → 19.2.8 | 修复当前RSC advisory；实际Web server/client模块图包含它，不能仅因devDependency忽略 |
| react / react-dom | 19.2.6 → 19.2.8 | 满足RSC的^19.2.8 peer，属于必要联动patch，不是顺手升级到19.3 |
| vite | 8.0.13 → 8.0.16 | 同系列patch处理其直接High；未升级Vite major |
| nanoid / postcss overrides | 3.3.18 / 8.5.23 | 修复负/零size及source-map读取advisory；复用现有major |
| image-size / browserslist | 2.0.3 / 4.28.7 | scoped治理实际Vinext图片parser和构建查询High；不整体升级Vinext |
| @xmldom/xmldom / fast-uri | 0.9.12 / 3.1.8 | XML/URI解析问题的同系列patch；仅transitive override |
| js-yaml / undici / ws | 4.3.2 / 7.29.1 / 8.21.0 | 当前advisory修复版，保持major；其中yaml/ws是兼容minor |
| brace-expansion @1 / @2 / @5 | 1.1.21 / 2.1.7 / 5.0.12 | 分major精确patch，避免把旧major调用者强制升级 |

没有 npm audit fix/force，也没有升级Capacitor、Dexie、TypeScript、Vitest、Wrangler、Vinext或其他无关major。依赖安装使用 --ignore-scripts，并保留项目内缓存。首轮npm清理旧已加载Rolldown DLL出现EPERM warning，但安装退出0、后续构建成功；没有终止用户浏览器/开发进程或强删DLL。

关键补丁依据：[Next 16.3.6 advisory](https://github.com/advisories/GHSA-vcvr-r3jv-pc5j)、[Next Windows服务器 advisory](https://github.com/advisories/GHSA-p293-qw3h-jr36)、[nanoid补丁 advisory](https://github.com/advisories/GHSA-2v37-7h3g-55p8)。实际版本与peer/engines也通过npm view核对。

lock本轮节点变动87：55变更、31新增、1移除。大量为Next SWC各平台、Next新sharp/libvips可选平台、Vite要求的Rolldown平台绑定；移除Next旧嵌套PostCSS，并保留Miniflare旧Sharp独立节点。不是全量依赖重解/major刷新；具体节点清单与入口前snapshot比较，不能把与HEAD之间以前已有的lock diff计成本轮。

## 4. Remaining Exposure / A06 Boundary

唯一剩余High叶节点是 node_modules/sharp@0.34.5（dev）。路径：@cloudflare/vite-plugin@1.37.1、wrangler@4.92.0 → miniflare@4.20260515.0 → sharp^0.34.5；4个High entry是同一叶风险向父节点传播。Next自己的嵌套sharp@0.35.5已修复。

当前生产omit-dev图不含旧Sharp；Android移动chunk没有Sharp、Miniflare、Wrangler、Cloudflare plugin或workers-types。Web server图含RSC/Vinext；当前chunk图没有旧Sharp。Worker当前图片处理走IMAGES binding，不据此声明所有未来Node/动态external场景都不可达。Miniflare本地图片仿真可接触图片输入，不能把dev标签直接当成安全证明。

最小Sharp补丁在0.35.x，超出父包^0.34.5（0.x minor可破坏兼容），需要专门验证Miniflare图片功能或联动Cloudflare插件/Wrangler版本；本轮没有强制override跨0.x minor来换取绿灯。条件：安排针对本地/Worker图片输入的兼容安全回归或由用户正式审核风险；之前不允许Stable。残留11 moderate/84 low包括Babel、Vitest mocker、esbuild、OG字体ZIP链等；开发服务器保持本地，不处理不可信仓库/图片输入，这只是临时降低暴露面，不是漏洞修复。

bundle-inventory.mjs记录真实output chunk module的包名，证据在ignored .release-work/mobile-1-inventory.json与web-1..5-inventory.json。模块图不证明动态external不存在。write-excel-file中的fflate0.8.3不是当前advisory的Satori旧fflate0.7.4，不能混同。

Worker无单独typecheck/build脚本：全局tsconfig包含worker/index.ts/db/types，npm run typecheck通过；npm run build编译Cloudflare配置的rsc/ssr。未部署Worker，也没有运行真Cloudflare账号环境测试。

## 5. Release Governance

[RELEASE_GOVERNANCE.md](RELEASE_GOVERNANCE.md)定义唯一版本源、版号/Build ID、dirty policy、签名与manifest、命名与档案、CI边界及清单。Android直接读appMeta；package.version0.1.0为private tooling并显式标识，不冒充app版本。

新Build ID包含Git SHA、dirty、完整源码摘要的短前缀和固定UTC时间。无法读Git时unknown-dirty；Stable fail-closed。当前dirty source digest可区分源码状态，但不能从旧commit恢复未提交代码，用户仍须review/commit；因此只作为Debug。

正式命名建议ElectrocatalysisLab-VERSION-vcCODE-release.apk，Debug反复同vc还应加Build ID。任何正式归档须带SHA256/JSON manifest/环境报告，不把mutable app-debug.apk当稳定档案。本轮没有新建正式版本发布目录或签名正式APK。

## 6. APK Audit

入口验证构建后的只读扫描58 APK；6组TRACEABILITY CONFLICT：1.0.10/vc11、1.0.17/vc18、1.0.25/vc26、1.0.46/vc47、1.0.47/vc48、1.0.58/vc59。1.0.58/vc59组4个不同哈希，源码精确映射UNKNOWN。详见 [所有APK路径/实际版本/大小/SHA](PHASE_7F_APK_AUDIT.md)。已列出一组2文件同SHA历史副本作为cleanup候选，不删除。

最终Debug：D:\GPT\projects\electrocatalysis-lab\android\app\build\outputs\apk\debug\app-debug.apk；4979427 bytes。

- Build ID：1.0.58-vc59-2a0916408c49-dirty-3a8ff4da9af39893-mobile-20261001091821420
- Git：2a0916408c491b61c56ae74da5985911d13274fb，dirty=true
- source SHA256：3a8ff4da9af398934a45b6d4b4f2695ffbab39ad3994d93b01b8c48a370d4421
- APK SHA256：c973105ec2250d44e63f0b769378e29fd153f4987e09aa3bdb4cd47951b30eff
- Build UTC：2026-10-01T09:18:21.420Z
- Manifest：database6、backup schema1/version1、record1；ammonia-v1 / oxime-v1 / electrocatalysis-core-v1。
- 构建环境：Windows / Node24.18.0 / npm11.16.0 / Temurin JDK21.0.12.1 / Gradle8.14.3；compileSdk36/targetSdk36/minSdk24。APK检查使用已安装含aapt的build-tools35.0.0（36.0.0目录未提供aapt），没有因此改Android SDK设置。

[Debug manifest证据](PHASE_7F_DEBUG_BUILD_MANIFEST.json)来自实际APK内嵌snapshot + aapt badging +实际字节哈希，不来自后来checkout。原始scratch manifest在.release-work/DEBUG_MANIFEST.json；再次生成必须新文件名，禁止覆盖。只是验证sidecar，未复制APK到正式release档案。

## 7. Release Preflight / Tests

scripts/release-preflight.mjs复用既有npm gate脚本，逐项记录exit，不串长&&隐藏中途结果。--full运行全量现有gate；便宜默认check不谎称全部测试已跑。--stable在dirty/unknown、版本不递增、缺manifest/previous/full时阻挡；验证manifest/embedded snapshot/APK字节与debuggable、签名和source一致，并对source drift闭环。

实测default full Debug mode退出0，同时明确audit退出1；artifact manifest check退出0；--stable预检退出1（预期阻挡dirty，不是失败后仍发布）。没有执行签名release、自动提交、推送、tag或上传。

新增releaseGovernance.test.ts共19测试：canonical/package/Android、clean/dirty/missingGit、不同source/time、schema/hash/manifest缺项、伪造ID、dirty release、same vc不重复Stable、版本/版号不匹配与真实preflight。真实Android编译/aapt再次确认读取canonical后的版号仍为1.0.58/59。

## 8. Quality Gates / Independent Exit Codes

| Gate | Before | After final |
|---|---|---|
| npm test | 0，53 files/567 tests | 0，54 files/586 tests |
| lint | 0 | 0 |
| typecheck | 0 | 0 |
| web build | 0 | 0 |
| mobile build | 0（android:debug子流程） | 0（独立gate及Android子流程） |
| android debug | 0 | 0 |
| diff-check | 0 | 0 |
| npm audit | 1（141 entries） | 1（99 entries，4 High/0 Critical） |
| npm audit --omit=dev | 1（5 entries） | 0（0漏洞） |
| release:check --full | 修改前无此命令 | 0，工程gate逐项0，audit例外独立记录 |
| release:check --manifest | 修改前无此命令 | 0 |
| release:check --stable | 修改前无此命令 | 1，预期策略阻挡 |

中途新增脚本类型推导对previous参数产生TS错误，已通过明确JSDoc修复后重跑最终gate，没有忽略typecheck。新增源码指纹检查要求测试期间不改源码；最后brace@5补丁完成后完整重新验证。bundle大小、vinext route classification、Gradle flatDir/deprecation提示不等于gate失败。首次及最终工程gate均通过，但安全审计明确不是全绿。

## 9. User Actions Required

- 决定Miniflare/Sharp兼容修复与风险审核；A06仍PARTIAL，不视为已批准accepted risk。
- Review工作区后明确授权提交；建议分组：数据一致性/科学语义、Android交互、产品UI、依赖治理、发布治理。建议本阶段commit message：chore: harden dependency and release provenance governance。这里只给建议，不执行git add。
- 若需Stable，另行授权1.0.59/vc60（推荐值未写入），完成干净commit、signed release、前序版号基线、质量/安全门及manifest，再授权archive/tag/push/release。
- 按APK清单人工决定cleanup；本轮不删除、不移动历史APK。
- 验证7F新Debug包，不把旧7D用户验收等同为新依赖包已验收。

## 10. Git / Scope

本轮改动：package.json/lock；Android Gradle读取版本；两个Vite config构建身份；prepare-mobile检查snapshot；新release-metadata、bundle-inventory、preflight、manifest、apk-audit脚本；releaseGovernance测试；CI mobile/metadata检查；.gitignore仅增加.release-work；本阶段docs。没有修改产品UI、schema、scientific/statistical/business源码。

进入时已有大量跨阶段M/??。以下Git输出是整个dirty工作区，不是本轮patch大小；diff --stat不含untracked内容，lock87节点与本轮进入snapshot对照。未reset/checkout/clean；未commit、未push、未tag、未release。

### git log -1 --oneline

```text
2a09164 feat: complete app refactor through phase 5h
```

### git status --short（报告生成前快照）

```text
 M .gitignore
 M android/app/build.gradle
 M android/app/capacitor.build.gradle
 M android/app/src/main/AndroidManifest.xml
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
 M scripts/prepare-mobile-build.mjs
 M src/app/ElectroCatalysisApp.tsx
 M src/calculations/anomalies.ts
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
 M src/tests/dataTraceability.test.ts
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
 M vite.config.ts
 M vite.mobile.config.ts
 M worker/index.ts
?? .github/
?? android/app/src/main/assets/
?? android/app/src/main/java/cn/minc/electrocatalysislab/AndroidImeInsets.java
?? android/app/src/main/java/cn/minc/electrocatalysislab/AndroidImeViewport.java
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
?? docs/PHASE_7D_ANDROID_IME_BOTTOM_NAV_REPORT.md
?? docs/PHASE_7D_ANDROID_INTERACTION_RELIABILITY_REPORT.md
?? docs/PHASE_7D_REAL_DEVICE_ACCEPTANCE_CHECKLIST.md
?? docs/PHASE_7E_PRODUCT_INFORMATION_ARCHITECTURE_REPORT.md
?? docs/PHASE_7E_UI_CONSISTENCY_REFINEMENT_REPORT.md
?? docs/PHASE_7F_APK_AUDIT.md
?? docs/PHASE_7F_DEPENDENCY_CLASSIFICATION.md
?? docs/RELEASE_GOVERNANCE.md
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
?? scripts/apk-audit.mjs
?? scripts/bundle-inventory.mjs
?? scripts/release-manifest.mjs
?? scripts/release-metadata.mjs
?? scripts/release-preflight.mjs
?? src/application/
?? src/compatibility/
?? src/components/shared/modalFocus.ts
?? src/database/repositories/
?? src/features/backup/databaseSnapshot.ts
?? src/features/backup/nestedValidation.ts
?? src/features/backup/orchestration.ts
?? src/features/backup/settingsRestore.ts
?? src/features/experiments/reliability.ts
?? src/features/insights/bestCondition.ts
?? src/navigation/
?? src/platform/
?? src/statistics/
?? src/tests/androidBack.test.ts
?? src/tests/androidIme.test.ts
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
?? src/tests/phase7eConsistency.test.tsx
?? src/tests/phase7eProduct.test.tsx
?? src/tests/phase7eWorkflow.test.ts
?? src/tests/provenance.test.ts
?? src/tests/provenanceLifecycle.test.ts
?? src/tests/reactionElectrolyteTemplates.test.ts
?? src/tests/releaseGovernance.test.ts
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

### git diff --stat（整个工作区）

```text
warning: in the working copy of 'android/app/build.gradle', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'android/app/capacitor.build.gradle', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'android/app/src/main/AndroidManifest.xml', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'android/app/src/main/java/cn/minc/electrocatalysislab/MainActivity.java', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'android/capacitor.settings.gradle', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'db/index.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'docs/ARCHITECTURE.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'docs/DATA_FLOW.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'docs/DESIGN.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'docs/ui/CALCULATE_PAGE_SPEC.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'docs/ui/INSIGHTS_PAGE_SPEC.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'docs/ui/RECORDS_PAGE_SPEC.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'docs/ui/SETTINGS_PAGE_SPEC.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'scripts/prepare-mobile-build.mjs', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/app/ElectroCatalysisApp.tsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/calculations/anomalies.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/calculations/nitriteByproduct.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/calculations/replicates.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/calculations/standardCurve.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/components/filters/MaterialFilter.tsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/config/appMeta.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/database/db.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/database/experimentRecords.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/features/backup/backup.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/features/backup/restore.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/features/experiments/electrolytes.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/features/experiments/records.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/features/export/recordsExport.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/features/insights/electrolyteComparison.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/features/insights/electrolyteFilter.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/features/insights/material.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/features/insights/parallel.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/features/standardCurves/curves.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/hooks/useCalculatePageState.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/hooks/useElectroLab.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/hooks/useRecordsPageState.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/hooks/useSettingsPageState.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/mobile/nativeCacheMigration.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/tests/additionalAnalytes.test.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/tests/appStartup.test.tsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/tests/backup.test.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/tests/calculateViewModel.test.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/tests/dataTraceability.test.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/tests/electrolytes.test.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/tests/indexeddb-revisions.test.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/tests/insightsTraceability.test.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/tests/insightsViewModel.test.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/tests/nativeCacheMigration.test.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/tests/records.test.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/tests/recordsExport.test.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/tests/recordsViewModel.test.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/tests/replicates.test.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/tests/settingsPageState.test.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/tests/uiContracts.test.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/types/domain.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/ui/pages/CalculatePage.tsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/ui/pages/InsightsPage.tsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/ui/pages/RecordDetailPage.tsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/ui/pages/RecordsPage.tsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/ui/pages/SettingsPage.tsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/utils/export.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/viewmodels/calculateViewModel.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/viewmodels/insightsViewModel.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/viewmodels/recordDetailViewModel.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'src/viewmodels/recordsViewModel.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'vite.config.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'vite.mobile.config.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'worker/index.ts', LF will be replaced by CRLF the next time Git touches it
 .gitignore                                         |    7 +
 android/app/build.gradle                           |   17 +-
 android/app/capacitor.build.gradle                 |    1 +
 android/app/src/main/AndroidManifest.xml           |    1 +
 .../cn/minc/electrocatalysislab/MainActivity.java  |  180 +-
 android/capacitor.settings.gradle                  |    3 +
 app/globals.css                                    |  832 ++++++----
 capacitor.config.json                              |    3 +
 db/index.ts                                        |    1 +
 docs/ARCHITECTURE.md                               |   37 +-
 docs/DATA_FLOW.md                                  |    3 +-
 docs/DESIGN.md                                     |   32 +-
 docs/ui/CALCULATE_PAGE_SPEC.md                     |   39 +-
 docs/ui/GLOBAL_UI_SPEC.md                          |   33 +-
 docs/ui/INSIGHTS_PAGE_SPEC.md                      |   54 +-
 docs/ui/RECORDS_PAGE_SPEC.md                       |   23 +-
 docs/ui/SETTINGS_PAGE_SPEC.md                      |   32 +-
 docs/ui/UI_SPEC_AUDIT.md                           |   90 +-
 package-lock.json                                  | 1241 ++++++++++----
 package.json                                       |   37 +-
 scripts/prepare-mobile-build.mjs                   |    1 +
 src/app/ElectroCatalysisApp.tsx                    |   21 +-
 src/calculations/anomalies.ts                      |    4 +-
 src/calculations/nitriteByproduct.ts               |   39 +-
 src/calculations/replicates.ts                     |   30 +-
 src/calculations/standardCurve.ts                  |   26 +-
 src/components/filters/MaterialFilter.tsx          |   26 +-
 src/components/shared/BottomSheet.tsx              |   35 +-
 src/config/appMeta.ts                              |    4 +-
 src/database/db.ts                                 |   61 +-
 src/database/experimentRecords.ts                  |   38 +-
 src/features/backup/backup.ts                      |  315 +++-
 src/features/backup/restore.ts                     |   45 +-
 src/features/experiments/electrolytes.ts           |   87 +-
 src/features/experiments/records.ts                |   15 +-
 src/features/export/recordsExport.ts               |    7 +-
 src/features/insights/electrolyteComparison.ts     |   11 +-
 src/features/insights/electrolyteFilter.ts         |    1 -
 src/features/insights/material.ts                  |   42 +-
 src/features/insights/parallel.ts                  |   21 +-
 src/features/standardCurves/curves.ts              |   28 +-
 src/hooks/useCalculatePageState.ts                 |    1 +
 src/hooks/useElectroLab.ts                         |  710 ++++----
 src/hooks/useRecordsPageState.ts                   |    5 +-
 src/hooks/useSettingsPageState.ts                  |    2 +-
 src/mobile/main.tsx                                |    6 +
 src/mobile/nativeCacheMigration.ts                 |   24 +-
 src/tests/additionalAnalytes.test.ts               |    2 +-
 src/tests/appStartup.test.tsx                      |   16 +-
 src/tests/backup.test.ts                           |  106 +-
 src/tests/calculateViewModel.test.ts               |    5 +-
 src/tests/dataTraceability.test.ts                 |    4 +-
 src/tests/electrolytes.test.ts                     |    6 +-
 src/tests/indexeddb-revisions.test.ts              |  292 +++-
 src/tests/insightsTraceability.test.ts             |   10 +-
 src/tests/insightsViewModel.test.ts                |  125 +-
 src/tests/nativeCacheMigration.test.ts             |  123 +-
 src/tests/records.test.ts                          |   67 +-
 src/tests/recordsExport.test.ts                    |    4 +-
 src/tests/recordsViewModel.test.ts                 |    4 +-
 src/tests/replicates.test.ts                       |    9 +-
 src/tests/settingsPageState.test.ts                |    6 +-
 src/tests/uiContracts.test.ts                      |  138 +-
 src/types/domain.ts                                |   14 +
 src/ui/pages/CalculatePage.tsx                     |  346 ++--
 src/ui/pages/InsightsPage.tsx                      |  373 ++---
 src/ui/pages/RecordDetailPage.tsx                  |   44 +-
 src/ui/pages/RecordsPage.tsx                       |   76 +-
 src/ui/pages/SettingsPage.tsx                      | 1748 +-------------------
 src/utils/export.ts                                |    2 +-
 src/utils/fileDelivery.ts                          |   58 -
 src/viewmodels/calculateViewModel.ts               |   42 +-
 src/viewmodels/insightsViewModel.ts                |  111 +-
 src/viewmodels/recordDetailViewModel.ts            |   55 +-
 src/viewmodels/recordsViewModel.ts                 |    2 +-
 vite.config.ts                                     |   22 +-
 vite.mobile.config.ts                              |   30 +-
 worker/index.ts                                    |    1 +
 78 files changed, 3999 insertions(+), 4113 deletions(-)
```

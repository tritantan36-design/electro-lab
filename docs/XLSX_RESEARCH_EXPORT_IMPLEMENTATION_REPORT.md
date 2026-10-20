# XLSX research export implementation

2026-10-20. Owner implementation prompt: `CODEX_XLSX_RESEARCH_EXPORT_IMPLEMENTATION.md`.
Source parent: `c49cf89`; initial implementation `23398a2`, final executable implementation **`be40c21887def0593afed83672dfac51c0c3b9c7`**. Documentation closeout follows separately, without editing historical release provenance.

## Implemented boundary

- Records filtered/all, Records detail and Insights detail now export XLSX only. Standard-curve CSV and internal legacy CSV scientific regression/benchmark helpers remain, with no experiment CSV user entrypoint.
- Existing repository raw reads → `exportSavedRecords` → dedicated local Worker → installed MIT `write-excel-file@4.1.1` → existing Web Blob / Android Cache + Share. No dependency, lockfile, permission, version or security-policy change.
- Pure projection: `researchRows.ts`; workbook naming/typing/filter/freeze: `recordsExport.ts`; worker/client: `researchExport.worker.ts` / `researchExportClient.ts`. Read-only application service rejects missing/duplicate IDs instead of falling back to normalized UI data.
- `总表` + exact-name catalyst groups, deterministic safe unique names, numeric descending potential, whole-experiment adjacency. Same 56 columns everywhere; plot-ready first12, aggregate/provenance/status afterward. Header-only output is not downloaded for empty selections.
- Actual saved arrays/scalars only. Saved index and signal must both match a unique point result. Ambiguous migrated aggregate copies are left blank. No historical chemistry calculation, mean/SD synthesis, current calibration lookup, database write or schema migration.
- Zero/missing/nonfinite/uncomputed are distinct. Original n and original summaries remain separate; n mismatch and raw absence are labeled. Peaks, primary/byproduct/additional channels and units do not merge.
- Formula-safe literal text; negative numeric potentials unchanged. Long/control-character text and Excel row limits fail with explicit errors, rather than truncating source values or downloading corrupt workbooks.

## 最终验证（已实际执行，不是新 Release 认证）

Evidence directory: `outputs/audits/xlsx-research-export-20261020/`.

- `BEFORE.json`: existing exact current/previous Stable native verification, delivery generation/mirror comparison and all original102 hashes PASS.
- `TARGETED_FINAL.log`: 4 files / 33 tests PASS (before later browser-only evidence naming update). Real XLSX writer → independent Node ZIP/deflate + separate XML parser, not a mocked export or just ZIP signature.
- `BROWSER_03.log`: real local Chromium worker/UI download + application/platform tests, 3 files / 13 PASS. Two Excel scopes, cancel, filtered and single-detail export, 1000-record worker timer progress. Native platform API boundary uses mocks, not a claimed physical-device smoke.
- 最终冻结源码 SHA256：`8bda648bf6f3a868ba22405d5037390249f174c90d1d5094e92e3b284e6987ef`；干净提交 `be40c21`，不复用初版源码的PASS。

| 检查 | 实际结果与证据 |
| --- | --- |
| 主工作区 canonical full | **96文件 / 1218测试 PASS，零skip**；`final-frozen/main-test.log` |
| 独立 fresh checkout | 重新完整npm ci（含Drizzle）、安装锁定Chromium；**96文件 / 1218测试 PASS，零skip**，lint/typecheck PASS；`final-frozen/FRESH_SUMMARY.json`、`fresh-test.log` |
| 主 lint / typecheck / diff-check | PASS；`final-frozen/main-lint.log`、`main-typecheck.log`、`diff-check.log` |
| Web / Mobile / Android Debug | PASS；`final-frozen/QUALITY_PLAN.json`及对应build日志。同轮Mobile只构建一次，同源hash验证后sync/assemble；未构建Release、未收集为Stable |
| 当前文档检查 | 10项维护测试、链接/历史身份检查 PASS；`final-frozen/docs-tests.log`、`docs-links.log`；收尾文档提交后再复核 |
| live / fresh安全 | **原例外 CONDITIONAL PASS，非audit clean**；root full真实exit1、原GHSA-vfj7-8cjw-p6xm/8项High传播条目；root omit-dev、Drizzle full/omit-dev均exit0/zero。原32项suite及独立fresh安装/postimage校验通过；`final-frozen/SECURITY_RESULT.json` |
| 旧签名就绪（只读） | PASS；`final-frozen/legacy-signing-readonly.log`；没有新RSA启用或任何重签 |
| 真正生产模式首次离线生成 | Chromium断网前未调用过导出，生产内存构建内联Worker生成后独立解析PASS；`OFFLINE_TARGETED_02.log`及最终主/fresh browser suite |
| 原Stable与102项保护 | 两版APK原字节/签名/manifest/authority/generation镜像一致；全部102原hash不变；`AFTER.json`，最终提交后为`AFTER_COMMIT.json` |
| 历史资料与日志 | 原修复证据/receipt及未授权路径hash不变；旧2份2107 bytes继续RETENTION FAIL。旧日志任务的全源码快照只对本次精确25条授权变更路径做范围区分，原102/历史报告/receipt无豁免；`VERIFICATION_SUMMARY.json` |

独立fresh工作区位于项目内部，成功后仅通过Git移除本轮自建干净checkout；移除前将6次npm运行的原归档逐字节复制到主项目`outputs/npm-logs/xlsx-fresh-*`并用原manifest SHA256复核，见`final-frozen/FRESH_RETAINED_ARCHIVES.json`及`FRESH_ARCHIVE_INVENTORY.json`。没有新历史清理、worktree prune或旧证据覆盖。

### 逐点及真实工作簿验收

- `researchXlsx.test.ts`：18项，覆盖不同测量对应不同保存FE/产率、两种产物和肟双峰、同电位不同电解液、n不一致、仅旧汇总、兼容层复制拒用、缺失/零/NaN/Infinity、错位/重复点身份、非法/同名/超长Sheet名、注入、排序、空数据及1000记录/3000点真实回读。每表全表头一致，数值类型与总表/材料表行集合核对，未靠mock宣称文件可用。
- `researchExportApplication.test.ts`：6项，校验范围ID、读取未normalize的持久化原值、空/重复/缺失ID、生成失败不保存、分享取消错误传播。
- `researchExportPlatform.test.ts`：4项，Web Blob/文件名及Android Cache base64原字节、URI分享、取消清理/写失败负例。是API边界回归，不是真机PASS。
- `researchExportBrowser.test.ts`：4项，生产模式首次离线、真实UI两个Excel范围/取消、筛选及详情实际下载、1000记录后台生成时界面定时器持续运行。保留原其他测试的并发、timeout与断言；旧页面直接导入平台模块的源码锁迁为“页面→应用服务→唯一平台模块”检查，未删除保护。
- 样例仅来自合成测试夹具：`offline-final-02/fixture.xlsx`，`总表`6行、`材料 A`3行、`材料 B`3行（不含表头），各56列；另有筛选样例3行。独立Artifact工具再次解析并渲染全部3张表的A:L数据区域，版式检查通过，不重写产品生成的XLSX。
- 1000实验/3000点/10材料测试实际完成；本次浏览器观察：1,194,423 bytes、约1549ms、16ms定时器92次继续执行，无远程请求或页面错误。仅为本机一次观察，不能推导普遍提速、低端Android内存或原生Excel/Origin兼容认证。

### 改动归属

精确25条路径：1应用导出服务、4导出/Worker文件、2页面、4新增专项测试、3旧契约测试适配、3夹具/2测试读取辅助、6当前文档。没有改动科学公式、保存/恢复事务、DB/schema、计算/数据版本、两锁/依赖、签名/安全政策、历史报告或Stable权威。旧CSV内部回归/benchmark不作为用户可选格式，未改写历史性能证据。

Initial failures retained: Node large real round-trip exceeded the new test's default5s (9s actual, independent ~336k-cell decode; this new capacity test has an explicit30s budget, no existing timeouts changed); a TypeScript writer FileContent generic was corrected; sandbox loopback access denial and an exact button-name selector mismatch were diagnosed, not bypassed. Original tests/concurrency/assertions remain intact.

The first clean implementation `23398a2` passed all main engineering gates and live/fresh security, but a separate first-ever-offline-export probe found that lazily fetched Worker code was unavailable. `OFFLINE_FIRST_EXPORT_PROBE.json` retains that real failure. The correction bundles the worker inline with cached application JS, without changing Service Worker policy or adding network/permissions. A new real Chromium test uses a production memory-build (Vite dev deliberately serves workers over HTTP), disconnects before its first export and independently parses generated XLSX bytes. The regular UI tests still verify actual downloaded files. `OFFLINE_TARGETED_02.log`: 4 browser tests PASS. The earlier unbounded SW-cache-key wait was stopped; it was diagnostic-only, not a test PASS. The failed dev-mode offline test and cascading UI failures are retained. Final gates must bind the corrected commit, not reuse `23398a2` PASS.

## Acceptance scope and remaining items

No user production database was inspected. Synthetic fixtures are not reconstructed from the old61-record/137-n CSV. No claim that all historical points can be recovered. Historical compatibility copies/irreversibly missing inputs remain explicitly unavailable in export.

Native Excel/Origin actual opening, Android physical-device/emulator XLSX share smoke, new-source device acceptance and remote Linux CI remain PENDING / NOT EXECUTED unless separately evidenced. Local Chromium OOXML decode does not substitute for them.

Current Local Stable remains **1.0.62 / vc63**, SHA256 `532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`; previous **1.0.61 / vc62**, SHA256 `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`. Neither rebuilt/re-signed/replaced/promoted. The new code is not a new RC or Stable and does not inherit exact-APK acceptance.

Offline recovery: **PENDING / NOT VERIFIED**. Historical17 binary gaps and original two npm logs /2107 bytes RETENTION FAIL remain unchanged. No tag/push/GitHub Release/public distribution or unrelated cleanup.

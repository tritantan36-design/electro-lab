# A10-2c Calibration Editor Extraction Report

2026-10-09。依据 owner 提供的 A10-2c 文档执行，先 Manual → Verify → Commit，再 Fitted → Verify → Commit。本报告为本轮实际证据，不继承旧迁移或 Stable 的验证结果。

## 1. Executive Summary

A10-2c CALIBRATION EDITOR EXTRACTION PASS。Manual / Fitted 已成为独立 UI 模块，各有独立可回滚提交；原 dispatcher 留在 SettingsPageContent。创建流程、管理器、详情、session、版本化保存、科学算法、事务及冻结 Stable 均未改动。A10 overall OPEN，停在 A10-2c。

## 2. Scope / Non-Scope

只迁移两个 editor、两个共享纯表单行，以及 Fitted 专用点草稿/拟合展示 helpers 和 CurveFitCard。补充极窄 UI props 类型，维护实际受文件位置影响的测试并增强真实浏览器回归。

未修改 CSS、文字、布局、科学计算、日期/单位/range/blank/peak 语义、schema、repository、业务命令、路由、共享 hook、依赖、版本、签名或安全例外。无 Release / Stable promotion / tag / push / public release，也未继续 A10-3。

## 3. Starting Git / Source Identity

- START_HEAD：`b6fc3e657b2ffa0b3c506a66fb975e7ef9687073`。
- START_SOURCE_DIGEST：`19e2981b77c7ebeef425e440d057771ed975915031f6d59cde274c327165a6e8`。
- 格式：`electrocatalysis-source-v2-lf`，由 canonical `scripts/release-metadata.mjs` 的 sourceDigest 实测，不引用历史值代替。
- Git log -20、status、working/index diff、diff-check 实测：A10-2b 在真实历史中，worktree/index clean，无 owner 未提交差异。
- 迁移前定向 baseline：11 files / 178 tests PASS，97.07 s。

## 4. Original Editor Structure

原 SettingsPageContent 同时包含 TextRow、CalibrationUnitRow、curveTypeHelp、点草稿/拟合展示 helpers、dispatcher、Manual editor、Fitted editor、CurveFitCard、TemplateDetailPage 和 Settings root。

原依赖与迁移后边界：

```text
SettingsPageContent
├─ StandardCurveManagerPage + CalibrationCreationFlow（保持原 bridge/owner）
├─ StandardCurveEditorPage（仍在本文件，公开签名/sourceMode 分派不变）
│  ├─ ManualStandardCurveEditorPage（显式 LabApi/回调 props）
│  └─ FittedStandardCurveEditorPage（显式 LabApi/回调 props）
│     ├─ CurveFitCard + 专用点草稿/显示 helpers（同文件私有）
│     └─ canonical linearRegression / validCurvePoints（继续 import）
├─ curveTypeHelp（原位不变，通过 getTypeHelp 显式传入两个 editor）
└─ TemplateDetailPage / Settings root（函数体不变）

两个 editor → CalibrationEditorSharedFields（纯字段 UI）
两个 editor → 原 useCurveEditorSession（dirty/lock/busy/discard）
两个 editor → 原 lab.saveStandardCurve → commands → repository transaction
```

新 editor 无反向 SettingsPageContent import，无直接 Dexie/repository 访问，无新增 useElectroLab owner。CalibrationUiTypes 对 hook 的引用仍为 type-only。

## 5. Shared Dependency Assessment

TextRow 仅展示并回传文本；CalibrationUnitRow 保留原单位显示、选项和浮层开关，不持有业务 mutation/科学计算/事务。二者原样迁至 CalibrationEditorSharedFields。

curveTypeHelp 带有 analyte/signalType/unit 元数据，不为减少重复而复制或迁移科学映射。保持父文件原函数体，通过 CalibrationEditorDependencies.getTypeHelp 显式传入，返回值及调用时点不变。没有新 context/store/service。

## 6. A10-2c-M Manual Extraction

ManualStandardCurveEditorPage 独立文件复用 CurveEditorProps；仅变更 imports、函数导出/props 类型和 helper 取用桥接。原 normalizedSource、new/edit 初始化、全部 state、canSave、validation、draftCurve、session.submit/save 和 JSX 保持。

将桥接调用 getTypeHelp 还原为原函数名后逐段比对：Manual 函数体相同；Fitted 与 CurveFitCard 在该阶段仍原样留在父文件。

精确提交 7 文件：SettingsPageContent、CalibrationUiTypes、两个新增 UI 文件，以及 androidBack / calculateManagementWorkflow / phase7eWorkflow 测试。未使用 git add . 或 git add -A。

## 7. Manual Tests / Commit / Source Identity

| Gate | 实际结果 |
| --- | --- |
| 指定 11-file targeted | 179 tests PASS，99.41 s |
| npm test -- --maxWorkers=2 | 71 files / 899 tests PASS，80.48 s |
| npm run lint | PASS，0 errors / 0 warnings |
| npm run typecheck | PASS |
| working / cached diff-check | PASS |
| protected path-set + SHA256 | 126 files，0 unexpected changes |
| commit 后 worktree/index | clean |

MANUAL_END_HEAD：`b88508b88ae9a454b9ef9ba8cc67f578aaa46ef4`，`refactor: extract manual calibration editor ui`。

MANUAL_END_SOURCE_DIGEST：`1fb352a1226a92558a20636806007268b62c018067c22a0fa1bed0b3da3b61f1`。

新增真实 Calculate 测试：`A10-2c-M new manual dirty Back cancel/discard preserves persisted curves and Calculate draft`。现有生产保存路径测试继续覆盖 no-change、版本预填、cancel/discard、失败保留输入与 DB、retry、双按钮同 tick 保存仅一行。增强 v2 新 ID、parentCurveId、manual 来源、空 points、pointCount、blank 及 residualVariance 断言。原历史快照断言保留。四种目标/双模式及 Oxime 两峰的初始化、无保存 curve/record 快照测试继续通过。

## 8. A10-2c-F Fitted Extraction

仅在 Manual 已 PASS、committed、clean 后执行。迁出 FittedStandardCurveEditorPage、CurvePointDraft、makeEmptyCurvePoints、curvePointsToDraft、fitForDisplay、qualityMeta、formatOptional 和 CurveFitCard。

CurveFitCard 只由 Fitted 调用，消费 canonical fit 结果用于质量/残差展示，属于同一专用 UI 子域，保持为新 Fitted 文件内私有函数，未另造科学层。

逐段比对确认 Fitted 函数体（仅 helper 名桥接除外）、CurveFitCard、点草稿和显示 helpers 均等价；curveTypeHelp、TemplateDetailPage 和 Settings root 函数体保持。清理迁出后专用 imports，备份 UI 仍需要的 Trash2 import 保留。

## 9. Fitted Tests / Commit / Source Identity

| Gate | 实际结果 |
| --- | --- |
| 指定 11-file targeted，首轮 | 180 tests PASS，76.87 s |
| 加强四类×双模式脏草稿快照后的 targeted | 180 tests PASS，80.79 s |
| npm test -- --maxWorkers=2 | 71 files / 900 tests PASS，113.08 s |
| npm run lint，最终独立重跑 | PASS，0 errors / 0 warnings |
| npm run typecheck | PASS |
| working / cached diff-check | PASS |
| protected path-set + SHA256 | 126 files，0 unexpected changes |
| commit 后 worktree/index | clean |

FITTED_END_HEAD：`948ddf87cb2379aa8bd9fdee173e8c8c9a26d5f0`，`refactor: extract fitted calibration editor ui`。

FINAL_SOURCE_DIGEST：`128bdcde7b04b0984fc6b1284393cc94e67891a6eefd89236213c3d33fab7d45`。

精确提交 5 文件：SettingsPageContent、新 Fitted editor、calculateManagementWorkflow、phase7eWorkflow、uiContracts。报告/索引/架构更新使用随后独立 docs-only closeout commit。

过程中实际失败不隐去：首次 import 清理造成父备份 UI 缺少 Trash2，typecheck 报 TS2304；恢复该 import 后检查通过。一次 lint 与 full 同跑时扫描到被测试删除的 `.release-work/drizzle-sql-regression-*/config.ts`，发生 ENOENT；未改 lint 配置/排除规则，full 结束后原命令独立重跑 PASS。没有更改 timeout、skip/only 或绕过生产保存。

## 10. Session / Save / Versioning Preservation

原 useCurveEditorSession 未改：初始 snapshot、dirty、同步 ref lock、busy、no-change、confirmation、Android Back 同一入口保持。两个 editor 各调用一次共享 session，不重实现、不新增 hook owner。

draftCurve 新 ID、parentCurveId、来源字段、nextCurveVersion 提示以及 lab.saveStandardCurve/业务分配/原子 transaction 仍使用原路径。保留版本并发分配、中途失败 rollback、历史 snapshot、backup roundtrip 测试；旧曲线科学字段/旧实验参数不被改写，唯一允许原业务更新的历史 isDefault 状态继续由事务管理。

## 11. Scientific Rule Preservation

linearRegression、validCurvePoints、curve normalization、单位校验、日期编码、range 校验、peak 分组及 persistence 全部原 canonical 文件不变。

Manual 的 slope/intercept/R²/range/date/metadata，Fitted 的有效点/空白/半行/非法点/regression/R²/range/unit/date，以及 NH₃、NO₂⁻、Oxime 1.35/1.95 的既有规则继续由本轮 targeted/full 科学 goldens/负例验证。没有复制算法或修改科学阈值。

Fitted 的 R² preference 仍在 NumericRow.onChange 调用原 lab.setCurveR2WarningThreshold 立即写入，未延迟到 curve 保存，未宣称跨存储原子事务。

## 12. Fitted Regression / Chart Preservation

原 render 顺序保持：points 初始化 → fitForDisplay 调 canonical regression → validCurvePoints → partialRows → canUseFit → chartPoints/fitLine；save 内仍按原顺序校验并组装 draft。未按概念流程图重排代码。

原 chart JSX/axes/scatter/fit line、颜色、尺寸、margin、animation 和 CurveFitCard 文案/残差展示不变。浏览器增强断言实际 SVG chart 渲染、slope .3、intercept .1、R² 1、3 点含空白及未伪造有效范围；Fitted versioned save 同 tick 点击两个保存按钮仍只创建一行，新 ID/parent/source 和历史科学字段保持。

新增测试：`A10-2c-F fitted dirty discard, partial row, failed save and retry retain canonical data`，覆盖半行禁存、Back cancel/discard、输入保留、真实 Dexie creating 故障注入、原 DB 不变及成功 retry。既有 canonical invalid-point/range/日期/单位负例保留。

## 13. A09 Test Maintenance

androidBack 原“父文件内两个 session”检查改为跨现有 calibration UI 文件集合保留恰好两个调用的边界断言，不丢共享 session guard；新增真实 Back/dirty/discard 行为作为主证据。

uiContracts 的父文件 CalibrationRulesNote 检查改为两个真实 editor SSR 页尾断言；setAsDefault 常量位置检查改为真实 editor 不提供竞争的 default 选择控件，并由生产浏览器保存验证自动成为唯一 current（Manual/Fitted 都有真实 isDefault 断言），不以搬到新文件的字符串代替功能验收。

四类目标 × 两模式 existing creation case 加强为修改名称 → Back cancel → 输入保留 → Back discard，取消时和最终均比较完整 curve/record snapshots。Calculate 回归另外比较原 draft。未删除旧科学/事务/history assertions。

## 14. Stable Artifact Boundary

每一子阶段重新枚举 outputs/releases、outputs/apk、canonical authority、root/tooling locks、package、app metadata、security/signing policy 等，比较路径并集与逐文件 SHA256。开始/M/F 最终均 126 files；0 unexpected protected changes，不将数量硬编码为唯一依据。

实际读取 authority 指向的 APK / manifest 核验：
- Stable：1.0.61 / vc62。
- APK：`37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`，actual match PASS。
- Manifest：`0a89829f2d6f62acb21e758050aa5e630c6da7d190383c4c89081942dce03362`，actual match PASS。
- docs/LOCAL_STABLE_AUTHORITY.json 与 outputs/apk/LATEST_STABLE.json 逐字节相同。
- 冻结 executable：`5b26010ceef4f13f4dc0297c3230c26a59533d3d`。
- 冻结 source：`985b0b3805f724a2e1f6b2a7ef17674efa1731578f7e4f35e3bd9501340355dc`。

当前开发 digest 不覆盖 Stable provenance。原批准的安全例外不变，本轮不是新依赖审计/Release 安全资格认证。Offline recovery 仍 DEFERRED / PENDING / NOT VERIFIED，public/immutable distribution readiness 不因此认证。

## 15. Final Git / Source Identity

两个源码提交各自完整通过本阶段门且提交后 clean。源码收口 HEAD 为 948ddf87cb2379aa8bd9fdee173e8c8c9a26d5f0。随后只精确暂存本报告、CURRENT_DOCUMENTATION_INDEX、POST_1_0_61_ARCHITECTURE_PLAN，独立 docs-only closeout；最终交付核对 git status/index clean 和 source digest 仍为上列 128bdcde 完整值。

本报告自身 closeout commit 用 `git log -1 -- docs/A10_2C_CALIBRATION_EDITOR_EXTRACTION_REPORT.md` 查询，避免自引用 commit SHA。没有 add-all、tag、push 或删除历史。

## 16. Stopping Point

A10-2c 完成后停止。A10 overall OPEN；下一阶段仅为 A10-3 Reaction Template Management Extraction，等待 owner 另行授权。

本轮纯 UI 机械提取，未触及 shared lifecycle/routing/app/repository，文档条件下无需额外 build / build:mobile / android:debug；实际未运行这些构建，也没有生成新 APK。旧 exact Stable remains unchanged。

## 17. Final Verdict

```text
A10-2c CALIBRATION EDITOR EXTRACTION PASS
MANUAL EDITOR: EXTRACTED / VERIFIED / INDEPENDENT COMMIT
FITTED EDITOR: EXTRACTED / VERIFIED / INDEPENDENT COMMIT
CREATION FLOW / MANAGER / DETAIL / DISPATCHER BEHAVIOR: UNCHANGED
EDITOR SESSION / VERSIONING / TRANSACTION: UNCHANGED
SCIENTIFIC RULES / FITTED REGRESSION / CHART: UNCHANGED
OXIME PEAK ISOLATION: VERIFIED
STABLE: UNCHANGED
A10: OPEN
NEXT: A10-3 — NOT EXECUTED
```

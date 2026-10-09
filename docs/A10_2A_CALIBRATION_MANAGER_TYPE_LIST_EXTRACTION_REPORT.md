# A10-2a Calibration Manager / Type List Extraction

2026-10-09。当前状态：**A10-2a CALIBRATION MANAGER / TYPE LIST EXTRACTION PASS**。

## 1. Executive summary

仅 `StandardCurveManagerPage` / `StandardCurveTypePage` 及 manager 专属常量迁出，保留四组标曲、详情、创建/编辑入口、导航状态和原业务调用。不重做 UX，不优化 normalization/filter 顺序，不做 Release。

## 2. Scope / non-scope

生产最终范围：SettingsPageContent.tsx、calibration/StandardCurveManagerPage.tsx、calibration/CalibrationUiTypes.ts。没有修改 CSS、计算、schema、application/standardCurves、repository、Dexie、backup/restore、依赖、版本或签名/安全政策。

创建流程、编辑器 dispatcher、manual/fitted editor、fit card及其 helper、useCurveEditorSession保持原位置与原实现。现有 DetailPage、SummaryCard、RulesNote、SettingsRow继续复用。

## 3. Starting Git / source identity and chronology

原“执行 A10-2”开始于 clean `f2973b52b635d25acb0b74c2361c99cbd350531f`。A10-1在真实历史中存在；该次开发源码摘要为 `f41c061c40538bcf3f3dd66f517439061a6a46eca1ce6f0b1976cee2a8b92909`，不是冻结 Stable source。

新 A10-2a 文档到达时实际 HEAD为 `b9fd93f919a529818f750967de04b63f4dcf4383`，已有 `86cb5f9` manager 提取及 `b9fd93f` creation flow 提取；同时 manual/shared-fields 提取未提交。这些均为本任务刚完成的工作，不是 owner 的其他未提交改动。

按新指令仅做 A10-2a，使用精确补丁恢复 A10-2a commit 的生产范围，删除本任务新建的三个未提交 editor/field/helper文件及已迁出的 creation-flow 文件，将原创建函数回放至父页面。保留 Git 历史，不 reset、不 amend、不删除 owner 文件。恢复后 `git diff 86cb5f9 -- src`为空。

收口后重新实测 source digest：`679fb5687b2f0d0880cd1952e8ed69f03e607fea12253a03b8c97e1c6d70fe32`。再运行新增回归前的当前实现基线：10文件 / 152测试 PASS。该基线是新文档到达后的收口基线，不冒称它是在最初 manager 提取前执行；此前迁移的检查/修复过程见 A10_2_CALIBRATION_UI_EXTRACTION_REPORT.md。

## 4. Original manager structure

父页负责 Settings section及 Calculate context；manager 持有 group、detailId、editor、showCreationFlow。editor→detail→group→manager入口的条件优先级未改。TypePage负责当前/历史列表和双峰过滤；DetailPage原已独立。

## 5. Extraction design

新文件 `src/ui/settings/calibration/StandardCurveManagerPage.tsx` 同时包含 manager、TypePage、CalibrationGroup、calibrationGroups和 group label helper。仅移动原实现，新增 export/import和极窄组件连接，类名、键、文案、图标、入口次序、布局不改。

## 6. Circular-dependency handling

父组件提供稳定引用 `EditorPage={StandardCurveEditorPage}` / `CreationFlow={CalibrationCreationFlow}`，不是每次创建新组件的内联函数。共享 component props/模式类型置于 CalibrationUiTypes.ts；LabApi只 type-import useElectroLab，不实例化新 hook。新 manager不反向 import父文件；未新增store/context/router/service。

## 7. Preserved state ownership

四个原 manager state仍由同一 manager component持有。没有提升至 SettingsPageContent、拆分重复 owner、新增 key、重置 effect或生命周期协调。子组件仍接受原 lab/callback/context值。

## 8. Preserved navigation / Back

manager及TypePage原 useBackLayer调用、启用条件、onBack选择保持一致。editor session及detail busy-safe返回保持原实现。内部 group返回 manager；Calculate直接进入特定类型/峰位时通过原 onBack返回 Calculate而非 Settings。Back controller没有修改。

机械回移对比：manager/type-list原函数体等价；额外将 creation、dispatcher、manual、fitted、fit-card、科学展示helper六段与 `f2973b5`源码逐段比较，全部一致。browser/host Back回归通过，不冒称进行了新的 Android 真机验收。

## 9. Current / history / peak isolation

原 `map(curveForDisplay) → filter(type/peak) → current/history → version sort`次序不变，无cache/memo/filter-before-normalize。current/history卡仍打开DetailPage，编辑仍走原versioned editing入口。

新增真实产品浏览器测试：`A10-2a manager navigation preserves all four groups, current/history detail and Settings return without writes`。从 Settings进入manager，检查四个入口；逐一进入 NH3、NO2、Oxime 1.35/1.95，检查唯一group标识，打开当前详情并返回，打开fixture历史详情并返回，逐层退出至Settings；前后曲线/记录快照完全一致。1.95 fixture明确断言历史版本存在，避免历史循环零次假覆盖。

## 10. Calculate shortcut regression

增强既有 `Oxime %s context filters manager peak and retains advanced draft`（两个峰位）：保留原目标group/排除另一峰/焦点与高级草稿断言，新增进入详情、Back至对应group、Back至Calculate及完整draft快照相等。既有四模板shortcut、dirty/discard、失败保存保留输入、retry/new version及Create/Edit原实现回归均保留。

## 11. Tests / gates

- 收口 baseline：10文件 / 152测试 PASS，exit 0。
- 新增回归后的targeted：10文件 / 153测试 PASS，exit 0。calibrationInteractionUi、curveVersionedEditing、standardCurveCommands、auditRemediationPhase1及Browser、phase7bSemantics、calculateManagementWorkflow、phase7eWorkflow、androidBack、settingsPageState全部包含。
- Full `npm test -- --maxWorkers=2`：71文件 / 887测试 PASS，exit 0；63.56 s。
- `npm run lint`：PASS，无warning，exit 0；`npm run typecheck`：PASS，exit 0。
- diff-check / exact staged check：PASS，精确核对10个收口文件后提交。

未删改既有测试目的，未skip/only、扩大timeout或mock掉生产hook。仅增加一个manager行为测试并加强两例既有双峰shortcut。

首次 full gate真实结果为70文件通过、1文件失败（886 PASS / 1 FAIL）：uiContracts把管理文案硬绑定父文件源码。按A09仅改这一受影响契约为manager实际SSR渲染（overview/type层各一个新建入口、current/history及双峰group），详情入口由新增真实浏览器测试证明；保留未受影响的科学/创建流程/CSS等契约。闭合 creation-flow 的SSR依赖未渲染，无production hook mock；真正创建/编辑由原浏览器测试执行。修复后 uiContracts单独14测试PASS，typecheck/lint再跑PASS，并启动全新 full gate；不以专项成功代替full成功。

本次严格UI composition only，未修改shared hook、Back lifecycle、routing reducer、application/repository或backup；按文档 Build gate，web/mobile/android:debug不强制，本轮未运行。未运行assembleRelease或signing。

## 12. Stable artifact boundary

沿用受保护快照逐文件比对：125文件，0变化；包含 outputs/releases、outputs/apk、authority、package/lock及签名/安全关键文件。版本仍1.0.61/vc62。

APK SHA256 `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`；manifest SHA256 `0a89829f2d6f62acb21e758050aa5e630c6da7d190383c4c89081942dce03362`。当前 authority/交付镜像原字节未变。Archive为 `outputs/releases/1.0.61-vc62-2026-10-09-local-stable-37936e2db212/`。

冻结 executable commit `5b26010ceef4f13f4dc0297c3230c26a59533d3d`；冻结 source digest `985b0b3805f724a2e1f6b2a7ef17674efa1731578f7e4f35e3bd9501340355dc`保持不变。没有rebuild/resign/换包/promotion/tag/push/public Release。Offline recovery仍DEFERRED / PENDING / NOT VERIFIED，不认证public/immutable readiness。

## 13. Source identity after change

最终 clean commit `3edb8b29560cded30dbf2b577f3d2ae149b48cf8` 后源码摘要：`edfa66c7d282834150a528c454d8d58abe7cd6d5f065c8ef3ea40cfabf6e7235`，格式 electrocatalysis-source-v2-lf。文档不参与摘要；这是正常开发身份变化，不改 frozen Stable provenance。

提交前工作区摘要为 `b39f6387266639b6c4efbab6c3eb53c100f3b66dcc8c93f9608c9422cf493ba5`：canonical脚本此时仍对已跟踪但已删除的 CalibrationCreationFlow.tsx计入 `<deleted>`占位；提交删除后该路径不再由git ls-files枚举，因此最终摘要变化。这不是commit后再次修改源码。报告此身份补充为独立精确docs-only提交，随后再次确认clean及source不变。

## 14. Commit / stopping point

原 manager提取commit `86cb5f9`保留。最新收口提交精确包含creation恢复、三份相关测试、本报告、历史执行报告的状态补充、架构计划及当前索引。提交SHA在最终handoff及Git历史记录，不为自引用SHA再次修改报告。无git add . / -A。

最终只停在A10-2a。A10整体OPEN，下一阶段A10-2b需要另行授权；不继续A10-2c/A10-3。

## 15. Final verdict

Manager/type-list IMPLEMENTED；业务、版本规则、科学规则、current/history、双peak及导航保持不变。TARGETED / FULL / LINT / TYPECHECK / DIFF CHECK PASS；Stable保护检查PASS。A10-2a完成，A10整体OPEN；停在本阶段，下一阶段A10-2b待owner另行授权。

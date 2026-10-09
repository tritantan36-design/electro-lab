# A10-3 Reaction Template Management Extraction Report

2026-10-09。按 owner 提供的 A10-3 文档执行。实际完成本轮 UI 机械迁出、验证和源码提交，不继承上阶段测试结果。

## 1. Executive Summary

A10-3 REACTION TEMPLATE MANAGEMENT EXTRACTION PASS。反应模板列表、详情表单和高级设置中的默认参数恢复列表已归入独立 reaction-templates UI 子域；父层保留导航、选中模板、确认弹窗和业务协调。A10 overall OPEN，已停在 A10-3。

## 2. Scope / Non-Scope

生产修改仅为 SettingsPageContent 的 composition/import/props 和三个新 UI 文件。相关测试仅维护 settingsPageState，并新增独立真实 browser suite/fixture。

没有修改 calibration、科学计算、默认值定义、模板 ID/schema、LabApi 实现、repository、FE preference 实现、Settings reducer、Calculate routing、Back controller、backup、CSS、文案、图标、字段/按钮顺序、依赖、版本、签名或安全治理。无 Release / Stable promotion / tag / push。

## 3. Starting Git / Source Identity

- START_HEAD：`eb0b1840d1b600a937a8103926a0534955406b14`。
- START_SOURCE_DIGEST：`128bdcde7b04b0984fc6b1284393cc94e67891a6eefd89236213c3d33fab7d45`。
- Canonical 格式：electrocatalysis-source-v2-lf，由 scripts/release-metadata.mjs 的 sourceDigest 重新实测。
- Git log -20 中 A10-2c 两个源码提交和 docs closeout 均存在；worktree/index clean，working/cached diff 和 diff-check 无差异。
- 开始时重新枚举 protected 路径集合，实测 126 files；未以历史数量代替路径集合/hash 证据。

## 4. Original Reaction Template Structure

实际 canonical defaultTemplates 为四个模板，逐个由定义读取，而非假定架构永远只有四个：

| ID | 主产物 | 固定电子数 |
| --- | --- | --- |
| no3-to-nh3 | NH₃ | 8 |
| no2-to-nh3 | NH₃ | 6 |
| no3-to-oxime | 环己酮肟 | 6 |
| no2-to-oxime | 环己酮肟 | 4 |

原 SettingsPageContent 包含模板列表 JSX、TemplateDetailPage、substrateLabel/productLabel，以及 advanced 恢复默认入口/confirmAction。useSettingsPageState 持有 editingTemplate/section；详情只持有本地数值/文本 state，原实现没有 dirty 检测、discard 确认、busy 或同步保存锁。没有套用标曲 session。

实际业务链是：

```text
Template UI → existing LabApi.updateTemplateSettings / restoreTemplateDefaults
            → features/templates/settings 的原 defaults/freeze helpers
            → database/repositories/reactionTemplateRepository.persistReactionTemplate
            → Dexie reactionTemplates.put + getTemplates refresh

FE threshold → 原 readFeRangeThreshold / saveFeRangeThreshold
             → platform/preferences → localStorage
```

模板实际由现有 LabApi 直接协调 helper/repository，未为符合概念图新建 application command/service。

## 5. Extraction Design

```text
SettingsPageContent（owner/组合/导航/恢复确认）
├─ reaction-templates/ReactionTemplateManagement.tsx
│  ├─ ReactionTemplateManagement：列表/header/当前 shortcut 高亮
│  └─ ReactionTemplateDefaultsList：advanced 中的恢复入口纯展示
├─ reaction-templates/ReactionTemplateDetailPage.tsx
│  └─ TemplateDetailPage：原表单/local state/validation/save/JSX
└─ reaction-templates/ReactionTemplatePresentation.ts
   └─ 原 substrateLabel / productLabel：纯文字展示
```

没有额外 UiTypes 文件，因为实际只需内联极窄 props。列表接收 templates、highlightedTemplateId、onOpenTemplate/onBack；默认恢复列表只回传模板；详情接收原 template/onClose/onToast、LabApi.updateTemplateSettings，以及父层传入的原 FE read/save 函数。

新文件没有 SettingsPageContent 反向 import，没有 direct Dexie/repository/localStorage，也没有重新调用 useElectroLab。详情对 hook 的类型引用为 type-only。列表保持原 fragment，不新增 main/card wrapper。

逐段比对：详情从 state 初始化至 return JSX 的完整函数体与原实现相同；两文字 helpers 函数体相同；calibration 的 helper/dispatcher 片段保持相同。新增列表只是原 JSX 的数据/回调 props 桥接，原 map 顺序和 DOM 结构保持。

## 6. State Ownership

editingTemplate、openTemplateEditor、closeTemplateEditor、Settings section 仍由原 useSettingsPageState 持有。confirmAction 和 restore/default 业务调用继续在 SettingsPageContent。没有新 reducer/router/context/store 或第二套导航 owner。

FE 原 lazy initializer `useState(readFeRangeThreshold)` 保留，只将同一个原函数作为 props 传入。局部 state 的变量名、初始化、字段顺序和保存 payload 均未改。

## 7. Read-only Definition Preservation

反应物、产物、主产物、副产物允许性和电子数仍只读。no3-to-nh3 的 NO₂⁻ 副产物 n=2、肟模板可选 NH₃ 的 n=6/8 保持。电子数未纳入 templatePatch。

所有实际模板均由 SSR 和真实 browser 验证 definition section 没有 input/select/textarea；fixed n 与 canonical template 一致。保留禁止 setElectronNumber、电子 NumericRow、curvePatch/标曲编辑混入模板表单的源码守卫。

## 8. Future Default Semantics

原 buildUpdatedTemplateDefaults 只更新允许的未来默认值，增加 version/updatedAt。没有回写已保存实验、parameterSnapshot、resultSnapshot 或 revisions。

真实 browser 修改 no2-to-oxime 稀释默认值为 777，保存/重入可见；其他 reaction 全对象相同，全部历史实验/修订/标曲快照保持。当前草稿遵循原 freezeExistingDraftDefaults：原先无 overrides 时，保存会补入旧模板 defaults 的 parameterOverrides，数值仍用旧默认，不声称原始 draft 对象字节完全不变。测试验证该精确原行为，随后显式 resetInput 创建新实验才采用 777。

fixture 比较 draft 业务字段时仅排除 autosave updatedAt 时钟；records/revisions/curves 不排除字段。

## 9. FE Threshold Boundary

FE preference 与模板数据库不是同一事务。详情继续先 await lab.updateTemplateSettings，再 onToast(response.message)；仅 response.ok 时尝试原 saveFeRangeThreshold，失败回报“模板已保存，但 FE 极差偏好未能保存”，随后关闭详情。不 Promise.all、不补偿回滚 DB、不延后 preference 保存或宣称跨存储原子性。

实际 browser 注入 Storage.prototype.setItem 对 FE key 的一次真实抛错，使用原 preference catch/boolean 和原 LabApi 数据链：模板新值/版本已保存；FE 仍为 2.5；正常成功消息与明确 partial-success 消息都通过 onToast callback 合同捕获；详情关闭、重入模板为 777 / FE 为旧 2.5，history/curves 不变。

fixture 累积传入的 onToast 消息以验证合同，不以 mock LabApi 替代保存，也不认证主 App transient toast 的显示时长。

## 10. Save / Cancel / Restore Behavior

Cancel/Android Back 仍直接丢弃未保存表单，无新增 dirty guard。四个模板逐一修改默认值/FE 后 Cancel、重新进入修改面积后 Android Back，persisted templates、FE/全部 preferences、records/revisions/curves/draft business snapshots 均不变。

原 LabApi “稀释倍数必须大于0”拒绝路径仍停留详情并保留输入；FE 不写。改为合法数值后原保存路径成功。没有重写校验顺序、增加捕获或包装新的数据库失败策略；原 save 不持有 busy/dirty 锁的事实保持。

恢复入口的确认弹窗仍归父层：取消不写，确认恢复只更新该模板 canonical default fields，并按原逻辑增加 version/updatedAt。测试先自定义两个 reaction，恢复一个后另一个和其余 reaction 全对象不变；FE、电解液 preference、curves、records/history、revisions 和既有草稿保持。

## 11. Calculate Shortcut / Back

父层 managementContext.kind/reactionId 仍决定 section、高亮和 backHome；编辑关闭继续回到列表，列表返回仍使用原 onReturnCalculate 或 Settings backHome。

现有 calculateManagementWorkflow 在四反应下验证 shortcut 正确目标、detail/list 两级 Back、返回 Calculate、原 draft 保持及焦点 data-management-return=templates；模板保存仍不将新默认覆盖当前实验输入。ElectroCatalysisApp.returnFromManagement 及原 refreshCalculationSource 完全未改。内部 Settings 返回未被替换为 Calculate 返回，反之亦然。

## 12. A09 Test Maintenance

仅修改实际失效的 settingsPageState：
- 原“父文件包含 lab.updateTemplate”改为新真实详情 UI 的 lab.updateTemplateSettings guard，并增强无 storage/database/new hook owner 守卫。
- 原 function boundary/source slice 改为实际 TemplateDetailPage SSR，按全部 canonical 模板验证 fixed electron output。
- 保留 UI hook 不做 defaults/backup/persistence 的原断言，以及只读/禁止标曲编辑的源码守卫。

原科学、模板 defaults、历史、备份兼容、持久性、Calculate/Back 和标曲测试未删断言/改 skip/only/扩大 timeout。没有修改 A10-2c 的 calibration 源文件或 curve tests。

## 13. Tests / Gates

生产修改前 baseline 分两批运行：
- 9 suites / 125 tests PASS，50.36 s：settingsTemplateDefaults、applicationCommands、calculateManagementWorkflow、phase7eWorkflow、settingsPageState、androidBack、uiContracts、reactionElectrolyteTemplates、backup。
- 4 suites / 73 tests PASS，1.43 s：settingsInformationUi、phase7eProduct、phase7eConsistency、phase7cPersistence。
- 合计实际 13 suites / 198 tests，全部 PASS，包含备份兼容及恢复持久性。

最终 gates：

| Gate | 实际结果 |
| --- | --- |
| 新 browser suite + settingsPageState | 2 files / 14 tests PASS，12.25 s |
| 上述 13 suites + reactionTemplateManagement | 14 files / 206 tests PASS，43.75 s |
| npm test -- --maxWorkers=2 | 72 files / 908 tests PASS，81.16 s |
| npm run lint，最终 full 后独立运行 | PASS，0 errors / 0 warnings |
| npm run typecheck | PASS |
| working / staged diff-check | PASS |
| protected 路径并集 + SHA256 | 126 files，0 unexpected path/hash changes |

新增 reactionTemplateManagement 的 8 项真实测试包括 canonical 四模板逐一 cancel/Back，只读定义、future defaults/旧草稿冻结、新实验采用新值、invalid save/retry、FE partial failure、单模板 restore/确认取消。

开发过程失败如实记录：fixture 的 any-inferred snapshot 导致 TS7006，补充从真实 Window snapshot 合同推导的 Promise 返回类型后通过；fixture render 内更新模块变量被 lint 拦截，改为测试 fixture 的 effect；无 unused-variable 警告。首轮新增 browser 中 6 项因带单位 label 的精确/边界名称选择器等待超时，改为明确字段名称前缀匹配后从头重跑通过；一次中途诊断被取消，不计为 PASS。生产 UI/科学规则未因这些测试错误改变，未扩大 timeout。

严格只改 template UI composition/props 与 tests，shared hooks、routing reducer、Back lifecycle、application、repository、backup 均未改，文档条件下 build/build:mobile/android:debug not mandatory；本轮实际未运行这些构建。没有生成 APK 或 Release。

## 14. Stable Artifact Boundary

开始、实现后、全量验证后重新枚举保护集合并比较路径并集和每文件 SHA256，均实测 126 files、0 unexpected protected changes。集合覆盖 outputs/releases、outputs/apk（含 LATEST_STABLE）、canonical authority、root/tooling locks、package、app metadata/version、security/signing policy。

实际读取 authority 指向的文件再次核验：
- Local Stable：1.0.61 / vc62。
- APK SHA：`37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`，actual match PASS。
- Manifest SHA：`0a89829f2d6f62acb21e758050aa5e630c6da7d190383c4c89081942dce03362`，actual match PASS。
- LOCAL_STABLE_AUTHORITY 与 LATEST_STABLE 镜像逐字节相同。
- Frozen executable：`5b26010ceef4f13f4dc0297c3230c26a59533d3d`。
- Frozen source：`985b0b3805f724a2e1f6b2a7ef17674efa1731578f7e4f35e3bd9501340355dc`。

依赖/版本/签名/安全例外不变，本轮不重新认证 Release readiness。Offline recovery 仍 DEFERRED / PENDING / NOT VERIFIED，不认证 public/immutable Stable distribution readiness。

## 15. Final Git / Source Identity

源码 END_HEAD：`f1875beeffb386b0acc79d98807eb787a60fda24`。

END_SOURCE_DIGEST：`e96b3524a5e483f51bbd65a40500f9be43cae75b231c71edcca61a2c4bef0723`，electrocatalysis-source-v2-lf，提交前后 canonical 实测一致。

该源码提交后 worktree/index clean；随后本报告、CURRENT_DOCUMENTATION_INDEX、POST_1_0_61_ARCHITECTURE_PLAN 用独立 docs-only closeout 精确提交。最终交付核验 worktree/index clean、source digest 同上；最终报告自身 commit 用 git log -1 -- docs/A10_3_REACTION_TEMPLATE_MANAGEMENT_EXTRACTION_REPORT.md 查询，避免自引用 SHA。新开发 identity 不写入 frozen Stable provenance。

## 16. Commit / Stopping Point

实现提交：`f1875be` / refactor: extract reaction template settings ui，精确 8 files：父组合、3 新 UI 文件、settingsPageState、新 browser suite、两个 fixture 文件；cached name-status/diff-check PASS。报告/架构/索引使用后续独立 docs-only commit，不假称 docs 未提交时已 clean。

未使用 git add . / git add -A，没有 tag/push/公开发布。已停止，不进入 A10-4/5。下一阶段 A10-4 必须先做 Electrolyte Template Management Boundary Review，不预设已独立的电解液 UI 一定要再拆，需 owner 另行授权。

## 17. Final Verdict

```text
A10-3 REACTION TEMPLATE MANAGEMENT EXTRACTION PASS
REACTION TEMPLATE UI: EXTRACTED / VERIFIED
READ-ONLY REACTION DEFINITION / FIXED ELECTRON NUMBERS: UNCHANGED
FUTURE DEFAULTS / EXISTING EXPERIMENT HISTORY: UNCHANGED
EXISTING DRAFT FREEZE SEMANTICS: UNCHANGED
FE THRESHOLD STORAGE BOUNDARY: UNCHANGED
SAVE / CANCEL / RESTORE: VERIFIED
CALCULATE SHORTCUT / BACK: VERIFIED
STABLE / DEPENDENCIES / VERSION: UNCHANGED
A10: OPEN
NEXT: A10-4 — NOT EXECUTED
```

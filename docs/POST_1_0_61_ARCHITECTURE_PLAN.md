# Post-1.0.61 Settings Architecture Plan

## 当前维护结论 — A08 / 2026-10-10

当前工程状态仅以 [CURRENT_ENGINEERING_BASELINE](CURRENT_ENGINEERING_BASELINE.md) 为准。**A10 RESOLVED**：Settings shell 保留导航、Calculate context、confirm/file/preview 接线；Home、Calibration manager/type-list/creation/manual/fitted、Reaction templates 及 backup 纯展示已独立；Electrolyte 经审查无需进一步提取。科学规则、事务和业务入口仍是原单一来源。见 [A10 closeout](A10_ARCHITECTURE_REFACTOR_CLOSEOUT_REVIEW.md)，不再执行下方旧路线。

**A11 BASELINE COMPLETE；A11-2 DEFERRED / NOT JUSTIFIED AT EXPECTED NORMAL SCALE**。大历史组/200 点是压力候选，不是日用 blocker；没有新的真实规模/可感知卡顿与明确授权，不实施 cache、memo、virtualization 或 index 改造。A09 IMPROVED / ONGOING / NON-BLOCKING，随相关修改局部维护行为回归，保留科学/事务负例。A08 RESOLVED；offline recovery DEFERRED / PENDING / NOT VERIFIED。下一步正常功能/UI 开发，不继续结构收口或 Release 工作。

## Historical plan and execution journal

以下原定位、OPEN、pending、“仍在大文件”、推荐 A10-1 等均为当时快照，不是当前架构或待执行命令。

## Execution update — A11 measurement / 2026-10-10

**A11 BASELINE COMPLETE / OPTIMIZATION NOT PERFORMED**。真实 App/IndexedDB/headless Chromium 完成 balanced/heavy 100/500/1000 curves 和 5/50/200 points，独立 warm/count/cold-ish 结果。Group 实测 N+G normalize（1000 heavy=1700），detail仅2；大历史组DOM与200点editor/chart是条件性候选，不能据桌面dev数字认证Android表现或强制采用virtualization。见 [A11 性能报告](A11_PERFORMANCE_MEASUREMENT_BASELINE_REPORT.md)及独立复现 harness。A11 MEASURED/BASELINE COMPLETE/OPTIMIZATION DECISION PENDING；只有确认用户规模并后续授权才实施A11-2，本轮停止。A10 RESOLVED、Stable exact authority/provenance及offline pending不变；以下为历史阶段状态。

## Execution update — A10 closeout / 2026-10-10

**A10 ARCHITECTURE REFACTOR CLOSEOUT PASS / A10 RESOLVED**。实际阶段提交、最终依赖方向、业务实现和测试差异独立复核通过；SettingsPageContent 是合理导航/context/confirm/file/preview/data 接线 owner，Calibration/Reaction/Electrolyte/Backup 子域边界明确，恢复链没有被 UI 拆分侵入。静态 runtime 图及含 type-only 图均无循环，没有子文件反向导入父实现；20 suite/318 targeted、72 suite/911 full、lint/typecheck PASS。126 protected 文件路径与 SHA256 原样，Stable exact APK/manifest/provenance 不变。详见 [A10 收尾审计](A10_ARCHITECTURE_REFACTOR_CLOSEOUT_REVIEW.md)。接受宽 props、薄 dispatcher、parent metadata helper 等非阻断结构，不继续拆。A08 OPEN NON-BLOCKING；A09 IMPROVED/ONGOING；A11 OPEN/MEASURE BEFORE OPTIMIZE；offline DEFERRED/PENDING/NOT VERIFIED。下一步建议新功能/UI→按需另行授权 A11 测量→A08 文档；本轮 docs-only 后停止，无构建/发布。以下保留历史规划及阶段状态，不改写旧 OPEN/PASS。

## Execution update — A10-5 / 2026-10-10

**BACKUP / RESTORE UI EXTRACTION PASS**。经边界审查，仅将 data rows/storage counts 与 preview body 迁至 backup/BackupRestorePresentation（两个纯 props 组件）。SettingsPageContent 保留 route/context、fileRef/hidden input、import parse/validation、preview/confirm state、BottomSheet/ConfirmSheet owner、exportJson/restoreBackup 与 toast timing；原三回调、input 与 confirm JSX 对比起点原字节一致。LabApi/useElectroLab、RestoreCoordinator、DraftPersistence、snapshot/replacement、settings/UI compensation 与 platform delivery 都没迁移/改写。242 targeted / 911 full（maxWorkers=2）及静态门 PASS；两个新增真实 Chromium 测试不 mock 核心恢复链。126 protected 文件路径/hash 不变，Stable/provenance 不动，无构建/Release。见 [A10-5 报告](A10_5_BACKUP_RESTORE_UI_EXTRACTION_REPORT.md)。A10-1～5 执行 COMPLETE / READY FOR CLOSEOUT REVIEW；尚未将架构债务标为 RESOLVED，下一步需另行授权 A10 Architecture Refactor Closeout Review。已停止，不进入 A11/A08/新功能或发布；以下保留历史记录。

## Execution update — A10-4 / 2026-10-10

**BOUNDARY REVIEW PASS / NO FURTHER EXTRACTION NEEDED**。ElectrolyteTemplatesPage 持有列表、owner、editor 和确认浮层 UI；ElectrolyteTemplateEditor 是纯受控表单；useTemplatePointerSort 唯一持有 pointer/keyboard/scroll 生命周期。SettingsPageContent 仅 section/Calculate context/六个窄 props 接线，无电解液业务/存储/排序 owner；A–E=NO、F=YES。不新增 Shell/Container/Coordinator，不修改生产源码。仅既有 Chromium suite 增加一项键盘排序回归，原 fixture/owner commands/preferences/Back 保持。168 targeted / 909 full 和 lint/typecheck/diff PASS；126 protected 文件路径与 SHA 无变化，Stable 不动、无构建。见 [A10-4 边界报告](A10_4_ELECTROLYTE_TEMPLATE_MANAGEMENT_BOUNDARY_REVIEW_REPORT.md)。A10 overall OPEN，停止在 A10-4；下一步 A10-5 Backup/Restore UI boundary review 需另行授权，未执行。以下为此前历史规划和阶段记录。

## Execution update — A10-3 / 2026-10-09

反应模板 UI 已在 reaction-templates 子域独立：ReactionTemplateManagement（列表与 shortcut 高亮）、ReactionTemplateDefaultsList（advanced 恢复入口纯展示）、TemplateDetailPage（原表单）和两个纯展示 helpers。SettingsPageContent/useSettingsPageState 仍持有选中模板、内部/Calculate 返回和恢复确认；详情仅显式调用原 LabApi.updateTemplateSettings，并通过父层传入原 FE read/save 函数，无 storage/repository/new hook owner。没有新业务层。future defaults、原 freezeExistingDraftDefaults、固定电子数、历史 snapshot、FE partial-success、restore 和 Back 完全保持。源码 f1875be，206 targeted / 908 full 与静态门 PASS，Stable/provenance 不变。见 [A10-3 报告](A10_3_REACTION_TEMPLATE_MANAGEMENT_EXTRACTION_REPORT.md)。A10 overall OPEN，停止在 A10-3；下一步 A10-4 先做 boundary review，未执行、不预设必须再拆现有独立电解液模块。以下为此前历史规划和阶段记录。

## Execution update — A10-2c / 2026-10-09

Manual 与 Fitted editor 已依次独立迁至 calibration 目录，各有验证后的独立提交（b88508b / 948ddf8）。两个共享表单行在 CalibrationEditorSharedFields；Fitted 专用 CurveFitCard/点草稿/展示 helpers 保持为其文件私有。StandardCurveEditorPage dispatcher 和 curveTypeHelp 仍在 SettingsPageContent，后者通过极窄 getTypeHelp props 桥接；LabApi 显式传入，无父文件反向 import 或新 hook owner。CreationFlow、Manager、Detail、useCurveEditorSession、canonical 科学计算与事务均不变。见 [A10-2c 报告](A10_2C_CALIBRATION_EDITOR_EXTRACTION_REPORT.md)。Manual 全量 899 / Fitted 全量 900 及其他门 PASS，冻结 Stable 无变化。A10 overall OPEN，停止在 2c，未执行 A10-3；以下为历史规划/阶段快照。

## Execution update — A10-2b / 2026-10-09

Owner新文档授权后，从clean e147c0e重新迁出 `calibration/CalibrationCreationFlow.tsx`，不cherry-pick历史b9fd93f、不带入编辑器/shared-fields迁移。只保留两个原UI state与原选择分支，manager持有showCreationFlow及editor handoff，现有组件bridge/Back关闭语义不变。见 [A10-2b报告](A10_2B_CALIBRATION_CREATION_FLOW_EXTRACTION_REPORT.md)。下一阶段A10-2c待另行授权；以下原规划及阶段记录保持为历史快照。

## Execution update — A10-2a / 2026-10-09

Manager/type-list已独立为 `calibration/StandardCurveManagerPage.tsx`，显式组件 props 复用仍留在父文件的 CreationFlow/EditorPage；没有 parent import cycle，state/Back/context与业务调用保持不变。Owner新文档收口为仅 A10-2a，已恢复先前创建流程迁出，撤回未提交的编辑器迁出；后续 A10-2b/2c 未作为当前实现保留。见 [A10-2a 执行报告](A10_2A_CALIBRATION_MANAGER_TYPE_LIST_EXTRACTION_REPORT.md)。A10整体仍OPEN，不自动继续其他阶段；下文为原阶段快照。

## Execution update — A10-1 / 2026-10-09

Owner已授权并执行A10-1：仅迁出设置首页分组展示至 `SettingsHomeSections`，原header、SettingsRow、openSection/openCurveManager回调及所有state/Back/context/modal owners保持原位。执行证据见[A10-1报告](A10_1_SETTINGS_HOME_EXTRACTION_REPORT.md)。下文是原规划时点快照，不代表后续阶段已执行；A10-2a及其他阶段仍待另行授权。冻结Stable及其provenance不变，NO RELEASE WORK / NO VERSION BUMP / NO STABLE MODIFICATION。

2026-10-09。分析与计划，非实现指令；未执行A10重构。依据当前 c094f97 源码、实际模块/调用者/测试及当前标曲UI契约，不以行数减少作为成功标准。

## 1. Current Stable Boundary

1.0.61/vc62 exact APK `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`、原manifest和archive冻结。Stable provenance仍5b26010 / 985b0b38完整身份，见[开发基线](POST_1_0_61_NEXT_DEVELOPMENT_BASELINE.md)。本计划不得重建、重签、换包、晋升、修改authority或扩大发布资格。Offline recovery DEFERRED / PENDING / NOT VERIFIED。

## 2. Current Repository Identity

实测 clean 起点：`c094f97a0adf0448603e08a692358c98fd1d294d`；source digest `8bfb1556151e1db75c8881d56bef97fb93d901b21ede24f5e95ca144ad3d8316`，electrocatalysis-source-v2-lf。之前Stable closeout为ed15a05、promotion为bbc4375；新开发源码已与冻结Stable来源分离。本文及基线/索引提交为docs-only，完整提交后HEAD在最终Git handoff记录。

## 3. Current Settings Architecture

实际结构（箭头对应import/render，非建议中的新模块）：

```text
ElectroCatalysisApp → SettingsPage（alias + StandardCurveEditorPage re-export）
└─ SettingsPageContent.tsx
   ├─ useSettingsPageState：section / template editor / curve manager / backup UI
   ├─ CalculateManagementContext override + return callback
   ├─ StandardCurveManagerPage：group / detailId / editor / creation-flow
   │  ├─ StandardCurveTypePage：current/history，按analyte/peak筛选
   │  ├─ StandardCurveDetailPage（已独立文件，含set-current busy guard）
   │  ├─ CalibrationCreationFlow：type → peak → manual/fitted
   │  └─ StandardCurveEditorPage（仍在大文件，导出供入口/测试复用）
   │     ├─ ManualStandardCurveEditorPage：表单、校验、模型组装、提交
   │     ├─ FittedStandardCurveEditorPage：点草稿、fit、图表、模型提交
   │     └─ useCurveEditorSession（已独立）：dirty / lock / busy / discard
   ├─ TemplateDetailPage：反应定义只读 + 默认高级参数表单
   ├─ ElectrolyteTemplatesPage（已独立）
   │  ├─ ElectrolyteTemplateEditor（已独立纯表单）
   │  └─ useTemplatePointerSort（已独立pointer/keyboard/scroll生命周期）
   ├─ home / data / advanced / diagnostics / about JSX
   ├─ importJson / exportJson / restoreBackup UI协调
   └─ fileRef + backup validation/preview/confirm + reset/default confirm
```

SettingsRow/SettingsSubpageHeader、CalibrationSummaryCard/CalibrationRulesNote、BottomSheet/ConfirmSheet/NumericRow/SingleSelectSheet均已复用。不创建第二套页面header、Back controller或恢复coordinator。

## 4. Responsibility Map

| 实际职责及源码位置 | 归属判断 / 边界 |
| --- | --- |
| SettingsPageContent section override、backHome、提前return editor/manager（约969行起）；useSettingsPageState reducer | 顶层组合/路由协调；UI state，不承担数据事务。 |
| Manager约286行起的group/detail/editor/creation-flow；CreationFlow约138行起的选择state | 标曲子域导航与UI流程，适合保留单一owner后整体迁出。 |
| 两编辑器约367/535行起的state、canSave、partialRows、提示、draftCurve组装 | UI草稿与提交协调混在render中。科学规则调用已有函数；new ID/model adapter仍在UI。可机械迁出，不在同一Phase重写业务分层。 |
| linearRegression/validCurvePoints、单位/date/range校验、nextCurveVersion | UI依赖共享计算/feature规则。不能复制校验；UI候选version不是权威，最终version在transaction内重新分配。 |
| StandardCurveDetailPage的parent查找、来源展示、busy/lock + onSetCurrent | 已独立的展示/交互协调；继续复用，不重复实现。 |
| save/set-current/activate/deactivate/delete command | application/standardCurves单一业务入口，repository事务内决策/写入；不移入子UI。当前设置详情主要暴露保存/切换，不能因command存在新增归档/删除按钮。 |
| TemplateDetailPage约875行起的本地参数与save | UI参数表单/基础完整性检查；模板默认值更新由LabApi协调，feature组装，repository保存。 |
| 模板版本/冻结现有草稿/正值校验及refresh | useElectroLab约588行起仍持有application式协调，非全部已在独立command；此阶段保留，不假称架构已完全收敛。 |
| 电解液save/copy/delete/reorder/reset | 已有纯application/electrolyteTemplates commands，以owner为aggregate边界；hook负责writeJsonPreference、恢复busy保护和state发布，不经过Dexie。 |
| JSON读取/预览/确认/成功失败提示、文件交付 | UI协调 + platform/fileExport；数据validateBackup与RestoreCoordinator不是UI应复制的业务。 |
| 主题/R²/FE阈值、reset、PWA、存储统计和诊断 | 设置UI及偏好；FE阈值在模板UI调用read/saveFeRangeThreshold，与模板数据库保存不是一个原子操作。沿用现有分开成功/失败提示。 |

实际数据链：

```text
标曲UI → LabApi/useElectroLab恢复锁与refresh
      → standardCurveCommands → standardCurveRepository rw transaction → Dexie
反应模板UI → LabApi.updateTemplateSettings/restoreTemplateDefaults
          → features/templates/settings → reactionTemplateRepository → Dexie
电解液UI → pure scoped commands → LabApi.updateElectrolyteTemplates
        → preferences/writeJsonPreference → localStorage + hook state
恢复UI → LabApi.importBackup → RestoreCoordinator
      → pause/drain → snapshot → replaceDatabaseFromBackup(Dexie) → settings(localStorage)
      → UI commit → resume；失败走原DB/settings/UI compensation
备份UI → deliverBackup(LabApi.createBackup) → readDatabaseSnapshot(五表只读事务)
      → createBackupPayload → platform.saveOrShareFile
```

src/viewmodels现有calculate/records/recordDetail/insights模型，不存在独立Settings viewmodel；不为了套层级图新建虚假service。databaseSnapshot/restore代码实际位于features/backup，不在新repository接口；未来UI拆分不顺带搬它们。

## 5. Coupling Hotspots

1. Manager的四个UI state联动：editor优先于detail/group；创建完成写group+editor，编辑退出返回详情，新建退出返回类型页。条件Back注册依赖这些state；变更owner/挂载次序会改变Android返回与草稿寿命。
2. 两编辑器初始化依赖sourceCurve、mode、sourceMode、peak；session通过JSON草稿识别dirty。随意加key或把session置于每次重建的父子边界可能重置initial/lock并丢失未保存状态。
3. fitted points→partialRows/validPoints→linearRegression→chart/fitLine→canSave→draftCurve；R²阈值修改立即走LabApi偏好，而非等保存。不要把它误改为局部延迟提交。
4. TemplateDetailPage同时提交template defaults和FE preference；已存在“模板保存但偏好失败”的区别；不能拆成无错误传播的两个按钮或宣称跨存储事务。
5. 外部managementContext覆盖section，curve shortcut直接进入类型/峰位，electrolyte owner shortcut有不同容器；returnFromManagement会刷新Calculate源并保留草稿。设置内部导航与外部返回不是同一个简单setSection。
6. backupPreview/validation在reducer，confirmRestore/fileRef在组件，实际恢复锁/coordinator/autosave/UI同步在useElectroLab。移动dialog owner或提前卸载会改变恢复反馈；只拆视觉前先保留现有生命周期。
7. 当前列表 `lab.curves.map(curveForDisplay).filter(...)` 先规范化所有曲线，卡片/详情/编辑器也规范化；normalizeStandardCurve带点时调用拟合。此为测量候选，不是本轮证明的卡顿。

SettingsPageContent自身没有直接useEffect；相关effect在useBackLayer、useTemplatePointerSort和useElectroLab（startup/autosave/theme/input同步）。风险是跨组件state/挂载/effect耦合，不能仅凭长文件断言effect循环。全量LabApi props使每个模块依赖过宽；迁出后逐步收窄数据/callback，不创建新hook实例。

## 6. Safe Extraction Points

| Candidate | Coupling | Data risk | UI risk | Test coverage (existing, not newly measured) | Recommended order |
| --- | --- | --- | --- | --- | --- |
| Settings首页分组纯展示，沿用现有row/header | Low | Low | Low–Medium | settingsInformationUi、settingsPageState、phase7eProduct/Workflow、calculateManagementWorkflow | A10-1首个小提交 |
| 标曲类型列表/manager composition | Medium | Low | Medium | calibrationInteractionUi、phase7eWorkflow、calculateManagementWorkflow | A10-2a |
| 标曲创建流程 + manual/fitted editor composition | High | Medium | High | 同上及auditRemediationPhase1Browser/纯科学负例、curveVersionedEditing、standardCurveCommands | A10-2b/2c，各独立提交 |
| Template list/detail | Medium | Medium | Medium | settingsTemplateDefaults、settingsPageState、phase7eWorkflow、calculateManagementWorkflow | A10-3 |
| Electrolyte管理内的list/container组合（页面已独立） | Medium | Medium | Medium–High | reactionElectrolyteTemplates、templatePointerSort、electrolyteTemplateEditor、calculateManagementWorkflow | A10-4，只补剩余职责边界 |
| Backup/data UI composition | High | High | Medium–High | backup、phase7aHardening、phase7cPersistence、auditRemediationPhase1Browser | A10-5最后 |

Data risk表示行为回归影响，不表示这些UI可绕过事务。优先搬无state/业务调用的纯展示；不把“抽到新文件”写成已降低所有风险。

## 7. Deferred High-Risk Areas

不重写useElectroLab、repository、standard-curve transaction、RestoreCoordinator/draft queue、calculation core、兼容层或schema。源码调查未发现必须先重写它们才能提取UI的blocker。旧test-only/helper调用债务另列，未评估完调用者前不删除或改为生产构造入口。

禁止同Phase混合：Calibration UI+repository rewrite；Backup UI+coordinator rewrite；Settings split+schema migration；architecture refactor+dependency upgrade；mechanical extraction+拟合/单位/blank/range规则修改；UI拆分+版本/签名/Stable治理变更。

## 8. Target Architecture

目标名为计划，不表示这些文件已存在：

```text
SettingsPage（稳定import/re-export入口）
└─ SettingsPageContent / thin SettingsShell
   ├─ 现有route/context/shared-dialog coordination
   ├─ SettingsHomeSections（pure data + callbacks）
   ├─ CalibrationManagement
   │  ├─ manager / type-list composition
   │  ├─ reuse StandardCurveDetailPage
   │  ├─ creation flow / manual editor / fitted editor
   │  └─ reuse useCurveEditorSession + Summary/RulesNote
   ├─ ReactionTemplateManagement（list/detail）
   ├─ reuse ElectrolyteTemplatesPage / Editor / PointerSort
   └─ BackupRestoreSection（UI，原coordinator不动）
```

Props=精确数据/callback；local state=本模块纯UI状态；business mutation=现有LabApi/commands。避免从新子模块反向import父SettingsPageContent导致循环；必要时将共享props/types置于同子域type文件，保留StandardCurveEditorPage现有兼容re-export供fixtures/外部调用。共享dialog是否留顶层按生命周期需要决定，不为消除props数量造新的全局store。

## 9. A10-1 ~ A10-5 Roadmap

| Phase | 明确改动 / 不改动 | 验收与停止点 |
| --- | --- | --- |
| A10-1 | 首次只把home的分组列表抽成SettingsHomeSections，接受原openSection/openCurveManager callbacks。已有header/row不重做；section/reducer/managementContext/Back注册/modal owners不搬。诊断/about/advanced不顺带全部迁出。 | 各入口打开原页面、Calculate shortcut返回草稿、浏览器与Android Back层级/焦点不变；0业务/持久化/计算变化。独立可运行提交后停。 |
| A10-2a | 整体迁出manager/type-list；reuse已有detail/summary；type/peak/current/history选择与state owner不变。 | 四入口/双峰隔离、创建上下文、current/history卡进入详情、逐层Back不变。 |
| A10-2b/2c | 先creation flow，再各manual/fitted editor的机械迁出，单编辑器单提交；chart/fit card跟所属editor。保留原共享计算/validation/session及保存adapter，不改save/versioning command。 | 新ID、父版本/保存来源、并发事务分配、busy/double-save/no-change/discard、单位/日期/范围/partial/blank/科学负例全保留。无图表或标准点数据伪造。 |
| A10-3 | 提取模板list/detail；只读反应定义与可编辑默认值边界不变。 | 四模板、固定电子数、future defaults、现有draft/history frozen、FE偏好失败提示；取消不保存。 |
| A10-4 | Electrolyte已独立，先复核职责；若仍值得拆，只迁list/container呈现或纯表单组合，不重新创造管理页。 | owner隔离Oxime/NH₃、默认隐藏/恢复/自定义保留、copy/delete/sort/pointer/keyboard/scroll/busy、Calculate直达与Settings浮层都不变。若没有有效提取点，记录无新增迁移而非为凑文件数重写。 |
| A10-5 | 最后只抽data UI/预览与confirm呈现；初步保留fileRef与import/export/restore callbacks owner，后续是否迁UI state另小步验证。 | replace/五表回滚、partial settings/UI补偿、pause/drain/resume、重复恢复拒绝、失败保留输入、file reset、delivery完成才提示成功；coordinator原封不动。 |

每次Extract→targeted+必要full→diff/source审查→精确commit→停止。上述是路线授权建议，不是本轮执行权限；owner先授权A10-1，之后逐阶段确认。

## 10. A09 Test Strategy

跟随A10，既不大改测试框架也不删失败项。当前具体脆弱点：

- settingsPageState.test.ts用readFileSync固定大文件并按`function TemplateDetailPage`/export边界切片；迁出会误报，应以只读电子定义、点击保存参数、取消无写入的行为断言替换，保留reducer纯测试。
- settingsInformationUi.test.tsx、calibrationInteractionUi.test.tsx以static HTML fragment/正则断言标签嵌套、元素数量与文件源码。语义内容/可访问名称仍有价值；实现路径/闭合标签正则逐模块转为可观察行为，不能把所有文字/UI契约断言都删掉。
- phase7eWorkflow.test.ts有CSS层级/`:scope > *`/nth selectors、exact文字及固定waitForTimeout(100)；优先用role/accessible name、明确DB写入或busy结束条件等待。字号/同一行/规则页尾等实测几何样式是产品契约，仍保留，只避免非契约DOM嵌套依赖。
- phase7dNative.test.ts源码regex中有防删除业务存储/成功后迁移等守卫，不能泛化为“所有source regex都没价值”；Settings拆分不顺带改native suite。
- 浏览器runtime依赖现有Playwright/环境变量/host fallback，计划明确安装运行契约；环境缺失应清晰失败，不skip/only/扩大timeout掩盖。

必保真实production hook与DB回归：curveVersionedEditing的midway insertion rollback、concurrent version、新旧历史快照+backup roundtrip；standardCurveCommands的save/set-current races；phase7cPersistence五表中途故障、旧autosave先完成、settings补偿和paused重复write/restore。保留计算golden、科学单位/范围/双峰负例及备份合法历史兼容。不制造仅test helper通过而生产路径遗漏的假覆盖。

## 11. A11 Measurement Plan

本阶段不运行新性能基准，不memoize/虚拟化/lazy-load、不改bundle warning threshold、Gradle或Vinext版本。现有7I/7J evidence针对Records/Insights链，不能替代Settings曲线大库实测。旧build报告的大chunk、Gradle deprecation/flatDir、Vinext route unknown属于历史实测告警，未冒称本轮新build确认。

未来独立measurement phase：100/500/1000条曲线，混合4组、current/history；点集5/50/200点，叠加history-heavy记录库。使用单独test DB，不触碰用户数据库；记录fixture种子、source/HEAD、硬件/runtime、冷/暖、样本原始值与repeat批次。

测Settings open、curve group list首次/再次render、detail/editor open、group切换与排序，以及存在的筛选行为。当前标曲管理没有search输入；只能测现有group filter，不为性能测试新增产品search。分别统计normalize/linearRegression调用次数、CPU/render commit、median/p95、JS heap；未来Android采样单列，不将host ms当真机SLA。先声明采样方法与预算再跑，不套用Records阈值、不挑最好一轮、不调阈值假绿。

测量再决定按身份缓存、filter-before-normalize、延迟图表或列表策略；必须保持不可变快照/dirty状态、点/单位/范围及统计结果等价。工具链告警另开兼容维护Phase，不与UI extraction混做。

## 12. A08 Documentation Strategy

只维持当前Stable、post-1.0.61基线、架构计划三入口清楚。CURRENT_CALIBRATION_UI_CONTRACT已有合法范围/三层管理的当前说明，旧DESIGN/SETTINGS_PAGE_SPEC冲突已由入口标为historical/superseded；不在本轮重新合并全部旧正文。每个未来Phase更新实际迁出模块图/执行报告，不追改旧SHA、FAIL/PASS或历史污染记录。A08未整体resolved。

## 13. Gate Matrix

| Change scope | Required gates |
| --- | --- |
| 本轮planning/docs only | Git/diff/cached-check、实际authority/14文件hash/源digest不变、仅预期docs精确暂存；不声称重跑全量或性能。 |
| A10-1纯home呈现、state/hooks/route逻辑完全不动 | settingsPageState、settingsInformationUi、phase7eProduct/Workflow、calculateManagementWorkflow等相关UI/browser；typecheck/lint/diff-check；验证原回调/Back/context与导入入口。 |
| A10-2标曲 | calibrationInteractionUi、curveVersionedEditing、standardCurveCommands、auditRemediationPhase1(含Browser)、phase7bSemantics、calculateManagementWorkflow/phase7eWorkflow + 通用门。 |
| A10-3模板 | settingsTemplateDefaults、applicationCommands、calculateManagementWorkflow/phase7eWorkflow、相关Back/browser + 通用门。 |
| A10-4电解液 | reactionElectrolyteTemplates、electrolytes、templatePointerSort、electrolyteTemplateEditor、calculateManagementWorkflow/相关browser + 通用门。 |
| A10-5备份 | backup、phase7aHardening、phase7cPersistence、auditRemediationPhase1/Browser、生产hook恢复路径 + 通用门，且触发完整门。 |
| 任一shared hook、routing、application service、repository或backup改动（含生命周期/挂载影响） | 额外 full npm test -- --maxWorkers=2、build、build:mobile、android:debug；native Back/IME/SafeArea专项按影响补入。 |

“通用门”=targeted UI + 相关application + 相关browser + typecheck/lint/diff-check，全部需要真实exit/证据。若A10-1变成新router/reducer或Back生命周期调整，必须升级完整门，不能仍称pure shell轻门。Android Debug是开发验证包，与冻结Stable分离；无assembleRelease/Stable promotion，除非另一个明确Release阶段授权。

## 14. Commit Strategy

每个提交buildable/testable/behavior-equivalent；精确stage脚本指定文件，不git add .或-A。推荐：`refactor: extract settings home presentation`（A10-1），`refactor: extract calibration manager ui`、`refactor: extract manual calibration editor ui`、`refactor: extract fitted calibration editor ui`（A10-2小步），再template/electrolyte/backup各独立提交。实际名字服从改动范围，不一个“refactor settings”混几千行。

先写/确认行为baseline；提取过程中保持稳定export与兼容入口，no-skip/no-only；门不通过先修该提取，不顺带升级依赖或放宽科学规则。回滚以单个精确commit为粒度，保留用户其他工作。UI图表提取不同时做code splitting性能优化。

## 15. Recommended Next Action

**RECOMMEND START A10-1**，但只在owner明确授权后执行纯Settings首页分组展示提取。

理由：频繁标曲/模板迭代已经使文件拥有多种职责；已有reducer、独立detail/editor session/电解液模块及真实workflow/事务负例，使小步验证可行。先纯home展示可建立提取/回归流程，避免先碰耦合高的editor或恢复链。近期具体新功能需求尚未确定，因此不预先增加router/store/service或跳到A10-2/A10-5。

完成标准：模块业务入口单一、修改影响更小、行为覆盖不降低、可独立回滚，不是行数下降。本阶段仅计划完成：A10仍OPEN / READY FOR PHASED REFACTOR；A09跟随，A11先测量，A08低优先级。NO RELEASE WORK / NO VERSION BUMP / NO STABLE MODIFICATION。

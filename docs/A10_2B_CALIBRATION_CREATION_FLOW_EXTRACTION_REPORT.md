# A10-2b Calibration Creation Flow Extraction

2026-10-09 — **A10-2b CALIBRATION CREATION FLOW EXTRACTION PASS**。

## 1. Executive summary

仅将 CalibrationCreationFlow 迁至 calibration 子域，复用现有 props 类型和 manager component bridge。编辑器、versioned editing、保存事务、科学规则、UI与导航语义不改。

## 2. Scope / non-scope

生产改动只有 SettingsPageContent.tsx 和新增 calibration/CalibrationCreationFlow.tsx。Manual/Fitted Editor、dispatcher、fit card、shared fields、session、manager、repository、application、Dexie、backup及计算模块没有修改或迁出。未新增 router/context/store/cache/lazy-load。

## 3. Starting Git / source identity

实测 clean START_HEAD `e147c0e9a7d75d06496e4ac75d827ade993b0825`；START_SOURCE_DIGEST `edfa66c7d282834150a528c454d8d58abe7cd6d5f065c8ef3ea40cfabf6e7235`，electrocatalysis-source-v2-lf。实际 HEAD比文档示例3edb8b2多一个docs-only身份补充提交；A10-2a完整存在。Git log/status、unstaged/staged name-status和diff-check已实际读取，开始时无owner未提交修改。

本轮从当前源码重新提取，未 cherry-pick b9fd93f，未恢复旧未完成工作树，未带入历史 manual/shared-fields 迁移。

## 4. Original creation flow structure

Props：initialType / initialPeak / onComplete / onClose；本地state仅type、oximeNmrPeak，以对应initial值或null初始化。分支顺序：未选type→类型选择；Oxime未选peak→峰位选择；其余→manual/fitted创建方式。sourceMode不持有持久化状态，仅在选择时传给onComplete。

## 5. Extraction design

迁出原组件函数体；签名复用已有 CalibrationCreationFlowProps，新增export/import。保留state变量、分支、标签、说明、默认值、选择后的return false及回调顺序。父文件移除原函数并import独立组件，仍以同名稳定引用传递CreationFlow prop。未新增UI helper或调整视觉。

## 6. Circular dependency handling

SettingsPageContent→独立CreationFlow→SingleSelectSheet；manager仍消费父组件提供的CreationFlow/EditorPage。CreationFlow只import React、共享选择浮层及domain/UI type；不反向import父文件、editor或manager，不创建useElectroLab实例。

## 7. State ownership

showCreationFlow仍由manager持有，group/detail/editor所有权不动。独立CreationFlow仍只持有type/peak UI state。单一onComplete传递创建目标，由原manager组装editor上下文，保存/version allocation仍在原editor/command/repository。

## 8. Back / navigation preservation

实际原代码没有“返回上一创建步骤”的wizard state；SingleSelectSheet通过BottomSheet共用overlay Back/focus注册，onClose关闭整个创建浮层，留在manager/type页，重新打开重新初始化选择。按文档“以实际实现为准”保持这个行为，不新增多步Back路由。

新增真实浏览器测试逐一从type/peak/mode步骤Escape关闭，再次打开必须从type选择开始。editor未改动的返回逻辑仍回到创建目标group；Calculate通过原Back controller逐层返回调用方并恢复焦点/草稿。主机浏览器/Back自动回归不是新增Android真机验收。

## 9. Analyte / peak / mode preservation

新增8例overview创建回归：NH3、NO2、Oxime 1.35、Oxime 1.95各自manual/fitted。核对实际步骤、标题、类型、峰位aria-pressed且另一峰未选；manual斜率空白，fitted标准点空白。未保存返回后曲线及实验记录快照相同。

## 10. Editor handoff preservation

原onComplete shape `{type, sourceMode, oximeNmrPeak}`不变，manager原代码随后关闭flow、更新group、组装 `{...selection, mode: "new"}`。新建不传sourceCurve/parent，无版本来源提示；不改变editor初始化、保存adapter或科学校验。

新增Calculate creation两例分别验证1.35/manual和1.95/fitted：直接从目标group进入mode选择而非重新选type/peak，进入正确峰位editor，未保存Back至group及Calculate，完整draft和曲线快照不变。

## 11. Versioned editing separation

加强既有current/history editing浏览器测试：详情“基于此修改”直接进入“修改标曲”，没有creation dialog，并显示原版本提示；继续执行原no-change、dirty cancel/discard、失败/重试、双击保存、新ID及历史快照测试。新建与versioned editing保持两条路径。

## 12. Tests / gates

生产修改前 targeted baseline：11文件 / 167测试 PASS，exit 0；62.28 s。

迁出及新增回归后 targeted：11文件 / 178测试 PASS，exit 0；88.83 s。包括calibrationInteractionUi、curveVersionedEditing、standardCurveCommands、auditRemediationPhase1及Browser、phase7bSemantics、calculateManagementWorkflow、phase7eWorkflow、androidBack、settingsPageState、uiContracts。

Full `npm test -- --maxWorkers=2`：71文件 / 898测试 PASS，exit 0；119.49 s。lint / typecheck PASS，exit 0、无新增warning；diff-check及精确staged diff-check PASS。

仅修复uiContracts中受提取影响的创建步骤源码绑定：改为独立组件的真实SSR类型/峰位/mode契约、阶段条件与manual/fitted标签；manager SSR也改用真实CreationFlow，不使用空占位组件。未删科学/UI契约、skip/only、改超时或mock掉production hook。新增共11例真实浏览器测试。

函数体逐段对比PASS：CreationFlow自state初始化至返回保持完全一致；从起点父文件移除旧flow并增加import后，其余内容（含editors、fit/helpers/save）与当前父文件一致，仅空行归一化。manager、props/types、shared Back及业务模块未改。

按文档Build gate，本轮纯creation composition/props/types/tests，不改shared hook、routing、Back lifecycle architecture、application/repository/backup，因此build/build:mobile/android:debug不强制且未执行。无assembleRelease、signing、Release Preparation或promotion。

## 13. Stable artifact boundary

重新枚举当前outputs/releases和outputs/apk全部文件，加authority、package/两份依赖lock、appMeta及签名/安全关键政策，共126文件；前后路径集合和SHA256全部相同，0新增/删除/字节变化。该集合按本轮真实文件采集，不依赖历史“125”数量。

Stable仍1.0.61/vc62：APK SHA256 `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`；manifest SHA256 `0a89829f2d6f62acb21e758050aa5e630c6da7d190383c4c89081942dce03362`。

Authority/LATEST_STABLE和archive未修改；原archive为 `outputs/releases/1.0.61-vc62-2026-10-09-local-stable-37936e2db212/`。冻结executable commit `5b26010ceef4f13f4dc0297c3230c26a59533d3d`和source `985b0b3805f724a2e1f6b2a7ef17674efa1731578f7e4f35e3bd9501340355dc`不变。没有版本、依赖或签名治理修改，未生成APK/tag/push/public release。

Offline recovery继续DEFERRED / PENDING / NOT VERIFIED，不认证public/immutable Stable distribution readiness。

## 14. Source identity after change

END_SOURCE_DIGEST `19e2981b77c7ebeef425e440d057771ed975915031f6d59cde274c327165a6e8`，electrocatalysis-source-v2-lf；提交后再次实测。开发身份变化不覆盖冻结Stable来源；docs不参与源码摘要。

## 15. Commit / stopping point

精确提交新CreationFlow、父文件、三份相关测试、本报告、当前索引和架构计划，共8文件；不git add . / -A。提交名 `refactor: extract calibration creation flow`。END_HEAD由Git历史与最终handoff记录，不为报告自引用SHA改源码。

停在A10-2b，不继续Manual/Fitted迁出或A10-3/4/5。A10整体OPEN，A10-2c待另行授权，届时再判断manual/fitted独立执行边界。

## 16. Final verdict

CreationFlow IMPLEMENTED；Manual/Fitted / dispatcher / versioning / science UNCHANGED / NOT EXTRACTED；目标及峰位隔离、mode/Back/shortcut/versioned separation VERIFIED。BASELINE / TARGETED / FULL / LINT / TYPECHECK / DIFF CHECK / STABLE PROTECTION PASS。A10整体OPEN；停在A10-2b，下一阶段A10-2c待owner另行授权。

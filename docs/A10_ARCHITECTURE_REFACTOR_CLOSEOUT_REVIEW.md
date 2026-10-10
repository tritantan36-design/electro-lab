# A10 Architecture Refactor Closeout Review

日期：2026-10-10。范围：A10-1～A10-5 的当前源码、提交历史、测试与冻结产物；READ / VERIFY / DOCUMENT。本轮不修改生产源码或测试，不执行构建、发布或后续阶段。

## 1. Executive Summary

**A10 ARCHITECTURE REFACTOR CLOSEOUT PASS / A10 RESOLVED**。

逐阶段核对报告、实际 Git diff、最终模块和测试后，Settings 顶层保留合理导航与跨域协调，子域有明确 state/hook owner，科学算法和持久化业务保持单一来源。未发现静态循环、恢复 owner 复制、子 UI 存储越界或实质测试弱化。新跑专项 20 文件 / 318 测试及全量 72 文件 / 911 测试、lint、typecheck 全部 PASS。126 份 protected 文件的路径集合与 SHA256 不变；Stable exact APK 和 manifest 实读校验通过。

本结论是当前开发源码的架构收尾，不将开发源码当成现有 APK provenance，也不认证新的 Release、真机验收、安全审计或公开分发准备度。

## 2. A10 Phase Matrix

| Phase | Result | Production scope | State owner changed? | Business logic changed? | Stable impact |
|---|---|---|---|---|---|
| A10-1 | PASS / COMPLETE | SettingsHomeSections 纯首页展示；f2973b5 | 否 | 否 | 无 |
| A10-2a | PASS / COMPLETE | Manager/type list；86cb5f9，范围收口 3edb8b2 | 原 manager state 随组件迁出，未新增 owner | 否 | 无 |
| A10-2b | PASS / COMPLETE | CalibrationCreationFlow；b6fc3e6 | 原 type/peak UI state 随组件迁出 | 否 | 无 |
| A10-2c | PASS / COMPLETE | Manual b88508b / Fitted 948ddf8；共享受控字段 | 原表单随组件迁出，session 未改 | 否 | 无 |
| A10-3 | PASS / COMPLETE | reaction-templates 列表、详情、展示 helper；f1875be | 父层选中/确认不动，原详情本地 state 随迁出 | 否 | 无 |
| A10-4 | BOUNDARY REVIEW PASS / NO FURTHER EXTRACTION NEEDED | 既有 Page/Editor/PointerSort 已独立；18562a5 仅新增回归/文档 | 否 | 否 | 无 |
| A10-5 | PASS / COMPLETE | BackupRestorePresentation 两个 props-only 组件；8d8d73c | 否，file/preview/confirm 留父层 | 否 | 无 |

依据为七份 A10 专项报告及 `ef0c747..8d8d73c` 实际源码/测试差异，非继承 PASS 字样。A10-2 早期创建流程迁移 b9fd93f 曾被后续窄范围要求恢复；A10-2a 的历史纠偏保留，A10-2b 从 e147c0e 再独立实施，不把早期暂态算作最终范围。

## 3. Current Git / Source Identity

开始时 HEAD：`8d8d73c734ca03c1ac227e9098641aff77ff1dce`。已读取 log -30、status、unstaged/staged name-status 和 diff --check；worktree/index clean，A10-5 在真实历史中。

本轮重新计算的 canonical development source：

```text
electrocatalysis-source-v2-lf
cee026d2dab57077c4badb7cd2a086cf92211b63ad27ab005176bbd1bcfea496
```

复核后 source 相同。本轮只精确提交本报告、CURRENT_DOCUMENTATION_INDEX、POST_1_0_61_ARCHITECTURE_PLAN 三份文档；不使用 add-all。收尾 commit 的完整 SHA 由实际 Git 提交返回，不在提交自身中伪造自引用 SHA。

## 4. Final Settings Architecture

下列是组合/owner 关系，不表示所有节点都互相直接 import：

```text
SettingsPage → SettingsPageContent
├─ SettingsHomeSections
├─ Calibration
│  ├─ calibration/StandardCurveManagerPage
│  ├─ calibration/CalibrationCreationFlow
│  ├─ StandardCurveEditorPage（父文件薄 dispatcher）
│  │  ├─ calibration/ManualStandardCurveEditorPage
│  │  └─ calibration/FittedStandardCurveEditorPage
│  ├─ calibration/CalibrationEditorSharedFields / CalibrationUiTypes
│  └─ StandardCurveDetailPage / useCurveEditorSession
├─ reaction-templates
│  ├─ ReactionTemplateManagement / ReactionTemplateDefaultsList
│  ├─ ReactionTemplateDetailPage（导出 TemplateDetailPage）
│  └─ ReactionTemplatePresentation
├─ ElectrolyteTemplatesPage
│  ├─ ElectrolyteTemplateEditor（controlled）
│  └─ useTemplatePointerSort
└─ backup/BackupRestorePresentation
   ├─ BackupRestoreSection / BackupPreviewContent（props-only）
   └─ parent file / preview / confirm lifecycle
      → 原 LabApi → canonical restore/persistence chain
```

## 5. SettingsPageContent Final Responsibilities

合理保留：顶层 section/reducer、Calculate management context、Back/caller 返回、恢复母版与备份的共享确认/toast、LabApi/data 接线、fileRef/hidden input、导入 parse/validator 调用、preview/confirm orchestration、exportJson/restoreBackup 回调。小型 advanced/diagnostics/about 展示和 editor dispatcher、curveTypeHelp 元数据 helper 也仍在父文件。

Manager 通过稳定 EditorPage/CreationFlow component props 复用子组件；getTypeHelp 是窄元数据桥接，不是业务第二 owner。上述是导航/跨域协调而非标曲、排序或恢复算法实现，判定 **THIN / REASONABLE COORDINATION OWNER**。成功不以父文件行数为依据。

## 6. Dependency Direction / Circularity

用 TypeScript AST 与项目 tsconfig 解析本地 import/export，枚举 src（排除 tests）及 app：121 个生产 TS/TSX 文件，以 20 个 Settings 文件为根。runtime 静态图可达 79 文件，0 循环；含 type-only 边可达 81 文件，0 循环。子模块反向 import SettingsPageContent：0。另经定向检索确认无借父实现建立隐式反向依赖。

允许的 sibling 关系是共享 UI/types/session 和规范业务 helper；没有不相关子域的 state/存储耦合。此结论限定本地静态依赖与所测工作流，不声称穷举第三方包内部或所有动态运行时依赖。

## 7. Business Logic Single-Source Review

| 功能 | Canonical production owner | 实现数量 / UI 使用 |
|---|---|---|
| 数值线性回归 | statistics/regression.ts | 1 数值内核；UI 不复制 OLS |
| 标曲回归适配 / validCurvePoints | calculations/standardCurve.ts | 各 1；linearRegression 适配器调用 statistics 数值内核并加领域诊断 |
| normalizeStandardCurve / nextCurveVersion | features/standardCurves/curves.ts | 各 1；UI 展示/草稿调用，提交事务仍分配真实版本 |
| 标曲保存/版本事务 | application/standardCurves/standardCurveCommands.ts | saveStandardCurveCommand 1 |
| future defaults 构造/恢复/草稿冻结 | features/templates/settings.ts | 各 helper 1；hook 原 restoreTemplateDefaults 回调调用它们 |
| 电解液 replace/save/copy/delete/reorder/restore | application/electrolyteTemplates/electrolyteTemplateCommands.ts | 各命令 1 |
| validateBackup | features/backup/backup.ts | 1 |
| RestoreCoordinator | features/backup/orchestration.ts | 1 class，原应用 hook owner |
| replaceDatabaseFromBackup | features/backup/restore.ts | 1 |
| restoreSettingsSnapshot / restoreBackupSettings | features/backup/settingsRestore.ts | 各 1，原补偿链 |

检索确有两个名为 linearRegression 的函数声明，但分别是数值内核和调用它的标曲领域适配器，非两份算法。Fitted 私有 fitForDisplay 仅委托领域适配器；curveForDisplay 委托 normalize 后恢复展示用原范围/R²空值，不是第二套 normalize。

`ef0c747..HEAD` 在 hooks/application/statistics/calculations/features/database/navigation/platform、既有 session/pointer hook、app/scripts/package/locks/tooling 范围无差异。AST 函数体对照也确认迁出的完整 Manual/Fitted、创建流程、类型页、模板详情、拟合展示 helpers 和父层 import/export/restore 回调语义保持；getTypeHelp 改名/props 和组件桥接属于预期组合差异。

Settings 子 UI 未检出 Dexie/repository/localStorage/RestoreCoordinator/DB replacement 直接访问。Manager CSV 下载使用既有 export helper，不是数据库访问。LabApi 由父 props 传入，type-only hook 引用不创建 hook owner。

## 8. State / Hook Ownership Review

| 领域 | Owner | 复核结果 |
|---|---|---|
| 应用数据 | ElectroCatalysisApp 唯一 useElectroLab 调用 | 1 call site，无子页新实例 |
| Settings route/selected template/confirm | SettingsPageContent + useSettingsPageState | reducer hook 1 call site |
| 标曲 manager | Manager 的 group/detail/editor/creation state | 父层不复制 |
| 标曲创建 | CreationFlow type/peak state | 不持久化，不复制 manager |
| editor | Manual/Fitted 各本地 form + 原 session | 2 call sites，互斥 editor 各 1 session |
| 反应详情 | TemplateDetailPage 本地 form；父层选中/恢复确认 | 与 LabApi/独立 FE preference 边界不变 |
| 电解液 | Page selectedOwner/editor/confirm；受控 Editor | PointerSort 唯一 1 call site |
| 备份 | 父层 input/preview/confirm；原 hook 持有协调器 ref | 无第二恢复 owner |

RestoreCoordinator 由原 hook 的 ref 持有；不把 `useRef(new ...)` 初始化表达式可能随 render 求值误写为“整个生命周期只构造一次”。本轮没有改动其实现。

## 9. Calibration Closeout

当前/历史→详情→Back、双肟积分峰 1.35/1.95 独立导航、8 组创建目标、new 与 versioned edit、dirty/discard/cancel、真实保存失败与 retry、同 tick 双点击保存保护、图表/拟合统计与版本 parent 都有专项及真实 Chromium 工作流覆盖。完整 editor 迁出保留 session/保存事务，不重写科学参数或 blank 规则。**ISOLATED / VERIFIED**。

## 10. Reaction Template Closeout

只读定义/固定电子数、未来默认值、已有 draft/history freeze、单模板恢复、独立 FE preference 写失败的 partial-success、返回与 Calculate 管理上下文均验证。详情仅调用原 updateTemplateSettings，FE read/save callback 显式注入；新增 fixture 使用真实 useElectroLab/Dexie 和实际 preference 故障，不 mock 核心保存链。**ISOLATED / VERIFIED**。

## 11. Electrolyte Closeout

既有 Page/controlled Editor/PointerSort 边界足够，无需 forwarding-only shell。owner 隔离、add/edit/copy/delete、隐藏默认/restore、持久化排序、pointer cancel/键盘排序、Settings/Calculate 返回在相关 suite 通过。父层仅 route/context/entry 桥接。**ALREADY SUFFICIENTLY ISOLATED / VERIFIED**。

## 12. Backup / Restore Closeout

纯 props 展示独立，file input/preview/confirm/overlay owner 留父层。导出必须 delivery 成功后才报成功；真实 delivery failure 无假成功，preview Back/confirm cancel 无写入，恢复后同文件可再次选择。pause/drain、重复恢复拒绝、事务回滚、DB/settings compensation 和 Back/dialog 优先级由 backup/phase7a/phase7c/audit 浏览器与单元测试覆盖，本轮全部通过。核心 coordinator/persistence 原实现无 diff。**PURE UI ISOLATED / CRITICAL RECOVERY CHAIN UNCHANGED**。

## 13. A09 Test Maintenance Review

检查 A10 各提交测试差异：无新增 skip/only，没有发现提高既有超时或删除关键负例。新 browser case 的超时不等于放宽旧门；原场景仍保留。不用删光 source tests 来表示完成。

| Test change | Old style | New style | Coverage |
|---|---|---|---|
| settingsPageState | 从父源截取模板函数 | 真实详情 SSR + 无 storage/hook guards | stronger |
| uiContracts / calibrationInteractionUi | 部分父文件字符串定位 | Manager/Creation/Editor SSR + 保留业务/架构 guards | same/stronger |
| androidBack | 父文件统计两个 session | 当前两个 editor 总计两个 session，保留 Back guard | same |
| phase7eWorkflow | 原拟合/导航工作流 | 新增目标、Escape、dirty/discard、快照；双点击替代单点击保存 | stronger |
| calculateManagementWorkflow / calibration browser | 原快捷入口 | 追加双峰详情/草稿、实际保存故障/retry | stronger |
| reactionTemplateManagement | 原领域单测及源检查 | 8 项真实 browser 测试 + DB/prefs/draft 快照 | stronger |
| phase7dInteraction | 原 pointer 场景 | 保留原例，增加 keyboard sort | stronger |
| auditRemediationPhase1Browser / backup | 原真实恢复故障回归 | 原例保留，增加 delivery failure、cancel/reselect | stronger |

架构约束类 source guards（无直接 storage、单 owner、禁用 API）仍有价值；将依赖父文件位置的脆弱断言替换为渲染/行为证据不构成削弱。未发现大规模 fixture mock 核心链。A09 **IMPROVED / ONGOING NON-BLOCKING**，不宣称一般测试维护永久完成。

## 14. Targeted / Full Gates

均为本轮新跑，非引用阶段历史结果：

| Gate | 实际结果 | 时间 | Exit |
|---|---|---|---|
| closeout targeted（下列 20 suite） | 20 files / 318 tests PASS | 52.61 s；17:38:29 开始 | 0 |
| npm test -- --maxWorkers=2 | 72 files / 911 tests PASS | 96.03 s；17:40:08 开始 | 0 |
| npm run typecheck | PASS | 未记录精确总耗时 | 0 |
| npm run lint | PASS | 未记录精确总耗时 | 0 |
| git diff --check / staged --check | PASS；staged 仅本报告与两个索引/计划文档 | 不适用 | 0 |

Targeted：settingsPageState、settingsInformationUi、calibrationInteractionUi、curveVersionedEditing、standardCurveCommands、reactionTemplateManagement、settingsTemplateDefaults、reactionElectrolyteTemplates、electrolyteTemplateEditor、templatePointerSort、phase7dInteraction、backup、phase7aHardening、phase7cPersistence、auditRemediationPhase1、auditRemediationPhase1Browser、calculateManagementWorkflow、phase7eWorkflow、androidBack、uiContracts。

无生产代码修改，因此本阶段不跑 build/mobile/android:debug/Release，不生成新 APK。

## 15. Stable Artifact Boundary

前后重新递归枚举 outputs/releases、outputs/apk，及 authority/package/root+tooling locks/appMeta/signing/security policy：**126 文件，路径集合与 SHA256 0 变化**。authority 与 LATEST_STABLE 镜像原字节相等。独立读取实际产物计算：

```text
Local Stable: 1.0.61 / vc62
APK SHA256: 37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a
Manifest SHA256: 0a89829f2d6f62acb21e758050aa5e630c6da7d190383c4c89081942dce03362
Frozen executable: 5b26010ceef4f13f4dc0297c3230c26a59533d3d
Frozen source: 985b0b3805f724a2e1f6b2a7ef17674efa1731578f7e4f35e3bd9501340355dc
Archive: outputs/releases/1.0.61-vc62-2026-10-09-local-stable-37936e2db212/
```

安全 exception 原字节保留，不以本次 lint/test 冒充 fresh security audit。未 rebuild/resign/version bump/tag/push/publish；现有 exact-artifact acceptance 不移用为开发源码验收。

## 16. Residual Non-Blocking Debt

接受残余：LabApi props 较宽、dispatcher/curveTypeHelp 仍父层、manager 稳定 component bridge、少量父层信息展示；owner 清晰，无需为拆文件继续拆。

A08 broader documentation：OPEN / NON-BLOCKING；A09 一般维护继续；A11：OPEN / MEASURE BEFORE OPTIMIZE。Offline recovery：DEFERRED / PENDING / NOT VERIFIED；不认证 public/immutable Stable distribution readiness。均不是本次 A10 blocker。

## 17. A10 Status Decision

全部阶段完成/边界 review PASS；顶层职责合理、静态无循环、无业务复制/存储越界/新双 owner、测试无实质弱化、核心工作流 PASS、Stable 不变。**A10 RESOLVED**。这是有范围的架构债务关闭，不是“所有代码均已迁走”或整个产品无风险声明。

## 18. Final Verdict

```text
A10 ARCHITECTURE REFACTOR CLOSEOUT PASS
A10: RESOLVED
SETTINGS TOP-LEVEL: THIN / REASONABLE COORDINATION OWNER
CALIBRATION: ISOLATED / VERIFIED
REACTION TEMPLATE: ISOLATED / VERIFIED
ELECTROLYTE TEMPLATE: ALREADY SUFFICIENTLY ISOLATED / VERIFIED
BACKUP / RESTORE: PURE UI ISOLATED / CRITICAL RECOVERY CHAIN UNCHANGED
BUSINESS LOGIC: SINGLE-SOURCE / NO ACCIDENTAL DUPLICATION
CIRCULAR DEPENDENCY: NONE FOUND (local static graph scope)
TEST MAINTENANCE: NO MATERIAL COVERAGE WEAKENING
STABLE: UNCHANGED
A08: OPEN / NON-BLOCKING
A09: IMPROVED / ONGOING NON-BLOCKING
A11: OPEN / MEASURE BEFORE OPTIMIZE
OFFLINE RECOVERY: DEFERRED / PENDING / NOT VERIFIED
```

下一步建议优先级：新功能/UI 开发 → 如有需求并单独授权的 A11 性能测量 → A08 文档整理。本轮停止，不自动测量或优化。

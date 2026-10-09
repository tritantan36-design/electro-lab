# A10-2 Calibration UI Extraction

## Current scope correction — 2026-10-09

Owner随后提供明确限定 A10-2a 的文档并要求继续。按最新指令，已将 A10-2b 的创建流程迁出恢复为原位置，未提交的 manual/shared-fields 迁出已撤回；最终只保留 manager/type-list。`86cb5f9` 和 `b9fd93f` 仍保留真实历史，不 reset/rewrite。下文 A10-2b PASS 是当时执行快照，不代表当前实现仍迁出该模块。当前最终依据见 [A10-2a 专项报告](A10_2A_CALIBRATION_MANAGER_TYPE_LIST_EXTRACTION_REPORT.md)；停在 A10-2a，后续需要另行授权。

2026-10-09。Owner授权“执行 A10-2”；按原计划分步迁出并独立验证/提交，不执行 A10-3，不构建 Release，不改 Stable。

起点 clean HEAD `f2973b52b635d25acb0b74c2361c99cbd350531f`，source digest `f41c061c40538bcf3f3dd66f517439061a6a46eca1ce6f0b1976cee2a8b92909`。

## A10-2a — manager / type-list — PASS

迁出 `calibration/StandardCurveManagerPage.tsx`，原 group/detail/editor/creation-flow 的 state owner、分支次序、Back 注册和 current/history / type/peak 筛选逻辑保持不变。复用现有 DetailPage / SummaryCard / RulesNote / SettingsRow；共享 props 类型放入 CalibrationUiTypes.ts，LabApi 为 type-only 导入，未实例化新 hook。

为避免迁移中循环依赖，暂以组件 props 接入父文件原 EditorPage / CreationFlow，组件引用稳定，无 key 或新 state；后续迁出后移除过渡连接。函数体回移对比（只反转 export 和组件引用适配）与迁移前完全一致。

首轮迁移检查发现过渡 CreationFlow 引用未替换，TypeScript/lint及浏览器报错；已修复。旧浏览器测试进程终止后全新重跑，未用旧进程结果充当成功。

验证：9文件 / 146测试 PASS；包含 calibrationInteractionUi、curveVersionedEditing、standardCurveCommands、auditRemediationPhase1及Browser、phase7bSemantics、calculateManagementWorkflow、phase7eWorkflow、androidBack。typecheck / lint / diff-check PASS。既有事务中途失败、并发版本、科学负例和浏览器入口/草稿回归保留；无 skip/only 或超时放宽。

提交 `refactor: extract calibration manager ui`，精确文件由 Git 历史记录。此时后续创建流程及编辑器迁出尚未执行。

## A10-2b — creation flow — PASS

迁出 `CalibrationCreationFlow.tsx`，移除 manager 的过渡 CreationFlow prop，直接复用独立组件。state初始化、类型→峰位→创建方式、选择后返回 false 与关闭回调逐字保持；没有重建 wizard/router。回移函数体对比完全一致。

验证：calibrationInteractionUi、phase7eWorkflow、calculateManagementWorkflow、auditRemediationPhase1Browser，4文件 / 55测试 PASS；typecheck / lint / diff-check PASS。精确提交 `refactor: extract calibration creation flow`。此步骤结束时 manual/fitted 仍未迁出。

## Immutable boundary

当前 Local Stable 仍 1.0.61 / vc62，APK SHA256 `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`，原 manifest / authority / archive / executable provenance 不变。后续步骤完成后追加实测保护检查及验证，不回写旧历史报告。

Offline recovery继续 DEFERRED / PENDING / NOT VERIFIED；不认证 public / immutable distribution readiness。无版本、签名、依赖、计算、schema、repository 或备份恢复逻辑修改。

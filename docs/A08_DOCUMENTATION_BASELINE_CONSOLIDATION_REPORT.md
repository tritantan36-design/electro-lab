# A08 Documentation Baseline Consolidation Report

2026-10-10 · docs-only · A08 PASS / RESOLVED。

## 1. Executive Summary

建立 [CURRENT_ENGINEERING_BASELINE](CURRENT_ENGINEERING_BASELINE.md) 为唯一当前工程状态入口，索引按角色导航，旧阶段 journal 保留但不再拥有当前 authority。A10 RESOLVED；A11 测量完成且 A11-2 暂缓；A09 持续非阻断维护；offline recovery 未验证。README 简化为 onboarding，不复制阶段 SHA/测试计数或旧 APK 路径。无生产、计算、schema、数据、UI、依赖、签名或发布改变。

## 2. Scope / Non-Scope

修改 12 份既有 Markdown，新增当前基线、逐文件 inventory 与本报告，共 15 份文档。只纠正入口、当前摘要和历史语境。没有删除历史证据；README 冗长的旧功能/构建摘要由高层定位及契约链接替代，原内容仍可从起点 Git 查看。未构建、重签、bump、tag、push、发布；未修改 governance machine policy 或续发 security receipt。

## 3. Starting Git / Source Identity

起点工作区/暂存区 clean，HEAD `1728d61ae48f4d430a1db6f38b838f7588cd5816`。canonical source `72b01e0dcf90051d406fe8489b2be23eff642c70b01fc8b5d6a0a7e283390750`。这属于 post-A11 开发快照，不是冻结 Stable 的 executable/source。原阶段报告、测试结果和 authority 已存在；A08 不冒充重新执行它们。

## 4. Documentation Inventory

[逐文件清单](A08_DOCUMENTATION_INVENTORY.md)覆盖起点 152 个文件：docs 全目录（包含 JSON/txt）、root README 与 DEVELOPMENT_STATUS、scripts/performance/README。逐项提供角色、CURRENT/HISTORICAL/SUPERSEDED/EVIDENCE、更新判断。DEFERRED 是 offline/A11-2 工作项，不将执行报告误判为新任务。新建三份 A08 文档另外列明。

## 5. Current Authority Model

当前工程状态仅在 CURRENT_ENGINEERING_BASELINE；CURRENT_DOCUMENTATION_INDEX 是导航；POST_1_0_61_ARCHITECTURE_PLAN 顶部是边界摘要，原路线为历史。LOCAL_STABLE_AUTHORITY.json 单独拥有 artifact authority，交付 mirror 不立第二权威。科学/UI/发布各域契约仍负责其领域，不能由文档整理放宽规则。

## 6. Stable / Development Separation

Current Local Stable 为 1.0.61 / vc62 / non-debuggable Release；exact APK `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`，manifest `0a89829f2d6f62acb21e758050aa5e630c6da7d190383c4c89081942dce03362`。冻结 executable `5b26010ceef4f13f4dc0297c3230c26a59533d3d`、source `985b0b3805f724a2e1f6b2a7ef17674efa1731578f7e4f35e3bd9501340355dc` 原样。开发维护不能写回包内来源或复用旧验收认证新 APK。1.0.59 为 Historical Stable，07ee RC NOT PROMOTED，Debug 非 Stable。

## 7. A10 Status Consolidation

A10 RESOLVED，以 [独立 closeout](A10_ARCHITECTURE_REFACTOR_CLOSEOUT_REVIEW.md)为 dated EVIDENCE。Home、manager/type-list、creation、Manual/Fitted、reaction UI 与 backup 纯呈现已独立。Settings 保留合理导航/context/confirm/file/preview 协调；Electrolyte 经审查无需 forwarding wrapper。业务入口、事务与科学实现仍单一来源，恢复链未进入 UI 子组件。接受宽 props/薄 dispatcher 等非阻断项，不重复执行旧 A10-1 路线。

## 8. A11 Status Consolidation

A11 MEASURED / BASELINE COMPLETE。真实 App/IndexedDB/Chromium dev harness 的 warm/count/cold-ish 证据有效，非生产或 Android SLA。1000 history-heavy group 与 200 点 fitted editor/chart 是压力候选；并非确认日用 blocker。Owner 本轮明确 A11-2 **DEFERRED / NOT JUSTIFIED AT EXPECTED NORMAL SCALE**，此为维护决策而非新测量的正常规模事实。旧 measurement report 的 decision pending 按当时状态保留。不做 memo/cache/virtualization/index；真实规模/感知反馈及新授权才重开。

## 9. A09 Remaining Maintenance

IMPROVED / ONGOING / NON-BLOCKING。A10 随迁出维护了 SSR/browser 可观察行为，仍保留科学非法单位/范围/双峰负例、并发与事务中途回滚、恢复补偿及生产 hook 路径。A08 不改测试或声称所有源码断言均无价值。后续相关修改局部维护，不开大规模框架重写。

## 10. Offline Recovery Status

DEFERRED / PENDING / NOT VERIFIED；不阻断正常功能/UI 开发。既有 local Stable owner 验收不证明离线恢复；没有 public / immutable Stable distribution readiness。需独立恢复验证与授权，未因此重启 Release。

## 11. Historical / Superseded Documents

保留原 SHA、version、FAIL/PASS、阶段事实及 F7H-01。旧 NEXT baseline 与 DEVELOPMENT_STATUS 加历史入口说明；旧 DEVELOPER_GUIDE 的 12 files/103 tests 不当当前数字。Index/architecture plan 的原整段 journal 完整保留在 Historical 标题下；Stable checklist 旧 RC 标题是历史，不反转 promotion。Governance/signing 中 first-Stable 1.0.59 仅改为历史语境，原签名、安全范围与失效条件不动。DESIGN/页面旧标曲冲突由当前契约覆盖，不追改历史规格全文。

## 12. Documentation Index Changes

新增 current role table，分别链接工程基线、架构、标曲/global/data 契约、发布/签名/安全政策、唯一 Stable、exact evidence、A10/A11 evidence 及 deferred 项。旧索引长表保留为历史；README 指向该入口，不复制历史版本演进/测试计数。Settings/Architecture 加 A10 当前模块边界摘要，calibration contract 仅更新末尾维护状态，产品规则不改。

## 13. Link / Reference Validation

只读 Node 检查递归 docs Markdown、root README/DEVELOPMENT_STATUS 及 performance README：解析 inline/reference Markdown 文件链接，排除 fenced/inline code、external URL 与纯 anchor，逐路径检查存在及大小写。最终扫描计数见本节验证记录；不声称验证外部网络、锚点 slug 或代码示例路径。首次发现的两个目标为尚未生成的本报告，补齐后复查。当前 Stable 还通过 JSON 指定真实 APK/manifest 实读 hash 与 authority/mirror byte equality 验证。

验证记录：最终扫描 151 份 Markdown、461 个本地文件引用，missing=0、case mismatch=0；`git diff --check` PASS。未运行 full test/lint/typecheck/build（纯文档，本阶段不要求）；历史测试 PASS 不充当本轮门禁。

## 14. Protected Artifact Check

重新枚举起点 126 份 protected 文件的路径与 SHA256，包含 outputs/releases、outputs/apk、canonical authority、appMeta、两套 lock、package 及签名/security policy 实现。集合无增删、hash 全部一致；actual APK/manifest 与 authority hash 相符，mirror 原字节相同。Git 变更列表仅 Markdown；未改 production/tests/scripts/assets 或任何 artifact。Standing security decision/policy 未改；没有新 audit 结果，不宣称 audit zero。

## 15. Final Git / Source Identity

最终 canonical source 为 `e2f91e06d01efbd809b8d4112003aef130cca01fddd9ffde3a5e225df2658d6e`。与起点不同的原因是 root README/DEVELOPMENT_STATUS 也计入 source-v2；不是生产源码修改。docs 目录整理不计入该 digest，冻结 Stable source 不变。精确暂存上述 15 个 Markdown，提交意图 `docs: consolidate current engineering baseline`；提交身份以 `git log -1 --format=%H -- docs/A08_DOCUMENTATION_BASELINE_CONSOLIDATION_REPORT.md` 解析本报告所属提交，避免将未知/自引用未来 SHA 写成已验证事实。最终 post-commit clean/source/hash 另在交付回报实读确认。

## 16. Residual Documentation Debt

旧教程、架构图/phase 说明有历史布局与数字，由 inventory 明确 HISTORICAL；没有为追求统一改写全部正文。分域 CURRENT 文档仍受实际源码/最新契约优先级约束，未来修改就地维护。性能数据/工具链警告和 offline 恢复边界保留；不据它们要求无条件优化或阻断日常开发。

## 17. A08 Status Decision

唯一 current 工程入口建立、历史权威清楚、A10/A11/A09/offline 状态一致、Stable/开发分离、链接及 docs-only 检查通过且 protected 原样时，A08 RESOLVED。此结论不关闭 A09 日常维护或认证 offline/public readiness，不删除历史 evidence。

## 18. Final Verdict

**A08 DOCUMENTATION BASELINE CONSOLIDATION PASS / A08 RESOLVED**。按精确 docs-only stage/commit 收尾后停止。下一步正常 feature/UI development；仅未来实际 bug、脆弱测试、性能反馈或 release requirement 出现时另行局部处理，无自动进入新技术债务阶段。

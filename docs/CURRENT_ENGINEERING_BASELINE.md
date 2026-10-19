# Current Engineering Baseline

2026-10-19 · 阶段6文档与目录登记收口。此页是当前工程说明，非Stable机器权威。
只保留最新状态；过往完整入口见[历史快照](HISTORICAL_CURRENT_ENGINEERING_BASELINE_THROUGH_PHASE_5.md)，其中“Current/未实施/待验收”只反映当时事实。

## Development 与最后验证基线

<!-- engineering:start -->
Verified engineering commit: `bfff44c081742a83eb547db658a7007247c269b9`
Verified engineering source: `2d3389c446801b4bcf098800ac86fae684b6465b5f108bf70aedc0f3f6e429a2`
Engineering closeout commit: `5e1e3bc67deff11e1f16faecfa522a38d68eaea1`
<!-- engineering:end -->

这是阶段5最后完整验证的工程身份，不是冻结APK的构建来源；开发HEAD可继续前进。
[阶段5报告](DEVELOPMENT_FRICTION_PHASE_5_REPORT.md)与[原验证证据](../outputs/audits/development-friction-phase5-20261019/final/)：
主/fresh各91文件、1173测试，主lint/typecheck/Web/Mobile/Android Debug及exact/安全/签名验证通过；
安全仍原例外CONDITIONAL PASS，不能写成audit clean。

阶段6仅更新docs导航和独立文档检查/登记，产品source digest不变；本轮未重跑产品全量测试、构建或live/fresh安全，
不续发科学/真机/发布认证。[阶段6执行报告](DEVELOPMENT_FRICTION_PHASE_6_REPORT.md)记录实际验证及清理授权边界。

## Current Local Stable — 唯一机器权威独立

以[LOCAL_STABLE_AUTHORITY.json](LOCAL_STABLE_AUTHORITY.json)为唯一机器权威；
[找包入口](../outputs/apk/INDEX.md)及LATEST_STABLE是派生交付镜像，不可反向覆盖原来源。

<!-- stable-current:start -->
Current Local Stable: **1.0.62 / vc63**
APK SHA256: `532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`
Original build commit: `033a9fc77dc34a979d02df072bb95fde47977590`
Original build source: `8bd564c5a0902d83a26b561d1de79977265b3acc7f856fa1fbaa5bc01dcfde66`
<!-- stable-current:end -->

原[exact人工验收](EXACT_APK_DEVICE_ACCEPTANCE_1_0_62_VC63.md)及[晋升报告](STABLE_PROMOTION_1_0_62_VC63_REPORT.md)只绑定此SHA。
不能拿新的工具或文档commit替换包内来源，也不能继承该验收给新Debug/RC。

<!-- stable-previous:start -->
Previous Local Stable: **1.0.61 / vc62**
APK SHA256: `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`
<!-- stable-previous:end -->

上一版[原验收](EXACT_APK_DEVICE_ACCEPTANCE_1_0_61_VC62_UI_REFRESH.md)与[原晋升](STABLE_PROMOTION_1_0_61_VC62_REPORT.md)保留。
已退役1.0.59仅保留原metadata/历史证据，不能把缺失二进制重建为原包。

## 维护决策与剩余事项

| 项目 | 当前结论 |
| --- | --- |
| 开发/发布阻塞整改1–4 | 已实施；[各阶段证据](CURRENT_DOCUMENTATION_INDEX.md)独立保留，不重写旧FAIL或源身份 |
| 阶段5 | 5B/5C及本轮5D完成；窄API、共享纯校验、版本一致性、单轮Mobile去重已落地 |
| 阶段5A默认D1安装裁剪 | 未实施，单独待审；默认npm ci、两锁、四audit及fresh安装不减，见[能力矩阵](PROJECT_CAPABILITY_BOUNDARIES.md) |
| 阶段6 | 目录/文档登记和当前导航已整理；物理清理尚待逐项精确授权，见[候选清单](DIRECTORY_CLEANUP_REVIEW_PHASE_6.md) |
| A08/A10 | 已收口，原[架构审查](A10_ARCHITECTURE_REFACTOR_CLOSEOUT_REVIEW.md)保留；不重开机械拆分 |
| A09 | IMPROVED / ONGOING / NON-BLOCKING；跟随相关修改维护行为回归，保留科学/事务负例 |
| A11/A11-2 | 已测基线；正常规模优化DEFERRED / NOT JUSTIFIED；有真实规模/卡顿与授权才重开 |
| 历史产物完整性 | 原审计17条旧缺件仍FAIL / NOT REVERIFIED；不冒充全库历史PASS |
| 新工程源码真机/远程Linux CI | PENDING / 未执行；原exact包验收不替代 |
| 物理清理 | 未删除/移动既有目录或APK，未prune任何Git worktree登记；本轮既有内容回收0字节，仅本轮新建测试fixture按归属校验清理 |

Offline recovery: **PENDING / NOT VERIFIED**

Public / immutable Stable distribution未认证。无Release重建、重签、新版本、Stable晋升、tag/push或公开分发。
旧签名延续、新RSA仍不启用；现行安全例外与所有失效/复核条件不变。

## Contracts 与下一步

UI遵循[DESIGN](DESIGN.md)、全局/各页规格，标曲冲突以[当前标曲契约](CURRENT_CALIBRATION_UI_CONTRACT.md)优先；
科学计算、单位、快照、schema/事务规则不因文档分类改变。
发布继续遵循[治理](RELEASE_GOVERNANCE.md)、[任务边界](RELEASE_TASK_PROFILES.md)、[生命周期](RELEASE_LIFECYCLE.md)。

下一步先审批[精确清理候选](DIRECTORY_CLEANUP_REVIEW_PHASE_6.md)，不是自动执行下一轮发布或删除；
D1安装精简另行评审，其余正常功能开发按风险分级门禁推进。
[当前索引](CURRENT_DOCUMENTATION_INDEX.md)只导航；[文档自动检查](maintenance/README.md)不另立产品或发布gate。

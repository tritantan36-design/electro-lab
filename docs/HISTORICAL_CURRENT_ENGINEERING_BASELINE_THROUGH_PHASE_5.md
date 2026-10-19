# Historical snapshot — NOT CURRENT AUTHORITY

本页仅保留阶段5收尾时的旧入口原文。下方Current、未实施、待验收及版本/SHA均为当时事实；当前状态请看[工程入口](CURRENT_ENGINEERING_BASELINE.md)与[当前索引](CURRENT_DOCUMENTATION_INDEX.md)。

<!-- original:start -->
# Current Engineering Baseline

## Development maintenance — Phase 5 — 2026-10-19

阶段5本轮工程修改与本地验证完成，见[执行报告](DEVELOPMENT_FRICTION_PHASE_5_REPORT.md)和[能力/门禁边界](PROJECT_CAPABILITY_BOUNDARIES.md)。5B/5C及本轮5D完成；5A默认npm ci按能力裁剪未实施，单独待审，不能宣称全部5A关闭。Clean工程基线 `bfff44c081742a83eb547db658a7007247c269b9`，source `2d3389c446801b4bcf098800ac86fae684b6465b5f108bf70aedc0f3f6e429a2`。78专项、主/fresh各1173 full及主工程门PASS；单轮Mobile少一次重复构建，原测试/安全门不减。10个迁移函数体及nested校验文本等价，标曲12组测量/48图主/fresh与阶段4一致。Fresh安全仍原例外CONDITIONAL PASS，legacy签名PASS，102项保护hash不变；依赖/锁/版本/科学计算/schema/UI不改。Stable仍1.0.62/previous1.0.61，无Release重建/重签/晋升/历史APK删除。新源码真机与远程Linux CI未完成，历史17条旧缺件继续独立单列；offline recovery PENDING / NOT VERIFIED。最终docs-only提交及clean状态见报告所链FINAL_VERIFICATION。阶段6文档/目录治理计划已列出，尚未执行；D1安装精简另行评审。下方保留历史维护及发布快照，原APK来源不被本轮工程基线替换。

## Historical development maintenance — Phase 4 — 2026-10-19

阶段4工程整改完成，见[执行报告](DEVELOPMENT_FRICTION_PHASE_4_REPORT.md)与[测试保护映射](TEST_STYLE_CONTRACT_MIGRATION.md)。Clean基线 `167a721e1be92758ffdad3b02a897495a1857937`，source `dd0397c5c72c31919bd898e11fd61bd613d4a85149c47d714ca4de5bd1f51385`。104专项、main/fresh各1150 full及工程门PASS；五类虚拟负例被捕获，合法class重排PASS。标曲等价CSS收敛后12组测量、48张静态截图逐字节一致；科学/数据逻辑、版本和依赖未改。Fresh安全仍原例外CONDITIONAL PASS，legacy签名PASS，102项原发布保护hash不变。当前Stable1.0.62/previous1.0.61不变，无Release构建/重签/晋升/删除；新源码真机抽查PENDING，远程Linux CI未执行。阶段5详细计划见报告，尚未执行；offline recovery PENDING / NOT VERIFIED。最终docs-only commit/status见报告所链FINAL_VERIFICATION；下方保留历史维护/发布快照。

## Historical development maintenance — Phase 3 — 2026-10-19

阶段3已完成，见[执行报告](DEVELOPMENT_FRICTION_PHASE_3_REPORT.md)和[交付/生命周期用法](RELEASE_LIFECYCLE.md)。工程验证基线clean `eb526a59b0224a4ee34607060af6c5143f82bbf9`，source `f4cfddca56cba86592c8842ff1f7e092df246c71855df8f68862d91fb073a82d`。165专项、main/fresh各1135 full及工程门PASS；fresh安全仍原例外CONDITIONAL PASS，legacy签名PASS。定向收录、独立历史审计、授权journal晋升/精确退役/恢复已实现，但未对真实Stable执行晋升/退役或删除。102份保护文件hash不变；独立历史审计仍17条旧二进制缺失，真实FAIL单列，不冒充全库PASS。产品/版本/Stable不变，阶段4计划见报告，尚未执行。最终docs-only commit/status见报告所链FINAL_VERIFICATION；offline recovery PENDING / NOT VERIFIED。下方均为当时历史维护/发布快照。

## Historical development maintenance — Phase 2 — 2026-10-19

阶段2已完成，见[执行报告](DEVELOPMENT_FRICTION_PHASE_2_REPORT.md)和[只读任务入口](RELEASE_TASK_PROFILES.md)。Clean验证基线 `8c10c685cc4cda346ff509d2917e86b1feef4a8f`，source `9be0f403b0229967fe88d8c3df4b7e554f662d6b6ef9a46ec72b8ced582479b1`。184专项、main/fresh各1034全量及主工程门PASS；原实时安全例外仍CONDITIONAL PASS，legacy签名验证通过。历史安全证明与当前发布分离，冻结包迁入fresh checkout无需重建，原构建/核验器身份分列。102份受保护文件hash无变化；没有产品/版本/Stable变更。首轮沙箱权限失败证据保留，同一源码获批权限后通过。阶段3交付/退役journal尚未执行，需另行授权；offline recovery仍PENDING / NOT VERIFIED。下方保留历史维护/发布快照，不覆盖当前入口。

## Historical development maintenance — Phase 1 — 2026-10-18

当前开发验证基线为 clean `4833cf569337451244d66aa5dfff5a48d25c4af5`，source `240704c1023ee0db094046ce8906339b3002dbec336d0cf41b4bf80c443cc981`；版本契约/项目浏览器/bootstrap 见[阶段1报告](DEVELOPMENT_FRICTION_PHASE_1_REPORT.md)。Main 与独立 fresh checkout 各1005 full PASS，主工程门和原 fresh安全/签名验证通过（安全CONDITIONAL PASS，非audit clean）；未跑远程Linux CI。没有产品源码、版本或Stable变更；下方 release closeout 身份仍是冻结包的历史验证记录，不能用本次维护来源重标原包。阶段2未执行，offline recovery状态不变。

## Current release closeout — 2026-10-18

当前 Local Stable 已晋升为 1.0.62/vc63，exact APK `532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`；见[authority](LOCAL_STABLE_AUTHORITY.json)和[报告](STABLE_PROMOTION_1_0_62_VC63_REPORT.md)。原 executable033a9fc/source8bd564c5 不变。独立工具验证 clean36ce8ec/source292fbb65（991 full及全部工程门PASS、fresh安全CONDITIONAL PASS、legacy签名PASS），不能替换已验收包的来源。上一版1.0.61保留，1.0.59仅二进制删除，全部证据保留。无 Release 重建/重签/版本修改/tag/push/公开发布；offline recovery PENDING / NOT VERIFIED。

## Historical A08 baseline snapshot — 下方冻结身份表不代表当前 Stable

CURRENT · 2026-10-10 · A08。这是唯一当前工程状态入口；[索引](CURRENT_DOCUMENTATION_INDEX.md)只负责导航，[架构计划](POST_1_0_61_ARCHITECTURE_PLAN.md)保留当前摘要与历史路线。本文不替代机器 Stable authority、安全政策或科学/UI 契约，也不授权下一阶段变更。

## Development 与冻结 Local Stable

开发起点为 clean `1728d61ae48f4d430a1db6f38b838f7588cd5816`，canonical source `72b01e0dcf90051d406fe8489b2be23eff642c70b01fc8b5d6a0a7e283390750`。这是 A11 完成后的开发身份，不是包内 provenance。A08 为 docs-only，最终 Git/source 见 [A08 报告](A08_DOCUMENTATION_BASELINE_CONSOLIDATION_REPORT.md)；以后 HEAD 可继续变化。

Current Local Stable 仅以 [LOCAL_STABLE_AUTHORITY.json](LOCAL_STABLE_AUTHORITY.json) 为准；`outputs/apk/LATEST_STABLE.json` 是 byte-identical 交付镜像。

| 冻结身份 | 值 |
| --- | --- |
| App | 1.0.61 / vc62；cn.minc.electrocatalysislab；non-debuggable Release |
| APK SHA256 | `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a` |
| Manifest SHA256 | `0a89829f2d6f62acb21e758050aa5e630c6da7d190383c4c89081942dce03362` |
| 冻结 executable commit | `5b26010ceef4f13f4dc0297c3230c26a59533d3d` |
| 冻结 source SHA256 | `985b0b3805f724a2e1f6b2a7ef17674efa1731578f7e4f35e3bd9501340355dc` |
| Archive | `outputs/releases/1.0.61-vc62-2026-10-09-local-stable-37936e2db212/` |
| Device acceptance | PASS — OWNER CONFIRMED，仅该 exact artifact |

1.0.59 / vc60 / 18a53e…为 Historical Stable；07ee…为 Superseded RC / NOT PROMOTED；Debug 从未因此成为 Stable。任何后续源码维护不能写回这份包的 commit/source/manifest，也不能把旧验收代替新包验收。

## Current maintenance decisions

| 工作项 | 当前结论 / 边界 |
| --- | --- |
| A08 | RESOLVED：当前入口、历史分类与治理引用整理；不是旧报告删除或所有历史文档重写 |
| A10 | RESOLVED：[架构收尾](A10_ARCHITECTURE_REFACTOR_CLOSEOUT_REVIEW.md)通过；Settings 保留合理协调，子域提取完成，业务单一来源、恢复链原位；不继续机械拆分 |
| A11 | MEASURED / BASELINE COMPLETE；[测量报告](A11_PERFORMANCE_MEASUREMENT_BASELINE_REPORT.md)及独立 warm/count/cold-ish 证据有效，非 Android SLA |
| A11-2 | DEFERRED / NOT JUSTIFIED AT EXPECTED NORMAL SCALE；当前决策来自本轮 owner 文档，不是新的正常规模实测结论 |
| A09 | IMPROVED / ONGOING / NON-BLOCKING；源码位置型断言已随 A10 转为 SSR/browser 行为覆盖，保留科学、事务、恢复和非法输入负例；后续相关修改局部维护，不做大规模重写 |
| Offline recovery | DEFERRED / PENDING / NOT VERIFIED；独立工作，非日常功能/UI 开发 blocker |

A11 压力数据提示 history-heavy 大组及 200 点 fitted UI 是条件性热点；没有确认正常使用 blocker。当前不实施 memo/cache/virtualization/index/refactor，不将桌面 dev latency 当真机结论。只有真实大规模需求或可感知卡顿反馈，并另获授权，才重开 A11-2；沿原 harness 先复现、测量，再提出等价性验证方案。

## Contracts 与 governance

UI 按 [DESIGN](DESIGN.md)及页面规格；标曲冲突以 [CURRENT_CALIBRATION_UI_CONTRACT](CURRENT_CALIBRATION_UI_CONTRACT.md) 为准，其他全局 token、安全区、导航不被废止。科学计算、单位、快照、schema 和事务规则不得因文档分类改变。

[RELEASE_GOVERNANCE](RELEASE_GOVERNANCE.md)、[APK_DELIVERY_RULES](APK_DELIVERY_RULES.md)、[签名政策说明](RELEASE_SIGNING_SETUP.md)继续有效；旧签名延续，新 RSA 不启用。Braces standing verified-backport exception v2 保持原范围/失效条件，每次新 Release 须 live/fresh 验证；既有 root-full EXIT 1 / 单 advisory / 8 High entries 的 CONDITIONAL PASS 不等于 audit clean。本轮未重跑安全审计，不续发验收或治理 receipt。

Offline recovery 未验证，不能宣称 public / immutable Stable distribution readiness。无新版本、构建、签名、tag、push、GitHub Release 或公开分发。

## Next action

2026-10-18 当前：Owner另行授权[RC62-VERSION-01最小修复](RC62_VERSION_01_CONTRACT_ALIGNMENT_REPORT.md)，仅将测试独立版本预期同步为已获准1.0.62/vc63；无产品/治理/依赖/签名逻辑变化。Clean build HEAD033a9fc77dc34a979d02df072bb95fde47977590 / source8bd564c5a0902d83a26b561d1de79977265b3acc7f856fa1fbaa5bc01dcfde66，27专项、945全量和artifact-aware再跑945、全部工程构建/签名门PASS；fresh安全严格CONDITIONAL PASS。Exact Release RC532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590 / manifest7fdee4d9a73a096ba64e40272fca27a6bc5947cce53bdba88514c1a629a0e6cf可真机验收，非Stable。见[RC准备journal最新节](1_0_62_VC63_RELEASE_CANDIDATE_PREPARATION.md#15-2026-10-18-current-result--exact-rc-verified)。聚合索引另被旧Debug记录deviceAcceptance字段差异阻塞（RC62-DELIVERY-01），未改旧记录或collector，不声称收录全PASS；后续兼容修复需单独授权且不需重建RC。原Stable/authority/镜像及旧证据不变，临时旧APK校验副本已核验移除，原归档仍在；等待该exact SHA的Owner验收，再另行批准promotion。以下2026-10-17保留失败阶段快照，不覆盖本段。

2026-10-17：[路径修复](SECURITY_FRESH_WORKSPACE_PATH_REMEDIATION_REPORT.md)和[RC62-TEST-01调查](RC62_TEST_01_BROWSER_TIMEOUT_INVESTIGATION.md)已解决。Vite监听scratch/cache造成Node拥塞；仅收紧五套测试server生成目录监听，原断言/timeout/并发不变。Clean13341ef / source0acbbcd2完整945测试及全部工程门PASS，fresh安全CONDITIONAL PASS、旧签名就绪PASS，[pre-version audit第17节](1_0_62_VC63_PRE_RELEASE_FULL_AUDIT.md#17-clean-resumed-audit--pre-release-audit-pass) PASS。随后获准的版本单文件提交2f358d1把开发版升至1.0.62/vc63，source56bba963；新全量944 PASS / 1 FAIL，唯一失败releaseGovernance:42仍硬编码旧1.0.61/vc62，独立阻塞 **RC62-VERSION-01 / STOP**，见[RC准备报告](1_0_62_VC63_RELEASE_CANDIDATE_PREPARATION.md)。未改该断言，后续构建/安全门未执行，无新Release/RC/promotion。原106 protected文件只有获准appMeta变更，Stable/authority/镜像及其余105文件不变；原FAIL保留，不转移pre-version PASS或旧Debug人工验收。

2026-10-16 开发增量：Settings → 实验速查（四类静态只读内容、两层导航；新增常用电解液配方，固定500 mL/100%纯度；两个 NMR 入口保持合并为“环己酮肟NMR定量”，峰位速查仅一份），不接入计算、记录、模板、偏好或备份。初始执行基线/门禁见 [功能报告](EXPERIMENT_QUICK_REFERENCE_FEATURE_REPORT.md)，新配方及质量修正见 [常用电解液报告](EXPERIMENT_QUICK_REFERENCE_COMMON_ELECTROLYTE_RECIPES_REPORT.md)；冻结 Stable provenance、A08/A10/A11 与 offline recovery 状态不变。此为开发源码功能，不代表既有 Stable APK 已含该功能。

回到正常新功能/UI 开发，遵循对应契约和按风险分级的工程门禁。不是自动执行 A10、性能优化、离线恢复或 Release。阶段报告作为 dated EVIDENCE；旧 OPEN、FAIL/PASS、SHA、版本及 F7H-01 保留，不能覆盖本入口当前状态。

2026-10-16 实验速查收尾：Owner UI/内容验收 PASS；功能提交 `35fc20e0d6a8897a67e2cbe01438d5e97014ffeb`，开发source `21878eaa1a00f8b816c169715f899a0feddfaa6c218bc8b4aff516706001586a`。具体验收APK及最终clean记录见上述常用电解液报告的Closeout节。功能COMPLETE，不代表新Release或Stable晋升；返回正常开发。
<!-- original:end -->

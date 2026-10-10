# Post-1.0.61 Next Development Baseline

> HISTORICAL / SUPERSEDED as current entry：保留 2026-10-09 规划与冻结来源快照。唯一当前工程状态入口为 [CURRENT_ENGINEERING_BASELINE](CURRENT_ENGINEERING_BASELINE.md)；下方 A10/A11 OPEN 与建议不是当前待办。

建立日期：2026-10-09。状态：POST-1.0.61 NEXT DEVELOPMENT BASELINE ESTABLISHED。
本阶段只读调查、规划及 docs-only 提交，不执行 A10 拆分。

## Current Local Stable — Frozen

| Identity | Frozen value |
| --- | --- |
| App | 1.0.61 / vc62 · cn.minc.electrocatalysislab |
| APK SHA256 | `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a` |
| Manifest SHA256 | `0a89829f2d6f62acb21e758050aa5e630c6da7d190383c4c89081942dce03362` |
| Archive index SHA256 | `4a5c4cf84d25e92c42477021f3c730adf58f498ca94f88a59269d655801598a1` |
| Stable executable source | `5b26010ceef4f13f4dc0297c3230c26a59533d3d` |
| Stable source digest | `985b0b3805f724a2e1f6b2a7ef17674efa1731578f7e4f35e3bd9501340355dc` |
| Source digest format | electrocatalysis-source-v2-lf |
| Canonical authority | [LOCAL_STABLE_AUTHORITY.json](LOCAL_STABLE_AUTHORITY.json) |
| Delivery mirror | outputs/apk/LATEST_STABLE.json |
| Archive | outputs/releases/1.0.61-vc62-2026-10-09-local-stable-37936e2db212/ |

IMMUTABLE LOCAL STABLE 表示本地治理冻结，不代表已经完成 public / immutable distribution readiness。禁止重建/重签/替换此 Stable APK、改 manifest/archive/authority、重新晋升或把新开发 HEAD 回写到其 provenance。

## Current Repository / Development Identity

本阶段开始时实测 clean HEAD：`c094f97a0adf0448603e08a692358c98fd1d294d`。
开发源码 digest：`8bfb1556151e1db75c8881d56bef97fb93d901b21ede24f5e95ca144ad3d8316`。

已核对 Git log/status、working/cached diff及diff-check，开始时无未提交修改、index为空。关键提交：

- c094f97：交付工具动态读取 canonical authority 的定向修复。
- ed15a05：1.0.61 Stable closeout 审计报告提交。
- bbc4375：1.0.61 Local Stable 晋升文档。
- 5b26010：已验收 Stable APK 的冻结 executable source。

本轮 docs-only 提交后的开发 HEAD 必然不同；最终完整 SHA 在提交后 Git handoff 中记录，文档不伪造自引用 SHA。仅docs提交不改变上面的开发 source digest，更不改变 Stable source digest。

Current repository HEAD may evolve. Current Local Stable artifact must not.
未来 Debug/RC 为独立 source/artifact identity，不能沿用此次 Stable 的 exact-SHA PASS。即使暂时沿用版本字段，也必须称为 post-1.0.61 development Debug/RC，而非“重新生成的 1.0.61 Stable”；未来 APK SHA 不得被当作该冻结 Stable SHA 的替代物。

## Offline Recovery / Release Boundary

Owner 本阶段选择 DEFER / SKIP FOR NOW。Offline recovery：**DEFERRED / PENDING / NOT VERIFIED**；不是本轮产品开发阻断项，也不是验收 PASS。不修改 canonical authority 中原 PENDING 值。publicDistributionReady=false、immutableStableDistributionReady=false 继续保持。

当前 canonical App 字段仍 1.0.61 / vc62，不自动改成1.0.62、1.1.0或vc63；下一功能版本的编号需后续明确决定。本阶段没有 Release、签名、manifest生成、Stable Promotion、tag/push/GitHub Release或公开分发。
下一次明确 Release Preparation 应冻结届时新源码、决定版本，重新执行完整工程/实时安全/独立fresh/artifact/设备验收，不用本计划或旧exact验收代替新版本门禁。既有 braces standing backport 仍 CONDITIONAL PASS，不是 audit-clean，不能取消每次发布复核。

## A08–A11 Status and Priority

| Item | Status / next action |
| --- | --- |
| A10 | OPEN / NON-BLOCKING P3；规划完成，优先小步设置UI拆分，先A10-1，不直接执行。 |
| A09 | OPEN / NON-BLOCKING P3；跟随每个A10模块迁移实现耦合断言，保留科学/事务/恢复负例。 |
| A11 | OPEN / NON-BLOCKING P3；先建立Settings/curve大库测量，再决定优化；不改告警阈值或工具链。 |
| A08 | OPEN / NON-BLOCKING P3；最低优先级，只维护当前入口/基线/计划，不追改历史报告。 |
| Delivery hardcoded Stable P3 | 已单独 RESOLVED；不代表A08–A11整体解决。 |

## Next Development Rules

按一个子域一次 Extract → Verify → Commit → Continue。使用明确数据/callback props，纯UI状态局部所有，业务写入仍由现有 LabApi/application/transaction/repository 提供；不在子组件 new repository、直接访问Dexie或复制计算/normalization/command/validation规则。

第一步候选为纯设置首页展示组件，沿用已存在的SettingsRow/SettingsSubpageHeader；route reducer、Calculate context、Back注册和共用dialog所有权保持原位。详见[架构计划](POST_1_0_61_ARCHITECTURE_PLAN.md)。后续实现须另获“开始 A10-1”授权。

标曲现行规则以[CURRENT_CALIBRATION_UI_CONTRACT](CURRENT_CALIBRATION_UI_CONTRACT.md)为入口；与旧DESIGN/Settings规格局部反馈冲突时不按旧快照回退。保留主题token、安全区、IME、44px命中及既有行为。

## Verification / Evidence Boundary

本轮实读 authority 与镜像，逐字节一致；实际 Stable APK/manifest/archive index hash与authority匹配，并记录archive全14文件before hashes以供结束复核。生产源码、版本、依赖、security/signing policy及outputs不改；只新增本基线、架构计划及当前索引入口。

上轮定向修复门：71文件/885全量、7文件/163专项、lint/typecheck及真实隔离collector PASS，见[修复报告](STABLE_DELIVERY_AUTHORITY_HARDCODED_REFERENCE_REMEDIATION.md)。这些是上轮证据，不冒称本轮重新运行全工程/设备/性能/安全审计。本阶段门为Git/diff、只读artifact identity及docs-only/source-digest不变检查；未来开发门见架构计划。

RECOMMEND START A10-1 — low-risk Settings shell / navigation presentation extraction, only after separate owner authorization.

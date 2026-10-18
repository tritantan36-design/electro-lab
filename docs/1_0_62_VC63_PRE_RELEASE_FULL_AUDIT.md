# 1.0.62 / vc63 Pre-Release Full Audit — Execution Journal

Current decision — 2026-10-17: **PRE-RELEASE AUDIT PASS**, after separately authorized RC62-PATH-01 and RC62-TEST-01 repairs. See section17 for new clean full-gate evidence. Sections1–16 retain the original blocked/failed runs; they are not overwritten or used as PASS evidence. Version bump/RC/owner acceptance are subsequent gates, not certified by this audit.

Subsequent state: authorized version bump completed, but new1.0.62/vc63 tests encounter RC62-VERSION-01 (test hardcodes1.0.61/vc62). **RC PREPARATION BLOCKED / NO RELEASE RC**; see [preparation report](1_0_62_VC63_RELEASE_CANDIDATE_PREPARATION.md). The section17 pre-version audit PASS is not transferred to this failed new-version gate.

2026-10-18 subsequent resolution: Owner separately authorized one-test expectation synchronization; [RC62-VERSION-01](RC62_VERSION_01_CONTRACT_ALIGNMENT_REPORT.md) RESOLVED. New clean033a9fc full945 tests and every engineering/signing/fresh-security gate passed; exact1.0.62/vc63 signed RC532e754d… and canonical manifest7fdee4d9… independently verified. New device acceptance PENDING, not Stable. Aggregate collector now separately blocked on an old Debug acceptance-status mismatch (RC62-DELIVERY-01); old evidence/global index not overwritten. [Current preparation journal sections15–20](1_0_62_VC63_RELEASE_CANDIDATE_PREPARATION.md#15-2026-10-18-current-result--exact-rc-verified) is the current result; prior blocked/FAIL paragraphs retain dated historical meaning.

2026-10-17 · Prerequisite inspection only. **NOT AN AUDIT PASS / NO RC GENERATED**.

## 1. Executive Summary

按owner提供的RC准备文档开工，从clean main确认真实基线。在检查必须遵守的fresh安全验证流程时发现既有目录边界冲突，执行强制STOP：不能从main运行原脚本，也不能跳过fresh或更改安全例外换取PASS。未进入版本提升、完整审计/构建或Release阶段。

## 2. Start Git / Source Identity

- PRE_RELEASE_HEAD：`565321945f35bb97068a78247794cc14f7a36972`。
- PRE_RELEASE_SOURCE_DIGEST（electrocatalysis-source-v2-lf）：`21878eaa1a00f8b816c169715f899a0feddfaa6c218bc8b4aff516706001586a`。
- 起点worktree/index CLEAN，diff/name-status/cached/check为空；读取最近30条commit。
- 当前开发版本仍1.0.61/vc62。1.0.62/vc63只是本轮获准的后续目标，尚未修改。

## 3. Scope

本次实际完成：基线、发布治理、安全policy及脚本只读检查，原Stable实际archive/manifest/签名/镜像校验，protected snapshot和阻塞记录。未改源码、依赖、schema、UI、密钥、签名/security policy或旧证据。

## 4. Scientific Contracts

本轮fresh完整审计未执行；complete-condition grouping、Mean FE/SD/n、n=1 sd=null、filter-before-group等均**NOT RE-RUN / NOT CERTIFIED FOR RC**。不以之前929项PASS替代新RC证据，也不将工具链阻塞描述为已发现科学回归。

## 5. Calibration / Templates

本轮exact curveId、无非法fallback、Oxime1.35默认及1.35/1.95隔离、预览/计算/保存曲线一致性、反应/电解液模板回归尚未执行。未修改这些功能。

## 6. Quick Reference

已验收功能与source-bearing commit35fc20e保持一致，起点源码digest与owner最新Debug验收包来源一致。此前4入口、500mL/100%和KOH28.06g等属于已完成开发验收；本轮未重跑/续发RC完整门禁，不将Debug的人工PASS转给新Release。

## 7. Records / Insights

新一轮records/insights/本地日期语义验证NOT RUN，未改业务逻辑。

## 8. Persistence / Backup

新一轮draft queue、pause/drain、restore coordinator、DB replacement、settings compensation、roundtrip/历史兼容及duplicate guard NOT RUN。未改DB/schema/backup payload。

## 9. Android / Back

新一轮Android Back测试/Debug构建NOT RUN；未调用Gradle、Capacitor、安装或生成APK。

## 10. Tests

仅重新执行Git状态/diff/check和canonical源码身份检查。完整test/lint/typecheck未启动：前置治理冲突已触发STOP。历史自动化结果保留原含义，无skip/only/timeout或负例变化。

## 11. Build Gates

Web / Mobile / Android Debug / Release：NOT RUN。本轮无新APK、RC manifest/index或Release Preparation PASS报告。现有人工验收Debug及两份Stable原字节保留。

## 12. Security / Dependencies — BLOCKER RC62-PATH-01

实读证据：

- `AGENTS.md:30–33`明确：check-security-exceptions.mjs在dirname(root)建fresh worktree；main不得原样运行，须单独限定范围修复。
- `scripts/check-security-exceptions.mjs:40–41`：`parent = realpathSync(dirname(root))`，`mkdtempSync(join(parent, '.electro-security-fresh-'))`。
- main root为`D:/GPT/projects/electrocatalysis-lab`，因此会创建`D:/GPT/projects/.electro-security-fresh-*`，在owner明确限定的项目目录之外。
- `docs/RELEASE_GOVERNANCE.md`与standing decision要求新的独立clean checkout、npm ci/postinstall/32安全回归及live/fresh证据；不允许skip-fresh、旧receipt、旁路或宽松severity waiver。

因此未运行该脚本，未创建项目外目录。四个npm audits、live advisory/registry、32安全回归及fresh receipt均未作为本轮新证据生成；安全状态是**BLOCKED / NOT VERIFIED**，不是NORMAL PASS、CONDITIONAL PASS或audit clean。

读取了当前`scripts/security-exceptions.json`的policyVersion2/standing-security-identity、各exact patch/spec/postimage/suite/advisory/graph/mapping身份，未改任何指纹；没有因为版本目标属于1.x就自动批准例外。

## 13. Signing / Governance

`loadCanonicalStableAuthority`实际复核原Stable归档、manifest、inventory及approved legacy signer成功；仅证明现有Stable完整。新RC私钥readiness/Release wiring/候选证书对比尚未执行，未启用inactive RSA或生成密钥。当前文档不授权绕过AGENTS目录约束；也不擅自把main套进嵌套checkout来规避其明确的“单独修复”停止点。

## 14. Stable Protection

106个保护文件的path+SHA256快照：`.release-work/rc62-preaudit/PROTECTED_SNAPSHOT.json`。涵盖outputs/releases、outputs/apk、canonical authority/mirror、root/tooling package/locks、appMeta、signing/security policy及release governance。

实际Current Stable：1.0.61/vc62；APK SHA256 `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`；manifest SHA256 `0a89829f2d6f62acb21e758050aa5e630c6da7d190383c4c89081942dce03362`；authority与LATEST_STABLE原字节一致。只新增本报告及必要当前状态说明，不更改snapshot覆盖的文件。

Offline recovery仍DEFERRED/PENDING/NOT VERIFIED；不宣称public/immutable distribution ready。没有版本变更、Release、签名、archive、promotion、tag或push。

## 15. Audit Decision / Narrow Remediation

**PRE-RELEASE AUDIT BLOCKED / VERSION BUMP NOT AUTHORIZED BY A PASS / NO RC**。未完成的产品审计不能声称no-P0/no-P1或满足所有门禁。

建议另行授权一个最小修复任务：只将fresh工作目录改为本项目`.release-work/`内部，保留/加强realpath、reparse/path containment及cleanup检查，保持独立安装、clean/source身份、live元数据、全部安全回归和四audit门不变；不改例外policy/hash/图谱/补丁/锁/签名/版本，不接受bypass。增加路径和清理边界回归后精确提交，重新从clean基线启动本轮RC流程。

该修复不在本次“任何阶段失败即STOP，不顺手修完继续发版”的权限内，因此本轮仅提交docs阻塞记录。该docs-only commit实际身份可用 `git log -1 --format=%H -- docs/1_0_62_VC63_PRE_RELEASE_FULL_AUDIT.md` 查询；开发source保持第2节值，不覆盖冻结Stable provenance。

后续Owner另行授权“修复”：见 [定向路径修复报告](SECURITY_FRESH_WORKSPACE_PATH_REMEDIATION_REPORT.md)。原阻塞证据保留；修复提交后重新从clean基线启动验证，不将路径测试通过替代fresh安全/完整RC门禁。

## 16. Resumed audit — 2026-10-17 / RC62-TEST-01 STOP

本节是修复后的新执行记录；第1–15节保留第一次前置检查的历史含义，不代表本次仍未执行fresh安全验证。

- Clean执行HEAD：`28af8eda49a35fb752a71a667f028191ad03d1d9`。
- Canonical source：`6ce4690bb049de4bb4305bd3d6a004eca6d3ef5f16156bad8b896cece2d64d74`。
- RC62-PATH-01已修复并实跑：独立fresh安装、源码/补丁身份、current/fresh各32项安全测试、Git清理全部通过。安全证据：`.release-work/security-exception-wV8PxU/RESULT.json`、`fresh-receipt.json`、`fresh-install.log`及四份audit JSON。
- 安全结论仅 **CONDITIONAL PASS**：rootFull exit1，单个允许的GHSA-vfj7-8cjw-p6xm传播产生8个High affected entries；其余三个audit exit0/zero。未改政策或指纹，非audit clean。
- 旧签名readiness实际exit0 / `LEGACY SIGNING CONTINUITY VERIFIED`，未启用新RSA。
- `npm test -- --maxWorkers=2` 实际exit1；74文件：70 PASS / 4 FAIL；943测试：939 PASS / 4 FAIL；2026-10-17 11:04:52启动，253.12s。无skip/only、timeout放宽或断言更改。

| 失败用例 | 实际错误位置 / 类型 |
| --- | --- |
| auditRemediationPhase1Browser / A05 date-only save/reopen is stable in Asia/Shanghai | line33，product.html的page.goto等待load超过30000ms |
| calculateManagementWorkflow / curve editor Android Back confirms discard, failure retains input/DB, retry refreshes Calculate without changing draft | line22/54，management.html的page.goto等待load超过30000ms |
| reactionTemplateManagement / every canonical template 'no3-to-nh3' keeps definitions read-only and Cancel/Android Back writes nothing | line64，reactionTemplates.html的page.goto等待load超过30000ms |
| phase7dInteraction / opens with focus in body; Tab/Shift+Tab wrap, and background programmatic focus is contained | line39，用例超过原定5000ms |

三个失败发生在浏览器fixture加载阶段，另一个是交互用例超时；日志没有证明科学公式、DB或日期断言错误，也不能据此认定只是环境抖动。确切超时根因尚未确定。未重跑挑选成功结果替代本次完整失败。

按原文档“任何阶段失败即STOP”停止：不继续版本提升、Web/Mobile/Android/Release构建或RC manifest/archive；本轮完整产品审计未完成，不能宣称no P0/P1或RC PASS。修复前的lint/typecheck PASS只属于路径修复验证，不冒充恢复后全套门禁完成。

最小后续建议：单独调查这四项浏览器加载/交互超时（保留失败证据、原并发/超时/断言），区分运行环境与可复现产品问题；有明确根因后再限定修复范围，最后从clean基线重新跑全部canonical gates。当前开发版本及Local Stable仍1.0.61/vc62；无APK生成、版本/签名/依赖/计算/schema/UI修改，无promotion/tag/push；offline recovery PENDING/NOT VERIFIED。

## 17. Clean resumed audit — PRE-RELEASE AUDIT PASS

Owner另行授权调查/根因修复，见 [RC62-TEST-01报告](RC62_TEST_01_BROWSER_TIMEOUT_INVESTIGATION.md)。实际clean HEAD `13341ef4f199a3fc4e726f764375715777ba2fa5`，source `0acbbcd279e6110b25d6d428d0493d0b585f7520d74420021f0c72f337dc140c`。只修测试Vite监听范围，科学/业务/数据/UI、依赖、版本、签名及例外政策未改。原失败证据保留。以下均为本次新执行，不挪用旧PASS：

- 完整canonical测试：75文件/945项全部PASS，maxWorkers=2，106.79s；全部原断言及timeout不变。Lint/typecheck/diff-check PASS；Web/Mobile/Capacitor sync/Android Debug全部exit0，Gradle34s。日志 `outputs/rc62-test-01/clean-*.log`。未构建Release，Debug不是RC或Stable。
- 科学抽查：bestCondition按保存时完整条件分组，descriptive使用样本SD，n=1 sd=null；electrolyteComparison比较各完整条件均值而非混组；insightsViewModel先筛电解液，再聚合/排名，各材料选最佳完整条件Mean FE而非最佳单条。insightsBestCondition A1–A5及统计/Insights相关全量回归通过。
- 标曲：resolveCalculationCurve显式ID精确匹配，invalid/类型/峰位错误返回null，无内置fallback；无ID仅取有效当前曲线，肟默认1.35，1.35/1.95隔离。useElectroLab预览、replicate计算和saveExperiment复用同一resolved curve/result。curveVersionedEditing真实事务失败回滚及峰位隔离、auditRemediationPhase1Browser保存/日期/非法派生回归通过。
- 模板/记录/实验速查：真实浏览器模板只读定义、取消/返回不写入、未来默认不重写旧草稿/历史均通过；Records和本地日期测试通过。实验速查四入口、只读/无持久化、500mL/100%及全部Na/K配方、NMR合并/最新流程均有当前测试覆盖；Owner既有内容验收保留，不转移给尚未生成RC。
- 持久化/恢复：orchestration的busy guard、pause/snapshot/replace/settings/sync和失败补偿，restore的五表RW清空/写入/count校验保持原位。backup、phase7aHardening、phase7cPersistence全通过，包含真实事务故障后五表/UI不变、pause/drain顺序、settings/DB/UI补偿、duplicate restore、当前/历史roundtrip。无schema/backup payload变更。
- Android/Back：phase7dInteraction、Calculate管理返回、模板返回、phase7e工作流全通过，focus/Tab/Shift+Tab/背景焦点约束原断言不变；实际Android Debug编译通过，不声称新包真机验收。
- 新fresh安全：`.release-work/security-exception-vXiCij/RESULT.json`，clean13341ef/0acbbcd来源；独立npm ci、补丁身份、current/fresh各32项安全回归、Git worktree安全清理通过。rootFull真实exit1，仅政策允许单advisory/8High propagation，其余三audit exit0/zero；结论严格为 **CONDITIONAL PASS under current verified-backport policy**，不是audit clean。政策及所有security identity未修改。
- 旧签名readiness实际exit0 / LEGACY SIGNING CONTINUITY VERIFIED；未启用inactive RSA，未重签现有包。106个protected路径/hash全部未变，包括现有Stable APK/manifest/archive、authority/LATEST_STABLE、root/tooling锁/依赖、appMeta及签名/安全/发布政策。

审计范围内未发现未解决P0/P1、科学/DB/persistence/备份恢复回归；原两项阻塞均解决，所有functional gates PASS，安全满足当前治理、签名就绪、Stable不变，故 **PRE-RELEASE AUDIT PASS / MAY ENTER AUTHORIZED VERSION BUMP**。不扩大为穷尽性无缺陷保证。现版本仍1.0.61/vc62；仅下一步允许appMeta提升1.0.62/vc63并从新clean提交重跑门禁。Offline recovery保持PENDING/NOT VERIFIED，不宣称public/immutable readiness。

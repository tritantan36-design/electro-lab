# 1.0.62 / vc63 Pre-Release Full Audit — BLOCKED BEFORE EXECUTION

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

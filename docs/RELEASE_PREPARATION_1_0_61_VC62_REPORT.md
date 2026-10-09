# Release Preparation — 1.0.61 / vc62 — 2026-10-09

## 1. Executive Summary

```text
RELEASE PREPARATION BLOCKED
PRE-BUILD GATE FAILED
NO RELEASE CANDIDATE AUTHORIZED
```

已完成精确提交Post-Remediation Audit、当前状态/契约文档收口及提交、冻结clean基线、独立detached checkout、真实fresh npm ci/postinstall和只读legacy签名readiness。

在安装后fresh identity gate发现 **root package-lock原始字节SHA256不一致**，按本阶段文档第11/54条立即停止。只读诊断证明仅为主工作区CRLF与提交/fresh LF差异；JSON依赖内容、canonical executable source SHA、HEAD、tooling lock一致。不能据此无授权放宽“lock SHA必须一致”要求，也没有修改锁文件后继续。

未运行本轮fresh完整工程门/专项与完整security validator，未assembleRelease、生成新Release manifest、冻结/交付新RC。旧报告PASS不替代本轮未执行项目。版本、科学逻辑、UI、schema、依赖/lock、签名/security policy均未修改；旧Stable authority不变。

## 2. Starting Git State

开始HEAD：`bfaad7b5ce1411dcfa9ac7fe061d7f64c2554cac`。仅 `docs/POST_REMEDIATION_FULL_AUDIT_2026_10_09.md` untracked；unstaged tracked diff与index为空，diff check通过。重新读取15条log，Phase1 `b6c6dca`、Phase2 `816cba0 / 50b6d91 / 85acef6 / 44216d0`及Phase2 docs closeout存在。

精确stage审计报告后cached diff check通过，提交：

```text
e382ebf — docs: record post-remediation full audit
```

只提交该已完成报告，不重写其中历史结果。

## 3. Documentation Closeout

第二次精确docs-only提交：

```text
37d629418e3747ad83e5c0e8108f31e157aad082
docs: align release preparation baseline
```

包含CURRENT_DOCUMENTATION_INDEX、STABLE_PREPARATION_CHECKLIST、DESIGN、GLOBAL_UI_SPEC、SETTINGS_PAGE_SPEC及新增CURRENT_CALIBRATION_UI_CONTRACT。当前入口链接Phase1/Phase2/Post-remediation；旧状态保留为historical，互斥标曲MUST指向唯一当前有效契约。没有修改产品实现或历史报告SHA/PASS/FAIL。A08仅当前入口收口，不宣称全部解决；A09–A11仍OPEN / NON-BLOCKING P3。

提交后working tree/index clean；冻结此HEAD执行fresh。阻断后仅更新当前状态入口并新增本报告，未再提交或改动executable source。

## 4. Frozen Source Identity

| Identity | Frozen main value |
| --- | --- |
| Release Preparation HEAD | `37d629418e3747ad83e5c0e8108f31e157aad082` |
| Last executable-source commit | `44216d0747413ffa721cff91c6fcff2caed6eb2e` |
| Executable source SHA256 | `b22baa033799115d824925235a7fdcee5b229c335091a66505f5530068e3b5e1` |
| Digest format | `electrocatalysis-source-v2-lf`，实际脚本读取 |
| Root lock raw SHA256 | `5c0615c882552e8e3f21821a3437894a2629751ee474bc2e48605631811a3d29` |
| Tooling lock raw SHA256 | `d2d4f632c58ff2a72a93cd22b43051881ad61ae2de822e3f6aa18bf6f90e952c` |
| App / package | 1.0.61 / vc62 / cn.minc.electrocatalysislab |
| Node / npm | v24.18.0 / 11.16.0 |
| DB / backup schema / backupVersion / record schema | 6 / 1 / 1 / 1 |
| Formula / calculation | electrocatalysis-core-v1 / ammonia-v1 / oxime-v1；NO₂⁻副产物nitrite-byproduct-v1 |

HEAD新增docs并非executable source变更。未bump版本或改回任何值。

## 5. Fresh Checkout Identity

独立detached checkout：`D:/GPT/.rc61-i43JPj/checkout`，from frozen HEAD，未复用旧node_modules/build/APK/receipt。复制的仅为ignored Android SDK local.properties配置。临时worktree及安装证据保留，不自动递归删除，以便核验。

`npm ci --include=dev --fetch-timeout=30000 --fetch-retries=1 --no-fund`，本轮exit0。root postinstall真实执行 `patch-braces-security.mjs`（applied=true/五postimages）与隔离tooling安装；root未传ignore-scripts，tooling的ignore-scripts是现有官方postinstall契约。没有node_modules junction或旧patched依赖复制步骤。

### RP-01 — Pre-build blocker: exact raw root-lock identity mismatch

| Check | Main | Fresh / committed blob |
| --- | --- | --- |
| HEAD | 37d629418e3747ad83e5c0e8108f31e157aad082 | 相同 |
| Git before report | clean | clean |
| Canonical source SHA | b22baa033799115d824925235a7fdcee5b229c335091a66505f5530068e3b5e1 | 相同 |
| Root lock raw SHA | 5c0615c882552e8e3f21821a3437894a2629751ee474bc2e48605631811a3d29 | 1ae97eacb4d118710113dc0dda52cad0060506f01babde0d177c7a91e2f1dcab |
| Root lock bytes | 532961 | 518168 |
| CRLF count | 14793 | 0 |
| LF count | 14793 | 14793 |
| LF-normalized SHA | 1ae97eacb4d118710113dc0dda52cad0060506f01babde0d177c7a91e2f1dcab | 相同 |
| Parsed JSON equality | true | true |
| Tooling lock raw SHA | d2d4f632c58ff2a72a93cd22b43051881ad61ae2de822e3f6aa18bf6f90e952c | 相同 |

`git ls-files --eol`：main rootlock为 `i/lf w/crlf attr/text=auto eol=lf`；fresh为 `i/lf w/lf attr/text=auto eol=lf`。`.gitattributes`既有 `* text=auto eol=lf`；Git规范化后无diff，但原始字节hash仍不同。fresh与committed blob逐字节hash一致。

这不是已发现依赖版本/科学算法漂移，不撤销此前独立审计的科学结论；它违反本轮要求的exact raw lock一致性，是可复现的发布准备阻断。没有将canonical source hash相同偷换成raw lock PASS。

Recommendation：需owner另行授权仅将主工作区root package-lock的CRLF规范化为LF（依赖/JSON不变、旧报告原hash保留），然后重新冻结/记录实际raw lock SHA并启动新的fresh完整流程；或者由owner明确另行制定lock身份契约。当前未执行这两种选择。

## 6. Fresh Engineering Gates

| Gate | This run |
| --- | --- |
| Detached checkout | exit0 |
| Fresh npm ci/postinstall | exit0 |
| Fresh source identity | FAIL：root raw lock mismatch |
| npm run test -- --maxWorkers=2 | NOT EXECUTED；已在前置门停止 |
| lint/typecheck/build/build:mobile/android:debug | NOT EXECUTED |
| Dedicated regression suites | NOT EXECUTED |
| Fresh npm ls/image-worker checks | NOT EXECUTED |

主工作区tracked test源码skip/only/todo/skipIf/runIf扫描无命中；未修改任何测试。此前70文件/861测试只是上一轮审计结果，不把它们记成本轮fresh PASS。全工程/专项从未启动，不存在本轮全测试PASS声明。

## 7. Security Gate

完整四组独立audit与standing validator：**NOT EXECUTED IN THIS RELEASE PREPARATION**，因为身份前置门先失败。没有复用Post-remediation的fresh receipt；没有扩大例外、升级依赖、运行audit fix或降低severity要求。

fresh npm ci的附带摘要显示root8 High、tooling0；这不是要求的四组raw audit/distinct advisory映射/live/fresh/32-test治理结果，不足以判定本轮CONDITIONAL PASS。当前完整security verification待重新启动流程执行。npm ci亦输出glob deprecation及部分安装脚本allow-scripts提示，原日志保留；未静默approve脚本/改npm或依赖。本轮未运行构建，未判断其对构建的实际影响。

## 8. Signing Readiness

本轮通过with-release-signing wrapper只读readiness，exit0 / `LEGACY SIGNING CONTINUITY VERIFIED`，errors=[]；实际校验证书私钥entry与凭据，不输出secret。批准证书SHA256：`3660dfb189306e49d973a7f91c9cbc1cb35cc93921f0292e8db28b3fa10b4094`。

release→signingConfigs.release、debuggable=false；policy中的new RSA仍inactive/rotation deferred。当前tracked敏感keystore/DPAPI/signing/local properties路径和常见private-key/token模式扫描无命中，实际legacy/DPAPI/local.properties仍ignored。范围仅当前tracked文件，不认证所有Git历史/外部磁盘。没有签新APK或启用新key。

## 9. Release Build

**NOT EXECUTED / PRE-BUILD BLOCKED**。已发现并读取现有官方release-preflight、release-manifest、with-release-signing、release-rotation和APK delivery workflow及此前orchestration。为本阶段生成的ignored编排只执行到fresh identity；release分支从未调用，不存在绕过前置门的assembleRelease。

现有Gradle Release输出如存在仍属此前候选，不能按文件时间或版本名认定为本轮新包；未覆盖它或修改LATEST_RELEASE_CANDIDATE。

## 10. APK Identity

新1.0.61/vc62 Release APK：**NOT GENERATED**。新APK package/minSdk/targetSdk/permissions/providers/plugins/debuggable/signer/hash/bytes均无本轮产物可检查，标为NOT APPLICABLE，不填旧Debug/Release的值冒充新结果。

## 11. Release Manifest

**NOT GENERATED**。未复制/改写旧manifest；没有新manifest路径或SHA。STARTING_IDENTITY与诊断JSON是准备证据，不是Release manifest。

## 12. Artifact-aware Preflight

**NOT EXECUTED**，因没有被授权生成的新APK/manifest。不以structural debug-governance或旧preflight替代；不存在本轮artifact-aware PASS。

## 13. Frozen RC Identity

| Required item | Status |
| --- | --- |
| RC APK path / SHA / bytes | NONE — no new authorized RC |
| RC manifest path / SHA | NONE |
| Candidate source HEAD / executable SHA | 见第4节，仅准备基线，不认证APK |
| New APK signer SHA | NOT APPLICABLE；readiness不是APK签名验证 |

原Stable重新hash仍为 `18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc`，原manifest raw SHA仍 `4e2b9ea6887b53dcef5ad1fe9ffa6f55e05dde44ff72dcd79e61fe40770d9dd0`。原1.0.59/vc60目录/文件/验收未移动、重命名、覆盖或重写。统一APK入口及既有candidate pointer未更新，不暗示其中旧包等于本轮1.0.61候选。

## 14. Device Acceptance Checklist

**仅后续模板；当前没有新exact RC，禁止据此安装/登记PASS。** 新流程通过并冻结APK后必须填写exact SHA256，不能只写“1.0.61测试过”；旧验收不继承。

- [ ] 核对未来报告APK完整SHA256；不卸载、不清数据，从现有安装直接覆盖。
- [ ] 覆盖安装成功、正常启动，显示1.0.61/vc62。
- [ ] 现有Records、current/history标曲、反应模板、电解液模板、设置保留。
- [ ] Calculate计算、新建实验保存、Records打开/详情、Insights正常。
- [ ] current→新版本、history→新版本；旧实验仍引用原curve。
- [ ] Oxime1.35/1.95隔离正常。
- [ ] Android Back、IME/输入框/底部导航正常。
- [ ] backup/export基本路径正常，无崩溃/白屏/数据丢失。

## 15. Remaining A09–A11

均 **OPEN / NON-BLOCKING P3**：测试实现依赖/等待与runtime维护、SettingsPageContent耦合/test-only旧helper、大chunk/Gradle/Vinext告警与大列表规范化成本。未顺手修复。A08更广文档债务仍open；本阶段只当前入口澄清。RP-01属于本轮exact lock身份阻断，不把其描述为新科学P0或篡改旧审计结论。

## 16. Offline Recovery Boundary

**PENDING / NOT VERIFIED**。没有专项恢复验证、真机验收、Stable promotion、tag、push、GitHub Release或公开分发。不宣称public / immutable disaster-recovery readiness。

## 17. Final Verdict

```text
RELEASE PREPARATION BLOCKED
PRE-BUILD GATE FAILED
NO RELEASE CANDIDATE AUTHORIZED
```

STOP。等待owner对RP-01另行授权。没有静默改lock/源码、换hash、复用旧PASS或在失败后继续构建。

实际执行/evidence：`.release-work/phase-release-prep-1.0.61-vc62-20261009/`，含STARTING_IDENTITY、FRESH_LOCATION、signing-readiness、fresh-worktree-add、fresh-npm-ci日志/exit、main-hygiene、FAILURE-fresh及LOCK_IDENTITY_DIAGNOSTIC。fresh worktree保留在 `D:/GPT/.rc61-i43JPj/checkout`，clean detached、无新构建输出；未自动清理其独立依赖。

最终HEAD仍 `37d629418e3747ad83e5c0e8108f31e157aad082`，executable source SHA及root/tooling原始lock均保持冻结值。index为空；仅阻断状态说明的两个当前文档修改与本新增报告未提交，ignored编排/日志不纳入Git。没有executable source commit或新Release候选。

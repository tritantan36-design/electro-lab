# Stable preparation checklist

## Current Local Stable — 1.0.63 / vc64 — 2026-10-21

**STABLE PROMOTION PASS / EXACT-ARTIFACT DEVICE ACCEPTANCE PASS / LOCAL STABLE BASELINE READY.**
见[验收](EXACT_APK_DEVICE_ACCEPTANCE_1_0_63_VC64.md)、[晋升](STABLE_PROMOTION_1_0_63_VC64_REPORT.md)和唯一[authority](LOCAL_STABLE_AUTHORITY.json)。下方所有旧 current/RC/pending 段落均为当时历史，不覆盖本节。

- [x] Owner“此包人工验收 PASS”仅绑定 exact `6daecec8a0f4cc2ee0b341caf6d683017ba3e37f7a3fe008b706fc18fde38130`，不虚构设备或逐项 PASS。
- [x] 原始manifest/provenance不改；同一原包归入canonical archive，无APK rebuild/resign/版本变更。
- [x] 原构建main/fresh/artifact-aware full各101文件1294测试及工程门PASS；本次lifecycle apply再执行当前live/fresh安全，仅原例外CONDITIONAL PASS，非audit clean。
- [x] 现行plan/prepare/apply DONE；Current 1.0.63/vc64，Previous 1.0.62/vc63；authority/LATEST_STABLE/generation/native/owner绑定一致。
- [x] 原102保护项中97不变，5个authority/派生索引按sealed计划更新；LATEST_DEBUG/旧Stable及RC证据不改；1.0.61二进制保留，无额外清理。
- [ ] Offline recovery PENDING / NOT VERIFIED；public/immutable readiness未认证。
- [ ] 无tag/push/GitHub Release/公开分发，后续须单独授权。

## Historical checklist below — NOT CURRENT AUTHORITY

## Current Local Stable — 1.0.62 / vc63 — 2026-10-18

**STABLE PROMOTION PASS / EXACT-ARTIFACT DEVICE ACCEPTANCE PASS / LOCAL ARCHIVE COMPLETE.**
见[晋升报告](STABLE_PROMOTION_1_0_62_VC63_REPORT.md)及[当前 authority](LOCAL_STABLE_AUTHORITY.json)。下方旧 RC pending/blocked 和 1.0.61 current 段落仅为历史快照。

- [x] Owner 对 exact `532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590` 人工验收 PASS，并单独授权晋升。
- [x] 原 APK/manifest/provenance 原字节归档；无 Release rebuild/resign/version bump。
- [x] 窄工具修复 clean36ce8ec；86 targeted、991 full、lint/typecheck/diff/Web/Mobile/Android Debug PASS；fresh 安全 CONDITIONAL PASS，旧签名连续性 PASS。
- [x] collector 实际及重复收录 PASS；authority/LATEST_STABLE/代际快照一致；当前 1.0.62，上一 Stable 1.0.61。
- [x] 按 owner 更新授权删除 1.0.59 APK，仅保留全部历史证据；严格 hash-pinned metadata-only 兼容通过。
- [ ] Offline recovery PENDING / NOT VERIFIED；public/immutable readiness 未认证。
- [ ] 无 tag/push/GitHub Release/公开分发；另行授权才可执行。

## Historical preparation journal — 以下不是当前状态权威

## Current Release Candidate — 1.0.62 / vc63 — 2026-10-18

**EXACT SIGNED RC VERIFIED / DEVICE ACCEPTANCE PENDING / AGGREGATE INDEX BLOCKED / NOT STABLE.** [报告与直接APK路径](1_0_62_VC63_RELEASE_CANDIDATE_PREPARATION.md#15-2026-10-18-current-result--exact-rc-verified)。Current Stable仍下方1.0.61 authority，不因本节变更。

- [x] owner授权1.0.62/vc63；独立严格版本预期最小同步，clean build033a9fc / source8bd564c5。
- [x] targeted27、full945、artifact-aware full945及全部工程门PASS；legacy签名、non-debuggable、嵌入来源/manifest/原字节一致性验证通过。
- [x] 新live/fresh安全满足原standing policy，真实root-full exit1/单advisory/8High entries，其他三audit exit0；CONDITIONAL PASS，非audit clean。
- [x] exact APK `532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`，3605247bytes；manifest `7fdee4d9a73a096ba64e40272fca27a6bc5947cce53bdba88514c1a629a0e6cf`。
- [ ] RC62-DELIVERY-01：global INDEX/CATALOG收录被旧Debug验收状态冲突阻塞；旧记录不改，RC目录/manifest/工具交付记录已保留，另行授权兼容修复。
- [ ] Owner对上述exact SHA覆盖安装、数据保留和功能验收；不移用旧Debug/Stable人工PASS。
- [ ] Stable promotion未执行；只能在新exact artifact验收且Owner另行授权后推进，不能rebuild/resign。
- [ ] Offline recovery PENDING / NOT VERIFIED；未tag/push/公开发布，不宣称public/immutable readiness。

## Current Local Stable — 1.0.61 / vc62 — 2026-10-09

**STABLE PROMOTION PASS / DEVICE ACCEPTANCE PASS — OWNER CONFIRMED.** 见[晋升报告](STABLE_PROMOTION_1_0_61_VC62_REPORT.md)及[当前authority](LOCAL_STABLE_AUTHORITY.json)。

- [x] exact accepted APK SHA `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`，bytes3600591，manifest与既有RC原字节一致。
- [x] Stable artifact只读签名/aapt/manifest/source/locks核验通过；其冻结executable仍5b26010及985b0b38 source，不等于后续交付工具维护HEAD。
- [x] owner明确总体人工覆盖/数据保留/核心功能/最新UI验收PASS；未提供的细分设备元数据不猜测。
- [x] 新Local Stable归档逐字节及13个支持文件inventory核验通过，Current Stable pointer指向Release，不是Debug。
- [x] 旧Stable与旧RC原字节/hash保留，分别为Historical Stable和NOT PROMOTED。
- [x] 仅docs精确提交；无rebuild/resign/版本/源码/依赖/安全/签名更改，无tag/push/公开发布。
- [ ] Offline recovery PENDING / NOT VERIFIED；不宣称public/immutable readiness。
- [x] 已授权定向解决收录工具硬编码历史Stable风险：canonical authority驱动、验证失败封闭、动态历史发现、Debug/RC隔离；RED→GREEN、真实隔离collector与全部工程门验证。见[修复报告](STABLE_DELIVERY_AUTHORITY_HARDCODED_REFERENCE_REMEDIATION.md)。仅工具源码维护，真实Stable/RC/Debug证据及生产派生outputs不变；非重新晋升。

A08/A10 RESOLVED；A09 IMPROVED / ONGOING / NON-BLOCKING；A11 BASELINE COMPLETE，A11-2 DEFERRED / NOT JUSTIFIED AT EXPECTED NORMAL SCALE。当前状态见 [工程基线](CURRENT_ENGINEERING_BASELINE.md)。Offline recovery 继续 DEFERRED / PENDING / NOT VERIFIED。以上是既有 Stable 汇总，不是新 Release 门禁执行。

以下全部为历史快照，包括旧 “Current RC” 标题。已晋升的 37936e artifact 不再待晋升；07ee RC 从未晋升。

## Current 1.0.61/vc62 Release Candidate — latest calibration UI — 2026-10-09

**RELEASE PREPARATION PASS / EXACT-APK DEVICE ACCEPTANCE PASS — OWNER CONFIRMED / READY FOR STABLE PROMOTION.** 见[新RC报告](RELEASE_PREPARATION_1_0_61_VC62_UI_REFRESH_REPORT.md)及[人工验收记录](EXACT_APK_DEVICE_ACCEPTANCE_1_0_61_VC62_UI_REFRESH.md)。

- [x] 用户授权的8文件精确提交，clean冻结5b26010；source/两个locks在独立fresh核对一致。
- [x] 新fresh npm ci、70文件/863全量、27文件/485专项及完整工程门通过，无跳过。
- [x] 实时四audit真实exit1/0/0/0；单braces advisory standing CONDITIONAL PASS。
- [x] 批准旧signer、non-debuggable Release、manifest/embedded identity及artifact-aware full通过。
- [x] exact RC SHA `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`，冻结/统一副本一致，完整验收清单已生成。
- [x] 此新exact APK人工覆盖安装/数据保留/核心功能/最新UI验收PASS — OWNER CONFIRMED；不是旧artifact PASS的继承，未提供的细分元数据未补造。
- [ ] 新exact验收PASS后另行执行Stable晋升；当前authority仍旧18a53e。
- [ ] Offline recovery PENDING / NOT VERIFIED，无public/immutable readiness声明。

旧07ee RC及原Stable保留，无tag/push/公开分发。A08更广债务和A09–A11仍open。以下为历史快照，不认证当前新包。

## Previous Release Candidate — historical LF restart snapshot

**RELEASE PREPARATION PASS / EXACT-APK DEVICE ACCEPTANCE PENDING / NOT STABLE.** 见[本轮成功报告](RELEASE_PREPARATION_1_0_61_VC62_LF_RESTART_REPORT.md)。

- [x] clean冻结a666059；root lock LF raw SHA与fresh一致，无依赖语义/版本变更。
- [x] 新独立fresh npm ci、861全量/440专项、所有工程门、实时四audit及standing CONDITIONAL PASS。
- [x] 批准legacy signer、non-debuggable Release、manifest/embedded provenance、artifact-aware full及冻结副本核验。
- [x] exact RC SHA `07ee5c75217949009166e507697d886794bf5a9eb693bedb90ebbf7e281590bf`，统一outputs/apk入口与清单。
- [ ] 本exact APK人工覆盖安装/数据保留验收（不得卸载/清数据或继承旧PASS）。
- [ ] 另行授权Stable promotion；本轮只到RC。
- [ ] Offline recovery **PENDING / NOT VERIFIED**，不宣称public/immutable readiness。

A08更广债务、A09–A11仍open；旧Stable authority18a53e保持。以下准备/阻断状态原样作为历史，不是本轮RC结论。

## Historical post-remediation baseline — 2026-10-09

本轮发布准备已尝试并 **BLOCKED BEFORE BUILD**：clean `37d6294`、fresh npm ci PASS，root lock raw SHA因main CRLF/fresh LF不一致，fresh identity未通过；未进入本轮工程/完整安全/Release/manifest/artifact gates。见[阻断报告](RELEASE_PREPARATION_1_0_61_VC62_REPORT.md)。以下READY是审计资格，不是本轮RC生成结果；后续需新授权处理exact lock再重新验证。

**READY FOR RELEASE PREPARATION / NOT STABLE.** [Phase1](AUDIT_REMEDIATION_PHASE_1_SCIENTIFIC_DATA_INTEGRITY_REPORT.md)、[Phase2](AUDIT_REMEDIATION_PHASE_2_DEPENDENCY_SECURITY_REPORT.md)及[独立复审](POST_REMEDIATION_FULL_AUDIT_2026_10_09.md)完成；当前1.0.61/vc62，861测试、全部工程门、signing readiness PASS；root full原始exit1仅exact braces，production/tooling零，standing validator CONDITIONAL PASS。下方整改前阻断是历史状态，不能替代当前实证。

- [x] Phase1修复、Phase2依赖整改及独立全审计重新验证。
- [x] 当前入口链接与标曲[有效契约](CURRENT_CALIBRATION_UI_CONTRACT.md)明确；A08更广债务仍open，不宣称全部关闭。
- [ ] 本轮冻结clean HEAD、独立fresh install/full工程及实时安全门。
- [ ] 同一冻结source的批准legacy签名Release、manifest及artifact-aware full验证。
- [ ] exact frozen APK人工覆盖安装及数据保留验收；不得继承旧包结果。
- [ ] 后续单独授权的Stable promotion；本轮只至RC。
- [ ] Offline recovery **PENDING / NOT VERIFIED**；不宣称public/immutable readiness。

A09–A11 OPEN / NON-BLOCKING P3；本轮不修测试、架构或性能。既有Stable authority仍为 `18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc`（1.0.59/vc60）。不tag/push/公开分发。

## Historical preparation records — not current status

## 1.0.61/vc62 actual gate result — 2026-10-09

**SOURCE COMMITTED / ENGINEERING GATES PASS / SECURITY GOVERNANCE FAIL CLOSED / RELEASE BLOCKED / NOT NEW ACCEPTED STABLE.** Source `12fa723`, canonical 1.0.61/vc62, 816 regression tests and clean main six engineering gates/diff PASS; legacy readiness PASS. Root full now exit1/14 High+1 Critical and production audit exit1/2 High (next/source-map-js); both tooling audits zero. Existing braces exception cannot cover new facts. New independent security-only fresh npm ci/32 tests PASS; fresh full engineering/Release/manifest/artifact full/device acceptance NOT EXECUTED. No new candidate or Stable promotion. Separate targeted security remediation authorization needed; see [actual report](RELEASE_1_0_61_VC62_VERIFICATION_REPORT.md). Accepted18a53e authority/offline PENDING/no tag-push-public restrictions unchanged. Below are historical preparation records.

## 1.0.61/vc62 authorized preparation — 2026-10-08

- [x] Owner authorized precise source commit, version increase and legacy-signature Release workflow.
- [ ] Clean main and independent fresh installation/full verification.
- [ ] New live dependency exception validation, signed Release, manifest and exact-artifact verification.
- [ ] New exact-SHA device acceptance and subsequent Local Stable closeout.
- Existing accepted Stable SHA remains `18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc`.
- Offline recovery PENDING / NOT VERIFIED; no public/immutable readiness, tag, push or public release.

## 1.0.60/vc61 restarted Release candidate — verified, 2026-10-04

**VERIFIED SIGNED RELEASE CANDIDATE / STANDING EXCEPTION VALID / READY FOR EXACT-ARTIFACT DEVICE ACCEPTANCE.** Clean build `e0964a3`, new main/fresh each 790 tests and full gates PASS; approved old-key non-debuggable Release exact SHA `25ae2c9685a0aaefd9483244dad28922998ccbd3b772815170131e28a58cb63d`, new truthful manifest and independent comparisons/artifact-aware Stable full PASS. Root full preserves actual exit1/8 High/single advisory; other three zero, new standing live/fresh validation CONDITIONAL PASS. See [Release report](RELEASE_1_0_60_VC61_RESTART_VERIFICATION_REPORT.md) and unified `outputs/apk/LATEST_RELEASE_CANDIDATE.json`.

- [x] Restarted clean main/full independent fresh npm ci/full engineering, no older interrupted receipts reused.
- [x] Approved legacy Release, exact frozen bytes, new manifest/lineage/current standing audits and full artifact verification.
- [ ] Exact-SHA owner overlay/data/function device acceptance for 25ae2c...; old Debug/1.0.59 PASS not substituted.
- [ ] Subsequent authorized exact-artifact Local Stable closeout/archive; current authority still original 18a53e... .
- [ ] Offline recovery PENDING / NOT VERIFIED; no public/immutable readiness, tag/push/distribution.

## Security Exception Governance v2 — actual PASS, 2026-10-04

**SECURITY EXCEPTION GOVERNANCE V2 VERIFIED / STANDING VERIFIED-BACKPORT EXCEPTION ACTIVE / READY TO RESTART 1.0.60/vc61 RELEASE WORKFLOW.** Clean implementation `8be060a`, 790 tests/all six engineering gates/diff/npm ls/image harness PASS. Current live advisory/registry/identity/audits and a new independent clean fresh npm ci/postinstall/32 tests/source binding PASS. Root full is still actual exit 1 / 8 High / one advisory; other three zero. App version alone no longer expires approval, but security fact drift/project-major/revocation/fix always does. See [final v2 report](SECURITY_EXCEPTION_GOVERNANCE_V2_VERSION_INDEPENDENT_BACKPORT_REPORT.md).

- [x] Exact scoped owner standing decision and new v2 policy identity, without repinning patch/security facts.
- [x] Current main engineering/live/fresh security validation with truthful audit receipts.
- [ ] Restart new clean main/fresh full Release workflow; do not resume former interrupted state.
- [ ] New Release/manifest/artifact verification/exact-artifact device acceptance, not performed in this phase.
- [ ] Offline recovery PENDING / NOT VERIFIED; no public/immutable distribution claim or tag/push authorization.

## Security Exception Governance v2 — implementation, 2026-10-04

Owner-approved temporary standing policy now binds this exact project/1.x family and canonical security facts, not each app patch version/vc. Version change alone no longer expires it; drift/revocation/2.x/official fix still blocks. Current full/live/fresh verification pending; this phase builds no Release/manifest/Stable archive. See [standing decision](BRACES_STANDING_VERIFIED_BACKPORT_EXCEPTION_DECISION.md) and [v2 report](SECURITY_EXCEPTION_GOVERNANCE_V2_VERSION_INDEPENDENT_BACKPORT_REPORT.md). Governance PASS permits only restarting a new clean main/fresh Release workflow; previous artifact acceptance/offline pending unchanged.

## 1.0.60/vc61 actual gate result — 2026-10-04

SOURCE COMMITTED (`2d67db9`) / ENGINEERING GATES PASS (758 tests and all six gates) / LEGACY SIGNING VERIFIED / SECURITY GOVERNANCE BLOCKED / RELEASE NOT BUILT / NOT STABLE. Root full remains exit 1 / 8 High / one advisory; other three zero. The 1.0.59/vc60-only exception was not extended. New Debug is only a verification output, not owner-accepted Release; full fresh engineering/artifact-aware Stable verification remains pending after security unblock. See [actual execution result](STABLE_1_0_60_VC61_EXECUTION_2026_10_04.md). Old exact Stable authority and offline-recovery pending are unchanged.

## 1.0.60/vc61 renewed authorization — 2026-10-04

Owner authorizes precise current-change commit, legacy signing, full verification and Release build. SOURCE PREPARATION / VALIDATION PENDING / NOT STABLE; see [execution record](STABLE_1_0_60_VC61_EXECUTION_2026_10_04.md). New-version security governance must pass independently; the 1.0.59/vc60 exception cannot be extended implicitly. Existing accepted Debug feedback does not certify a new Release. Prior exact-artifact Stable authority remains unchanged; offline recovery remains pending.

## Current Phase 8C exact-artifact device/local closeout — 2026-10-03

**VERIFIED SIGNED RELEASE CANDIDATE / PATCHED-DEPENDENCY EXCEPTION VALID / EXACT-ARTIFACT DEVICE ACCEPTANCE PASS / READY FOR LOCAL STABLE ARCHIVE / RELEASE CLOSEOUT.** Owner directly accepted exact SHA `18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc`, without uninstall/data clear; overlay, retained data and all stated smoke checks PASS. Agent attribution is manual owner evidence, not adb testing. Local archive completed at `outputs/releases/1.0.59-vc60-2026-10-03-local-stable-18a53e3a/`, exact existing APK and byte-identical original manifest; no rebuild/sign/version/source/security-policy change. See [Phase 8C acceptance/local closeout](PHASE_8C_EXACT_ARTIFACT_DEVICE_ACCEPTANCE_LOCAL_STABLE_CLOSEOUT.md).

- [x] Exact-SHA owner device acceptance and user-data retention PASS; no earlier APK acceptance substituted.
- [x] Read-only existing artifact/manifest/provenance/approved signer/patch identity cross-check; 8B full-gate authority preserved.
- [x] Existing accepted bytes and necessary manifest/verification/provenance copied to distinct local archive; authority SHA unchanged.
- [ ] Offline recovery **PENDING / NOT VERIFIED**; **PUBLIC/IMMUTABLE STABLE DISTRIBUTION BLOCKED BY OFFLINE RECOVERY**.
- [ ] Separate future authorization/readiness for tag/push/GitHub Release/public distribution; none performed.

## Prior Phase 8B-RC v2 snapshot — technical PASS, device then pending

## Current repaired Phase 8B-RC v2 status — 2026-10-03

**VERIFIED SIGNED RELEASE CANDIDATE / PATCHED-DEPENDENCY EXCEPTION VALID / READY FOR PHASE 8C DEVICE ACCEPTANCE.** User-authorized embedded format repair committed at `c393565`, new clean source digest b913...; main/fresh full engineering each 731 tests/64 files and all gates PASS. Genuine legacy-signed non-debuggable 1.0.59/vc60 Release original/frozen copy **SHA256 18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc**, 3598239 bytes. New manifest/independent cross-check/artifact-aware Stable full preflight PASS, exact current live/fresh exception CONDITIONAL PASS. Root full remains **exit 1 / 8 High / one GHSA**, other three zero; not audit clean. No version/formula/schema/signing rotation change. See [final RC v2 report](PHASE_8B_RC_V2_CLEAN_RELEASE_CANDIDATE_REPORT.md).

- [x] Missing embedded sourceDigestFormat repaired, regression gates and new clean source commit verified.
- [x] New current/fresh/npm ci/hash/security/full engineering and actual audits/live governance verified.
- [x] Genuine approved legacy Release, exact frozen bytes, new truthful manifest, independent comparisons and artifact-aware full Stable preflight.
- [ ] Exact-SHA overlay/data-retention/functional device acceptance; no adb available, do not infer PASS from historical strategy acceptance.
- [ ] Owner-controlled recoverable encrypted offline signing backup; **PUBLIC/IMMUTABLE STABLE DISTRIBUTION BLOCKED BY OFFLINE RECOVERY**.
- [ ] Any archive/tag/push/GitHub Release/public distribution requires separate authorization; none performed.

## Prior RC v2 blocked snapshot — preserved before authorized repair

## Current Phase 8B-RC v2 status — 2026-10-03

**BLOCKED — REQUIRED EMBEDDED sourceDigestFormat MISSING / NOT READY FOR PHASE 8C.** New clean baseline `1a5e511`, actual v2 source digest unchanged. Main and independent fresh npm ci/full engineering gates pass (723 tests/64 files each), actual root full audit remains exit 1 / 8 High / one approved advisory; other three audits zero. Main formal live/fresh exception validator returns CONDITIONAL PASS; legacy readiness verified. Actual new Debug APK extraction confirms required embedded format field absent. No Release/frozen RC/manifest/artifact-aware Stable preflight/device acceptance. Narrow source-provenance repair and new clean baseline authorization required; no success closeout commit. Recovery PENDING independently blocks public/immutable Stable distribution. See [RC v2 execution report](PHASE_8B_RC_V2_CLEAN_RELEASE_CANDIDATE_REPORT.md). Older snapshots below remain unchanged.

- [x] New clean main identity, exact approved patch and serial current engineering/audits/live exception verified.
- [x] Independent fresh npm ci, matching source/patch, 32 security tests and full engineering/four audits.
- [x] Legacy signing readiness, canonical first-Stable approval and no-manifest negative guard verified.
- [ ] Repair required embedded sourceDigestFormat under explicit narrow source-change/commit authorization; restart RC validation from repaired clean baseline.
- [ ] Complete fresh formal exception, full pre-build and genuine signed Release/frozen manifest/artifact-aware full preflight.
- [ ] Exact-artifact overlay/data/function smoke acceptance and owner-controlled offline recovery.

## Prior Phase 8B-RC-G snapshot — retained governance readiness, not RC artifact certification

## Current Phase 8B-RC-G status — 2026-10-03

**SECURITY EXCEPTION GOVERNANCE VERIFIED / BRACES LOCAL BACKPORT ACCEPTED FOR CURRENT RC LINE / READY TO RESTART PHASE 8B-RC.** Only owner-approved braces@3.0.3 / GHSA-vfj7-8cjw-p6xm for 1.0.59/vc60. **Root full audit = EXIT 1 / 8 High entries / one advisory, NOT audit clean.** Exact patched-dependency exception verified; root omit-dev/tooling full/tooling omit-dev still exit 0 / zero. Current 723 tests/64 files and engineering gates pass; live validator and actual full preflight conditionally pass with new independent fresh installations. No Release artifact generated. See [RC-G report](PHASE_8B_RC_G_PATCHED_DEPENDENCY_SECURITY_EXCEPTION_REPORT.md), [owner decision](BRACES_PATCHED_DEPENDENCY_SECURITY_EXCEPTION_DECISION.md) and [governance](RELEASE_GOVERNANCE.md).

- [x] Current-line owner exception decision; exact installed patch/advisory/graph identity verified.
- [x] Current security/compatibility/governance/full project gates and fresh install integrity verified; honest audit exit/counts retained.
- [ ] Explicit exception review **before each Stable**, **on every dependency update** and **when advisory metadata changes**; never carry automatically to 1.0.60+.
- [ ] Restart RC from new clean baseline: repeat full current/fresh gates, live audit/exception and fresh npm ci/hash/security; existing proof is not a future RC waiver.
- [ ] Evaluate official fixed release when available; remove local patch/exception and rerun all gates/four audits before normal audit-zero governance.
- [ ] Separately authorized Release/manifest/signature/exact-artifact device/offline-recovery acceptance and distribution decisions remain outstanding.

## Prior Phase 8B-RC-A2 snapshot — retained verdict under its earlier no-exception rule

## Current Phase 8B-RC-A2 status — 2026-10-03

**PARTIAL: TECHNICAL BACKPORT VERIFIED / REGISTRY AUDIT STILL BLOCKED / PHASE 8B-RC NOT READY.** Maintained five-file braces depth patch, exact pre/postimage checks, 32 security/compatibility tests and two independent clean fresh npm ci runs verified. Full main 687 tests / 63 files and all engineering gates PASS. Root full still exit 1 / 8 High affected-package entries from one advisory; root omit-dev and tooling full/omit-dev each exit 0 / zero. No audit waiver, fake version/name or Release candidate. Version/signing unchanged. See [A2 report](PHASE_8B_RC_A2_BRACES_SECURITY_BACKPORT_REPORT.md) and [patch provenance/maintenance](BRACES_SECURITY_BACKPORT_PROVENANCE.md). Await upstream release or separately authorized owner governance decision; any future RC must restart from a clean baseline.

## Prior Phase 8B-RC snapshot — preserved audit stop and investigation

## Current Phase 8B-RC status — 2026-10-03

Follow-up after owner-authorized targeted remediation investigation: no published compatible braces fix exists in the current registry metadata; upstream PR #72 remains open/unmerged. New readonly audits still show root full 8 High / exit 1, while root omit-dev and tooling full/omit-dev each return zero. Dependencies and audit policy remain unchanged. A maintained patch/fork or broader tooling replacement requires an explicit maintenance/trust decision; see [investigation](BRACES_DEPENDENCY_REMEDIATION_INVESTIGATION.md). This does not close the RC audit blocker or imply a Release was built.

**RELEASE CANDIDATE REJECTED / NOT READY FOR PHASE 8C — AUDIT BLOCKED**. Authorized cleanup-doc baseline commit `5547f031911e73ca0c0c07e0f3372daf67c66401` was actually clean; canonical 1.0.59/vc60 and executable digest are unchanged. Main 655 tests/62 files, lint/typecheck/Web/mobile/Android Debug/diff/npm ls/images all passed, and legacy signing readiness passed.

The freshly queried root full audit now fails with 8 High affected-package entries from the same braces advisory chain. Per RC instructions, stopped immediately: remaining three audits, fresh checkout/npm ci/fresh gates, assembleRelease, RC snapshot/manifest/full candidate preflight were NOT RUN. No new Release APK was generated; no historical zero audit or old APK substituted. Dependencies/locks/version/key rotation are unchanged. See [current RC report](PHASE_8B_RC_CLEAN_RELEASE_CANDIDATE_REPORT.md).

Offline recovery readiness NOT VERIFIED/PENDING; exact-artifact device acceptance PENDING/NOT AVAILABLE. No archive/tag/push/distribution. Targeted dependency investigation/remediation needs separate authorization; no fix/force/waiver was applied. The report/checklist are pending documentation changes, not a clean-release or successful-RC closeout.

## Prior Phase 8B-R3 snapshot — signing verified, not current RC readiness

## Current Phase 8B-R3 status — 2026-10-02

Signing blocker CLOSED; legacy signing continuity VERIFIED; independent Release configuration READY; overlay upgrade and data retention VERIFIED **as owner acceptance**, with granular device evidence NOT RECORDED. New-key rotation DEFERRED; new key/proof preserved and inactive. Version remains 1.0.59/vc60, first-Stable progression baseline 1.0.58/vc59, `ownerApproved=true`, `previousStable=null`.

This is not an overall READY FOR PHASE 8B declaration. Dependency governance is not remediated or waived in this signing-only phase. The document's historical Drizzle/esbuild Moderate finding is not reproduced by the 2026-10-02 readonly audits: root/tooling full/omit-dev each exit 0 with zero findings. That evidence does not retroactively change historical reports or close separate compatibility/prerelease risk review. Future RC still needs clean committed source, current full gates/audits, separately authorized Release build, exact embedded provenance, approved certificate, offline recovery readiness and per-RC owner smoke acceptance. No new Release APK is created here.

- [x] Actual legacy private-key entry, alias/password and approved fingerprint verified.
- [x] Release uses independent signingConfigs.release with explicit debuggable=false; no Debug fallback.
- [x] Existing non-debuggable legacy verification APK inspected; certificate continuity confirmed.
- [x] Owner reports overlay without uninstall, existing data retained and functions normal.
- [x] Inactive RSA identity and existing lineage/proof verified read-only; never activated.
- [x] Test/lint/typecheck/Web/mobile/Android Debug, images, package tree and Release dry-run verified; see [8B-R3 closeout](PHASE_8BR3_LEGACY_SIGNING_CONTINUITY_CLOSEOUT.md).
- [ ] Separate dependency/RC governance closeout and authorized current clean-source Release artifact.
- [ ] Per-RC detailed true-device smoke/data acceptance and owner-controlled offline recovery verification.

## Historical Phase 8A-C checklist — retained, not current release readiness

2026-10-02 · **SOURCE BASELINE COMMITTED AND VERIFIED / READY FOR PHASE 8B**。

7J最新状态：预先固定五轮fresh-process、每链3warmups/20samples，5/5全部原预算PASS；135指纹一致。F7H-02 CLOSED — TARGETED PERFORMANCE REMEDIATION VERIFIED，A17 CLOSED WITH PERFORMANCE BUDGET。日期/normalize仅局部复用，科学/历史/schema不变；604测试、完整工程门、Debug来源验证通过，audit High/Critical=0（1 Low/7 Moderate仍需审查）。见 [7J report](PHASE_7J_TARGETED_PERFORMANCE_REMEDIATION_REPORT.md) / [optimization evidence](PHASE_7J_OPTIMIZATION_EVIDENCE.md)。

用户已授权8A-C源码基线提交、定向换行/source identity修复和全新checkout验证。当前仍1.0.58 / vc59，Debug only，没有Stable Release。新checkout独立npm ci、611测试/58文件、工程门、完整debug preflight及APK来源验证通过；main/fresh v2 source digest一致且gitDirty=false。见 [8A-C报告](PHASE_8AC_COMMIT_EXECUTION_REPORT.md)。7H/7I旧NOT READY及首轮8A-C失败保留，不追溯改写；READY只代表源码基线就绪，不授权自动版本递增、签名、风险处置或发布。

## Prerequisite — 7J前置性能验收已完成

- [x] 预定义100/1000/10000×5fresh runs，保留全部raw，不择优。
- [x] 日期/normalize热点最小源码优化，测试及135输出指纹证明科学/历史等价；不虚称唯一环境/GC因果。
- [x] 全部链满足原7G预算，5/5 PASS；无阈值或容量策略变更。
- [x] 当前矩阵A17/F7H-02及readiness已更新；7H/7I历史不改。
- [x] F7H-01原始审计污染仍保留，A15/A18边界不隐藏。
- [x] 取得用户8A-C源码基线及定向修复执行授权；后续版本/签名/发布仍需单独授权。

## Source baseline — 已提交并独立验证

- [x] Review complete dirty worktree，包含untracked源文件/测试/native assets及发布脚本；8A完整逐路径审计。
- [x] 复核merge markers、secrets、generated files、意外删除；没有删除历史APK。
- [x] 批准169源码/工具路径与77文档路径的整文件提交；仅定向格式/来源修复追加提交。
- [x] 用户授权后执行两组commit、5文件来源修复commit及docs-only closeout；具体hash见报告/最终receipt。
- [x] Confirm clean known commit；fresh npm ci与全部工程门、clean APK身份及main/fresh v2 digest一致。
- [x] 审查并保留A15/A18边界；audit仍1 Low/7 Moderate/0 High/0 Critical，生产audit0。不是零漏洞Stable认证，正式Stable风险门仍保留。

## Version and signed artifact — 未执行

- [ ] Obtain explicit version-bump authorization；建议下一版本1.0.59 / vc60，不自动执行。
- [ ] 在canonical `src/config/appMeta.ts`设置经授权版本，两项均严格高于owner-reviewed previous manifest。
- [ ] Re-run test/lint/typecheck/Web/mobile/Android/diff/audits/benchmark/image harness；逐项记录exit与真实预算。
- [ ] 获得正式构建/签名授权，使用本地私密release signing材料，禁止入Git/打印凭据。
- [ ] Build signed **release**（非Debug）。
- [ ] Verify apksigner与正确包名/SemVer/vc/non-debuggable。
- [ ] 验证embedded provenance/source SHA/schema/calculation versions，禁止按当前checkout给旧APK重造来源。
- [ ] Generate release manifest与APK SHA256；现有release:manifest helper仅接受Debug，不可拿Debug sidecar冒充Release。
- [ ] 依RELEASE_GOVERNANCE执行Stable full/manifest/previous门；禁止dirty、unknown-Git、版本复用、Debug绕过。

## Distribution — 未执行，逐项需授权

- [ ] Archive immutable artifact到单独授权目录，不覆盖已有归档。
- [ ] Write release notes，列出接受债务、跨存储边界和测试/真机范围。
- [ ] 安装目标signed APK进行用户真机验收；历史7D PASS不等于认证新release。
- [ ] Optional tag — 仅授权后执行。
- [ ] Optional push — 仅授权后执行。
- [ ] Optional GitHub Release — 仅授权后执行。

唯一发布治理依据：[RELEASE_GOVERNANCE](RELEASE_GOVERNANCE.md)。本清单不复制/降低Stable gate，更不将7H生成的mutable Debug APK认作正式Release。

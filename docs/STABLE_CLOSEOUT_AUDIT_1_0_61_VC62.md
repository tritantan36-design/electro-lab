# Stable Closeout Audit — 1.0.61 / vc62 — 2026-10-09

## 1. Executive Summary

**STABLE CLOSEOUT AUDIT 1.0.61 / vc62 PASS.** 本轮 27 项只读核验全部通过；没有核心 artifact / authority / source 不一致。核验实际文件，不以晋升报告中的 PASS 替代证据。

Current Local Stable: 1.0.61 / vc62.
APK SHA256: `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`.
Manifest SHA256: `0a89829f2d6f62acb21e758050aa5e630c6da7d190383c4c89081942dce03362`.

没有构建、重签、生成manifest、重新复制/替换Stable APK、修改authority、重做晋升、依赖整改、UI/schema/科学逻辑变更、tag/push或公开发布。

## 2. Git / Source Identity

审计基线 HEAD: `bbc43750b023cbc8e21bce9f761f2239758fdac4`，包含 bbc4375 docs closeout。git log/status/diff/cached diff/diff-check实际执行；工作区和index均clean，无未知executable/config diff。

Last executable-source commit: `5b26010ceef4f13f4dc0297c3230c26a59533d3d`.
Canonical source digest: `985b0b3805f724a2e1f6b2a7ef17674efa1731578f7e4f35e3bd9501340355dc`, electrocatalysis-source-v2-lf，与冻结来源一致。
Root lock SHA: `1ae97eacb4d118710113dc0dda52cad0060506f01babde0d177c7a91e2f1dcab`.
Tooling lock SHA: `d2d4f632c58ff2a72a93cd22b43051881ad61ae2de822e3f6aa18bf6f90e952c`.

开始/审计结束的Git、source、artifact和pointer未漂移。本报告是本轮唯一新增文件；报告写出前基线clean，写出后仅此docs文件untracked、index为空。未得到单独明确提交授权，按提示词第27节保持未提交；不将写出后的工作区伪称clean。

## 3. Current Stable Authority

真实canonical authority: `docs/LOCAL_STABLE_AUTHORITY.json`，不是只读晋升报告。
真实Latest Stable镜像: `outputs/apk/LATEST_STABLE.json`。
两文件逐字节一致，SHA `12a3aa71dd5f2e7856eb09aed9681b4182df03e3715c630d0846dd493468b043`。

authority实际指定1.0.61/vc62、accepted SHA37936e2db212…、non-debuggable Release、owner acceptance PASS、正确archive/source/manifest/signer。
实际CATALOG的stableAuthoritySha256/currentLocalStable与INDEX最上方Current Stable均一致；LATEST_RELEASE_CANDIDATE另保留同一APK的RC快照，不是Stable批准入口。LATEST_DEBUG与Stable分离。

## 4. Stable Archive Identity

真实目录:
`D:/GPT/projects/electrocatalysis-lab/outputs/releases/1.0.61-vc62-2026-10-09-local-stable-37936e2db212/`.

实际APK: ElectrocatalysisLab-1.0.61-vc62-release-37936e2db212.apk，3600591 bytes，SHA37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a。
实际RELEASE_MANIFEST.json: 7254 bytes，SHA0a89829f2d6f62acb21e758050aa5e630c6da7d190383c4c89081942dce03362。
实际ARCHIVE_INDEX SHA: `4a5c4cf84d25e92c42477021f3c730adf58f498ca94f88a59269d655801598a1`，与authority记录一致。

14个archive文件全部存在且被核对：13个inventory文件逐项hash/bytes匹配，另ARCHIVE_INDEX由authority独立hash认证，不伪造自hash。12个copied文件与其原source逐字节相同；一个新promotion reference是generated文档，不能冒充复制的原证据。

| File | Bytes | Actual SHA256 |
| --- | ---: | --- |
| BUILD_PROVENANCE.json | 686 | ee2146b43f9325562fcd5a89a53c1eb574ce726cf015ec3d618e62e6e5237b93 |
| DELIVERY_RECORD.json | 1099 | 2e4c795d8ffb83638f42636be7f16402096982a52559a34d64cf99a603108778 |
| ElectrocatalysisLab-1.0.61-vc62-release-37936e2db212.apk | 3600591 | 37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a |
| EXACT_ARTIFACT_DEVICE_ACCEPTANCE_CHECKLIST.md | 3609 | b4d4d85832aa6d4848becc6f76512931945e78662da4e81d6a98e1520bd02774 |
| INDEPENDENT_ARTIFACT_VERIFICATION.json | 2659 | db1e4f1cd9d217edc6f5a5c0a85a35053ffdc6ec6e409f7f2f6a7a38116adbbd |
| PLUGIN_REGISTRATION.json | 315 | 1a678f515a5233131138cc93072c8e087c3f4c853769e94d6fbf3ec25a30bcf8 |
| RELEASE_CANDIDATE_STATUS.json | 12881 | 9f3af52f68e4f82912a3caf9a2f58e3877011dceef5da31e316bc45b6865a607 |
| RELEASE_MANIFEST.json | 7254 | 0a89829f2d6f62acb21e758050aa5e630c6da7d190383c4c89081942dce03362 |
| SIGNATURE_VERIFICATION.json | 277 | fb28e99f24991dd5d411d0aa9bda5a87cd7efdecdde7cd9e6f6a7f2b75c1851d |
| EXACT_APK_DEVICE_ACCEPTANCE_1_0_61_VC62_UI_REFRESH.md | 1963 | 1d807063c4c0bbf3203dcd4f2e12139fa84fc01b56dd90de93fd3f572f27d1fc |
| RELEASE_PREPARATION_1_0_61_VC62_UI_REFRESH_REPORT.md | 10069 | c4f7c0ff57e9dbe29c2e2300e146532998740e65b3ae4d2ede98e3fb2dcf162f |
| archive-verification.json | 4889 | f84a9c6f572ff23361c5750ded3e24edd631678a25a1c7a19a49f335ea988f62 |
| STABLE_PROMOTION_REFERENCE.json | 642 | b17deb665115f1675dc62c21f2db430faef3180edaf83cb9a7bc85b750e7804d |

## 5. RC ↔ Stable Byte-for-byte Verification

原accepted RC真实目录:
`outputs/apk/release-history/1.0.61-vc62-5b26010ceef4-clean-985b0b3805f724a2-mobile-20261009083633779--37936e2db212/`.

读取两端完整Buffer并比较，不只核对文件名或报告：
- Stable APK vs accepted RC APK: byte-identical PASS。
- Stable manifest vs accepted RC manifest: byte-identical PASS。

Manifest原apkFile指向最初frozen路径、previousStable保留原历史身份，未为archive路径改写字节。

## 6. APK / Signer Verification

重新只读调用当前aapt与apksigner verifier，对实际Stable archive APK确认：
- Package cn.minc.electrocatalysislab。
- VersionName1.0.61 / versionCode62。
- debuggable=false。
- Exactly one approved legacy signer，API36 cryptographic verification PASS。
- Signer SHA `3660dfb189306e49d973a7f91c9cbc1cb35cc93921f0292e8db28b3fa10b4094`。
- legacy-continuity；rotation deferred；无重新签名。

Actual APK、manifest、包内build-provenance和全部signature字段一致；manifest结构/治理metadata验证通过。包内build HEAD5b26010、source985b0b38与冻结来源一致，不错误地把docs-only HEADbbc4375写入旧包。

## 7. Promotion Report Consistency

已完整读取晋升报告，核对APK/manifest/source/commit/signer、owner acceptance、archive inventory、historical保留、offline边界及no rebuild/no resign，均符合实际文件。
Owner报告为exact总体人工PASS；设备/Android/升级前版本/精确验收时刻/逐项动作NOT RECORDED，没有把PENDING的旧RC checklist逐项伪填为实测PASS。

真实安全语义保留：root full exit1，1 distinct GHSA-vfj7-8cjw-p6xm / 8 High affected entries；root omit-dev、tooling full、tooling omit-dev均exit0/zero。standing verified-backport CONDITIONAL PASS / exception.applied=true，**不是npm audit clean**。
本轮没有重新联网安全审计，不声称本轮完成live advisory重验证；只核对已接受manifest和当前报告中的语义，未修改security policy。

CURRENT_DOCUMENTATION_INDEX、STABLE_PREPARATION_CHECKLIST与当前交付INDEX/authority均明确Current Local Stable1.0.61、exact SHA、owner PASS、历史保留和offline PENDING。旧阶段原快照保持历史语义。

## 8. Historical Stable Preservation

旧真实archive `outputs/releases/1.0.59-vc60-2026-10-03-local-stable-18a53e3a/` 存在。
旧APK SHA `18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc`。
旧manifest SHA `4e2b9ea6887b53dcef5ad1fe9ffa6f55e05dde44ff72dcd79e61fe40770d9dd0`。
重新计算全部匹配；旧archive inventory的10份原支持文件逐项hash也匹配。
Current authority/catalog标为Historical Stable / Superseded by1.0.61，不再被Current pointer选中。未删除或修改旧archive。

## 9. Superseded RC Preservation

旧07ee RC真实APK仍存在，SHA `07ee5c75217949009166e507697d886794bf5a9eb693bedb90ebbf7e281590bf`。
同目录manifest SHA `c6bcf0228fa7cc61a5f19e7c8a62cf8bc54860fe43b17a268c7fbc214b21834b`，重新计算匹配。
Authority/catalog明确Superseded Release Candidate / NOT PROMOTED；未被Current Stable选中，未删除或改写。

## 10. Debug Artifact Isolation

此前Debug SHA `093cd5262fd338ffb2d619ecc644197987e658bcbb4991b23b423e86b4eb2512` 仍在CATALOG，artifactRole=debug、apkDebuggable=true。
对实际文件重新aapt确认debuggable=true，actual完整hash匹配；Current Stable/LATEST_STABLE没有选它。

## 11. Offline Recovery Boundary

所有current authority/Stable archive/current docs保持 `PENDING / NOT VERIFIED`。
publicDistributionReady=false、immutableStableDistributionReady=false。Local Stable PASS不等于offline recovery、灾难恢复或public distribution认证。本轮未执行这些专项，也未tag/push/GitHub Release。

## 12. Remaining P3 Debt

A08更广文档债务、A09测试维护、A10Settings耦合、A11性能/大chunk/构建告警仍OPEN / NON-BLOCKING P3；本轮不修。
另有已披露的交付集成风险：apk-delivery.mjs仍硬编码原1.0.59 STABLE_SHA作为historical discovery reference，未来collect/debug可能重写INDEX/CATALOG为历史快照。当前tracked LOCAL_STABLE_AUTHORITY与LATEST_STABLE正确且独立保留，当前INDEX/CATALOG也匹配；此风险不是本轮实际identity mismatch，但后续自动展示集成需单独授权修复。没有擅自改脚本、重跑collector或重写authority。

## 13. Final Verdict

STABLE CLOSEOUT AUDIT 1.0.61 / vc62 PASS.
CURRENT LOCAL STABLE: 1.0.61 / vc62 exact37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a.
STABLE ARCHIVE / RC→STABLE BYTE IDENTITY: VERIFIED.
SIGNER: APPROVED LEGACY SIGNER.
EXECUTABLE SOURCE: UNCHANGED.
OLD1.0.59: PRESERVED AS HISTORICAL STABLE.
OLD07ee RC: PRESERVED / NOT PROMOTED.
DEBUG ARTIFACT: NOT STABLE.
OFFLINE RECOVERY: PENDING / NOT VERIFIED.
AUDITED GIT BASELINE: CLEAN at bbc4375; after report creation only this untracked report remains, no executable/index change.

Ready to close the 1.0.61 Local-Stable release cycle on audited identity grounds; the optional report-only commit remains owner-controlled.
STOP. No further1.0.61 modifications, build, re-promotion, tag, push or public distribution.

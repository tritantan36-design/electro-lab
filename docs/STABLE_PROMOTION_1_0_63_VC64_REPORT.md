# 1.0.63 / vc64 Local Stable 晋升收尾

2026-10-21。**STABLE PROMOTION PASS / EXACT-ARTIFACT DEVICE ACCEPTANCE PASS / LOCAL STABLE BASELINE READY**。

## 唯一产物与验收绑定

- APK SHA256：`6daecec8a0f4cc2ee0b341caf6d683017ba3e37f7a3fe008b706fc18fde38130`，3,614,903 bytes；1.0.63 / vc64，`cn.minc.electrocatalysislab`，`debuggable=false`。
- 原构建提交 `85c13af5b0d706107e3774c686f6718f8924daf2`；原 source `9a937c7b4ddf37639d90f99287bdde48aa24e01071d2ab2625e6e7148fd2033b`，`electrocatalysis-source-v2-lf`。
- 原 manifest SHA256 `51aff72678bb29e9fdb7aa259d47fe99c6519aa35053f5daa3b38a793f7d4ca2`；包内原始 provenance 字节不变。buildId `1.0.63-vc64-85c13af5b0d7-clean-9a937c7b4ddf3763-mobile-20261021075407929`。
- 旧证书 SHA256 `3660dfb189306e49d973a7f91c9cbc1cb35cc93921f0292e8db28b3fa10b4094`；legacy-continuity / rotation deferred，新 RSA 未启用。
- [Owner exact-device 验收](EXACT_APK_DEVICE_ACCEPTANCE_1_0_63_VC64.md)仅总体 PASS，不虚构设备/逐项检查；其 JSON SHA256 `c32c48e35e8894cdd920ef753beedbfef92373fcb5eba89a6a3fcb6e7a7a428a`。此前“按流程晋升”的请求与随后“此包人工验收 PASS”共同构成此次精确授权。

## 实际归档位置

`outputs/releases/1.0.63-vc64-2026-10-21-local-stable-6daecec8a0f4/`

其中 `ElectrocatalysisLab-1.0.63-vc64-release-6daecec8a0f4.apk` 是已验收的同一原包；`RELEASE_MANIFEST.json` 原字节不改；`ARCHIVE_INDEX.json` SHA256 `d667b23defc644499bd07b92b723867615060675e7c1ca2012bfbdbbf56b9b79`。原 RC inventory/receipt/验证证据作为历史原字节保留。

为遵守不保留永久重复 APK 的规则，仅将这个 accepted exact APK 从原 `outputs/apk/release-history/1.0.63-vc64-85c13af5b0d7-clean-9a937c7b4ddf3763-mobile-20261021075407929--6daecec8a0f4/` 原子移动到上述 canonical archive；移动前后 SHA/size/native signature/provenance 一致。**没有删除其二进制内容，没有重新 build/resign，没有把旧文件路径写回原 manifest。**原 RC metadata 全部不变。旧下载链接中的二进制位置因此成为历史，当前统一入口直接指向 canonical Stable。

## 现行 lifecycle 与当前安全

证据目录 `outputs/stable-promotion-1.0.63-vc64/`：

1. clean verifier commit `2f97557e8bf79d19283cc024083fa2bf874ca4c6`、source 仍为上述 9a937c7b…；重新核对原 current 1.0.62、previous 1.0.61 和 exact RC。
2. 新建接受的 immutable archive、真实 `DEVICE_ACCEPTANCE.json`、hash-pinned `AUTHORIZATION.json` / `REQUEST.json`，不改旧 receipt。请求 SHA256 `9addee13b8a1d8f208b57130b4cee890a920d91c07c96e1b1ad687fb20f76577`。
3. 实际运行现行 `release:lifecycle plan → prepare → apply`。sealed plan ID `f25718044c272941be6d02518508faf3d1d12582af57419089c0f69a39c01b9e`，journal 最终 DONE，无残留 delivery lock。
4. apply 强制执行当时实际 live advisory/registry、原 32 项安全套件、独立 fresh npm ci 和四项 audit，原 braces 单公告 backport 例外 **CONDITIONAL PASS**：root-full exit1/8 High 关联条目，其余三项 exit0/零；非 audit clean。没有使用旧 PASS-file 替代，没有修改依赖、安全策略、时限或签名。
5. `APPLIED.json` / `POST_COMMIT.json` 核对 exact APK/native signature、manifest/inventory/provenance、owner acceptance pin、current/previous/retired 角色、authority/LATEST_STABLE/generation/compatibility mirrors。PLAN/PREPARE/APPLY 三个受管 npm 原字节归档均 hash 验证；当前安全原字节另保留在 `current-security-raw/` 和 `RETAINED_CURRENT_SECURITY.json`。

既有 main/fresh/artifact-aware full 各 101 文件/1294 测试及工程门 PASS 仍是[构建时证据](RELEASE_CANDIDATE_1_0_63_VC64_LATEST_XLSX_REPORT.md)，不是声称本次 promotion 重建。首轮 browser 30000ms 超时、registry TLS FAIL、fresh INCOMPLETE 均保留；单次浏览器超时的确切瞬时外因未确定，不因本次晋升改写为已根治。

收尾补充回归：releaseLifecycle、releaseGovernance、frozenPromotionSecurity、frozenArtifact、deliveryPublication 共5文件146测试PASS，文档契约10测试及当前链接/历史快照检查PASS，diff-check PASS。首次沙箱运行145 PASS/1 FAIL，失败为符号链接夹具创建时Windows EPERM；相同命令在具备权限的环境重跑146 PASS，未改断言/并发/超时。两次受管原始日志分别保留于 `outputs/npm-logs/run-7Bust7-eWnk21`（manifest SHA256 `59985a5ee531ffe99b99e054f9e0058e69256d8a06eebfbfd13f2e46e422a948`）和 `outputs/npm-logs/run-vHV0Dt-BxVD9Q`（`d3b7378e3d5a2cd405d2ca5e866b29dd60b7673488f7cb3aa132eb23f53b6dc2`）；原失败不改写。

## 保护项与最终身份

- canonical authority：`docs/LOCAL_STABLE_AUTHORITY.json`，Current **1.0.63 / vc64 / 6daecec8…**；Previous **1.0.62 / vc63 / 532e754d…**。
- 1.0.61 / vc62 仅角色转为 retired historical，原 APK/manifest/index/receipt 仍保留；未执行退役删除。更旧 1.0.59 的已缺失二进制状态不变，不伪造恢复。
- 此次开始时的 102 保护项中，**97 项原字节不变**；5 个有意更新仅 canonical authority、LATEST_STABLE、CATALOG、INDEX、CURRENT_DELIVERY。LATEST_DEBUG 未变。旧 current/previous 全部归档证据、旧 RC `161b9a6d…` 全目录和本轮 RC metadata 未变；新 Stable receipt 另建，不覆写原 RC NOT CLAIMED 或旧 Stable receipt。
- 产品、科学计算、数据库、schema、UI、锁文件、版本、安全/签名策略未改；可执行 source 摘要仍 9a937c7b…。精确提交仅 authority 与对应收尾文档，提交后 Git clean 以 `POST_COMMIT.json` 为准。

本 exact APK **可以作为新的 Local Stable baseline**。验收不适用于之后任何修改/重建。无 tag、push、GitHub Release 或公开分发；Offline Recovery **PENDING / NOT VERIFIED**，不宣称 public / immutable distribution readiness。原两份 2107 bytes 日志 RETENTION FAIL、17 条历史二进制缺件、远程 Linux CI 与 D1 默认裁剪的剩余状态不变，不执行额外清理。

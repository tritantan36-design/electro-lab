# 1.0.60 / vc61 重新授权执行记录

日期：2026-10-04。用户重新明确授权使用 1.0.60/vc61，精确提交本轮修改，沿用旧签名执行完整验证和 Release 构建。本次为新授权，不能改写 2026-10-03 的 CANCELLED 历史记录。

## 提交范围与验收边界

本轮现有 Insights 视觉层级优化、对应 UI 规格/测试/报告，APK 统一交付工具/规则/测试/报告，以及 canonical 版本升级与两处对应测试断言；不修改计算、统计、schema、数据逻辑、签名策略、私钥或安全例外。

用户报告“最新版本验收通过”。按当时统一入口，最新已交付包是 1.0.59/vc60 Debug，SHA256 `f180d3d5be74cf7d116e3821a5896c155086d6e596b425d77bc0959b13eee6c5`。仅记录用户总体验收反馈，不推定未明确报告的卸载/覆盖/数据保留细节；该反馈不认证尚未生成的 1.0.60 Release。

## 执行要求

- 精确列举文件暂存，diff-check 后形成 clean 已知源码基线；不使用 git add . / -A。
- 执行 test、lint、typecheck、Web/mobile/Android Debug 六工程门、diff-check 和四组实际依赖审计，记录真实 exit/原始 JSON。
- 新版本不继承 1.0.59/vc60 braces 例外。安全治理 FAIL 时停止 Release 构建并报告，不能降低门或静默扩例外。
- 若所有前置门通过，进行独立 fresh 验证及批准旧证书的 non-debuggable Release 构建；以前一真实 Release manifest 校验版本/lineage，生成新 manifest 和完整 artifact 验证。
- 此授权不含 tag/push/GitHub Release/public distribution。offline recovery 保持 PENDING / NOT VERIFIED。

## 初始状态

SOURCE PREPARATION / VALIDATION PENDING / NOT STABLE。现有 Stable authority 仍为 SHA256 `18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc`，原归档和验收证据不变。本文件记录计划边界；最终实际结果另补执行结果，不能以本段预期认证构建成功。

## 实际执行结果

源码已按上述范围精确提交：`2d67db9e20eb49df8ff7669338f2062f187e148c`，25 文件，提交后工作区 clean。两处测试仅更新当前版本契约，历史 signing/security fixture 保持原 1.0.59 身份。

完整验证证据：`.release-work/stable-1.0.60-vc61-20261004/FULL_VERIFICATION.json`。test（66 文件/758 项）、lint、typecheck、Web build、mobile build、Android Debug build、diff-check 全部 exit 0。Web/mobile 大于 500 kB chunk、Gradle flatDir/deprecation 提醒仍存在，未隐藏或称为已解决。

四组真实审计：root full exit 1，8 个 High 受影响包条目、单一 advisory `GHSA-vfj7-8cjw-p6xm`；root omit-dev、tooling full、tooling omit-dev 均 exit 0 / 零。原始证据在 `.release-work/preflight-audits-BaBXNL/`。实时 advisory/registry、专项安全回归、独立 fresh npm ci/补丁验证及结果在 `.release-work/security-exception-zHuLEg/`。最终治理为 **FAIL CLOSED**：`Exception expired outside 1.0.59/vc60`，`securityException.applied=false`。

FULL_VERIFICATION 的 `mode=debug-governance` / `ok=true` 仅说明工程预检脚本本身没有结构性/工程失败，其 `securityGovernance.ok=false` 明确阻止 Release；调用包装器实际 exit 1。这不是 Stable full artifact preflight PASS，没有以 Debug 模式降低 Release 审计门。

初次直接签名检查未注入本机凭据；按现有 `with-release-signing.ps1` 运行后真实旧私钥身份/密码/证书检查 PASS（`LEGACY SIGNING CONTINUITY VERIFIED`）。未创建 signing.properties、更换私钥或启用新 RSA。

工程验证生成的 1.0.60/vc61 **Debug** 已做当前 clean 来源/批准旧证书/完整哈希检查并收录统一目录。SHA256 `b5423ff7f47d0f03f2be193e61d295f4700d938fbb19d7e337fecb003422e5f2`，文件：

`outputs/apk/debug/1.0.60-vc61-2d67db9e20eb-clean-ac6309c902ac4a68-mobile-20261003164510557--b5423ff7f47d/ElectrocatalysisLab-1.0.60-vc61-debug-b5423ff7f47d.apk`

该 Debug 为验证副产物，真机验收 PENDING，不替代 Release。统一入口现有 11 个独立身份；新版本使清单暂含四个版本，尚未授权清理历史，因此不擅自删除 1.0.57 或任何证据。

**最终状态：SOURCE COMMITTED / ENGINEERING GATES PASS / SECURITY GOVERNANCE BLOCKED / RELEASE NOT BUILT / NOT STABLE。** 没有执行 assembleRelease、生成新 Release manifest、Stable archive、tag/push 或公开分发。完整 fresh 工程验证和 artifact-aware Stable 验证未进入；fresh 安全安装验证不替代它们。

原 accepted Stable APK 实测 SHA256 未变，authority 仍只指向 `18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc`。offline recovery=PENDING / NOT VERIFIED。后续需用户另行批准定向正式修复调查，或明确授权仅 1.0.60/vc61 的受限 backport 例外审查；仅有构建授权不能扩例外。安全门解除后仍须重启 clean/fresh 完整验证及新 Release exact-artifact 验收。

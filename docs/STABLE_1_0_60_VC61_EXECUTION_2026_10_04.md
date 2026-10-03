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

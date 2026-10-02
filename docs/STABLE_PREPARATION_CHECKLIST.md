# Stable preparation checklist

2026-10-01 · **READY TO START / AWAITING USER AUTHORIZATION — NOT STARTED**。

7J最新状态：预先固定五轮fresh-process、每链3warmups/20samples，5/5全部原预算PASS；135指纹一致。F7H-02 CLOSED — TARGETED PERFORMANCE REMEDIATION VERIFIED，A17 CLOSED WITH PERFORMANCE BUDGET。日期/normalize仅局部复用，科学/历史/schema不变；604测试、完整工程门、Debug来源验证通过，audit High/Critical=0（1 Low/7 Moderate仍需审查）。见 [7J report](PHASE_7J_TARGETED_PERFORMANCE_REMEDIATION_REPORT.md) / [optimization evidence](PHASE_7J_OPTIMIZATION_EVIDENCE.md)。

本清单未获执行授权。当前1.0.58 / vc59，dirty，Debug only，没有Stable Release。7H/7I当时NOT READY的历史报告保留，不追溯改写。7J的READY只解除Preparation性能前置阻断，不能跳过clean commit、版本递增、签名和风险门。

## Prerequisite — 7J前置性能验收已完成

- [x] 预定义100/1000/10000×5fresh runs，保留全部raw，不择优。
- [x] 日期/normalize热点最小源码优化，测试及135输出指纹证明科学/历史等价；不虚称唯一环境/GC因果。
- [x] 全部链满足原7G预算，5/5 PASS；无阈值或容量策略变更。
- [x] 当前矩阵A17/F7H-02及readiness已更新；7H/7I历史不改。
- [x] F7H-01原始审计污染仍保留，A15/A18边界不隐藏。
- [ ] **取得用户Stable Preparation执行授权**；以下工作尚未执行。

## Source baseline — 未执行

- [ ] Review complete dirty worktree，包含untracked源文件/测试/native assets及发布脚本，不只看tracked diff。
- [ ] 复核merge markers、secrets、generated files、意外删除；不要批量删除历史APK。
- [ ] Decide commit grouping，确认用户已有修改的归属/内容。
- [ ] 获得用户提交授权后create commits；本轮未stage/commit。
- [ ] Confirm clean working tree与known完整commit，验证source digest。
- [ ] 审查A15/A18接受边界、Low/Moderate依赖及实际Stable audit门，不绕过治理。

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

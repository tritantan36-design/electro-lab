# 1.0.60 / vc61 Stable preparation

日期：2026-10-03（Asia/Shanghai）。用户明确授权：1.0.60/vc61、精确提交本轮洞察UI修改、沿用旧签名、完整验证和Release构建。没有授权扩大安全例外、tag/push/GitHub Release/公开分发。

## 源码范围

本轮Insights展开UI及四项真机反馈修复、对应测试与设计/审计文档，另仅将canonical `src/config/appMeta.ts` 更新为1.0.60/vc61。计算公式、统计完整条件分组/n/SD、schema、数据逻辑、签名配置和security exception均未修改。
初始提交基线为 `13bb37b453662cb7f3d3295d711fae2cbdb24ba1`；本提交形成新版本的clean源码验证起点，不代表Stable已通过。

## 发布门与现有authority

- 原1.0.59/vc60 accepted artifact SHA256：`18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc`；其本地归档及验收不变，不认证新版本。
- 上一真实Release及manifest作为下一版本progression/lineage证据，不使用Debug包或重新套用first-Stable baseline。
- 新版本须完整工程门、四组真实审计与独立fresh验证后，才进入legacy signed non-debuggable Release构建/manifest验证。
- 已批准braces例外仅1.0.59/vc60；不得将releaseLine静默扩为1.0.60/vc61。新版本安全门FAIL时停止Release产出，保留真实审计输出，另报所需用户决定。
- Legacy证书保持 `3660dfb189306e49d973a7f91c9cbc1cb35cc93921f0292e8db28b3fa10b4094`；新RSA identity inactive/deferred，不启用、不再生成。
- offline recovery=PENDING / NOT VERIFIED，不能宣称public/immutable Stable distribution readiness。

## 当前状态

SOURCE PREPARED / VALIDATION PENDING / NOT STABLE。此报告为提交前计划和边界记录，后续实际结果以独立verification report为准；未冒充已构建或已验收1.0.60 APK。

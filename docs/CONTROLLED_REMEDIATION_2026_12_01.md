# 工程治理受控修复入口

本轮依据 [代码与发布审计](PROJECT_CODE_TEST_RELEASE_AUDIT_2026_12_01.md)，实施A01–A06和A08，A07业务组件拆分延期。工程工具修改不改变冻结交付物来源。

## 最终状态更新

LOCAL_REMEDIATION_PARTIAL。工程验证源码0a364c0完成111文件1352项测试、Lint、类型检查、Web/Mobile和Android Debug。最终实时根完整审计出现cross-spawn 7.0.6的一项critical公告GHSA-ghv9-86vm-4v8m，其余三审计零发现，候选安全门禁如实失败关闭。锁文件保持原字节；同一安装图的审计结果随公告数据库更新发生变化。此前各轮零发现保留为当时事实。

阶段1–4的本地实现和定向验证已完成，最终安全验收受阻。后续cross-spawn定向依赖修复需要另行授权；本轮停止新增依赖变更和最终认证。冻结RC仍保留原身份及原认证证据，后续晋升还需通过适用的当前安全覆盖与exact验收。最新阻塞和证据见本轮目录的FINAL_VERIFICATION.md及CONTROLLED_REMEDIATION_HANDOFF.md。

| 项目 | 当前事实 |
| --- | --- |
| 当前源码 | main上的治理修复序列，起点507c848；最终HEAD由提交后独立证据记录，不在本文件预写自身SHA |
| 最新实际验证 | 阶段1诊断回归110项；阶段2日志/契约125项及追加负例；阶段3命令和CI契约13项、Worker浏览器离线/联网检查通过。最终独立工程验证见下方证据，状态以实测结果为准 |
| 冻结RC | 1.0.64/vc65，SHA256 136911db6b98089d81b785e9b86d3f77a7139700e86c6052b244fa6a8df9d5ca，来源507c848，仍待exact真机 |
| Local Stable | 1.0.63/vc64，SHA256 6daecec8a0f4cc2ee0b341caf6d683017ba3e37f7a3fe008b706fc18fde38130 |
| 独立待办 | REMOTE_CI_PENDING、exact真机验收、Offline Recovery PENDING / NOT VERIFIED、Owner晋升授权、A07 |

doctor只做离线身份诊断，图不匹配明确为旧例外不适用，损坏政策/安装树仍阻塞。实时安全只由正式审计判定。候选使用 `release:check -- --candidate --full`，工程结果、安全结果和制品认证分别输出。该命令允许没有manifest的工程候选验证，此时artifactCertified=false。正式签名制品认证仍需要原有stable完整manifest/lineage/签名门禁。

安全命令使用现有npm-run原字节归档。fresh安装须先在父工程持久位置验证归档，归档失败保留临时检出。现行日志机制不能恢复历史缺件，两份2107 bytes日志继续RETENTION FAIL，旧receipt保持原样。

生产预览及CI行为见 [Worker预览与CI](WORKER_PREVIEW_AND_CI.md)。代码Lint覆盖维护源码、脚本、测试、配置和build插件，outputs历史证据独立做hash/归档/链接核验。旧Miniflare作用域规则未命中，移除前后锁文件字节一致。

[原RC迁移与完整验证](../outputs/rc-1.0.64-vc65-final-20261130/TOOLCHAIN_MIGRATION_AND_RC_REPORT.md) · [原APK完整门禁](../outputs/rc-1.0.64-vc65-final-20261130/ARTIFACT_FULL.log) · [本轮证据](../outputs/audits/controlled-remediation-20261201/)

本轮最终提交、独立安装、测试/构建/四审计、保护核验及限制以本轮目录中的FINAL_VERIFICATION.md和CONTROLLED_REMEDIATION_HANDOFF.md为准。这两份文件是提交后产生的证据，不为本文件中的治理源码授予APK身份。没有新远程run时不得声称新提交CI通过。

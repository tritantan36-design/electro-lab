# Post-A08 Historical Residual Cleanup Report

2026-10-10 · ONE-TIME HISTORICAL RESIDUAL HYGIENE · 非 A12。

## 1. Executive Summary

只删除旧 Node compile cache 中 527 个无引用、可重建的二进制缓存叶文件，共 1,316,620 bytes（约 1.26 MiB）。两个被失败日志直接引用的缓存保持原字节。31 组相同内容均有 archive/delivery/历史证据角色，没有删 APK、报告、正式或探索 benchmark、脚本、fixture、科学/UI 契约。当前工程基线和 Local Stable 不变。

## 2. Scope / Non-Scope

扫描 docs、outputs、scripts、root MD/txt/JSON、.release-work 和全仓名称/文本引用，包含 ignored outputs。不读取私密签名内容或依赖缓存，不清理 Downloads 附件、Git 内部、node_modules、active build/dist/Android 资源。本轮新增 inventory、删除 manifest、本报告，只给当前索引追加证据链接；原 README 结构与工程基线未动。无运行源码、计算、schema、持久化、UI、依赖、版本、签名、安全政策或发布修改。

## 3. Starting Git / Source Identity

START_HEAD `6207c8415bdcd1a18dc7e238a60b9a68b985fce4`（A08 closeout 存在）；log -30、worktree/index/diff 检查 clean。START_SOURCE_DIGEST `e2f91e06d01efbd809b8d4112003aef130cca01fddd9ffde3a5e225df2658d6e`。AGENTS.md 名称查找无匹配（rg exit1 表示无结果，不是 Git 检查失败）。

## 4. Inventory Summary

[Inventory](HISTORICAL_RESIDUAL_CLEANUP_INVENTORY.md)记录角色及逐项决策。全仓 3,899 文件做名称/size 扫描，2,446 个非私密文本进入引用检索。核心 381 文件逐个 SHA256（docs152、outputs190、scripts33、root6）；.release-work 1,847 文件按单元检查，包含 529 cache 文件。未扫描被排除的 Git/installed dependencies/private 配置内部，不能宣称全磁盘审计。

| 指标 | 结果 |
| --- | --- |
| Node cache 删除审查候选 | 529 files |
| 合格删除 / 实际删除 | 527 / 527 files |
| Deleted bytes | 1,316,620 |
| 合并或删除历史文档 | 0 |
| 核心 exact duplicate groups | 31，SHA/size 和原字节 equality 确认，全部保留 |
| 核心名称规则命中 | 15，主要为模板/backup 字样或有角色 APK copy，全部保留 |
| 独立历史/audit/governance docs 保留 | 106 paths（inventory 起点命名集合），另保留全部其他文档 |
| A11 原始结果保留 | 5，含正式3、失败1、探索1 |
| UNKNOWN_REVIEW_REQUIRED | 4 top-level work units，全部保留，非4 files |
| Markdown broken refs before | missing=0 / case mismatch=0（151 Markdown / 461 local refs） |
| Markdown broken refs after | missing=0 / case mismatch=0（154 Markdown / 468 local refs） |

没有已提交的 *_PROMPT.md 或 .bak/.old/.tmp/.orig/README.old 候选；不为凑删除数移除 dated phase evidence。

## 5. Preservation Rules

Current authority、Stable/RC/archive、signing/security/manifest、scientific contracts、FAIL/STOP/remediation、A08/A10/A11 全保留。不同角色的 byte-identical copy 不是垃圾。UNKNOWN 或唯一价值不能证明为零时 KEEP；引用缺失本身不构成删除授权。删除 manifest 在移除缓存前生成，每个文件先校验 hash/size/绝对范围，再 exact Remove-Item，无 recursive/pattern delete。

## 6. Deleted Files

[Delete manifest](HISTORICAL_RESIDUAL_DELETE_MANIFEST.md)逐项记录 527 个 path、SHA256、size、DELETE_TEMPORARY、原因、replacement 和 live refs=0。唯一允许根为 `.release-work/governance-temp/node-compile-cache/v24.18.0-x64-cf738c9d/`。它们是自动生成的 Node 编译缓存，不是 scientific fixture、脚本、receipt、日志、APK 或 provenance。

`128ffeb6` 与 `31a335e9` 在 Phase1 test.log 的 watch UNKNOWN 堆栈中有直接引用，保留文件及日志；缓存父目录保留。删除缓存原字节未被 Git 跟踪，不能 Git 恢复；重跑对应 Node 源码可再生缓存，但不保证逐字节相同。首次删除命令在 manifest row count 校验失败时中止、未删除任何项；修正行解析后全量预验证通过才执行 527 个 exact leaf 删除。

## 7. Merged / Consolidated Files

0 merged / 0 historical document deletions。没有重构 README 或二次合并 A08。当前索引只添加本次 inventory/manifest/report 证据入口，不改变状态或 authority。全部删除是 ignored temporary blobs，不存在 tracked `git rm` 项；精确 docs stage 与 manifest 一起提交，不能用 `git add -A` 表示它们。

## 8. Preserved Historical Evidence

保留历史 Stable 1.0.59、07ee NOT PROMOTED RC、Debug 分类，所有 FAIL/STOP/remediation 与 F7H-01 原事实。A08 report、A10 全专项/closeout、A11 report 未修改；原阶段测试结果和 SHA 不追改。106 个 named stage/audit/decision/provenance/closeout/acceptance 文档的起点 hash 原样；当前文档同样保留。

## 9. A11 Performance Residual Cleanup

正式 warm/counts/cold-ish 均 COMPLETE，重新读取 hash 与 A11 report 相符。FAILED selector run `a11-20261010100719622-b816039af4eb` 及 exploratory/HMR run `a11-20261010100904681-b82f738b5da1` 仍有 A11 report plain-path 引用和独立 source/raw samples，因此不满足“无 live ref / 无唯一证据”条件；全部 KEEP。没有删引用来人为满足条件，没有重跑 benchmark，没有启动 A11-2。

## 10. Release / Stable Artifact Review

相同 APK、manifest、provenance、signature verification、archive报告和交付 mirror 分属明确角色；31 组完全相同内容全部保留。没有修改 outputs/releases、outputs/apk 或 collector 派生 INDEX/CATALOG。Current Local Stable 仍 1.0.61 / vc62；APK `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`，manifest `0a89829f2d6f62acb21e758050aa5e630c6da7d190383c4c89081942dce03362`，冻结 executable `5b26010ceef4f13f4dc0297c3230c26a59533d3d`、source `985b0b3805f724a2e1f6b2a7ef17674efa1731578f7e4f35e3bd9501340355dc`。

## 11. Reference Validation

删除前，对全部 529 cache 文件搜索完整正斜/反斜路径及 exact filename，文本涵盖 Markdown/plain text、JSON、scripts/tests、release metadata、日志和 ignored evidence。527 项 hits=0，2项指向保留 test.log。还搜索 A11 目录和 .release-work 各单元；疑似命名/duplicate 除明确生成缓存外默认 KEEP。

删除后重新检查已删叶文件不存在、对每个 exact filename/path反向检索；清理自身 inventory/manifest/report 是必须保存的历史删除记录，不是运行 consumer，排除这三份审计记录后 live refs=0。日志仍引用的两叶文件存在/hash一致。Markdown 复用 A08 只读本地链接/大小写检查，排除 code/external/anchor；不验证外链、anchor slug 或示例代码路径。

## 12. Protected Artifact Validation

起点枚举 128 protected files（A08 原126外加 security-exceptions.json 与 standing decision），收尾重枚举路径集合/hash。Actual APK/manifest 与 authority hash一致，canonical authority 与 LATEST_STABLE mirror 原字节相等。全部 protected、formal benchmark、原历史报告及 current engineering baseline 原样；不借机续发安全 exception receipt 或 audit clean。

## 13. Gates

最终门禁：154 Markdown / 468 local refs，missing=0 / case mismatch=0；2,446 文本重新检索527个已删文件名/路径，live hits=0；527已删路径均不存在，两个保留叶文件 SHA/size一致；128 protected paths/hashes 0 drift；actual APK/manifest/mirror核验 PASS；381核心起点文件仅索引新增证据链接（其他原文件hash不变）；canonical source不变；git diff --check PASS。精确暂存四份 Markdown 后 cached --check 与提交后状态另行实际确认。

没有删除 scripts/test fixtures，没有更改 runtime。只删除生成缓存与新增 Markdown，因此不要求 full test/lint/typecheck/build；不将旧 PASS 冒充本轮执行。无 APK 构建、重签、Stable promotion、tag、push 或公开发布。

## 14. Final Git / Source Identity

END_SOURCE_DIGEST 保持 `e2f91e06d01efbd809b8d4112003aef130cca01fddd9ffde3a5e225df2658d6e`（docs 和 ignored compile cache 不计入 canonical source）。本报告所属提交以 `git log -1 --format=%H -- docs/HISTORICAL_RESIDUAL_CLEANUP_REPORT.md` 查取，最终 post-commit clean/hash 由交付回报实际确认；不伪造自引用 future commit SHA。提交意图 `chore: remove obsolete historical residuals`；只精确暂存三新文档及索引证据链接。

## 15. Residual Items Not Deleted

4 UNKNOWN work units：stable-delivery sandbox、package-insights-ui 一次性脚本、verify-stable-1060 脚本、lf-restart2 工作目录。不能证明完整替代/无独立历史价值，本轮 KEEP。Security receipt、preflight audits、故障日志及 raw diagnostics 即使未命中外部单元名也默认 KEEP_GOVERNANCE/KEEP_FAILURE_EVIDENCE。此为保守停止，不是 authority 冲突或 cleanup blocked。Node 缓存仅有两个失败证据叶文件保留。

## 16. Final Verdict

**POST-A08 HISTORICAL RESIDUAL CLEANUP PASS**。

CURRENT ENGINEERING BASELINE UNCHANGED / AUTHORITATIVE；CURRENT LOCAL STABLE UNCHANGED；HISTORICAL EVIDENCE PRESERVED；527 qualified TEMP residuals REMOVED；BROKEN REFERENCES 0；PROTECTED ARTIFACTS UNCHANGED；PRODUCTION CODE UNCHANGED。

提交收尾后停止，下一步 NORMAL FEATURE / UI DEVELOPMENT，不自动进入 A12、架构、A11-2、offline recovery 或 Release Preparation。Offline recovery 仍 DEFERRED / PENDING / NOT VERIFIED，不认证 public / immutable Stable distribution readiness。

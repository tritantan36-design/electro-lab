# Release 工具链阶段 1–3 修复记录

日期：2026-10-18。Owner 授权：执行审计计划阶段 1–3。

后续 closeout：owner 另行授权撤回未完成阶段 4 增量，并精确提交本报告所述阶段 1–3 修复，再建立 clean baseline 验证原冻结 RC。实际结果见 [独立执行报告](../outputs/toolchain-closeout/REPORT.md)。下述未提交/未运行 release-level gates 是本报告原阶段的历史状态，不替代后续实测记录。

范围：失败回归、交付记录兼容/一致性发布、可信 Stable artifact 定位及删除前引用计划。没有授权/执行 Stable 晋升、版本提升、APK 构建或签名、依赖/安全例外修改、tag/push/公开分发。没有修改科学计算、schema、UI 或数据逻辑。源码修改尚未提交；不是新的 clean Release baseline。

## 原因与修复

1. `apk-delivery.mjs` 原先将旧 receipt 的 `PENDING / NOT VERIFIED` 与新生成的 `NOT CLAIMED` 作身份差异拒绝。现在只对这两个已知未验收值做读取兼容，保留原 receipt 原字节；所有其他预期字段仍严格比较，错误注明具体字段及两侧值。未知状态/没有证明的 PASS 不通过，Stable PASS 只能来自已验证 exact 归档。
2. 原先边扫描边复制/写 receipt，然后依次覆盖四个索引。现在先完成全量计划及冲突校验，再进行带排他锁、备份 journal 和回滚的发布。新增文件仅在计划验证后写入，失败只回滚本次新建文件，不覆盖既有 evidence。
3. 新增不可变索引代际集合及 `CURRENT_DELIVERY.json` 单指针提交点。程序通过 `readDeliveryGeneration` 一次读取并验证整代；根 INDEX/CATALOG/LATEST 为兼容镜像，不声称多文件同时原子替换。普通异常恢复旧字节；进程终止后保留 lock/journal，显式 `node scripts/delivery-publication.mjs --recover` 检查原进程已退出再恢复。恢复不删除崩溃前未提交的 artifact，不覆盖活进程或相矛盾的 Stable authority。未认证突发断电/磁盘损坏持久性；offline recovery 仍未验证。
4. Release 收集不再依赖当前 Debug；Debug 专用模式仍检查当前源码身份。仅剩 metadata 的历史条目显示 `BINARY ABSENT / NOT REVERIFIED`，不复活旧 Debug 指针。Stable 直接链接原 APK，不再创建 Stable APK 镜像。
5. 共同模块 `stable-artifact.mjs` 从 canonical authority 明确提名的当前/历史归档验证 SHA、大小、包名、版本、签名、manifest/inventory 及 exact acceptance；不从任意 archive-looking 目录推断晋升。上一版参数必须与 hash 验证的原归档 manifest 完整相等，随后原有 APK/包内 provenance/签名检查照常执行，并增加 sourceDigestFormat/platform 对照。旧 manifest 字节不改；旧临时路径无论不存在或被污染，均不优先于可信原归档；原归档损坏则 fail closed。
6. `apk-retention-plan.mjs` 只输出明确 APK 候选的审查计划，没有删除选项。保护 current/previous Stable 原件，跟踪主项目 docs/outputs 中保留的发布记录、交付索引及 inventory 显式关联 sidecar 的绝对/相对 APK 引用。未证明可靠替代的引用 BLOCKED，未批准的 RC/Debug 不自动删除。越界、reparse、主项目保留证据损坏均 fail closed。

扫描范围补充：历史独立验证仓库保留在 `.release-work/legacy/.sd-*`，其中两份 authority 是故意损坏的测试输入。首次真实清理计划错误地将嵌套仓库也当成主项目证据，已保留失败日志并修正为主项目保留证据及其显式 sidecar 引用；不删除/修改这些失败样本。新增回归证明独立 scratch 不冒充本项目 authority，而主项目损坏证据仍阻塞。

## 阶段 1：失败证据与回归

证据目录：`outputs/remediation-stages-1-3/`。

- `initial-red.log`：首轮运行尚未固定项目 TEMP，Vite 缓存受沙箱 EPERM 阻止；未执行测试，不作为功能 FAIL/PASS。
- `regression-red.log`：修复前 22 PASS / 6 FAIL，复现旧未验收文本不兼容、缺少 Debug 阻塞、字段诊断不足；日志保留。
- 新增 `deliveryPublication.test.ts`，扩展 `stableDeliveryAuthority.test.ts` 和 `apkDelivery.test.ts`。覆盖六个发布故障点、真实子进程中途退出/显式恢复、代际读一致性、原证据不改、hash/cert/source/包名/版本等身份冲突、未知/伪造验收、Debug 缺失、metadata-only 历史、可信归档定位、非法路径及清理引用保护。
- `targeted-final-v2.log`：扩大保留证据扫描后，两个新增测试的 fixture 仍写着非 JSON 的 prior 占位符，失败保留；仅修复 fixture 初始化为真实 collector 输出，不放宽断言。
- `targeted-final-v3.log`：四文件 **86/86 PASS**。

## 全量与原生验证

- `full-tests.log`：沙箱首次运行有浏览器缓存重定向/回环 EACCES、Git MSYS 和 junction 权限失败，94 个浏览器用例未运行；不计作通过。未改并发、timeout、断言、跳过规则或浏览器启动选项。
- 使用正常本机权限、既有 Chromium、项目内 TEMP/TMP，保持原 `--maxWorkers=2`：`full-tests-native.log` **76 文件 / 973 PASS**，94.38s；之后扩充路径/引用回归的 `full-tests-final.log` **978 PASS**，89.77s。
- `full-tests-complete.log`：最终源码 **76 文件 / 979 测试全部 PASS**，100.05s，0 skipped，保持原并发和断言。
- `typecheck-complete.log`、`lint-complete.log`、tracked `git diff --check` 均 exit0。新增未跟踪文件另作 `git diff --no-index --check`，无 whitespace diagnostics；其 exit1 是相对 NUL 有新增内容，不是空白错误。首次组合验证命令误把这个正常 diff 状态计为失败，原日志保留，最终逐文件确认。
- `native-previous-stable.log`：用真实 aapt/apksigner 验证 1.0.61/vc62 与 1.0.59/vc60 原 Stable，旧临时别名不恢复；两份原 manifest 不改。
- `native-retention-plan.log`：上述独立 scratch 扫描范围问题的原始失败，保留；`native-retention-plan-corrected.log`：真实 Stable 原件与待验收 RC 均 **BLOCKED / deletionPerformed=false**。

## 实际交付收录结果

`delivery-collection.log` 与 `delivery-repeat.log` 均 exit0：5 个现存 artifact，7 条输入路径，两次 `newlyCopiedBytes=0`、`deletionPerformed=false`。最终提交索引代 `g-lgm6cq`；不创建永久 APK 副本，不自动清理历史。

`delivery-final-verification.json` 验证：四个兼容镜像与已提交代际逐字节相同；LATEST_STABLE 与 tracked authority 逐字节相同；17 个仅保留 receipt 的历史条目标为不可用/未复验；旧 73d651… receipt 保持原 `PENDING / NOT VERIFIED`；发布锁已释放。

`protected-before.json` / `protected-final-comparison.json`：**215 份既有受保护文件，changed=[]**，包含原 APK、manifest、archive index、provenance、receipt、authority 与 appMeta。新增两个 Stable 引用 metadata 文件，没有新增 APK；不覆写冻结证据。

## 未改变的发布状态与后续边界

- Current Local Stable：**1.0.61 / vc62**，SHA256 `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`。
- 冻结 Release RC：**1.0.62 / vc63**，SHA256 `532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`；原 manifest SHA256 `7fdee4d9a73a096ba64e40272fca27a6bc5947cce53bdba88514c1a629a0e6cf`；状态仍 **RELEASE HISTORY / NOT PROMOTED，exact device acceptance pending**。
- 新工具代码改变开发 source digest，不将旧 RC 的 provenance 或原 full-preflight 结果改成新源码身份；此处工程回归不等于对新源码生成过 Release。阶段 4 的版本/发布编排整理及阶段 5 的 clean Release 全门不在本轮内。没有运行 Web/Mobile/Android 构建或 fresh security audits，不把此前 CONDITIONAL PASS 宣称为本轮新审计/零漏洞。
- Offline recovery：**PENDING / NOT VERIFIED**。没有新 Stable/public/immutable distribution readiness 声明。未 commit/tag/push/公开发布。

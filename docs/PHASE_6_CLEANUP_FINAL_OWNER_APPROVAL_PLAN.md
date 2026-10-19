# Phase 6 清理前最终核查与 Owner 逐路径审批方案

状态：**PLAN ONLY / NO DELETION / NO MOVE / NO WORKTREE PRUNE**。

本方案仅核查 [Phase 6 报告](DEVELOPMENT_FRICTION_PHASE_6_REPORT.md)及[原清理候选](DIRECTORY_CLEANUP_REVIEW_PHASE_6.md)中的 A、B、C 三组，不重复完整项目审计。核查基线 HEAD 为 `b282a97ea28aa92fc091c21bff3a0156cf84f16e`；开始时主 worktree/index clean。本轮只交付新方案及独立核查证据，不修改旧报告、产品源码、APK、发布 authority、历史证据或安全策略。

## 1. 审批结论

可提交逐路径审批的 11 项合计 **3,181,943,363 逻辑 bytes，约 3.182 GB / 2.963 GiB**，其中 A 组 70,370,954 bytes，B 组 3,111,572,409 bytes。它们互不重叠；不是把所有父目录相加。分配簇、压缩、硬链接和后续重新下载未计入，不能保证实际磁盘回收量。**本轮实际清理及释放量为 0 bytes。**

“可审批”只表示本次检查未发现阻塞，不是未来执行许可。Owner 应按 S01–S11 单项授权；不得把对子目录的批准扩大为删除父目录。A6、B3/B5 根 node_modules 和整树、独有证据及 C 组登记不得混入批量清理。

当前 Stable 继续为 1.0.62 / vc63，exact SHA256 `532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`；上一版为 1.0.61 / vc62，SHA256 `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`。没有 rebuild、resign 或新验收。offline recovery 仍 **PENDING / NOT VERIFIED**。

## 2. 检查方法与限制

- Git：逐检出运行 status、tracked/untracked/ignored 枚举及 HEAD 可达性检查；长路径枚举用命令级 `-c core.longpaths=true` 重查，未修改 Git 配置。五份已注册检出均 clean，普通 untracked 为 0；Git clean 不替代忽略文件核查。
- 忽略内容：逐文件记录绝对路径、大小、mtime，针对非安装产物记录 hash；比较主项目独立保留的 docs/outputs、相同相对路径副本以及可达 Git 对象。另一待清理目录中的相同文件不算独立保留副本。
- 活动：通过只读 Windows Restart Manager 注册文件资源、查询占用者，结合宿主进程命令行、相关 Node/Java/cmd/PowerShell 的只读 CWD 检查。没有终止、重启、独占打开或释放锁。查询到的资源无占用者/候选目录 CWD；检查期间早先出现的 Gradle daemon 在后续快照已不在，未由本轮停止。快照不能保证未来不启动消费者。
- 覆盖缺口：B3/B5 首轮各有 1,024 个文件注册失败；逐文件及扩展长路径复查后，各仍有 **168 个文件 error 29**，均在根 node_modules 的 Capacitor Android transforms/dex 长路径下。没有把它们写成 PASS；其 tools/drizzle/node_modules 不在失败路径内且已完整查询。
- 凭据：逐路径检查 `.env*`、`.npmrc`、Git credentials、signing/keystore properties、JKS/keystore/P12/PFX/PEM/key/DPAPI/CLIXML 及签名目录等候选；未发现实际凭据文件。`scripts/local-signing-credentials.psm1` 是凭据读取辅助源码，不是私钥。七份 `android/local.properties` 都为 34 bytes，与主项目保留副本逐字节相同，未输出其内容。此检查不等于对任意二进制或缓存包正文进行全量秘密扫描，也不证明离线恢复能力。
- 恢复：缓存/依赖可重新生成不代表原始字节可重现；可能需要网络及锁定安装环境。源码可达不代表原 APK 可重建。所有独有验收/诊断/补丁记录均保留，不以重新运行测试替代原件。

## 3. A 组：逐父路径结论

下列路径均在主仓库忽略范围内，没有 tracked 输入；枚举无 reparse/读取错误，活动资源查询完整。容量为本次实测逻辑 bytes。

| ID | 精确绝对路径 | bytes | 结论与理由 |
| --- | --- | ---: | --- |
| A1 | D:/GPT/projects/electrocatalysis-lab/.npm-cache | 47,939,926 | 仅批准候选 S01；保留 `_logs` 的 11 份日志共 11,594 bytes，不能将整个目录作为纯缓存一并删除 |
| A2 | D:/GPT/projects/electrocatalysis-lab/dist | 4,556,176 | 可审批 S02；Web 生成输出，无当前消费者；可重新构建，不承诺重现原字节 |
| A3 | D:/GPT/projects/electrocatalysis-lab/dist-mobile | 1,169,006 | 可审批 S03；Mobile 生成输出，无当前消费者；后续 sync/build 重新生成 |
| A4 | D:/GPT/projects/electrocatalysis-lab/.wrangler | 49,979 | 保留；含 49,256 bytes 的 SQLite/WAL/SHM 状态，未证明全部无用；deploy/registry 仅 723 bytes，不为微小容量扩大清理范围 |
| A5 | D:/GPT/projects/electrocatalysis-lab/android/.gradle | 16,717,440 | 可审批 S04；Gradle 增量缓存，当前无占用，后续重新生成 |
| A6 | D:/GPT/projects/electrocatalysis-lab/android/app/build | 46,787,602 | **BLOCKED**；现有 APK retention gate 拒绝删除其中两份 APK，因此不得删除整个 build 目录 |
| A7 | D:/GPT/projects/electrocatalysis-lab/android/build | 131,409 | 保留；当前唯一文件 `reports/problems/problems-report.html` 是本地构建诊断现场，未证明有独立原始副本 |

A4 仅只读观察数据库/WAL 的 schema 片段，没有连接数据库、checkpoint 或搬移状态；不能从 schema 推断数据可丢弃。

A6 的两个精确保护路径：

| 路径 | SHA256 | gate 结论 |
| --- | --- | --- |
| D:/GPT/projects/electrocatalysis-lab/android/app/build/outputs/apk/debug/app-debug.apk | `408d4ec723b0035f898c2042a72bf45886795e83b42c48236ca383a99ab78182` | BLOCKED；CATALOG/LATEST_DEBUG 引用，无经工具验证的路径替代 |
| D:/GPT/projects/electrocatalysis-lab/android/app/build/outputs/apk/release/app-release.apk | `532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590` | BLOCKED；CATALOG、Stable ARTIFACT_VERIFICATION/RC_COPY_VERIFICATION 引用 |

两包均实际解析 package/version/provenance 并经过现有保留工具的原生验证。Release 虽与 canonical Stable 同 hash，**也没有据此绕过路径证据保护**；Debug 不继承 Stable 真机验收。工具原始拒绝原因均为 `Retained evidence has no verified replacement for this referenced APK path`。本方案不提出修改 gate、policy 或历史 manifest 来解锁删除。

## 4. B 组：历史检出与独有证据

| ID | 精确 wrapper 路径 | bytes | tracked / ignored | 整树审批结论 |
| --- | --- | ---: | --- | --- |
| B1 | D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.rc61-8xXu7l | 967,066,981 | 451 / 50,939 | 保留整树；仅 S05/S06 可审批，14 份独有文件未独立保全 |
| B2 | D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.rc61-fsJOd9 | 967,066,319 | 451 / 50,939 | 保留整树；仅 S07/S08 可审批，14 份独有文件未独立保全 |
| B3 | D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.rc61-hyywJh | 996,284,244 | 451 / 52,278 | **BLOCKED** 整树及根 node_modules；36 份独有文件，168 份长路径活动查询未通过；仅 S09 可审批 |
| B4 | D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.rc61-i43JPj | 922,515,994 | 450 / 50,775 | S10 可审批；无独有非生成忽略文件，源码可达，无活动/凭据阻塞；只通过 Git 正规移除 checkout |
| B5 | D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.rc61-pz2JyI | 996,309,423 | 452 / 52,278 | **BLOCKED** 整树及根 node_modules；32 份独有文件，168 份长路径活动查询未通过；仅 S11 可审批 |
| B6 | D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd | 4,228,172 | 主仓库整体忽略；未注册 | 保留；17 份独有文件，不能从目录名认定无用 |
| B7 | D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU | 4,228,433 | 主仓库整体忽略；未注册 | 保留；16 份独有文件，不能从目录名认定无用 |

五个 checkout 的 HEAD 分别为 B1/B2/B3 `a666059970a362b12cd4e3482512a1c191dc5161`、B4 `37d629418e3747ad83e5c0e8108f31e157aad082`、B5 `5b26010ceef4f13f4dc0297c3230c26a59533d3d`，均被永久 `refs/heads/main` 包含。逐 tracked 原始字节对比仅 `android/gradlew.bat` 不同，已确认只是 CRLF 对 LF 转换，没有额外源码更改。

独有文件定义为“没有在本轮确认的独立保留位置找到逐字节相同副本”，不意味着每份都是 Owner 人工验收记录。包括补丁/security 原始 receipt、安装/校验/套件记录、UI 截图，以及部分生成诊断。本轮全部保守保留。精确绝对路径、大小与 SHA256 逐项列于 [REFINED_TARGET_RESULTS.json](../outputs/audits/phase6-cleanup-preapproval-20261019/REFINED_TARGET_RESULTS.json) 的各 `summaries[].uniqueIgnored` 数组：

| ID | 应保留独有文件数 | bytes | 典型内容 |
| --- | ---: | ---: | --- |
| B1 | 14 | 667,809 | `braces-security-ACp6nv.json`、13 份历史 UI 截图 |
| B2 | 14 | 667,080 | `braces-security-X9t6ik.json`、13 份历史 UI 截图 |
| B3 | 36 | 744,903 | security/验证原始记录、截图、构建 provenance/metadata/merge 诊断 |
| B4 | 0 | 0 | 无需以其他候选目录作唯一备份 |
| B5 | 32 | 602,291 | security/验证原始记录、截图及构建诊断 |
| B6 | 17 | 586,571 | 旧 catalog/index/authority、截图、不同字节的 package.json/apk-delivery.mjs |
| B7 | 16 | 569,754 | 旧 catalog/index/authority、截图、不同字节的脚本等 |

B6/B7 的变体看起来像负向测试沙箱，但这只是内容推断，未确认原始创建用途；其中一字节 authority 不能拿来覆盖 canonical authority。整个小目录保留，不重命名、不修正其中历史内容。

原报告与本次大小差异说明：五份注册 worktree 的每个 wrapper 本次计入 69 bytes 的 `.git` 指针；A1 较旧快照少 545 bytes。不能将这些口径/时间差当作本轮已删除文件。最终候选 size/mtime及已记录 hash 复核无变化。

## 5. 可安全清理候选：Owner 精确审批表

以下每行是独立授权单元。Owner 可回复“批准 Sxx、Syy”，未经选择一律保留。当前全部为 **待审批，未执行**。

| 审批 ID | 精确绝对路径 | bytes | 清理后恢复方式与保留边界 |
| --- | --- | ---: | --- |
| S01 | D:/GPT/projects/electrocatalysis-lab/.npm-cache/_cacache | 47,928,332 | npm 重新下载；保留父目录内 `_logs`，不保证离线安装 |
| S02 | D:/GPT/projects/electrocatalysis-lab/dist | 4,556,176 | Web 重新构建；先复查没有预览/Worker 消费 |
| S03 | D:/GPT/projects/electrocatalysis-lab/dist-mobile | 1,169,006 | Mobile 重新构建；不触碰 Android assets/归档 APK |
| S04 | D:/GPT/projects/electrocatalysis-lab/android/.gradle | 16,717,440 | Gradle 下次重新生成；执行时再查 daemon/build |
| S05 | D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.rc61-8xXu7l/checkout/node_modules | 830,059,096 | 依该检出 lock 重新安装；保留 checkout 内独有证据 |
| S06 | D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.rc61-8xXu7l/checkout/tools/drizzle/node_modules | 132,234,539 | 依该工具 lock 重新安装；不删 tools 源码/契约 |
| S07 | D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.rc61-fsJOd9/checkout/node_modules | 830,059,163 | 依该检出 lock 重新安装；保留 checkout 内独有证据 |
| S08 | D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.rc61-fsJOd9/checkout/tools/drizzle/node_modules | 132,234,539 | 依该工具 lock 重新安装；不删 tools 源码/契约 |
| S09 | D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.rc61-hyywJh/checkout/tools/drizzle/node_modules | 132,234,539 | 此子树活动查询完整；不得扩大到查询失败的根 node_modules |
| S10 | D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.rc61-i43JPj/checkout | 922,515,994 | 从永久 Git 历史恢复源码，再安装依赖；批准后须先保全登记/index/reflog快照，使用 Git 移除，不直接递归删 wrapper，不动主仓库对象 |
| S11 | D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.rc61-pz2JyI/checkout/tools/drizzle/node_modules | 132,234,539 | 此子树活动查询完整；不得扩大到查询失败的根 node_modules |

这些是历史 checkout 的依赖副本，不是主项目正在使用的 `D:/GPT/projects/electrocatalysis-lab/node_modules` 或 `D:/GPT/projects/electrocatalysis-lab/tools/drizzle/node_modules`。二者及 runtime、browsers、quick-reference、签名材料、outputs 原始证据均不在本次可审批表内。

## 6. C 组：登记核查，不把缺失目录当可释放空间

| ID | 已不存在的精确外部路径 | 项目内对应登记元数据路径 | 元数据 bytes |
| --- | --- | --- | ---: |
| C1 | D:/GPT/phase8ac-fresh-20261002-0315 | D:/GPT/projects/electrocatalysis-lab/.git/worktrees/phase8ac-fresh-20261002-0315 | 40,566 |
| C2 | D:/GPT/phase8ac-fresh-fixed-20261002-0405 | D:/GPT/projects/electrocatalysis-lab/.git/worktrees/phase8ac-fresh-fixed-20261002-0405 | 40,764 |
| C3 | D:/GPT/phase8b-rc-v2-fixed-fresh-20261003 | D:/GPT/projects/electrocatalysis-lab/.git/worktrees/phase8b-rc-v2-fixed-fresh-20261003 | 46,874 |
| C4 | D:/GPT/phase8b-rc-v2-fresh-20261003 | D:/GPT/projects/electrocatalysis-lab/.git/worktrees/phase8b-rc-v2-fresh-20261003 | 46,748 |

四项均 absent / prunable / unlocked；各自 index 与各自 HEAD 比较无 staged 差异；HEAD 均被永久 main 包含，没有仅靠失效登记存活的 HEAD。目录不存在，无法追溯此前已丢失的未提交文件/忽略内容；本轮不能承诺恢复它们或证明其中从未有凭据。现有登记文件仅 Git 元数据，没有发现运行文件/凭据文件候选，原始 index/HEAD/reflog 仍有历史价值。

结论：**登记可在单独批准并完成原始元数据保全后再处理；当前保留，不在 S01–S11 内。** 已记录每个元数据文件的绝对路径/hash，但 hash 清单不是原始字节备份。后续必须先在项目内独立保存 HEAD/index/reflog/ORIG_HEAD/gitdir/commondir 的原始副本并验证 hash，再审核 Git 支持的登记清理范围；若不能保证仅涉及这四项则停止。不得直接删除 `.git/worktrees` 或宽泛 prune。本轮连 prune dry-run 也没有执行。

外部缺失目录可回收 **0 bytes**；四项元数据合计 **174,952 bytes**，保留备份后净节省接近零，不能声称回收原历史 checkout 的 GB 容量。

## 7. 获准后才可执行的顺序与 STOP 条件

1. Owner 明确选择精确 S 编号；C 另行审批。审批不包含新建 Release、修改保留策略、搬移独有历史证据或停止未知进程。
2. 执行前重新确认主/目标 Git 状态、文件清单/hash、路径真实归属、无新增 reparse/凭据/独有证据、活动占用覆盖完整。任何变化都暂停对应项，不静默扩大授权。
3. 首批建议 S01–S04；第二批 S05–S09/S11；最后单独处理注册 checkout S10。优先可恢复/可撤销方法；不跨 shell 拼接删除，不使用宽泛 glob 或 force 绕过 Git 检查。
4. B1/B2/B3/B5 的原始证据留在原路径；若未来要求整树移除，必须先另行批准逐文件保全方案，保留原 provenance，不用新报告替代历史原件。B3/B5 还必须解决 168 个长路径资源查询缺口。
5. 每批结束核对保留路径、102 项保护 hash、Stable authority/两个 Stable APK、旧报告、签名材料、Git 登记/状态，再记录实际移除清单、恢复方式与分配空间变化。若 APK gate、证据保护、活动检查失败，立即 STOP。

## 8. 核查证据与本轮验证结果

证据目录：[phase6-cleanup-preapproval-20261019](../outputs/audits/phase6-cleanup-preapproval-20261019/)。日期目录是开始核查批次标识，精确 UTC 时间见 JSON `measuredAt/checkedAt`，不修改旧批次时间戳。

- [基线](../outputs/audits/phase6-cleanup-preapproval-20261019/BASELINE.json)、[完整目标文件清单](../outputs/audits/phase6-cleanup-preapproval-20261019/TARGET_FILE_INVENTORY.json)：限定 A/B/C，不扫描新范围。
- [细化 Git/忽略/凭据/独有文件清单](../outputs/audits/phase6-cleanup-preapproval-20261019/REFINED_TARGET_RESULTS.json)：逐绝对路径保留清单的 authority；初查的凭据辅助源码误报以此细化结果为准，未删除初查证据。
- [活动原始查询](../outputs/audits/phase6-cleanup-preapproval-20261019/ACTIVITY_CHECK.json)、[长路径复查](../outputs/audits/phase6-cleanup-preapproval-20261019/ACTIVITY_LONGPATH_RECHECK.json)：保留原失败和剩余缺口，不重写为全 PASS。
- [APK gate 结果](../outputs/audits/phase6-cleanup-preapproval-20261019/APK_DUPLICATE_REVIEW.json)、[Wrangler schema 检查](../outputs/audits/phase6-cleanup-preapproval-20261019/WRANGLER_CACHE_SCHEMA_REVIEW.json)、[C 组登记/index 复核](../outputs/audits/phase6-cleanup-preapproval-20261019/C_REGISTRATION_REVIEW.json)。
- [精确可审批路径与容量](../outputs/audits/phase6-cleanup-preapproval-20261019/FINAL_TARGET_DETAILS.json)、[最终只读保护复核及 EOL 说明](../outputs/audits/phase6-cleanup-preapproval-20261019/FINAL_READONLY_GUARDS.json)。

产品 source digest 保持 `2d3389c446801b4bcf098800ac86fae684b6465b5f108bf70aedc0f3f6e429a2`；102 项保护文件、原 tracked docs、worktree 登记与本轮候选内容均未变。没有运行产品构建/完整测试/新 security audit 来冒充本轮必要的逐路径核查；历史 17 项二进制缺失也没有被改写为 PASS。

交付边界：仅新增本方案和项目内忽略的核查辅助文件/证据；不暂存、不提交 Git commit，不修改 index。Owner 审批之前，所有候选继续留在原处。

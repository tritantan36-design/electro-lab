# Phase 6 两批清理执行报告

2026-10-20（Asia/Shanghai） · **AUTHORIZED TWO-BATCH CLEANUP PASS**。

依据 Owner 本轮明确批准的两批操作及[清理前逐路径方案](PHASE_6_CLEANUP_FINAL_OWNER_APPROVAL_PLAN.md)，仅执行 S05–S09、S11，然后执行 S10。7 个路径均完成重新核验和清理；没有扩大到 A 组缓存、其他历史目录或 C 组失效登记。

## 1. 实际结果与容量

清理时间约为北京时间 2026-10-20 00:11:37–00:14:03；各原始记录使用 UTC ISO 时间。共移除 **161,544 个文件、3,111,572,409 逻辑 bytes（3.112 GB / 2.898 GiB）**。

各次清理窗口 D: 卷实际可用空间增量合计 **3,353,235,456 bytes（3.353 GB / 3.123 GiB）**。这是磁盘读数，不是逻辑字节估算，但卷上其他进程的并发写入/释放、簇与目录元数据开销会影响差值，不能把它说成清理独占的精确物理回收量。首个动作前卷可用空间为 79,168,815,104 bytes，末个动作后为 82,529,484,800 bytes，跨整个操作区间净增加 3,360,669,696 bytes；其与各短窗口合计的差异也说明存在区间内其他 I/O。

原始执行 receipt 中 `allocatedFileBytesBefore` 来自 Windows `GetCompressedFileSizeW` 的求和；该 API 对未压缩文件可能返回逻辑长度，且未消除硬链接重复，**不作为已分配簇或独占回收容量的证明**。原始 receipt 保持不变，在此及汇总 JSON 中明确解释测量边界。

| 批次 / ID | 实际精确清理路径 | 文件数 | 逻辑 bytes | 清理窗口卷可用空间增加 bytes |
| --- | --- | ---: | ---: | ---: |
| 1 / S05 | D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.rc61-8xXu7l/checkout/node_modules | 46,671 | 830,059,096 | 901,124,096 |
| 1 / S06 | D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.rc61-8xXu7l/checkout/tools/drizzle/node_modules | 4,244 | 132,234,539 | 139,771,904 |
| 1 / S07 | D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.rc61-fsJOd9/checkout/node_modules | 46,671 | 830,059,163 | 895,885,312 |
| 1 / S08 | D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.rc61-fsJOd9/checkout/tools/drizzle/node_modules | 4,244 | 132,234,539 | 139,771,904 |
| 1 / S09 | D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.rc61-hyywJh/checkout/tools/drizzle/node_modules | 4,244 | 132,234,539 | 139,771,904 |
| 1 / S11 | D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.rc61-pz2JyI/checkout/tools/drizzle/node_modules | 4,244 | 132,234,539 | 140,296,192 |
| 2 / S10 | D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.rc61-i43JPj/checkout | 51,226 | 922,515,994 | 996,614,144 |

第一批合计 2,189,056,415 逻辑 bytes，实际短窗口卷增量合计 2,356,621,312 bytes；第二批合计 922,515,994 逻辑 bytes，窗口卷增量 996,614,144 bytes。七个目标现均不存在；S10 的空 wrapper `.release-work/legacy/.rc61-i43JPj` 保留，未追加删除。

第一批只对已核对的绝对子目录使用 PowerShell 原生 `Remove-Item -LiteralPath ... -Recurse -Force`；这里的 Force 用于已授权依赖文件的隐藏/只读属性，不是 Git 强制清理。第二批严格使用 `git -c core.longpaths=true worktree remove -- <S10绝对路径>`，**没有 `--force`、prune、git clean/reset 或跨 shell 删除**。

## 2. 每项执行前的重新核验

七项逐项完成以下检查，且检查通过后才执行对应动作：

- 重新解析精确白名单路径，逐级检查真实项目边界及 reparse/symlink；递归枚举无新增文件或类型异常；文件数、大小、mtime 与清理前清单一致，已有 hash 的文件再核 hash。
- 目标 checkout 的 tracked/untracked Git 状态 clean，HEAD 与原清单相同且被永久 `refs/heads/main` 包含；六个依赖子目录没有 tracked 输入。
- 全路径凭据/签名材料/APK 候选检查未命中；主项目正在使用的 node_modules、tools/drizzle/node_modules、签名材料和运行工具缓存不在授权路径内。
- 每项重新执行宿主进程/CWD/命令行与 Windows Restart Manager 文件占用检查；七项所有文件均成功注册查询，holders、CWD/命令行匹配、注册/查询错误均为 0。没有使用上一轮的旧快照代替即时检查，也没有终止未知进程。
- 每项动作前重核保留证据和保护文件 hash；第一批结束后完整性验证 PASS，才开始 S10。

本轮临时核查脚本首轮在 S10 根路径生成了空 Git pathspec，Git 明确退出，尚未执行任何删除。仅修正项目内临时核查脚本，对根 checkout 不使用空子路径查询，随后从准备检查重跑并全部通过。没有修改产品代码、Git 配置、安全 gate 或清理规则来绕过失败。

## 3. S10 原始 Git 元数据保全与登记变化

备份位置：[S10-raw-git-metadata](../outputs/audits/phase6-cleanup-execution-20261020/S10-raw-git-metadata/)。

删除前已独立复制并逐字节核验 8 份原始文件，共 116,399 bytes：

- S10 实际登记目录 `D:/GPT/projects/electrocatalysis-lab/.git/worktrees/checkout/` 下的 `commondir`、`gitdir`、`HEAD`、`index`、`logs/HEAD`、`ORIG_HEAD`。
- S10 checkout 内的原始 `.git` 指针。
- 主仓库 `.git/index` 原始副本。

另保存移除前完整 worktree porcelain、refs、S10 HEAD 和 index stage 列表。每份原件/备份绝对路径、大小和 SHA256 见 [S10_BACKUP.json](../outputs/audits/phase6-cleanup-execution-20261020/S10_BACKUP.json)。复制并验证成功之后才调用 Git；清理后又复验全部备份 hash。

| 项目 | SHA256 |
| --- | --- |
| S10 原始 index（备份 registration/index） | `d3edab51c88a90be09a9daa7157a00318ab1affa58b78b8145d538ea757a29c1` |
| S10 原始 reflog（备份 registration/logs/HEAD） | `43b06f7e9e28524343b5385dac125e5f590f5dfe9db3d4b502098fc0223138b5` |
| 主仓库 index 原件及备份 | `9c49d1309685c86264873116026821246ded4fac07fd8dea26966736a6f44fde` |

S10 的 HEAD `37d629418e3747ad83e5c0e8108f31e157aad082` 仍由 main 的永久历史保存；refs 未变化。其忽略的非生成本机配置 `android/local.properties` 具有与主项目逐字节相同的独立保留副本；没有把其他待删目录作为唯一备份。

Git 登记从 **10 项变为 9 项**：只移除 S10 对应的 checkout 登记。主 worktree、其余 B1/B2/B3/B5 四个历史 checkout，以及 C 组四条失效外部登记原样保留；其余登记元数据 hash 未变。B1/B2/B3/B5 清理后 Git 状态仍均为 clean。

恢复边界：可依据永久 Git commit 恢复 S10 源码，依保留的 lock 文件重新安装依赖；原始登记/index/reflog 的字节已有备份。但删除的安装树/生成缓存没有整体备份，不能保证恢复原安装字节或离线重装。不得直接把旧登记元数据盲目覆盖回当前 Git 状态。

## 4. 清理后完整性检查

第一批与最终检查均通过现有只读 Stable archive 验证，实际解析 APK，复核 signer、manifest/inventory、package/version、验收与原始 provenance；没有构建、签名、晋升或改写 authority。

| 保留对象 | 最终结果 / SHA256 |
| --- | --- |
| 当前 Stable 1.0.62 / vc63 | PASS · `532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590` |
| 上一版 Stable 1.0.61 / vc62 | PASS · `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a` |
| canonical authority / LATEST_STABLE / delivery generation / 根兼容镜像 | PASS · 未变化，generation 中四个文件与根镜像逐字节相同 |
| 原 102 项保护文件 | PASS · 全部 hash 未变，逐路径值见 PROTECTED_AFTER.json |
| 既有 tracked 文档、独有截图/security/诊断原件、签名材料与本机配置 | PASS · 最终 3,366 条保留 guard hash 未变 |
| B1/B2/B3/B5/B6/B7 的 129 份独有文件 | PASS · 原路径原字节保留，没有移动/重写 |
| A/B/C 原目标清单内其余 99,721 个保留文件 | PASS · 大小及 mtime 未变；已有证据 hash 另行复核，不以 mtime 冒充 hash |
| 主产品 source digest | 未变 · `2d3389c446801b4bcf098800ac86fae684b6465b5f108bf70aedc0f3f6e429a2` |
| 主 HEAD | 未变 · `b282a97ea28aa92fc091c21bff3a0156cf84f16e` |
| 主 index / refs | 未变；index clean；没有暂存或 Git commit |

前置 guard 为 3,372 条，最终为 3,366 条，差值恰为 Git 正规移除的 S10 原登记目录 6 个文件；其原始字节已在独立备份核验，不是保护证据丢失。原 102 项保护集没有减少。

没有执行完整产品测试或重建来替代清理完整性证明；本轮不涉及产品行为更改。旧 manifest、原发布 receipt、验收记录、签名/security policy、Stable APK 全部保留原字节。历史 17 项二进制缺失继续按原记录存在，未更改为 PASS。

## 5. 未执行与仍保留的范围

- S01–S04、A4 Wrangler 状态、A6 APK 及其构建目录、A7 诊断报告：全部未清理。
- B1/B2/B3/B5 中独有证据、B6/B7 两个沙箱：未移动、未删除。
- B3/B5 根 node_modules：仍保留；其 168 个长路径占用查询缺口没有被本轮 tools 子树的 PASS 代替。
- C1–C4：未 prune、未备份后退役、未改登记；没有触碰项目外目录。
- 主项目依赖、runtime、浏览器、quick-reference、密钥：保留。
- 未 rebuild / resign / bump version；未更改历史发布凭证、security policy；没有 tag、push、GitHub Release 或公开分发。
- offline recovery 仍为 **PENDING / NOT VERIFIED**，本次清理不增加离线恢复或 public/immutable distribution readiness 声明。

## 6. 证据与最终 Git 状态

独立证据目录：[phase6-cleanup-execution-20261020](../outputs/audits/phase6-cleanup-execution-20261020/)。

- [BEFORE.json](../outputs/audits/phase6-cleanup-execution-20261020/BEFORE.json)：主 HEAD、source、index/登记与全部保留 guard 基线。
- [TARGETS_BEFORE.json](../outputs/audits/phase6-cleanup-execution-20261020/TARGETS_BEFORE.json)：七个精确目标的删除前逐文件清单。
- 各 `ACTIVITY_Sxx.json`、`PREFLIGHT_Sxx.json`、`EXECUTION_Sxx.json`：即时占用、清理前 gate、实际方法/时间/容量/结果；完整路径由下方汇总关联。
- [INTEGRITY_batch1.json](../outputs/audits/phase6-cleanup-execution-20261020/INTEGRITY_batch1.json)、[INTEGRITY_final.json](../outputs/audits/phase6-cleanup-execution-20261020/INTEGRITY_final.json)：两次 archive 原生验证与保留证据检查。
- [S10_BACKUP.json](../outputs/audits/phase6-cleanup-execution-20261020/S10_BACKUP.json)：8 份原始备份的精确路径/hash及独立保留配置副本。
- [GUARDS_AFTER.json](../outputs/audits/phase6-cleanup-execution-20261020/GUARDS_AFTER.json)、[PROTECTED_AFTER.json](../outputs/audits/phase6-cleanup-execution-20261020/PROTECTED_AFTER.json)：保留文件逐路径 SHA256。
- [EXECUTION_SUMMARY.json](../outputs/audits/phase6-cleanup-execution-20261020/EXECUTION_SUMMARY.json)：实际移除清单、容量、前后 Git 登记、备份与恢复边界。

最终主工作区只有两份未跟踪文档：上一轮的 `docs/PHASE_6_CLEANUP_FINAL_OWNER_APPROVAL_PLAN.md` 和本轮 `docs/PHASE_6_CLEANUP_EXECUTION_REPORT.md`；其他 tracked 文件无 diff，index 未变。项目内临时辅助脚本与证据目录受忽略规则覆盖，没有为了清理更改 .gitignore 或强行暂存证据。

结论：Owner 授权的两批操作全部完成，所有目标及保留边界检查 PASS。已移除的历史安装副本不提供原字节恢复承诺；后续若需要，可基于保留源码和 lock 重装。其他清理候选必须另行授权，不自动继续。

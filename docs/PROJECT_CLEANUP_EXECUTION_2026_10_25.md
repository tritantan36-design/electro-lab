# 2026-10-25 冗余内容清理执行报告

状态：**安全子集清理完成 / 完整性 PASS；4个检查阻塞目录保留，未尝试删除。** 不表示所有历史材料均已清空。

## 授权与范围

依据[本轮审计方案](PROJECT_CLEANUP_REVIEW_2026_10_25.md)和Owner“只要不会影响目前的主体结构的必须保留内容都删除”及“继续”，按“删除不影响主体结构和必须保留内容的冗余”理解执行。范围只扩展到方案已列出的可再生子目录；源码、当前开发安装树、运行时、签名、所有原APK及发布/验收/失败证据保持。

未执行源码/依赖/security policy/版本修改、APK重建/重签/晋升、Git commit/tag/push、Git worktree remove/prune或项目外操作。最初只读审计报告保持原文，不能把其中的待审批历史状态追改成当时已经执行。

## 实际结果

动作窗口：北京时间 **2026-10-25 16:58:46–17:02:35**；各原始receipt使用UTC ISO时间。

| 范围 | 成功路径数 | 删除逻辑bytes |
| --- | ---: | ---: |
| A01–A13：主项目npm下载缓存、Web/Mobile生成输出、Android增量缓存及Vite生成缓存 | 13 | 485,776,759 |
| B01、B05–B12：一份历史安装树、四份历史浏览器、四份历史npm下载缓存 | 9 | 4,834,406,171 |
| C02–C04：旧quick-reference Gradle缓存、两份Node编译缓存 | 3 | 435,945,458 |
| 合计 | **25** | **5,756,128,388** |

共删除 **73,709个普通文件，5.756 GB / 5.361 GiB逻辑容量**。25个成功目标均不存在；另外4个失败目标没有进入删除步骤，无部分删除后强行继续。

D:卷从动作开始前4,932,730,880 bytes可用，到最后动作后10,799,075,328 bytes，整个区间净增加 **5,866,344,448 bytes（约5.87 GB）**。25个成功动作短窗口增量合计5,863,653,376 bytes；包含4个未删检查窗口的29个窗口合计5,873,438,720 bytes。卷上其他I/O、审计写入、簇大小与硬链接都会影响差值，因此不将上述卷增量当作本轮独占精确物理回收量。

## 逐路径结果

所有相对路径的固定前缀为 `D:/GPT/projects/electrocatalysis-lab/`。没有使用通配符删除或将子目录许可扩大为父目录。

| ID | 精确相对路径 | 结果 |
| --- | --- | --- |
| A01 | `.npm-cache/_cacache` | 已删；父目录 `_logs`保留 |
| A02 | `dist` | 已删；Vite资源映射manifest属于生成内容，不是发布manifest |
| A03 | `dist-mobile` | 已删；Android assets/原包未动 |
| A04 | `android/.gradle` | 已删；Android工程/构建APK未动 |
| A05 | `node_modules/.vite-audit-remediation` | 已删 |
| A06 | `node_modules/.vite-calibration-contract` | 已删 |
| A07 | `node_modules/.vite-insights-comparison` | 已删 |
| A08 | `node_modules/.vite-management` | 已删 |
| A09 | `node_modules/.vite-phase7d` | 已删 |
| A10 | `node_modules/.vite-phase7e` | 已删 |
| A11 | `node_modules/.vite-reaction-template-management` | 已删 |
| A12 | `node_modules/.vite-research-export` | 已删 |
| A13 | `node_modules/.vite` | 已删；主安装树保留 |
| B01 | `.release-work/sf-AnHnZg/checkout/node_modules` | 已删；checkout源码和证据保留 |
| B02 | `.release-work/sf-cMem6V/checkout/node_modules` | **保留**；145个文件占用注册失败 |
| B03 | `.release-work/sf-gA3hNo/checkout/node_modules` | **保留**；145个文件占用注册失败 |
| B04 | `.release-work/sf-yEkyUp/checkout/node_modules` | **保留**；145个文件占用注册失败 |
| B05 | `.release-work/sf-AnHnZg/checkout/.release-work/browsers` | 已删；主浏览器保留 |
| B06 | `.release-work/sf-cMem6V/checkout/.release-work/browsers` | 已删；主浏览器保留 |
| B07 | `.release-work/sf-gA3hNo/checkout/.release-work/browsers` | 已删；主浏览器保留 |
| B08 | `.release-work/sf-yEkyUp/checkout/.release-work/browsers` | 已删；主浏览器保留 |
| B09 | `.release-work/sf-AnHnZg/checkout/.npm-cache/_cacache` | 已删；不删npm原始日志 |
| B10 | `.release-work/sf-cMem6V/checkout/.npm-cache/_cacache` | 已删；不删npm原始日志 |
| B11 | `.release-work/sf-gA3hNo/checkout/.npm-cache/_cacache` | 已删；不删npm原始日志 |
| B12 | `.release-work/sf-yEkyUp/checkout/.npm-cache/_cacache` | 已删；不删npm原始日志 |
| C01 | `.release-work/runtime/gradle/caches` | **保留**；10个文件占用注册失败 |
| C02 | `.release-work/quick-reference/gradle/caches` | 已删；wrapper/运行时/daemon原日志保留 |
| C03 | `.release-work/tc-temp/node-compile-cache` | 已删 |
| C04 | `.release-work/rs13-temp/node-compile-cache` | 已删 |

B02/B03/B04分别共47,580个文件，Restart Manager注册成功47,435，余145个均为Capacitor Android生成变换下的长路径；C01共10,541个文件，注册成功10,531，余10个为Gradle模块缓存长路径。错误码29，未发现已注册资源的占用者；**不能把“没有查到占用者”等同于未注册的文件也无占用**。

首轮辅助脚本的扩展路径回退格式有误；另建只读探针使用正确Windows `\\?\` 前缀逐文件复查后，三个依赖目录各仍145项失败、C01仍10项失败，结论未变。首轮ACTIVITY/EXECUTION保留，补查另记LONGPATH_PROBE；没有以格式修正为由跳过门或覆盖失败receipt。

## 执行前核验与保留边界

- 对29个精确目标重新解析项目边界、逐级reparse、递归普通文件、bytes/mtime、Git tracked输入及凭据/数据库/APK/发布证据文件名检查；与本轮审计快照对照，目标容量没有漂移。
- 每个目标即时查询相关进程CWD/命令归属及Restart Manager全文件资源；有错误/占用/未知关键进程则保留。没有结束进程、释放锁或用排他打开“解决”占用。
- A02两份Vite生成manifest经过内容识别；四份浏览器目录各5个预装Chromium组件manifest与主项目浏览器相同路径原件逐字节一致，独立记录REVIEWED_BROWSER，不误当成项目发布证据，也不豁免其他疑似文件。
- 使用PowerShell原生 `Remove-Item -LiteralPath` 精确子目录；没有跨shell拼接、`git clean/reset`、`--force worktree remove`或prune。
- 主 `node_modules`、`tools/drizzle/node_modules`、`.release-work/browsers`、当前运行工具链及全部锁文件保留；删的是可再生缓存/历史安装副本，不是当前业务依赖。
- checkout本身、其tracked源码、`outputs/npm-logs`及内部安全/失败原件保留；原APK共16份均未删。旧APK受现行retention引用门阻塞，未篡改receipt、manifest或策略来解锁。

## 清理后完整性

| 对象 | 结果 |
| --- | --- |
| 10,553份guard文件 | **全部原字节hash一致**；包括tracked输入、已有outputs证据、签名材料、本机配置及fresh checkout源码/日志 |
| 原102项发布保护文件 | **全部hash一致** |
| 当前1.0.63/vc64原Stable | **PASS**，SHA256 `6daecec8a0f4cc2ee0b341caf6d683017ba3e37f7a3fe008b706fc18fde38130` |
| 上一版1.0.62/vc63原Stable | **PASS**，SHA256 `532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590` |
| 原生签名、包身份、manifest/inventory、验收与原始provenance | 通过现有frozen verifier及两版Stable archive验证 |
| source digest | 未变：`9a937c7b4ddf37639d90f99287bdde48aa24e01071d2ab2625e6e7148fd2033b` |
| canonical authority/LATEST_STABLE/generation/镜像 | 未变且一致 |
| 最新RC关联9份npm原字节归档 | 全部manifest/hash复验PASS，包括原失败运行及checkout内的日志 |
| HEAD / index / refs / worktree登记 | 全部未变；HEAD `0c61ac57d76a2959a40c20b1007cc14d9a0fd8e8`，无worktree移除/prune |
| 当前文档链接/历史快照检查、git diff --check | PASS |

收尾核验辅助脚本首次调用Stable archive API漏传aapt/签名函数参数而退出；仅修正本轮忽略的辅助脚本参数后重跑成功，产品/现有发布验证API未改，未跳过任何校验。未通过重建Stable替代原包字节核验，也未声称本轮重新执行完整业务/Release测试。

## 证据、恢复与最终Git状态

独立证据目录：[cleanup-execution-20261025](../outputs/audits/cleanup-execution-20261025/)。

- `TARGETS.json` / `TARGETS_C.json`：29个精确目标的原文件清单、大小、mtime及疑似文件。
- `GUARDS_BEFORE.json` / `BEFORE.json`：10,553个保留hash、102保护集及Git登记/index/refs基线。
- `ACTIVITY_*.json` / `EXECUTION_*.json`：每项即时占用检查、成功/阻塞、卷空间读数与动作。
- `LONGPATH_PROBE_*.json`：正确前缀的独立只读补查，不覆盖原失败。
- `FINAL.json`：25成功/4保留、73,709文件、5,756,128,388逻辑bytes及全部guard复验。
- `DELIVERY_VALIDATION.json`：现有工具实际执行的frozen/两版Stable/源摘要/镜像/npm原件复验。

删除的缓存及历史安装字节没有整体备份，**不能原字节撤销**；需要时依锁文件重新下载/构建，可能需要网络。当前主依赖/运行时仍在，主项目不需要因清理重新安装才能继续开发。Web/Mobile预览输出需要相应构建命令重新生成。

现有tracked文件与index未改；最终工作区只新增本轮审计报告和本执行报告两份未跟踪文档，独立JSON/辅助脚本在项目忽略目录。**没有进行Git提交，不声称整个worktree clean。**

4个查询阻塞目录、旧legacy独有证据、APK引用阻塞、失效外部worktree登记和其他未确认冗余均保留。原两份日志RETENTION FAIL、17条历史二进制缺件、远程Linux CI与D1剩余状态不改；Offline Recovery继续 **PENDING / NOT VERIFIED**。Stable身份未变，无公开分发。

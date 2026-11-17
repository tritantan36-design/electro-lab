# 剩余缓存第二轮清理执行 — 2026-10-25

**安全子集清理完成 / 完整性 PASS；11项删除、6项检查阻塞保留。**没有将4.184GB候选容量声称为全部已删除。

## 授权与结果

依据[17个精确候选](PROJECT_REMAINING_CACHE_CANDIDATES_2026_10_25.md)及Owner随后“删除”，仅处理表中历史Drizzle安装、历史Gradle缓存/下载副本和Node编译缓存；没有扩大到父目录、当前开发依赖、当前运行时、源码、签名、APK或历史证据。

北京时间2026-10-25 **22:07:03–22:16:13**，删除 **32,930个普通文件、609,246,868逻辑bytes（609.25MB / 0.609GB）**：

| 类别 | 成功数 | 删除bytes |
| --- | ---: | ---: |
| 历史Drizzle安装副本 | 4 | 528,938,156 |
| Node编译缓存 | 7 | 80,308,712 |
| 历史Gradle缓存/下载副本 | 0 | 0 |
| 合计 | 11 | 609,246,868 |

成功动作的短窗口D:卷可用空间增量合计679,645,184 bytes。首个动作前可用64,271,306,752 bytes，最后动作后64,948,531,200 bytes，整个区间净增677,224,448 bytes。卷读数会受其他I/O、审计写入、簇与硬链接影响，不是本轮独占物理回收量证明。

与[上一轮](PROJECT_CLEANUP_EXECUTION_2026_10_25.md)路径不重叠，两轮累计删除 **6,365,375,256逻辑bytes，约6.37GB**；不能把两个时间段的磁盘可用量直接相加当作独占回收量。

## 逐路径结果

以下固定前缀均为 `D:/GPT/projects/electrocatalysis-lab/`。

| ID | 精确相对路径 | 结果 |
| --- | --- | --- |
| D01 | `.release-work/sf-AnHnZg/checkout/tools/drizzle/node_modules` | 已删 |
| D02 | `.release-work/sf-cMem6V/checkout/tools/drizzle/node_modules` | 已删 |
| D03 | `.release-work/sf-gA3hNo/checkout/tools/drizzle/node_modules` | 已删 |
| D04 | `.release-work/sf-yEkyUp/checkout/tools/drizzle/node_modules` | 已删 |
| D05 | `.release-work/sf-cMem6V/checkout/.release-work/runtime/gradle/caches` | **保留**，92个文件占用注册失败 |
| D06 | `.release-work/sf-gA3hNo/checkout/.release-work/runtime/gradle/caches` | **保留**，92个文件占用注册失败 |
| D07 | `.release-work/sf-yEkyUp/checkout/.release-work/runtime/gradle/caches` | **保留**，92个文件占用注册失败 |
| D08 | `.release-work/sf-cMem6V/checkout/.release-work/runtime/gradle/wrapper/dists` | **保留**，7,191个文件占用注册失败 |
| D09 | `.release-work/sf-gA3hNo/checkout/.release-work/runtime/gradle/wrapper/dists` | **保留**，必查文件单项注册失败；重复长时查询停止 |
| D10 | `.release-work/sf-yEkyUp/checkout/.release-work/runtime/gradle/wrapper/dists` | **保留**，必查文件单项注册失败；未继续全树查询 |
| D11 | `.release-work/runtime/tmp/node-compile-cache` | 已删 |
| D12 | `.release-work/quick-reference/tmp/node-compile-cache` | 已删 |
| D13 | `.release-work/governance-temp/node-compile-cache` | 已删 |
| D14 | `.release-work/sf-AnHnZg/checkout/.release-work/runtime/tmp/node-compile-cache` | 已删 |
| D15 | `.release-work/sf-cMem6V/checkout/.release-work/runtime/tmp/node-compile-cache` | 已删 |
| D16 | `.release-work/sf-gA3hNo/checkout/.release-work/runtime/tmp/node-compile-cache` | 已删 |
| D17 | `.release-work/sf-yEkyUp/checkout/.release-work/runtime/tmp/node-compile-cache` | 已删 |

六个保留目录共3,574,313,805 bytes，**均未进入删除步骤**；不是以发现错误后继续强删的方式完成。上轮4个阻塞目录和legacy残余也未重试。

## 核验与阻塞处理

- 17项重新枚举普通文件、大小/mtime，确认与Owner所见清单容量一致；逐级项目边界/reparse检查、Git tracked输入及凭据/数据库/APK/发布证据文件名检查通过，没有用通配符授权父目录。
- 删除前逐项查询相关进程CWD/命令和Restart Manager资源。任何注册错误、占用或未知关键进程均阻止对应删除，不杀用户进程、不释放文件锁。
- 本轮使用正确Windows扩展路径前缀；D05–D07分别登记9,722/9,814、9,717/9,809、9,717/9,809文件，D08登记15,244/22,435文件，余项返回错误29。没有把“已注册部分无占用者”当作整树通过。
- D09的重复完整只读查询耗时较长；独立对D09/D10必查长路径使用正确前缀单项注册，各得到错误29。**一项必查文件无法核验即可判阻塞，不需要把其余文件检查完才能拒绝删除**；这不是成功占用认证或删除门豁免。
- 确认精确PID/命令/父进程及尚未进入删除后，只停止本轮自建的长时只读查询pwsh进程37164，不终止用户或应用进程；其退出-1保留。D09/D10整个文件数量、大小和mtime随后与原清单比较一致，独立补记阻塞receipt，不覆盖早期失败。
- 使用PowerShell原生 `Remove-Item -LiteralPath` 清理精确子目录；未跨shell组合删除，未worktree remove/prune、git clean/reset、安装/重建或依赖治理改动。

## 最终完整性

| 对象 | 结果 |
| --- | --- |
| 101,174份保留guard文件 | **hash全部一致**；包括当前开发依赖、Drizzle工具链、主浏览器/Gradle运行时、源码、签名材料及已有历史证据 |
| 原102项发布保护文件 | **全部hash一致** |
| 全部16份APK | **原字节hash全部一致**，无APK删除 |
| Current Local Stable | **1.0.63 / vc64**，`6daecec8a0f4cc2ee0b341caf6d683017ba3e37f7a3fe008b706fc18fde38130` |
| Previous Local Stable | **1.0.62 / vc63**，`532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590` |
| 原生签名、包身份、验收绑定、manifest/inventory/provenance | 现有frozen verifier和两版Stable archive验证PASS |
| authority / LATEST_STABLE / generation / 派生镜像 | 原字节不变且一致 |
| 最新RC关联9份npm归档 | manifest/hash全部PASS，原失败日志继续保留 |
| 产品source digest | 未变：`9a937c7b4ddf37639d90f99287bdde48aa24e01071d2ab2625e6e7148fd2033b` |
| HEAD / index / refs / worktree登记 | 全部不变，HEAD `0c61ac57d76a2959a40c20b1007cc14d9a0fd8e8` |
| 当前文档链接/历史快照检查、git diff --check | PASS |

本轮未执行完整业务测试或新的Release认证；文件/原包完整性复核不等同于新发布。无rebuild/resign/version bump、tag/push、GitHub Release或公开分发。Offline Recovery仍 **PENDING / NOT VERIFIED**；原两份日志RETENTION FAIL及17条历史二进制缺件状态不改。

## 证据、恢复及Git状态

[独立证据目录](../outputs/audits/cleanup-round2-20261025/)包含：

- `TARGETS.json`、`GUARDS_BEFORE.json`、`BEFORE.json`：精确目标、101,174保留hash、102保护集和Git基线。
- `ACTIVITY_*.json`、`EXECUTION_*.json`：11项成功及6项保留的原始检查/动作/容量读数。
- `NATIVE_QUERY_SOURCE.cs`：实际只读占用API代码快照；恢复执行时校验相同字节，不覆盖原件。
- `EARLY_REJECT_D09.json`、`EARLY_REJECT_D10.json`、`OWN_QUERY_INTERRUPTION.json`：独立错误及仅本轮自建查询进程停止记录。
- `FINAL.json`：全部guard一致、11项成功/6项保留、609,246,868 bytes/32,930文件及目标存在性核验。
- `DELIVERY_VALIDATION.json`：现有工具实际复核两版Stable、16APK、9npm归档、源摘要、102保护与镜像。

删除的历史安装/缓存没有整体备份，**不能原字节撤销**；以后需要时依保留锁文件重新安装或生成，可能需要网络。主项目的当前安装依赖与运行时均保留，不需因本轮清理重新安装即可继续开发。

本轮仅新增本执行报告和忽略目录内的辅助/证据；此前三份未跟踪报告原文保留。没有Git提交；最终tracked/index未修改、工作区有4份未跟踪文档，**不声称worktree clean**。

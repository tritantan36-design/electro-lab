# 清理后剩余可再生内容候选 — 2026-10-25

**只读补充盘点，未删除、未提交。**排除主体源码、当前开发安装依赖、签名、全部APK及历史证据。本表不是立即无条件可删证明；执行前仍须逐路径确认占用、凭据/证据、reparse与Git输入，任一不通过则保留。

在[已清理5.756GB](PROJECT_CLEANUP_EXECUTION_2026_10_25.md)之外，进一步拆出以下不重叠候选 **4,183,560,673逻辑bytes（4.184GB / 3.896GiB）**。容量实测不等于独占物理回收量，也不包含上轮阻塞目录。

所有路径以下均相对固定项目根 `D:/GPT/projects/electrocatalysis-lab/`，不是通配符授权。

## 1. 历史检出的Drizzle安装副本：528,938,156 bytes

以下四份各132,234,539 bytes、4,244文件。它们是历史检出的安装副本，不是主项目正在使用的隔离工具链。

| 精确子目录 | bytes |
| --- | ---: |
| `.release-work/sf-AnHnZg/checkout/tools/drizzle/node_modules` | 132,234,539 |
| `.release-work/sf-cMem6V/checkout/tools/drizzle/node_modules` | 132,234,539 |
| `.release-work/sf-gA3hNo/checkout/tools/drizzle/node_modules` | 132,234,539 |
| `.release-work/sf-yEkyUp/checkout/tools/drizzle/node_modules` | 132,234,539 |

保留每个检出的tools源码及package/lock，保留主 `tools/drizzle/node_modules`。四个checkout当前tracked/untracked仍clean，但不能据此跳过忽略内容/占用检查。

## 2. 历史检出Gradle缓存：2,192,062,167 bytes

| 精确子目录 | bytes |
| --- | ---: |
| `.release-work/sf-cMem6V/checkout/.release-work/runtime/gradle/caches` | 730,703,571 |
| `.release-work/sf-gA3hNo/checkout/.release-work/runtime/gradle/caches` | 730,652,770 |
| `.release-work/sf-yEkyUp/checkout/.release-work/runtime/gradle/caches` | 730,705,826 |

只考虑caches，不清空runtime/gradle父目录，不删除daemon日志、安全记录或APK。此类较深长路径可能再次无法通过Windows占用查询；本轮仅测容量，未预先宣称可通过。

## 3. 历史检出Gradle分发副本：1,382,251,638 bytes

| 精确子目录 | bytes |
| --- | ---: |
| `.release-work/sf-cMem6V/checkout/.release-work/runtime/gradle/wrapper/dists` | 460,750,546 |
| `.release-work/sf-gA3hNo/checkout/.release-work/runtime/gradle/wrapper/dists` | 460,750,546 |
| `.release-work/sf-yEkyUp/checkout/.release-work/runtime/gradle/wrapper/dists` | 460,750,546 |

这些是旧验证环境下载的Gradle程序分发，不是产品源码或发布APK。可依wrapper配置重新下载；不保证离线重装或相同安装字节。主项目当前运行时的Gradle分发不在此清单。

## 4. Node编译缓存：80,308,712 bytes

| 精确子目录 | bytes |
| --- | ---: |
| `.release-work/runtime/tmp/node-compile-cache` | 17,487,000 |
| `.release-work/quick-reference/tmp/node-compile-cache` | 15,799,408 |
| `.release-work/governance-temp/node-compile-cache` | 18,192 |
| `.release-work/sf-AnHnZg/checkout/.release-work/runtime/tmp/node-compile-cache` | 1,359,656 |
| `.release-work/sf-cMem6V/checkout/.release-work/runtime/tmp/node-compile-cache` | 15,195,452 |
| `.release-work/sf-gA3hNo/checkout/.release-work/runtime/tmp/node-compile-cache` | 15,253,456 |
| `.release-work/sf-yEkyUp/checkout/.release-work/runtime/tmp/node-compile-cache` | 15,195,548 |

只考虑确切compile-cache子树，不把tmp父目录整体视为垃圾；tmp还可能含未归档失败日志、临时浏览器profile/工件等。

## 不混入本轮新增候选

- 上轮B02/B03/B04三个根node_modules及C01主Gradle缓存仍有占用注册缺口，保持原BLOCKED状态，不作为已确认可删量。
- legacy旧检出原独有文件/长路径缺口、四条失效worktree登记、全部APK及其凭证保持。
- `.release-work/scratch`中的截图、探针脚本，`security-exception-*`、`preflight-audits-*`、npm归档、Playwright工件及诊断日志不因为有“scratch/tmp”名字就可删除；可能属于历史证据。
- 主 `node_modules`、主 `tools/drizzle/node_modules`、主浏览器/Gradle运行时保留。
- 整份历史checkout只有在原始日志/验收/Git登记等独立保全后才能另审，不因本表而获准整树删除。

建议优先处理Node编译缓存与四份历史Drizzle依赖副本；其余约3.574GB的Gradle历史缓存/分发在占用检查通过后再处理。任何删除的安装/缓存均不能原字节撤销，只能重新获取/生成。

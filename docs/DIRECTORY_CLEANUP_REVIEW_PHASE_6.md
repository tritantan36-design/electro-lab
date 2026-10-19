# Phase 6 精确清理候选与授权边界

2026-10-19 · **PLAN ONLY / NO DELETION / NO MOVE / NO WORKTREE PRUNE**。
Owner授权执行阶段6盘点/文档整理，不等同于逐路径物理清理授权。现有文件未删除；已释放空间 **0 bytes**。
逻辑字节不是分配磁盘大小；不能把候选简单求和当成实际可释放空间。检测不到引用不等于没有活跃使用者。

项目边界：`D:/GPT/projects/electrocatalysis-lab/`。下表路径已解析到此项目内且本轮未发现reparse；
实际清理前必须再次复核实际路径/文件身份、Git状态、引用和活动消费者，不能直接复用本次旧快照授权。
未使用git clean/reset、递归通配删除或自动sweep。

## A. 优先交owner逐项选择：可重新生成的输出/缓存

| 精确路径 | 本次逻辑bytes | 注册worktree / tracked输入 | 删除影响/恢复方式 |
| --- | ---: | --- | --- |
| D:/GPT/projects/electrocatalysis-lab/.npm-cache | 47940471 | 否 / 无 | 下次安装需重新下载；缓存原字节不可保证恢复 |
| D:/GPT/projects/electrocatalysis-lab/dist | 4556176 | 否 / 无 | Web构建输出；确认预览/服务不再读取后可重建 |
| D:/GPT/projects/electrocatalysis-lab/dist-mobile | 1169006 | 否 / 无 | Mobile构建输出；不得与正在sync/build的产物竞争 |
| D:/GPT/projects/electrocatalysis-lab/.wrangler | 49979 | 否 / 无 | 本地Worker运行状态，先确认无有用本地数据/活动服务，不认定为纯空缓存 |
| D:/GPT/projects/electrocatalysis-lab/android/.gradle | 16717440 | 否 / 无 | Gradle增量缓存；下次构建重新生成，先确认无Gradle进程 |
| D:/GPT/projects/electrocatalysis-lab/android/app/build | 46787602 | 否 / 无 | 含临时Debug与中间产物，不是canonical Stable；若有未验收包先确认保留再删除 |
| D:/GPT/projects/electrocatalysis-lab/android/build | 131409 | 否 / 无 | 原生构建输出；先排除诊断原件和活动构建，再重新生成 |

这些条目只是可审查候选，未证明当前无消费者，未授权/执行。不是推荐删除node_modules、浏览器或依赖契约来节省日常开发时间。

## B. 历史检出：先复核/导出必要忽略数据，再请求精确授权

| 目录（绝对路径） | wrapper逻辑bytes | 已注册checkout / HEAD / Git状态 |
| --- | ---: | --- |
| D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.rc61-8xXu7l | 967066911 | checkout / a666059 / clean |
| D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.rc61-fsJOd9 | 967066249 | checkout / a666059 / clean |
| D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.rc61-hyywJh | 996284174 | checkout / a666059 / clean |
| D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.rc61-i43JPj | 922515925 | checkout / 37d6294 / clean |
| D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.rc61-pz2JyI | 996309353 | checkout / 5b26010 / clean |
| D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd | 4228172 | 无注册；用途/忽略内容仍待复核 |
| D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU | 4228433 | 无注册；用途/忽略内容仍待复核 |

五份checkout的总逻辑bytes为4849242612；七份wrapper合计4857699217。Git clean只说明受跟踪/非忽略内容，
**不能证明忽略目录内无密钥、未保存数据、验收包或失败现场**。目前所有权仅有Git登记和历史引用线索，不能凭名称认定无用。
必要证据定位：原报告和manifest在docs、outputs/releases、outputs/audits及各历史wrapper内；当前两个Stable已有独立canonical归档，
但这不证明每一份旧忽略文件都有替代。逐项非Git文件确认/凭据保留清单尚未完成，因此整树删除仍HOLD。
后续若批准：先记录保留证据hash/新路径与可恢复性，再用Git移除相应clean checkout，最后仅移除已核对的空wrapper。
不将这些旧工作树归档/快照当作原APK provenance的替代品。

## C. 失效的外部worktree登记：只列证据，不碰外部目录

Git仍登记以下4个不存在路径，均为prunable，Git原始状态见证据WORKTREES.json：

- D:/GPT/phase8ac-fresh-20261002-0315
- D:/GPT/phase8ac-fresh-fixed-20261002-0405
- D:/GPT/phase8b-rc-v2-fixed-fresh-20261003
- D:/GPT/phase8b-rc-v2-fresh-20261003

这里只登记“目标不存在”，未创建/移动/删除项目外目录，也未prune登记。
若单独批准清理元数据，应先Git dry-run确认只涉及这4项，不触及其余注册，保留清理前后注册清单。
不直接删除.git/worktrees子目录，更不能用宽泛prune替代目标确认。没有可声称回收的旧目录空间。

## D. 暂不推荐物理清理

- `.release-work/runtime/gradle`：1193276095 bytes；活跃工具缓存，下次重装可能需要网络，保留。
- `.release-work/runtime/tmp`：14798833 bytes；未确认无失败/原始证据，保留。
- `.release-work/quick-reference`：885525040 bytes；历史用途/数据未完成逐文件判断，HOLD。
- `.release-work/browsers`：735086340 bytes；当前锁定Chromium，保留。
- `node_modules`：1038266717 bytes；实际开发工具，不当成旧历史。
- `tools/drizzle`：132257948 bytes且含2份tracked契约；D1未启用也不代表可删除，见[能力边界](PROJECT_CAPABILITY_BOUNDARIES.md)。
- 所有security-exception/preflight-audits/braces原始receipt、outputs保留证据、publication/lifecycle journals、源码/测试/锁、
  签名材料、当前/上一版Stable与原manifest/receipt/验收/provenance及102项保护文件：继续保留。

## 可复核证据与下一步

[本轮完整证据目录](../outputs/audits/development-friction-phase6-20261019/)包含DIRECTORY_INVENTORY.json（122条）、
DIRECTORY_DETAILS.json（逐wrapper/子缓存及179份松散文件）、WORKTREES.json、DOCUMENT_INVENTORY.json和扫描错误/不跟随reparse记录。
引用检索只覆盖tracked公开文本及outputs下<=8 MiB的JSON/MD，未读私钥/大二进制正文；零引用不构成删除证明。
原发布证据不移动；历史17条二进制缺失仍单列，不通过清理改写为PASS。

下一步先由owner确认A组哪些精确路径允许清理；B组先完成忽略内容/证据保全复核；C组元数据清理另行确认。
实际清理完成才汇报回收字节、删除目标和恢复方式。新版本/Release、依赖退役或D1安装裁剪不是本清单授权范围。

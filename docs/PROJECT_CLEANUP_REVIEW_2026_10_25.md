# 项目内容与历史清理审计 — 2026-10-25

状态：**AUDIT / PLAN ONLY；本轮没有删除、移动、prune、构建、签名或提交。**

范围：`D:/GPT/projects/electrocatalysis-lab` 当前文件、忽略目录、发布引用及 Git worktree 登记；不是重新进行科学计算/全部业务代码正确性审计。不能用本报告推断某个业务模块没有调用者。

## 1. 结论

主要冗余是历史验证环境的安装树与运行缓存，不是产品源码或文档。

- **第一批可再生候选：485,776,759 bytes（0.486 GB / 0.452 GiB）**。优先审批 A01–A13；执行前复核占用与路径，不能直接删除其父目录。
- **第二批历史验证环境候选：7,516,625,548 bytes（7.517 GB / 7.000 GiB）**。B01–B12 仅指明列出的依赖/浏览器/下载缓存子树；暂不是整份 checkout 的删除许可。
- 两批互不重叠，合计 **8,002,402,307 bytes（8.002 GB / 7.453 GiB）潜在逻辑容量**。这些是需审批的候选量，不是已释放容量，也不是全部已通过占用/凭据检查的“立即安全可删”量。
- 另有 Gradle 缓存、旧检出等需二次核验，未计入两批合计。整棵 `.release-work`、`outputs`、`android/app/build`、`node_modules` 不可一键删除。
- 主交付及 Android 输出中的13个 APK 经现有只读 retention planner 检查均为 BLOCKED；另3个 fresh checkout 内 Debug 包仅完成发现/hash，未通过相同引用门，不能默认为可删。
- 历史报告不等于垃圾。207份 tracked 文档合计2,375,232 bytes，删除收益很低，且有当前链接、hash快照、审计及验收用途；本轮未确认任何 tracked 文档/源码可安全删除。

GB使用十进制，GiB使用二进制。目录字节是普通文件逻辑长度求和，不消除硬链接、不测量独占分配簇，也不代表联网重装或离线恢复成本。

## 2. 基线及保护复核

- 起始主 HEAD `0c61ac57d76a2959a40c20b1007cc14d9a0fd8e8`，worktree/index clean。
- Current Local Stable **1.0.63 / vc64**：`6daecec8a0f4cc2ee0b341caf6d683017ba3e37f7a3fe008b706fc18fde38130`。
- Previous Local Stable **1.0.62 / vc63**：`532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`。
- 与晋升后的 `outputs/stable-promotion-1.0.63-vc64/POST_COMMIT.json` 对照，**102项发布保护文件hash全部一致**；两份上述原Stable APK本次重新计算hash一致。现有retention工具还实际验证了其原生签名及Stable归档。
- 8份现存已注册历史checkout的 tracked/untracked 状态均clean，HEAD均为main祖先；这不证明忽略文件可以删除。
- 最新RC关联的9份受管npm原字节归档全部通过manifest/hash验证，包括原失败运行；部分归档仍只在fresh checkout内部，不能整树清理。
- 原两份2107 bytes日志继续RETENTION FAIL；17条历史二进制缺失状态不改。没有重跑全历史库，也没有将其改为PASS。
- Offline Recovery仍 **PENDING / NOT VERIFIED**；不能保证删除缓存后可离线重装。

原始容量/包hash/链接/102保护集见 [INVENTORY.json](../outputs/audits/cleanup-review-20261025/INVENTORY.json)；npm及worktree复核见 [EVIDENCE_CHECK.json](../outputs/audits/cleanup-review-20261025/EVIDENCE_CHECK.json)；原生APK引用门见 [APK_RETENTION_PLAN.json](../outputs/audits/cleanup-review-20261025/APK_RETENTION_PLAN.json)。

## 3. 容量分布（父子目录不能重复相加）

| 路径 | 逻辑bytes | 判断 |
| --- | ---: | --- |
| `.release-work` | 16,647,920,337 | 大头；混有运行时、历史依赖、签名/安全及失败证据，不可整删 |
| 其中 `sf-gA3hNo` | 3,266,546,523 | 历史fresh验证，拆子树 |
| 其中 `sf-cMem6V` | 3,264,417,011 | 当前Stable源码fresh验证，保留原始日志 |
| 其中 `sf-yEkyUp` | 3,263,394,035 | 早期fresh验证，保留失败/回归证据 |
| 其中 `sf-AnHnZg` | 2,033,029,108 | 较早失败验证环境，不能以FAIL为由删原证据 |
| 其中 `legacy` | 1,746,127,157 | 前次已清部分；剩余独有证据及阻塞仍在 |
| 主 `node_modules` | 931,567,854 | 当前开发依赖，整树保留；仅生成缓存列入A组 |
| `.npm-cache` | 375,326,380 | 仅 `_cacache` 列候选，`_logs`保留 |
| `tools/drizzle/node_modules` | 132,234,539 | 当前隔离工具链，保留 |
| `outputs` | 543,070,262 | 大部分是原始审计/发布/测试证据，不能整体删 |
| `android/app/build` | 46,896,312 | 内含引用中的APK，整树BLOCKED |
| `.git` | 6,767,197 | 必须保留；不做gc/reflog清理 |
| `docs` | 2,375,232 | tracked契约/历史证据，保留 |

全树扫描不跟随符号链接，普通文件读取错误为0。发现1个链接 `.release-work/xlsx-colors-preview/node_modules`；不得递归跟随它清理，否则可能影响主安装树。仅识别其链接类型，未将目标内容计入该目录容量。

## 4. 第一批：可再生候选，待逐路径批准

以下路径以项目根 `D:/GPT/projects/electrocatalysis-lab/` 为前缀；不是通配符授权。均为生成/忽略内容，恢复依赖重新下载或构建，不承诺原字节重现。

| ID | 精确相对路径 | bytes | 必须保留/执行条件 |
| --- | --- | ---: | --- |
| A01 | `.npm-cache/_cacache` | 375,313,649 | 保留 `.npm-cache/_logs` 的11份日志12,731 bytes；无npm安装任务 |
| A02 | `dist` | 4,557,163 | 确认无预览/Worker消费者；后续Web build重建 |
| A03 | `dist-mobile` | 1,199,289 | 确认无预览消费者；不扩大到Android assets或原APK |
| A04 | `android/.gradle` | 17,598,334 | 确认无Gradle build/daemon占用；不扩大到Android工程 |
| A05 | `node_modules/.vite-audit-remediation` | 10,887,451 | 无对应Vite/test server |
| A06 | `node_modules/.vite-calibration-contract` | 10,887,451 | 同上 |
| A07 | `node_modules/.vite-insights-comparison` | 10,887,451 | 同上 |
| A08 | `node_modules/.vite-management` | 10,887,451 | 同上 |
| A09 | `node_modules/.vite-phase7d` | 10,887,451 | 同上 |
| A10 | `node_modules/.vite-phase7e` | 10,887,451 | 同上 |
| A11 | `node_modules/.vite-reaction-template-management` | 10,887,451 | 同上 |
| A12 | `node_modules/.vite-research-export` | 10,887,451 | 同上 |
| A13 | `node_modules/.vite` | 8,716 | 当前Vitest/Vite缓存；不删主node_modules |

合计485,776,759 bytes。即使批准A01，也不能执行清空 `.npm-cache` 或自动清理所有日志。

## 5. 第二批：历史验证安装副本，需补核后审批

四份checkout均clean且源码可由永久Git历史找回。列出的node_modules及浏览器/下载缓存可再安装，但**本轮尚未逐文件执行Restart Manager占用与完整凭据检查**；执行前补核，不把clean当删除许可。

| ID | 精确相对路径 | bytes |
| --- | --- | ---: |
| B01 | `.release-work/sf-AnHnZg/checkout/node_modules` | 892,085,836 |
| B02 | `.release-work/sf-cMem6V/checkout/node_modules` | 894,073,208 |
| B03 | `.release-work/sf-gA3hNo/checkout/node_modules` | 894,073,119 |
| B04 | `.release-work/sf-yEkyUp/checkout/node_modules` | 894,073,050 |
| B05 | `.release-work/sf-AnHnZg/checkout/.release-work/browsers` | 735,085,635 |
| B06 | `.release-work/sf-cMem6V/checkout/.release-work/browsers` | 735,090,325 |
| B07 | `.release-work/sf-gA3hNo/checkout/.release-work/browsers` | 735,089,235 |
| B08 | `.release-work/sf-yEkyUp/checkout/.release-work/browsers` | 735,085,635 |
| B09 | `.release-work/sf-AnHnZg/checkout/.npm-cache/_cacache` | 255,495,547 |
| B10 | `.release-work/sf-cMem6V/checkout/.npm-cache/_cacache` | 248,824,658 |
| B11 | `.release-work/sf-gA3hNo/checkout/.npm-cache/_cacache` | 248,824,642 |
| B12 | `.release-work/sf-yEkyUp/checkout/.npm-cache/_cacache` | 248,824,658 |

依赖合计3,574,305,213 bytes；浏览器2,940,350,830 bytes；npm下载缓存1,001,969,505 bytes。三类互不重叠，合计7,516,625,548 bytes。保留主项目浏览器 `.release-work/browsers` 与当前工具链；不能据此扩大删除全部名为node_modules/browsers的目录。

**禁止将B组扩大为checkout或其 `.release-work` 整树。**最新RC的npm archive在 `.release-work/sf-cMem6V/checkout/outputs/npm-logs/...`，此前还有安全原件与部分未完成npm日志；正文日志引用也仍保留旧原始路径。整树退役须先独立保全这些原件及Git登记/index/reflog并逐字节验证，再用Git正规移除；不得重写旧manifest/receipt以消除引用。

## 6. 其他历史内容：暂保留/有阻塞

| 路径/对象 | 容量线索 | 结论/下一步 |
| --- | ---: | --- |
| `.release-work/runtime/gradle/caches` | 739,035,136 | 可再生潜在候选；需单独核对锁、诊断和当前工具使用，未列入A/B审批 |
| `.release-work/quick-reference/gradle/caches` | 407,159,574 | 同上；不能删除父目录内daemon日志等原件 |
| `.release-work/tc-temp/node-compile-cache` | 15,293,456 | 可再生潜在候选；需确认运行归属，无额外授权 |
| `.release-work/rs13-temp/node-compile-cache` | 13,492,428 | 同上 |
| `.release-work/legacy/.rc61-hyywJh/checkout` | 864,049,705 | 旧方案记录独有证据及168项长路径占用查询缺口；本轮未重新消除，仍不批准整树/根依赖 |
| `.release-work/legacy/.rc61-pz2JyI/checkout` | 864,074,884 | 同上 |
| `.release-work/legacy/.rc61-8xXu7l/checkout` | 4,773,346 | 大依赖此前已删，剩独有截图/security等；收益小，保留 |
| `.release-work/legacy/.rc61-fsJOd9/checkout` | 4,772,617 | 同上 |
| `.release-work/legacy/.sd-PAQ0fd`、`.sd-y3Y7XU` | 约8.46 MB合计（旧审计口径） | 含不同字节authority/脚本/截图；用途未确认，不能当普通缓存 |
| `.release-work/security-exception-*`、`preflight-audits-*` | 多份原始结果 | 按每次运行证据保留；新PASS不替代旧FAIL，不能通配删除 |
| `outputs/audits` | 368,749,983 | 原始枚举/动作/恢复元数据；历史但有追溯价值，不直接删；无损归档需另评估引用/解包校验 |
| `outputs/test-evidence` | 37,689,081 | 截图/失败/回归证据；未判定冗余，保留 |
| `outputs/npm-logs` | 8,255,195 | 已修复机制的永久原字节归档，保留 |
| `.wrangler` | 49,979 | 有SQLite/WAL/SHM开发数据，不能从大小推断无用 |
| `android/build` | 诊断报告 | 保留未证实独立备份的诊断现场 |

Git有13项worktree登记：主目录、8份现存历史checkout、4条指向已不存在的项目外路径的prunable登记。4条为 `D:/GPT/phase8ac-fresh-20261002-0315`、`D:/GPT/phase8ac-fresh-fixed-20261002-0405`、`D:/GPT/phase8b-rc-v2-fixed-fresh-20261003`、`D:/GPT/phase8b-rc-v2-fresh-20261003`。这是登记残留，不是4份仍占GB的目录；单独备份登记/index/reflog与引用可达性后才能评估prune，本轮不触碰项目外路径、不prune。

## 7. APK：历史上应退役，不等于现在能直接删

扫描发现16个APK，逐路径hash见INVENTORY；其中13个位于主交付/主Android输出，现行planner全部BLOCKED：

- Current 1.0.63与Previous 1.0.62原Stable：永久保留。
- retired 1.0.61原Stable：仅3,600,591 bytes，虽不再属于两版保留目标，仍受authority/receipt/index引用保护；须走明确二进制退役流程，不能手工删或修改历史证据。
- 7个已收录Debug包：合计34,467,832 bytes，均有CATALOG/DELIVERY_RECORD等引用；最新Debug还有LATEST_DEBUG引用。
- 旧1.0.63 RC `161b9a6d…`：3,614,811 bytes，仍有收录凭证；未被新Stable验收替代为可以直接删的副本。
- 主Android debug/release输出：8,660,057 bytes，有当前/历史引用；release与当前Stable同SHA也未通过删除门。
- 另外3个fresh checkout Debug输出合计14,384,006 bytes：尚未完成与主交付同级的引用/签名退役核查，保持待审，不混入B组删除。

非current/previous的14个APK合计约64.73 MB（不含两份受保护Stable），远小于依赖/缓存。**优先清理GB级安装副本，不为几十MB改安全策略、绕过retention或篡改旧receipt。**

## 8. 源码、配置、文档与凭据

- `src`259份、`scripts`51份tracked输入以及app/mobile/worker/db/public/tests/examples/CI/两个锁文件保留。未做足够的依赖图与业务覆盖证明，不宣称其中存在可删死代码。
- 根 `build` 是1份tracked输入，不是Android build垃圾；`vendor` 5份tracked安全相关文件保留。不能只按目录名“build/vendor”删。
- `.release-signing`及本机signing/local.properties保留、不输出秘密、不提交；忽略不等于无用。没有进行全量凭据正文扫描，不能宣称候选绝无凭据。
- `.agents`、`.codex`、`.openai`等工具配置不按普通缓存处理；本轮不改。
- `docs/PROJECT_FILE_RETENTION_POLICY.md`保留若干旧版本时间截面，当前应以canonical authority为准。建议后续仅在当前导航层增加动态权威提示，不把旧1.0.61/1.0.62历史段改成新状态；本轮未改该规则。
- 原Phase6执行报告记录已清3.112 GB逻辑容量，本次不重复计算它为可释放或新增收益；旧PASS/FAIL、hash、版本、验收原文保持不变。

## 9. 实施建议与审计限制

1. Owner先审批A组具体ID；执行前再次检查路径边界/reparse、tracked输入、消费者及文件占用，记录精确删除清单与前后容量，遇异常停对应路径。
2. 再批准B组具体子树；逐路径核验忽略内容、凭据、锁及原证据不在删除范围；checkout保留，不移除Git登记。
3. Gradle大缓存、legacy残余、整份fresh检出退役、历史APK退役、失效Git登记分别立项；需要归档的原件先保全原字节/hash，不能用重跑结果替代。不要把A/B批准扩大为C类操作。
4. 每批后复核当前/上一版Stable、102保护项、必要npm归档和Git登记；不需重建Stable来证明清理正确性。

进程查询最初受沙箱CIM限制，随后在允许的只读宿主查询中未看到明确项目Vite/Gradle命令，未看到Java/Gradle进程；仍有adb与多个通用Node服务，部分命令是相对路径。**没有证明所有CWD/句柄都不在候选目录，也没有做本轮完整Restart Manager逐文件查询**，故所有候选仍需执行前占用复核。没有停止任何进程。

本轮只新增本报告和项目内独立审计辅助/JSON；没有更改现有产品、依赖、版本、签名、安全或Stable权威，也没有提交。APK planner首次保存脚本因相对导入层级错误未启动，修正仅本轮忽略的审计辅助脚本后运行成功；不是产品/保留门失败。无需为本只读盘点重跑完整业务测试；不宣称本轮新增Release认证。

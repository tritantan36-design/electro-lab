# 剩余历史安装/缓存核验与清理 — 2026-10-26

**CLEANUP COMPLETE / CURRENT FUNCTIONAL GATES PASS / HISTORICAL SCREENSHOT RETENTION FAIL**。

本轮进一步删除7,926,196,998逻辑bytes（约7.93GB）、333,981个文件；主项目当前源码/开发依赖/运行时、全部16份APK与102项发布保护文件未变。**但是，我在清理后的完整验证中运行了仍使用固定截图路径的测试，导致10张旧截图被覆盖；9张已按原SHA256恢复，1张尚未找回原字节。因此不能宣称全部历史证据完整或本轮全部PASS。**

## 1. 授权与依赖边界

Owner要求“尽量确认这些内容可以删除后不影响现有的代码、测试等体系时，就可以删除”。仅处理此前未清理的历史检出安装与缓存，不上传GitHub、不整树移除checkout、不删当前开发安装或运行时。

正式代码/配置/测试及CI中对6个历史检出名称搜索无匹配；`scripts/project-workspace.mjs`、`scripts/run-project-command.mjs`和`scripts/test-browser.mjs`确认主命令仅使用主项目node_modules、主Drizzle工具链、主Chromium及主Gradle运行时，测试watcher/依赖/CSS扫描排除历史目录。该静态审查之后还实际执行了完整主测试和工程检查，未修改原并发、timeout或断言。

## 2. 长路径的独立安全核验

原Restart Manager错误29不等于已经确认文件被占用，也不能据此直接删除。本轮另外使用Windows原生长路径只读文件探测：`CreateFileW`，GENERIC_READ、share=0、OPEN_EXISTING、OPEN_REPARSE_POINT，每次及时关闭句柄，不写目标内容、不强制释放其他句柄、不终止用户进程。

删除前正反控制全部通过：普通文件可打开；386字符长路径可打开；同一长路径被测试持有者打开时返回共享冲突32；关闭持有者后恢复成功；不存在文件返回2；目录联接重解析点返回4390并拒绝。首次尝试创建符号链接负例因管理员权限不足退出，**尚未进入删除**；随后使用无需管理员权限的目录联接保留相同拒绝负例，不跳过测试。

每个区域均重新核查Git tracked/untracked、HEAD被main包含、原始大小/mtime、逐级reparse、凭据/数据库/APK/发布证据名称、进程CWD/命令归属和全部拟删除文件的只读共享探测。任何失败仍会阻止对应删除；当前主Gradle缓存不在此次删除范围。

## 3. 实际删除范围

下列精确路径固定相对于 `D:/GPT/projects/electrocatalysis-lab/`；没有扩大到父目录。

| ID | 精确区域 | 删除逻辑bytes | 原位保留诊断 |
| --- | --- | ---: | ---: |
| E01 | `.release-work/sf-cMem6V/checkout/node_modules` | 894,066,957 | 4份 |
| E02 | `.release-work/sf-gA3hNo/checkout/node_modules` | 894,066,868 | 4份 |
| E03 | `.release-work/sf-yEkyUp/checkout/node_modules` | 894,066,799 | 4份 |
| E04 | `.release-work/legacy/.rc61-hyywJh/checkout/node_modules` | 834,841,312 | 4份 |
| E05 | `.release-work/legacy/.rc61-pz2JyI/checkout/node_modules` | 834,841,257 | 4份 |
| E06 | `.release-work/sf-cMem6V/checkout/.release-work/runtime/gradle/caches` | 730,703,571 | — |
| E07 | `.release-work/sf-gA3hNo/checkout/.release-work/runtime/gradle/caches` | 730,652,770 | — |
| E08 | `.release-work/sf-yEkyUp/checkout/.release-work/runtime/gradle/caches` | 730,705,826 | — |
| E09 | `.release-work/sf-cMem6V/checkout/.release-work/runtime/gradle/wrapper/dists` | 460,750,546 | — |
| E10 | `.release-work/sf-gA3hNo/checkout/.release-work/runtime/gradle/wrapper/dists` | 460,750,546 | — |
| E11 | `.release-work/sf-yEkyUp/checkout/.release-work/runtime/gradle/wrapper/dists` | 460,750,546 | — |

E01–E05夹有20份Gradle manifest-merger诊断，共28,303 bytes，全部保留原路径和原hash；安装树采用精确子块修剪，没有把这20份原件连父目录删除。E06–E11整个明确缓存子目录移除。具体文件、保留清单及删除块见TARGETS.json。

E11第一次即时进程检查出现“Active/unknown consumer”，未进入删除；初次异常PID没有持久化，不能追称其具体根因已确定。独立后续快照未发现相关消费者，又重新通过全部原生正反控制、每文件探测和保护/源检查后，才在新RECHECK_E11.json中记录成功。首次拒绝receipt不覆盖，未杀进程来解锁。

动作窗口按原UTC receipt换算为北京时间2026-10-26 **00:18:37–00:24:44**；之后工具连接中断，功能验证在恢复连接后另行执行，不把两者说成连续耗时或性能收益。

删除成功窗口的卷可用空间增量合计7,565,258,752 bytes，受其他I/O、簇、硬链接及新审计写入影响，不是独占物理回收量。与前两轮不重叠，累计移除约14.29GB逻辑安装/缓存。此次实际测得项目剩余 **4,816,897,492逻辑bytes，约4.82GB / 4.49GiB**；其中.release-work约2.86GB、当前node_modules约932MB、outputs约837MB。完整测试重新产生了约87MB的Vite缓存，保留目录也新增了本轮原始审计清单，不能简单用删除总量减出最终项目容量。

## 4. 当前开发和测试验证

全部通过现有受管npm日志机制执行、归档并验证原字节hash：

| 检查 | 实际结果 |
| --- | --- |
| `npm run browser:check` | PASS；项目内Chromium151.0.7922.34，未回退外部浏览器 |
| `npm test` | **101文件 / 1294测试全部PASS**；原maxWorkers=2、原timeout/断言不变 |
| `npm run lint` | exit0，**0错误 / 1警告**：10月25日审计辅助`outputs/audits/cleanup-review-20261025/check-evidence.mjs:5`未使用变量root；未为消警修改旧文件 |
| `npm run typecheck` | PASS |
| `npm run db:tooling:check` | PASS，当前Drizzle工具链无错误 |
| 当前文档链接/历史快照检查、`git diff --check` | PASS |

没有运行Web/Mobile/Android发布构建，没有覆盖或重新签名任何APK，没有修改产品、科学计算、schema、UI、依赖锁或安全/签名策略；以上不是新的Release认证或真机验收。

## 5. 必须披露的历史截图保留失败

清理后的guard核查与完整测试交叠时发现10个既有PNG变化。`src/tests/phase7eWorkflow.test.ts:468/550/577/585/630/647`等仍把截图写到固定的`outputs/...png`路径，quick-reference相关测试也有固定路径。这是已有测试产物隔离缺口；**我在未先备份这些原件的情况下运行完整测试，使该缺口在本轮实际造成覆盖，应由本轮如实记录，不能仅以“测试全过”掩盖。**

本轮新截图全部另存`new-test-outputs/`并hash核验；扫描项目内3,966份PNG，找到9份与清理前SHA256完全相同的独立原件，并从这些保留副本恢复原路径，同时另存`recovered-originals/`。恢复不使用重新渲染或相似图片，不改原receipt/旧FAIL/PASS。

以下1份未找到匹配原件，独立标记 **RETENTION FAIL / ORIGINAL BYTES NOT RECOVERED**：

- 路径：`outputs/insights-expanded-ui-light-320.png`
- 原expected SHA256：`4347c07c2b94925880a283568d4223817ebb6b249379a18c763185b9c84ca104`
- 当前为本轮测试生成的SHA256：`809945c05cfa2a1d648def4a4ebb5ae3449221b32e23d5685e1fe3cd609759de`，不是原件；其独立副本也已保留。
- 项目内PNG及现有Git可达文件历史未找到匹配原件；项目非依赖压缩文件仅见文件清单等元数据，没有找到截图备份。系统卷快照只读查询初始化失败，不等于证明不存在外部备份；目前不能宣称原字节已恢复，也没有伪造恢复。

101,236份guard最终 **101,235份原hash一致、1份上述偏差**。`FINAL_WITH_RETENTION_DEVIATION.json`明确`allHistoricalEvidenceUnchanged=false`；严格integrity断言失败保留，未将截图排除后伪称完整性PASS。原两份2107 bytes日志RETENTION FAIL仍单独保持，本次新增的截图问题不并入旧记录或追改旧审计。

## 6. APK、发布与其他证据边界

- 全部16份APK原字节hash一致；Current **1.0.63/vc64 / 6daecec8a0f4cc2ee0b341caf6d683017ba3e37f7a3fe008b706fc18fde38130**，Previous **1.0.62/vc63 / 532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590**。
- 两版Stable实际通过现有原生签名、包身份、验收、manifest/inventory/provenance验证；authority/LATEST_STABLE/generation/镜像原字节不变且一致。
- **102项发布保护文件全部hash不变**，最新RC关联9份npm原始归档全部复验PASS，legacy129份独有证据原hash全部一致。
- source digest仍 `9a937c7b4ddf37639d90f99287bdde48aa24e01071d2ab2625e6e7148fd2033b`；HEAD仍 `0c61ac57d76a2959a40c20b1007cc14d9a0fd8e8`，index、refs及worktree登记未变。
- 原Stable身份没有改变；无rebuild/resign/version bump、key启用、tag/push、GitHub Release或公开分发；Offline Recovery仍 **PENDING / NOT VERIFIED**。17条历史二进制缺件状态不变。

## 7. 证据、恢复与下一步

[独立证据目录](../outputs/audits/cleanup-confirmed-20261026/)保留：

- TARGETS.json、BEFORE.json、GUARDS_BEFORE.json、ACTIVE_REFERENCE_REVIEW.json：精确范围、原值及主运行时边界。
- NATIVE_CONTROL_TESTS*.json、ACTIVITY*.json、EXECUTION*.json、RECHECK_E11.json：原生正反控制、实际探测、精确删除及首次拒绝。
- ENGINEERING_PASS.json、各步原始log/RESULT及对应受管npm原字节归档：真实功能结果，不是历史证据完整性认证。
- SCREENSHOT_RECOVERY_REVIEW.json、SCREENSHOT_RESTORATION.json、new-test-outputs/、recovered-originals/：覆盖发现、新图留存、原图恢复来源及未恢复项。
- FINAL_WITH_RETENTION_DEVIATION.json、DELIVERY_VALIDATION.json、PROJECT_SIZE.json：带明确偏差的最终状态、发布验证与当前容量。

删除的安装/缓存字节没有整体备份，不能原字节撤销；历史checkout再次运行需要按其锁文件重新安装/下载。主项目当前依赖和运行时保留，并已实际通过上述检查。20份原位诊断不能当成完整node_modules安装。

**建议下一步单独修复测试截图输出：复用现有逐运行证据目录机制，保留所有现有断言/并发/timeout，添加“旧路径哨兵原hash不变、当前运行新路径存在”的防覆盖回归。修复前不要再直接运行会覆盖旧截图的同组测试。**本轮未擅自修改测试源码以掩盖问题；未恢复的原PNG仍需要匹配SHA256的备份，不能用新测试结果替代。

本轮只新增本报告及项目内忽略的辅助/证据；此前四份未跟踪文档原文保留。未提交、未改变tracked产品文件，工作区有五份未跟踪报告，**不声称worktree clean**。

# npm 日志保留最小修复

2026-10-20 · 日志隔离/归档修复；原历史缺件 **RETENTION FAIL / NOT RECOVERED**。

依据 [Development Friction 最终审计第6节](DEVELOPMENT_FRICTION_FINAL_AUDIT.md)和[当前工程基线](CURRENT_ENGINEERING_BASELINE.md)。本轮仅改 npm 日志路径、受管入口、相应测试与当前文档；不变更科学计算、数据/schema/UI、依赖/两锁、安全政策/例外/32-test suite、签名、App版本或Stable原包，不执行新的历史清理。

## 1. 根因与修复边界

- 原 `.npmrc` 只有 `cache=.npm-cache`，npm 默认 `logs-dir` 是 cache 下 `_logs`，`logs-max=10`。npm 在加载命令/执行 package script **之前**打开日志并异步轮转，故在 `test`/postinstall/受管 script 内再设置变量已经来不及保护外层 npm。
- 本机 Node v24.18.0 / npm 11.16.0 的真实结果与已安装 npm `lib/utils/log-file.js` 一致：`#cleanLogs` 按目录淘汰旧日志。`logs-max=0` 不是保留方案：不写本次日志，但仍会调用清理函数。
- 环境 `npm_config_logs_dir` 优先于 `.npmrc`；CLI又优先于环境，而且 npm/nopt允许缩写。因此新入口既设置受管环境，也在 script 参数分隔符 `--` 之前追加强制日志CLI选项，明确 override 拒绝，缩写 override 不得改变实际目录。原业务参数不因日志而删改。

**每次隔离保证适用于 `node scripts/npm-run.mjs -- ...`。裸 `npm ...` 无法由 package script 追溯隔离其启动期日志，不声称已自动做到。** `.npmrc` 新增非证据兜底 `logs-dir=.release-work/npm-unmanaged-logs`，避免普通裸调用继续轮转已保留的 `.npm-cache/_logs`；兜底目录仍可按 npm 默认规则轮转，不能在那里宣称永久保留，需证据的命令必须使用新入口。

没有设置全局用户npm配置、修改postinstall或用 `--ignore-scripts`/跳过audit来解决。安装、安全、Release及签名原门禁保持原入口/语义。日志工具不是任意 npm script 的安全沙箱，也不授权执行安装/发布/删除命令。

## 2. 实现与使用

实际代码：[scripts/npm-run.mjs](../scripts/npm-run.mjs)；回归：[npmLogRetention.test.ts](../src/tests/npmLogRetention.test.ts)。现有 `projectEnvironment` 继续提供项目内tmp/cache/browser/Gradle配置，新入口在其上钉住日志环境，内部嵌套npm继承这些值，无需修改业务脚本或受管工作区的原归属机制。

将需要保留证据的原命令改为先启动Node入口，而不是添加 `npm run logged`（那仍然太晚）：

```text
node scripts/npm-run.mjs -- test
node scripts/npm-run.mjs -- test src/tests/npmLogRetention.test.ts
node scripts/npm-run.mjs -- run lint
node scripts/npm-run.mjs -- run typecheck
```

这里只示例用法；并不授权下一次安装、新RC、安全审核或发布。对已授权的npm命令，`--` 后转发原npm参数；不改原package scripts、不提供跳gate开关。失败退出码继续传播；受控超时为124，不改写为成功。

### 生命周期与原字节归档

1. 校验root位于此脚本所属项目/其内部fixture，拒绝逃逸与reparse；在 `.release-work/npm-logs/run-<随机ID>/` 独占创建运行目录。目录身份用dev/ino绑定，继承的大小写环境日志变量先移除。
2. npm启动前设定独立 `logs/` 与 `npm_config_logs_max=Infinity`；实际执行 `npm config get logs-max`，只有返回Infinity才启动目标命令。若当前npm不支持，失败并保留诊断，不静默退回10。Infinity同时防止同一运行内多次嵌套npm淘汰较早日志；每个顶层运行目录仍不同。
3. 写入RUN元数据，捕获原始stdout/stderr Buffer，等待子进程与stdio关闭，记录实际状态/退出码/中断结果。成功、非零失败、受控中断都进入同样归档路径。参数仅存hash，避免把可能含凭据的完整argv抄进metadata。
4. 在 `outputs/npm-logs/run-<ID>-<独占归档ID>/` 新建归档；逐文件复制RUN、RESULT、npm日志与stdout/stderr原字节，核对源identity/大小/mtime/前后hash及目标hash。`MANIFEST.json` 最后写入，列出精确路径、bytes、SHA256，输出独立manifest SHA256。
5. `verifyNpmArchive(root, directory, manifestSha256)` 检查包含边界、reparse、完整清单和每个字节hash；额外、缺失、篡改文件与错误manifest pin都拒绝。重复归档只验证已存在原档，不覆写。归档失败保留原始运行目录和partial目录，不能输出成功认证。

永久保留的是独立归档，不是仍供npm写入的运行路径。归档只做内容/完整性保留，不是系统WORM、外部备份或Offline Recovery认证。日志可能含路径/配置等敏感信息，outputs继续被忽略，不自动提交或公开；需要分享时另做经审阅的脱敏副本，不改原字节。

### 中断和清理归属

受控timeout/SIGINT/SIGTERM只向本次创建的npm进程组/子树发送中断，Windows用已知子PID的taskkill树，不扫描或终止其他用户进程。实际保留并归档INTERRUPTED，禁止把它叫COMPLETED。强制杀掉包装器、断电或未知后台子进程不在已验证保证内；原运行目录留存，不能从缺少RESULT的现场补造成功或自动回收。

**CLI没有清理选项，所有现场默认保留。** 库内 `cleanupNpmRun` 仅供明确调用：必须是本进程创建的同一run对象、目录身份未变、成功完成、同一受信归档receipt且再次核验归档；原目录如有新增/改变的未归档文件也拒绝。未知、伪造、替换、失败、中断、active目录不可清理，归档本身永不由它删除。本轮只在自有测试fixture内验证该API，未对历史或实际保留现场调用它。

## 3. 验证证据

独立证据：[npm-log-retention-repair-20261020](../outputs/audits/npm-log-retention-repair-20261020/)。最初基线 `da20e31`；这些原实施记录产生时源码尚未提交，结果绑定SUMMARY中的文件hash，不追改其历史Git状态。本轮Owner授权精确提交后的身份与clean结果另存[提交收口证据](../outputs/audits/npm-log-retention-closeout-20261020/)，不把普通工程提交当成新RC认证。

| 检查 | 实际结果 |
| --- | --- |
| 初版日志/原runtime专项 | 2文件 / 21 PASS，见TARGETED.log |
| 补强专项（含版本/冻结/历史安全边界） | 7文件 / 96 PASS，见TARGETED_FINAL.log |
| 首轮canonical full | 92文件 / 1186 PASS，见FULL_TEST.log |
| CLI缩写优先级补强后的canonical full | 92文件 / 1186 PASS，见FULL_TEST_FINAL.log |
| 最终完整Buffer写入源码的canonical full | **92文件 / 1186 PASS，零skip**，见FULL_TEST_FROZEN.log；保留原workers/timeout/断言 |
| lint / typecheck / 文档 | 冻结源码均PASS，见LINT_FROZEN.log / TYPECHECK_FROZEN.log；文档10项正反例及当前入口检查PASS |
| 独立真实npm现场 | 最终源码13次成功连续运行 + 1次预期失败 + 1次受控中断，逐轮验证旧归档，见REAL_NPM_PROOF_FINAL.json（含logger源码hash） |
| 旧缓存日志 | 现存11份原字节/hash与修复前相同；原2份缺件仍缺失 |
| 原保护/Stable | 最终原生/Hash/镜像核验记录在FINAL_PROTECTION.json，不重建原包 |

13个新增测试覆盖：超过默认10上限的连续调用、同一次运行12个真实嵌套npm（连同探针/外层共14份debug日志）、裸调用兜底、继承环境与CLI缩写优先级、真实失败、受控中断、active/未知对象、root逃逸、归档tamper/missing/extra/manifest损坏、junction/目录替换、归档后新增原始文件，以及只允许精确成功run清理。既有科学/数据/事务/签名/安全测试没有删除或放宽，原并发/超时不变。

真实现场证明不是只读源码或自造PASS：以实际npm进程执行命令并保留运行目录与独立归档；原字节副本和manifest SHA都在 [REAL_NPM_PROOF_FINAL.json](../outputs/audits/npm-log-retention-repair-20261020/REAL_NPM_PROOF_FINAL.json)。其中失败状态为FAILED/exit1，中断为INTERRUPTED/124；普通命令实际exit0。它们不是package漏洞安全suite或新Release认证。

首轮typecheck捕获新增测试的ProcessEnv索引类型错误，修正类型注解后通过；原TYPECHECK.log（非零退出）及对应失败归档保留，不覆盖为成功。CLI缩写优先级及完整Buffer写入补强前后的full分别保留，最终结果不借用较早源码的PASS。

本轮没有Web/Mobile/Android构建、独立fresh安装或live/fresh四audit/补丁suite重跑；未宣称新Release ready。全量测试/lint/typecheck用于日志工具工程回归，不替代未来新RC的这些必需门。

## 4. 原缺件与仍未认证事项

下列历史缺件原状态继续 **RETENTION FAIL / NOT RECOVERED**：

| 原路径 | 原bytes | 原SHA256 |
| --- | ---: | --- |
| D:/GPT/projects/electrocatalysis-lab/.npm-cache/_logs/2026-10-19T09_13_10_503Z-debug-0.log | 984 | `6496ea8b2ea604a9f5b04427556c17921435a1d157c293374b8f7bf1e03a7606` |
| D:/GPT/projects/electrocatalysis-lab/.npm-cache/_logs/2026-10-19T09_13_56_899Z-debug-0.log | 1123 | `00d28bf4833afa116ca44d32af2f2ce4ccb07022667408bc3e45b76806c240b5` |

旧审计 `FINAL_VERIFICATION.json` 的ok:false、缺件receipt和原报告全部原字节保留；新机制通过不等于修复过去丢失的2107 bytes。没有伪造恢复，没有把旧检查改PASS。

Current 1.0.62/vc63 exact SHA `532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590` 与Previous 1.0.61/vc62 exact SHA `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a` 保持原包/原provenance；102项保护与历史证据不因日志修复更改。

D1默认安装裁剪、17条历史二进制缺失、新源码真机、远程Linux CI及Offline Recovery仍为原状态；public/immutable readiness未认证。新增隔离目录/归档会占用空间，没有自动GC/历史清理或新增发布动作。后续应使用受管Node入口启动需要证据的npm命令；裸npm日志不能当永久归档。

最小变更范围为6条路径：`.npmrc`、新增日志工具、其测试、本报告、当前工程基线及文档索引；没有修改package/lock、受管工作区原API、安全/签名工具或历史报告。原实施阶段未提交的工作区快照继续见 `outputs/audits/npm-log-retention-repair-20261020/SUMMARY.json`，不重写旧receipt。本轮按Owner授权精确提交这6条路径，提交身份/source digest、提交后worktree/index clean、两版原Stable及102保护项复核见 `outputs/audits/npm-log-retention-closeout-20261020/POST_COMMIT.json`，避免本文自引用自己的commit。

日志保留机制现标记为已修复；原两份2107 bytes缺件仍为RETENTION FAIL。**当前工程源码尚未通过新的完整Release流程和新的人工真机验收**；本轮只复核已有92文件/1186测试、lint/typecheck的真实日志和匹配源码hash，并验证原Stable，未重新构建/重签/晋升、未启用新key，也未授予当前工程提交Stable身份。

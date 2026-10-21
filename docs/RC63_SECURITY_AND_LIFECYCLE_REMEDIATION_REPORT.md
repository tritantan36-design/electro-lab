# 1.0.63 / vc64 安全与生命周期修复、Release RC 验证

2026-10-21 · **VERIFIED SIGNED RELEASE CANDIDATE / PATCHED-DEPENDENCY EXCEPTION VALID / EXACT-ARTIFACT DEVICE ACCEPTANCE PENDING / NOT STABLE**。

## 1. 当前结论与范围

Owner“按照修复计划修复”授权执行[上一轮阻塞报告](RELEASE_PREPARATION_1_0_63_VC64_REPORT.md)中的定向依赖修复、超时调查、精确提交及重新完整 RC 验证。旧 FAIL 报告、原始日志、receipt 不追改。没有扩大 security exception、提高 timeout、减少并发、skip 或放宽原断言。

实现提交 `d14a6b92d23558296506218b9f5327008fa0d5e8`，补充竞态收紧提交及最终构建源 `1e826bebc2310a5448374f630a14e449e8dcf4e3`，均精确暂存。相较修复前 `e579dc5`，可执行变更只有：

- `package.json`：Vite 8.0.16 → **8.1.6**。
- `package-lock.json`：24 个 entry，包括根声明、Vite、其要求的 Rolldown 1.1.5/平台绑定及必要传递依赖；无其他包的任意刷新。
- `scripts/verify-frozen-artifact.mjs`：只消除重复 canonical 路径遍历，保留每个祖先与最终类型检查。
- `src/tests/materialContainment.test.ts`：新增 11 项边界/竞态/调用预算回归。

此前已授权版本提交 `afb037c` 的 **1.0.63 / vc64** 不再改变。原 `releaseLifecycle.test.ts` 字节不变，原 71 项故障/回滚/进程恢复断言保留。两锁中只有根锁更新，Drizzle 锁不变；科学计算、数据库/schema、数据/UI、backport、签名政策、RSA 状态和发布规则均未改变。

## 2. 依赖安全修复

三个官方公告均列出 Vite **8.1.6** 为修复版本：[Windows existence-check bypass](https://github.com/advisories/GHSA-587h-7wmj-h5pm)、[Windows command escaping](https://github.com/advisories/GHSA-698v-4r3x-3vcv)、[editor CLI flags](https://github.com/advisories/GHSA-r825-w8mm-5pxw)。因此选择最小可用修复线，而不是直接跳到 audit 建议的 8.3.4。[官方 Release](https://github.com/vitejs/vite/releases/tag/v8.1.6)。

既有 vinext/Cloudflare/React/RSC/PWA/Vitest peer 范围支持 8.x，`npm ls vite --all` 无 invalid，全部去重至 8.1.6；兼容性还由真实浏览器、Web/Mobile/Android 构建验证。未使用 audit fix、force 或新 override。锁差异被限定到 Vite 必要依赖闭包；braces dependency graph、patch/spec/postimages、32-test suite、policy 指纹与旧批准完全一致，未 repin。

最终主、fresh 重跑、manifest 生成和 artifact-aware full 均重新执行四审计、live advisory/registry、父环境与独立 npm ci/postinstall/32 项安全验证。实际 root-full **exit1 / 1 advisory GHSA-vfj7-8cjw-p6xm / 8 High affected-package entries**；其他三审计 exit0/zero。结论仅为原政策下 **CONDITIONAL PASS**，不是 audit clean/零漏洞。三个新增 Vite 公告已经消除。

## 3. 生命周期超时：实测、修复与不确定性

原失败是 `write:3` 回滚后重试用例耗时 6716ms，超过原 5000ms；没有已证明的错误回滚断言。原环境无修改时，独立 71 项及一次完整 1276 项也能通过，故不能宣称已确定原瞬时外部诱因。旧轮主安全安装与 fresh 测试曾重叠；资源竞争是合理假设，不伪称唯一根因。

实际 worker 内 I/O 观测发现 `containedFile` 对每层祖先重复完整 realpath 解析；这是可复现的额外开销。最终实现逐层 lstat 拒绝链接，同时每次调用重新 canonical 校验根/完整终点，不跨调用缓存，仍在 canonical 解析后重新 lstat 终点并检查类型；hash、inode、fsync、真实 WAL/rollback/进程恢复均未减少。

| 原 71 项测试中的调用 | 修复前 | 最终实现 |
| --- | --- | --- |
| realpathSync | 32,252 | 20,248 |
| lstatSync | 51,709 | 51,709 |
| fsyncSync | 754 | 754 |
| readFileSync / writeFileSync | 11,095 / 3,113 | 11,095 / 3,113 |

计数证据为 `IO_BEFORE_LIFECYCLE.json` / `IO_AFTER_FINAL_LIFECYCLE.json`，由临时 setup 调用原始 fs 函数观测；常规门禁没有该 instrumentation。不同运行的缓存/负载不同，不从单轮时长虚构整体加速收益。原 5000ms、2 workers 和原测试源码均未修改。最终主/fresh/artifact 完整运行均通过；这不是对未来系统抖动永不发生的保证。

TDD 失败全部保留：`CONTAINMENT_RED.log` 证明旧实现重复遍历；`ENDPOINT_RACE_RED.log` 揭示中间优化若复用先前 stat 会漏掉“解析期间文件换成目录”。因此最终恢复原最后 lstat 并加真实换目录负例。最终 11 项还覆盖每层祖先、越界/根路径、缺失、类型不符、root/中间/final junction、跨调用替换和非 canonical 终点。中间提交 d14a6b9 的验证不冒充最终 1e826be 凭据。

## 4. 新 clean 基线与实际门禁

构建 HEAD `1e826bebc2310a5448374f630a14e449e8dcf4e3`；source SHA256 `7558ccb9b8122c8e1279ca167e82efe436d88929121e1551d20007dc5ed45cfa`，格式 `electrocatalysis-source-v2-lf`。

| 最终 gate | 结果 |
| --- | --- |
| 候选独立目标 doctor、实际 Chromium 启动、legacy 私钥 readiness | PASS；doctor 本身不授予认证 |
| 主 canonical full | 100 文件 / 1287 测试 PASS，125.54s，零 skip |
| fresh 完整重跑 | 100 文件 / 1287 测试 PASS，127.90s，零 skip |
| 实际 Release artifact-aware stable/full 验证模式 | 100 文件 / 1287 测试 PASS，133.34s，所有工程 gate exit0/errors=[]；不是晋升动作 |
| 各轮 lint/typecheck/diff/Web/Mobile/sync/Android Debug | PASS |
| 定向边界/冻结/生命周期/交付/版本 profiles | 5 文件 / 119 项 PASS |
| 各最终安全使用点 | 原例外重新验证后的 CONDITIONAL PASS |
| legacy assembleRelease | BUILD SUCCESSFUL，38s |

主/fresh/实际 artifact 的完整验证顺序执行。最终 fresh checkout 是 `.release-work/sf-gA3hNo/checkout`，实际新 npm ci/postinstall，独立 node_modules，提交/source/两锁与主区一致。只对浏览器、Gradle 下载工具缓存做项目内字节/hash 校验复制，不复制 node_modules 或旧 PASS；23,710 文件 / 1,527,474,835 bytes 的 cache priming 明细在原证据中，RC 只保留其 hash-pinned 摘要。不把缓存复制说成新的下载或 offline recovery。

### 网络 FAIL 未被覆盖

最终 fresh 首轮虽然工程 1287 项 PASS，嵌套 Drizzle npm ci 因 `EIDLETIMEOUT registry.npmjs.org:443` 失败，安全为 **FAIL CLOSED**。ordinary debug-governance 命令 exit0 不等于安全 PASS；补充 prebuild 的显式安全断言挡住了 assembleRelease。过程中一次进度更新曾误读外层退出码，已及时纠正，不能据该更新认定安全已过。

保留 `final/FRESH_FULL.log` 和 `security-exception-mGW0m1` 原失败。未增加安装/测试 timeout、换 registry、跳 fresh、升级 npm 或借旧 receipt；以同一源码/原配置完整重跑，`FRESH_REVALIDATE.log` 及新 `security-exception-t9AdWZ` 实际通过，才生成 `PREBUILD_PASS.json` 并构建 Release。manifest 与 artifact-aware full 又独立重新验证，不复用该 FAIL/旧 PASS。

## 5. Exact Release RC

[APK](../outputs/apk/release-history/1.0.63-vc64-1e826bebc231-clean-7558ccb9b8122c8e-mobile-20261021034148552--161b9a6de9cf/ElectrocatalysisLab-1.0.63-vc64-release-161b9a6de9cf.apk) · [原 manifest](../outputs/apk/release-history/1.0.63-vc64-1e826bebc231-clean-7558ccb9b8122c8e-mobile-20261021034148552--161b9a6de9cf/RELEASE_MANIFEST.json) · [RC inventory](../outputs/apk/release-history/1.0.63-vc64-1e826bebc231-clean-7558ccb9b8122c8e-mobile-20261021034148552--161b9a6de9cf/RC_ARCHIVE_INVENTORY.json)。

- APK SHA256 `161b9a6de9cfd357e63ab8dbc80526c188ac0d876a677d81881e85125e4701df`，3,614,811 bytes。
- Manifest SHA256 `52d55300467cc3c37a2b69d7f127824d059d95b343e90a617715835d40820afa`。
- Inventory SHA256 `fe5217fcd0ac89a2b801f935a1e0a3e8b222c393abfa2a876d11dcd2e35b7970`。
- 包 `cn.minc.electrocatalysislab`，1.0.63/vc64，Release，debuggable=false。
- API36 signer `3660dfb189306e49d973a7f91c9cbc1cb35cc93921f0292e8db28b3fa10b4094`；legacy-continuity / rotation deferred，新 RSA 未启用。
- Build ID `1.0.63-vc64-1e826bebc231-clean-7558ccb9b8122c8e-mobile-20261021034148552`；包内 buildTime 为 2026-10-21T03:41:48.552Z。后续验证构建不会重造该 Release 的 provenance。
- DB6、backup schema/version1、record schema1、formula/core-v1、ammonia-v1/oxime-v1 保持原值。

原字节 APK/manifest/embedded provenance 已冻结并使用正式 explicit-target collector 收录。没有为收录重建/重签，没有假造 DEVICE ACCEPTANCE PASS。收录记录为 RELEASE HISTORY / NOT PROMOTED / NOT CLAIMED。Gradle 临时输出不是长期交付入口；统一入口仍 `outputs/apk/INDEX.md`。

## 6. 证据、保护及收尾

证据根 `outputs/rc63-remediation-20261021/`；最终凭据单列 `final/`，不覆盖中间尝试。`SCOPE_AND_IO_VERIFICATION.json` 核对精确四路径、24 lock entry、原 lifecycle 字节及 backport identity；`RETAINED_EVIDENCE.json` 核验 31 份 npm 原字节归档、六阶段实际结果并复制/hash 核对 88 份安全原始文件，其中包含网络 FAIL。收录归档另独立核验。

`final/FROZEN.json`、`PREBUILD_PASS.json`、`ARTIFACT_FULL_RESULT.json`、`FROZEN_RC_VERIFICATION.json`、`EXACT_RC.json`、`COLLECTED.json` 和提交后的 `POST_COMMIT.json` / `POST_COMMIT_INTEGRITY.json` 记录原始构建身份、验证者身份、原包/hash/signature/来源及索引一致性。文档维护 10 项与当前索引检查执行通过，精确 docs-only 收尾后工作区/index clean；docs commit 不替换 1e826be 原构建身份。

相较本轮修复前的 102 保护路径，只有正式 RC 收录所需 `CATALOG.json`、`INDEX.md`、`CURRENT_DELIVERY.json` 三项授权派生索引更新，其余 99 项不变；LATEST_DEBUG、LATEST_STABLE、canonical authority、旧原包/manifest/验收/安全政策均未改变。此前版本提升 appMeta 已在 afb037c 独立授权，不冒称本轮依赖修复新增变动。

Current Local Stable 仍 **1.0.62/vc63 / 532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590**；Previous 仍 **1.0.61/vc62 / 37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a**，均原字节/签名验证。没有新历史清理、Stable 重建/重签/晋升、tag/push/GitHub Release 或公开分发。

## 7. 下一步与未认证项

Owner 应覆盖安装上述 exact Release RC（不卸载/不清数据），确认版本与原记录/标曲/母版、计算/保存/记录/洞察/XLSX等功能，再对 **161b9a6d…701df** 明确人工验收 PASS。之后才可单独执行 exact-artifact Local Stable 晋升；旧 Debug 或旧 Stable 验收不可代替。

原单次超时的瞬时外部触发未作确定性归因，后续仍应观察，不能靠提高 timeout 消除告警。新 RC 真机、远程 Linux CI 尚未认证。Offline recovery 保持 **PENDING / NOT VERIFIED**，不宣称 public/immutable Stable readiness；原两份合计 2107 bytes 日志 RETENTION FAIL、17 条历史二进制缺件及 D1 默认安装裁剪状态不追改。

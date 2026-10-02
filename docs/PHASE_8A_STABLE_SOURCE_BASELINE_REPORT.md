# Phase 8A stable source baseline report

2026-10-02 · Asia/Shanghai · **READY FOR USER-AUTHORIZED COMMIT**

## Executive summary

| Item | Actual state |
| --- | --- |
| Current HEAD | `2a0916408c491b61c56ae74da5985911d13274fb` |
| HEAD title | feat: complete app refactor through phase 5h |
| App version / versionCode | 1.0.58 / 59；canonical src/config/appMeta.ts |
| Package version | 0.1.0 private tooling/scaffolding；未改成app版本 |
| Worktree | DIRTY；index无staged项 |
| Source SHA256 | `938c1cdeca5a9c6cc3285822cdaf87e0e8957d04dee16c5baea6e7006cbe5369` |
| Equals 7J SHA? | YES，实际重算，不是假定 |
| Executable source changed in 8A? | **NO**；只新增5份docs及ignored审计JSON |
| Commit readiness | **READY FOR USER-AUTHORIZED COMMIT**，不是已提交/clean/Stable Ready |

本轮目标是已审计的候选集合。没有执行git add/commit/push/tag/reset/restore/clean/stash，没有改版本/依赖/产品行为，没有签名release/归档/发布。完整当前源码门与metadata政策通过，High/Critical为0；Low/Moderate仍保留。
有一个已识别本地scratch脚本不应进入产品candidate；未来要得到clean工作区，需用户明确批准它的保留方式，不能用清理命令隐藏。此事项不是unknown production file或产品质量门失败。

## Inventory summary

| Metric | Start | After 5 new docs |
| --- | ---: | ---: |
| tracked modified | 82 | 82 |
| tracked deleted | 1 | 1 |
| untracked (expanded files) | 159 | 164 |
| staged | 0 | 0 |
| dirty/untracked total | 242 | 247 |
| unknown production category | 0 | 0 |
| Production source category (dirty) | 80 | 80 |
| Tests/fixtures (dirty) | 53 | 53 |
| scripts (dirty) | 13：12正式+1本地 | 13 |
| historical docs/evidence (dirty) | 51 | 52 |
| current docs/planning (dirty) | 21 | 25 |

196 tracked entries（含1删除），354现存非忽略文件；候选保留358现存文件（353既有+5新docs），另1删除差异。246个dirty候选路径，排除1个local-only脚本。
扫描64816 ignored文件，大部分node_modules/SDK/cache；不是拟提交文件数。本轮新ignored snapshot不纳入baseline。项目内58个APK全部ignored，历史包原地保留。

逐文件Path/status/category/phase/runtime/release/include/reason/action已完整列入 [worktree inventory](PHASE_8A_WORKTREE_INVENTORY.md)。阶段来源无法唯一确认的标UNKNOWN / MULTI-PHASE，不编造历史。useElectroLab/Calculate/Insights/CSS/lock/native等都是混合整文件。

## Critical review

| Check | Evidence / decision |
| --- | --- |
| Secrets | 354非忽略文件内容轻量heuristic、ignored区相关文件名（不读vendor/签名私密内容）；credential/private-key hits0，项目内签名/.env候选0；不打印凭据 |
| Debug signing material | 项目外标准Android Debug keystore存在，仅检查存在/用途，不读取；不在repo index。gradle仅现有Debug签名路径，未发现release signing配置/材料 |
| Merge markers | 以行首冲突marker检测并排除合法字符串/分隔符，命中0 |
| Accidental deletion | 仅fileDelivery.ts；新fileExport有效、两页imports已迁移、uiContracts保护新路径/旧路径不存在，删除意图确认 |
| Deletion test boundary | uiContracts静态路径契约；7C交付错误协调测试；**没有直接fileExport原生I/O/Share实机认证**，不补造覆盖 |
| Tracked generated output | node_modules/dist/dist-mobile/build/.release-work/.wrangler/APK/secret无tracked项；2个已有tracked可重建Capacitor Gradle集成为故意保留例外 |
| Unknown files | unknown production=0；类型/native/fixture与正式工具消费者明确；本地analyze_steps已识别，不误判为prod |
| Temporary filenames | 非vendor/npm-cache范围tmp/bak/old/orig/rej/~、DS_Store/Thumbs.db候选0 |
| Lock consistency | package根name/version/dependencies/devDependencies/engines与lock.packages[""]一致，lock v3；npm ls --depth=0 exit0；无invalid/missing顶层依赖 |
| F7H-01 | WHOLE_APP_AUDIT历史污染保留，不追溯修原表；current matrix为当前审计权威 |
| History preservation | 8A前354个现存非忽略文件内容SHA逐文件复核；只有5新docs，不改既有报告/source/package/native资产 |

Secret检查是轻量、有限启发式，不是专业安全全认证。没有因当前gate PASS扩展到真实Android/Share/冷IDB/大DOM认证。没有新问题自动修复。

## Untracked dependency graph

使用本地TypeScript AST读取import/export/dynamic import/require字面量（@/和相对路径），记录直接消费者并从Web/mobile/test入口求可达性。
所有未跟踪TS/JS产品模块均存在消费者；模块类型边和runtime边未混称bundle证明。androidKeyboard mobile-only合法；worker/cloudflare-env.d.ts由tsconfig **/*.ts纳入，是type-only；Java/cleanup资产通过MainActivity/getAssets和Java helper链确认。
application/compatibility/repositories/navigation/platform/statistics/UI/shared/settings/recordDerivation不能漏入commit。Gradle/tsc/Web/mobile build和完整604测试进一步验证当前工作区不缺模块，**不代表未来漏stage的新checkout也会通过**。

## Baseline include / exclude

Include: [完整候选集合](PHASE_8A_BASELINE_INCLUDE_LIST.md)。所有正式source/tests/native/assets/Worker/Web/db/build/config/package/CI/governance/performance工具，current合同和历史报告保留，1项有意删除纳入差异。
Exclude: [完整排除集合](PHASE_8A_BASELINE_EXCLUDE_LIST.md)。generated、cache、mutable Debug APK、历史APK及ignored raw/私密材料不commit；没有删除它们。
`scripts/analyze_steps.mjs`引用本机科研数据、无App/package/harness消费者，KEEP UNTRACKED UNTIL REVIEW。目前sourceDigest仍包含它；8A-C若剔除到ignored区/新checkout不包含它，必须解释输入集合变化并重算新commit身份。不能冒用7J摘要或声称留着untracked也已clean。

12个正式脚本保留，profile plugin/benchmark helpers有测试和文档引用，仍有复现价值；不因diagnostic-only而删。不存在本轮“移走scratch/新增ignore”的隐式授权。

## Commit plan

[两组提交方案](PHASE_8A_COMMIT_PLAN.md)，**NOT EXECUTED**：

1. 169个执行源码/测试/build/native/Worker/CI/治理dirty候选，完整文件组提交，避免六组危险跨hunk拆分。
2. 77个current文档/历史证据/本轮8A文档路径；保留旧失败/旧manifest/污染事实。

用户须批准分组以及本地scratch保留方式后才执行。若批准两组一起原子commit，也需明确指示，不自作选择。提交后各组真实hash、新checkout完整性/clean/digest另行验证，不能把本轮dirty验证当future commit认证。

## Quality gates

全部在不修改产品源码条件下实际执行；完整preflight再次跑同六项工程门，单项退出分别记录。

| Command / gate | Exit | Actual result |
| --- | ---: | --- |
| npm test | 0 | 604 tests / 57 files，两次（独立+full preflight） |
| npm run lint | 0 | PASS，无lint warning |
| npm run typecheck | 0 | PASS |
| npm run build | 0 | Web PASS；大chunk/路由分类unknown保留 |
| npm run build:mobile | 0 | PASS；1,048.58kB应用块/gzip307.09kB |
| npm run android:debug | 0 | assembleDebug PASS；既有Gradle flatDir/deprecation warning |
| git diff --check | 0 | PASS，新增文档另检查 |
| npm audit --json --cache .npm-cache | 1 | 8 propagated entries：1 Low/7 Moderate/0 High/0 Critical，未假称零漏洞 |
| npm audit --omit=dev --json --cache .npm-cache | 0 | 0 vulnerabilities |
| npm run release:check -- --full | 0 | debug-governance ok=true，保留audit exit1；非Stable/artifact认证 |
| node scripts/check-local-images.mjs | 0 | PNG/JPEG/WebP/AVIF真实本地IMAGES及Worker/Vinext handler；width错误400 |
| npm ls --depth=0 | 0 | 顶层依赖一致，无missing/invalid |
| package/lock root comparison | 0 | 一致，不重解lock，不npm install/update/audit fix |
| executable source digest | 0 | 938c…与7J一致；最终再次复核 |

image harness坏图为status200且不可解码，不把它写成400；不认证Cloudflare生产部署。
未再跑五轮性能：按8A文档，executable source与7J完全一致，相关生产文件SHA未变，引用7J固定final batch 5/5全预算、135/135输出指纹/预算checks。无source变动，无新性能优化，不提高budget。

## Debug / source identity and release boundary

本轮完整门重建了mutable Debug，不是新增Stable身份/归档：
`1.0.58-vc59-2a0916408c49-dirty-938c1cdeca5a9c6c-mobile-20261001161715138`；
APK内gitDirty=true/sourceSha与当前一致；保持schema/公式标识。源摘要没变也不意味着APK字节/时间戳没变。
7J sidecar/SHA属于当时Debug，不能拿它认证当前mutableAPK；本轮未生成新Stable manifest，没有把Debug晋升正式发布。
版本仍1.0.58/vc59；no signed release/no new archive/no tag/no push/no GitHub Release。既有Debug签名构建不是release signing。

## Outputs and evidence

- [Inventory](PHASE_8A_WORKTREE_INVENTORY.md)
- [Include](PHASE_8A_BASELINE_INCLUDE_LIST.md)
- [Exclude](PHASE_8A_BASELINE_EXCLUDE_LIST.md)
- [Commit plan](PHASE_8A_COMMIT_PLAN.md)
- 本报告
- 本机ignored `.release-work/phase8a-audit-snapshot.json`：完整起始路径/status、import消费者、文件SHA、generated/secret/merge/APK扫描、audit结果和gate退出。
- 本机ignored `.release-work/phase8a-final-verification.json`：原354文件SHA均不变、仅5个新docs、82 modified/1 deleted/164 untracked、HEAD不变/index空/source digest一致的终检结果。

HEAD/index不变，原有source/docs/历史字节保持；本轮文件编辑仅上述5份docs和ignored JSON。未执行Stable preparation清单中的commit/bump/sign/archive/distribution。

## Final verdict

**READY FOR USER-AUTHORIZED COMMIT**。

这只说明审计后的候选和计划可供批准；**未stage、未commit、尚非clean baseline，更不是READY FOR STABLE RELEASE**。下一步等待用户明确批准commit plan及scratch处理；没有授权就不执行。

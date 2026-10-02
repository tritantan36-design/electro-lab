# Phase 7H final audit & closeout

2026-10-01 · D:\GPT\projects\electrocatalysis-lab · READ-ONLY FIRST.

## Executive summary

**NOT READY FOR STABLE PREPARATION**。

本轮独立重新运行功能、事务、科学语义、恢复编排、Chromium交互、Java helper、构建、依赖与发布治理验证。55个测试文件、589项测试两次通过；没有发现新的 Critical/High、科学输出回归、backup/restore完整性回归或schema身份不一致。源码、计算、UI、schema与版本未修改。

不能按预期直接关闭19项：A17当前万条记录性能预算未通过。五轮测量中，没有一轮全部满足7G预算；排除本轮其他重型gate并行的第2、3、5轮仍有超限，且第2/5轮多项median也明显升高。根因尚未定位，不宣称已经确认源码算法退化，也不以“主机噪声”直接豁免。新编号F7H-02 MEDIUM，A17 **REGRESSED（观测到的主机预算）**，阻断本阶段放行。另有F7H-01 LOW历史审计文档污染，不阻断，但必须透明记录。

这是审计收口报告，不是Stable发布报告。当前1.0.58 / vc59、dirty、Debug verification only；Stable released: **NO**。没有commit、stage、push、tag、正式签名、archive、版本升级、依赖升级、audit fix或删除历史APK。

## Finding summary

完整9字段、19项当前证据、对应测试、剩余限制与发布影响见 [Final finding matrix](PHASE_7_FINAL_FINDING_MATRIX.md)。

- CLOSED：A01–A07、A09–A13、A16（13项）。
- CLOSED / USER VERIFIED：A08、A14、A19（3项；继承用户提供的Phase7D整体清单声明）。
- REGRESSED：A17（主机性能预算；功能指纹相同，原因未定）。
- ACCEPTED MAINTENANCE DEBT：A15。
- ACCEPTED LIMITATION：A18。
- 新Critical=0，新High=0；F7H-01 LOW、F7H-02 MEDIUM均OPEN并已记录。

## Source and evidence boundary

HEAD：`2a0916408c491b61c56ae74da5985911d13274fb`，标题`feat: complete app refactor through phase 5h`。不是新提交。实际当前代码含大量此前未提交阶段修改，不能以HEAD版本代替当前工作区。

执行源码SHA256：`1cc1e1c830525a5e9a96c936556c22eff15f40a22beecc0e3da03f3b1ee8c1df`。与7G最终摘要及本轮开始/结束相同；digest包含tracked与nonignored untracked执行输入，排除docs/APK等。Git dirty仍覆盖文档。该一致性证明本轮没有改执行源码，不证明主机运行条件一致。

证据分层：

| 层级 | 本轮证据 | 不证明 |
| --- | --- | --- |
| 静态代码/源码字符串/SSR | 当前仓库、Hook、UI spec、token、字段/渲染契约 | 手机交互、掉电、所有视觉尺寸 |
| Unit | 完整条件统计、精确曲线、日期、FE range、发布身份 | 真实磁盘/真实Android服务 |
| Integration | 实际Dexie逻辑+fake-indexeddb五表事务、并发修订、恢复/补偿、草稿队列 | 真机IndexedDB速度、跨存储crash原子性 |
| Runtime DOM | Playwright Chromium运行实际组件，焦点、Escape、Back层、IME内容避让、实验详情返回来源 | Android物理键/系统窗口行为完整认证 |
| Native helper | 编译执行当前Java inset/parser helper，真实async JS cleanup模拟边界 | 手机系统服务实际执行 |
| Android build | cap sync与assembleDebug成功；APK嵌入身份实字节核对 | 覆盖安装、手机性能、正式签名验收 |
| User real-device acceptance | 提供的7H文档声明Phase7D checklist USER VERIFIED / PASS | 本轮Codex再次手机实测，或将历史验收扩展到新Debug APK |

## Regression review

### Data / A01–A03

重新核对backup normalizer/deep validators与restore写边界：当前正常备份、dataVersion4历史、早期缺app标记、旧单signal/缺曲线元数据/旧snapshot均可恢复再导出验证；非法draft/curve/revision/嵌套snapshot/未来版本在任何真实仓库写入前拒绝。不存在把非法legacy container静默丢弃再接受的路径。

`indexeddb-revisions.test.ts`的`rolls back all five database tables when backup replacement fails mid-transaction`明确覆盖中途注入；Phase7C的`real database transaction failure leaves all five tables and UI unchanged; settings never written`覆盖编排；Phase7A对record/revision各自注入写失败覆盖二表修订事务。恢复修订读取当前/目标/历史与分配revisionNumber均位于同一rw事务，并发同目标和不同目标号唯一，软删除竞态不复活，旧provenance缺失不伪造。

getTemplates/getCurves纯读；显式seed只补缺，不覆盖已选当前/用户编辑/归档状态。延迟刷新、生命周期并发及旧Oxime迁移幂等测试通过。

### Science / A04、A05、A11、A13

单材料、全材料、电解液比较共享完整条件聚合，区分反应/材料/产物/电位/参考电极/面积/体积/电解液/控制模式及对应time或charge。Mean、sample SD、n、recordIds、best、coverage来自同一组；同电位主层取最佳完整组Mean，非max单记录；展开保留其他组和精确ID。n=1 SD=null。

显式curveId精确对象用于preview/calculation/save snapshot；两个Oxime峰1.35/1.95可见、独立选择与历史曲线选择的runtime回归通过。NH3、NO2、Oxime和附加检测缺曲线显式NO_ACTIVE_CALIBRATION/错误，不静默回内置。隐藏的Oxime稀释值不影响其科学公式。历史结果详情不重算、未修改历史快照。

日期测试覆盖上海/洛杉矶夏冬、月/年边界，Records/Insights/localDateKey/月分组/导出文件名一致；UTC保存时间戳保留职责。日历UI已移除，不删除公共monthly兼容输出。

FE可靠性实际函数max-min；正常数据n=1未评估，n≥2与threshold相等为normal，超过为needsReview；invalid/error/其他科学异常优先。阈值2是可调产品默认，不是普适科学标准。主结果卡隐藏FE极差说明但保留状态；详情说明当前规则，历史保存状态不批量改写。

### Persistence / A09、A10、A18

单写草稿队列序列化、latest pending wins，失败可见且后续可重试；手动save pause/drain，unmount取消未开始写；safe preferences处理quota/security等失败。导出read/serialize/delivery任一失败不报成功。

实际Hook采用lock→pause/drain→五表一致快照→DB replace→settings→repo refresh→等待UI commit→resume。includeDrafts=false保留当前输入；true+active用恢复草稿；true+empty/non-active用默认新输入。补偿DB/settings/UI分别尝试，任何部分失败如实报错并暂停草稿/手动save，不是假成功。

A18仍明确：IndexedDB+localStorage不是单一crash-atomic事务；协调器application-local，不保证multi-tab严格原子性。本轮没有扩大修复该边界。

### Android / A08、A12、A14、A19

当前Java物理px/density→CSS px；系统bar/cutout通过唯一AndroidImeViewport提供，父视图padding清零，其他SystemBars处理禁用。navigationBars持久safe inset与IME独立，adjustNothing保持完整WebView；运行时测试显示导航anchor不被IME上推，焦点内容在page/sheet body避让。

Back Controller优先Overlay→Editor→Secondary→Internal→Exit，single subscription、late async registration cleanup及StrictMode/remount测试通过。BottomSheet初始焦点、Tab包含、返回触发器或安全fallback、topmost Escape、busy restore关闭保护通过运行时验证。

缓存升级marker仅在token匹配且真实async SW/cache清理成功ack后写入；failure/timeout不写、下次重试，旧Promise不能覆盖新尝试。postDelayed只轮询/超时，不作为成功依据；不删除用户DB/localStorage。

### UI / workflow / 7E

当前洞察无实验日历、无独立Raw Experiments大模块；单材料核心/电解液行内展开实验，全材料性能排名展开精确组ID。默认行卡片底色，仅展开高亮，divider唯一所有者，无重复最佳条件标题。Insights/Records→详情→各自来源的runtime测试通过。

深层Calculator FAB不渲染；各模板检测/平行入口与NH3/NO2业务许可的附加按钮位置一致。详情结构为hero概览→实验条件→检测与结果→实验平行→计算与追溯→修订历史→操作；单次检测与聚合一条divider分层。record-card内部CSS与冻结fixture逐字节相等，外部count间距调整不压缩内部。

### Dependency / A06

独立完整audit（显式`.npm-cache`）与full preflight同结果：8 propagated package entries，1 Low、7 Moderate、High=0、Critical=0；4 unique advisories：Babel sourceMappingURL、Vitest redirect mock、旧esbuild开发服务器、fflate ZIP64。omit-dev为0。完整audit **exit 1**，不写成零漏洞；不执行audit fix。计数受advisory/cache图影响，不拿历史89/99条当当前重新执行结果。

依赖树确认vite-plugin1.48.0、wrangler4.115.0、miniflare/workerd4.20260722.1/1.20260722.1、Miniflare scoped Sharp0.35.4；Next另有Sharp0.35.5。旧Sharp0.34.5 High链未回归。Workers types5.20260722.1是工具类型依赖，不是App业务依赖。

实际本地Miniflare IMAGES对PNG/JPEG/WebP/AVIF变换解码通过；实际worker/index image分支调用实际Vinext handler/local binding输出16px，非法width=400；坏图binding返回200但不可解码，如实保留该行为。未部署Cloudflare、未声称覆盖安全漏洞利用验证。omit-dev扫描的是npm生产依赖集合，不等于前端bundle没有开发声明依赖路径风险；保留fflate等审查项。

### Governance / A07

appMeta唯一SemVer/vc权威，Gradle读取同一文件；缺Gitunknown-dirty，当前dirty BuildID没有clean伪标。普通与full debug preflight通过，6个质量child、diff各exit0，audit1另记而不掩盖。

新Debug sidecar和APK真实嵌入/Android manifest/hash核对通过。提供full/manifest/previous的真实Stable负向命令exit1、gates=[]，明确因dirty、版本与vc未递增、Debug不能Stable而拒绝；不是靠故意不传参数制造失败。这证明治理生效，不是本阶段需要强行通过的门。

### Architecture / documentation / A15–A16

7G consumer inventory对应当前同摘要源码，public/legacy统计、Worker/D1、migration/compat保留；原删除fileDelivery有平台适配迁移证据，没有本轮删除。大Hook和兼容输出仍是accepted maintenance debt。

当前architecture/data flow/design/UI specs与7D/7E实际行为核对无明显冲突。新增三份7H文档并更新current index。F7H-01：WHOLE_APP_AUDIT第70行A01行混入后续Phase7A提示词和报告，第1571行才续表。历史证据受污染，不追溯改写；19项原区域/严重度用残存表及详细段落恢复，修复状态用当前源码/测试重建。该文件SHA为`d637f5b8d99ea3a4fb48607cc828efdddc4c1193561ecfd14ad97273af4de19d`。本轮对原全项目报告及既有Phase7文件16份进行前后SHA核对，保持原样。

## Performance / A17 / F7H-02

沿用7G fixture、算法和budget，不改测试/预算。Node24.18.0、Windows10.0.26200、i7-12800HX、24logical CPUs；fake-indexeddb进程内隔离，不触碰真实用户数据库。每操作首计时一次、warmup一次、warm五次、nearest-rank p95取最大样本；首计时前已有fingerprint调用，不是冷启动。无DOM、下载、XLSX、Android WebView/磁盘速度。

原始采样：忽略目录`.release-work/phase7g-benchmark-phase7h-1.json`至`phase7h-5.json`；没有覆盖before/after基线。27条输出指纹×5轮全部与7G after相等（135对比）。这证明fixture覆盖输出等价，不证明所有未知输入，也不证明性能合格。

首轮与功能gate并行；第4轮末尾与full preflight重叠，故不用于排除并行干扰。第2、3、5轮没有本轮其他重型构建/测试并行；未终止用户后台应用、改电源策略或重启主机。宿主机其他负载、内存/GC、热降频等原因未实测定位。

| 规模 | warm p95预算 | 第1轮最大p95 | 第2轮 | 第3轮 | 第4轮 | 第5轮 |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 全部≤20ms | 8.72 | 13.03 | 11.62 | 13.06 | 11.21 |
| 1000 | 全部≤120ms | 93.05 | 87.94 | 100.01 | 104.15 | 91.35 |

10000记录，单元格为warm median / p95，ms：

| 操作 | 预算p95 | 7G after | 第1轮（并行） | 第2轮 | 第3轮 | 第4轮（后段并行） | 第5轮 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| recordsLoad | 250 | 171.02 / 180.90 | 533.85 / 776.35 | 656.28 / 736.08 | 200.85 / 211.32 | 383.06 / 626.60 | 613.46 / 668.30 |
| recordsFilter | 650 | 511.87 / 542.02 | 2221.10 / 2296.19 | 1743.38 / 2247.77 | 551.32 / 704.52 | 1318.46 / 1497.89 | 1875.79 / 2160.78 |
| insightsSingle | 100 | 23.69 / 84.61 | 138.46 / 354.02 | 63.30 / 258.31 | 24.13 / 103.15 | 64.27 / 180.51 | 80.39 / 200.09 |
| insightsAll | 600 | 461.41 / 469.49 | 1839.87 / 1877.60 | 1348.60 / 1988.07 | 551.12 / 637.40 | 1157.48 / 1231.00 | 1740.68 / 1959.23 |
| electrolyteComparison | 20 | 0.93 / 1.15 | 2.56 / 2.87 | 2.19 / 3.25 | 1.00 / 1.10 | 2.41 / 3.20 | 2.64 / 3.46 |
| parallelGroups | 50 | 15.19 / 38.90 | 41.75 / 68.17 | 36.69 / 115.70 | 18.31 / 40.43 | 38.55 / 89.57 | 52.03 / 111.73 |
| detail | 5 | 0.36 / 0.42 | 1.44 / 2.06 | 1.04 / 1.99 | 0.40 / 0.49 | 0.86 / 0.98 | 0.68 / 0.79 |
| backupSnapshotAndJson | 250 | 192.23 / 196.65 | 507.72 / 824.53 | 611.50 / 838.94 | 213.38 / 243.31 | 388.04 / 438.86 | 704.56 / 765.37 |
| csvPreparation | 60 | 44.84 / 45.19 | 45.40 / 49.41 | 155.77 / 178.36 | 76.52 / 87.38 | 94.39 / 100.47 | 192.53 / 229.33 |

第3轮接近原基线，表明环境可能显著影响；但CSV median仍超限，其余多项p95超限。第2/5轮不是轻微单次噪声，不能只择取第3轮较好median关闭A17。当前判断是**性能放行证据未满足**；不宣称科学或源码变化导致退化，也不提高预算得到绿结论。下一步应独立稳定环境并采集CPU/内存/GC趋势，先定位，再决定是否需要授权性能修改。

bundle保持warning：mobile index.js1,047.89kB/gzip306.81kB，CSS71.13kB/gzip13.04kB；Web chunk>500kB、route static classification Unknown；Gradle flatDir/deprecation保留。没有提高warning阈值/强制chunk split。大bundle本身是非阻断已知项，不掩盖本轮运行预算问题。

## Quality gates

命令逐项独立执行并读取自身exit。full preflight又重跑6个质量gate，不能用它的最终0代替audit1或性能预算。审计命令独立JSON采集使用显式`.npm-cache`，full通过npm_config_cache指向同缓存。

| Command | Exit | Result | What it proves |
| --- | ---: | --- | --- |
| npm test | 0 | 55 files / 589 tests；full内再次同数量通过 | 当前功能断言，按上述层级解释 |
| npm run lint | 0 | PASS | 静态规则 |
| npm run typecheck | 0 | PASS | 当前TS编译类型门 |
| npm run build | 0 | PASS with warnings | Web/Worker构建，不是生产部署 |
| npm run build:mobile | 0 | PASS with large chunk warning | mobile web资产可构建 |
| npm run android:debug | 0 | BUILD SUCCESSFUL | Android Debug产出，非真机/正式签名 |
| git diff --check | 0 | PASS；LF/CRLF提示非错误 | tracked patch空白门，不代表全部untracked审计 |
| npm audit --json --cache .npm-cache | 1 | 1 Low / 7 Moderate / 0 High / 0 Critical | 当前完整依赖风险，没有假称全零 |
| npm audit --omit=dev --json --cache .npm-cache | 0 | 0 vulnerabilities | npm生产集合 |
| npm run release:check | 0 | dirty debug-governance PASS | 版本/治理，未传manifest不认证APK |
| npm run release:check -- --full | 0 | 6 gates+diff exit0；完整audit1、omit-dev0 | Debug全预检，独立记录每个child |
| npm run benchmark（标签phase7h-1…5） | 0（五轮） | 功能断言/采样完成；**预算FAIL** | 脚本不含预算断言，不能把exit0写成预算PASS |
| node scripts/check-local-images.mjs | 0 | 4 formats + actual Worker image branch PASS | 本地实际binding兼容，不是Cloudflare生产认证 |
| npm run release:manifest -- APK .release-work/PHASE7H_DEBUG_MANIFEST.json | 0 | 新sidecar | 从嵌入snapshot与实际APK取身份，不覆盖旧manifest |
| npm run release:check -- --manifest .release-work/PHASE7H_DEBUG_MANIFEST.json | 0 | PASS | 当前source/embedded/aapt/hash一致 |
| npm run release:check -- --stable --full --manifest .release-work/PHASE7H_DEBUG_MANIFEST.json --previous .release-work/PHASE7G_DEBUG_MANIFEST.json | 1 | EXPECTED REJECT，gates=[] | dirty、同版本/vc、Debug无法Stable，fail-fast有效 |

探查时曾误用不存在的`benchmark:capacity`，exit1；随后按package实际`benchmark`运行上述五轮，不把误调用当测试失败或已通过。没有因任何gate而修改产品源码。

## Real-device evidence

**Phase 7D checklist: USER VERIFIED / PASS**，来源为用户本轮文档的整体声明。清单主题包括Safe Area、IME/bottom nav、Android Back、BottomSheet、Native cache upgrade；文档没有逐设备/逐项新记录，因此不虚构手机型号、系统版本或Codex本轮实测。7H新Debug仍需要用户自行验证，旧声明不自动认证新包。

## Git / lightweight secret review

逐项读取status、diff stat、diff check、log。工作区原有大量dirty修改，不stage、不整理、不commit。tracked diff在本轮开始为82files / 6970insertions / 7459deletions；untracked另算，不能用diff stat代表完整源码。唯一tracked删除`src/utils/fileDelivery.ts`是此前平台迁移，有consumer证据，非本轮删除。

轻量扫描308个≤2MB非二进制、非生成文本文件的private-key header/token/API-key/赋值credentials模式；只输出文件/类型，未输出secret内容，候选0、merge markers0、staged0。根目录没有.env文件。扫描有边界：不证明ignored/binary/外部文件和所有自定义凭据绝对无secret，正式准备仍需review完整发布集合。

dist/dist-mobile/android/app/build/.release-work/node_modules未错误进入tracked/staged。当前非ignored原生缓存清理脚本`android/app/src/main/assets/native-cache-cleanup.js`是业务迁移源资产，不是生成bundle，不应按assets目录全删。签名材料有ignore规则，未stage。没有自动删除任何文件/APK。

## Remaining limitations

- A15：保留公共legacy/compat输出和大模块维护债务，不做危险死代码删除。
- A18：跨存储不是crash-atomic，multi-tab严格原子性未保证。
- A17：本轮主机预算未通过；真机性能/大库DOM/XLSX/内存峰值不是已验证SLA。
- Full audit仍Low/Moderate；实际Stable需遵守RELEASE_GOVERNANCE更严格审查/门禁。
- 历史同vc不同APK hash追溯冲突保留，不因新BuildID修复而给旧包补造来源。
- 仅继承7D整体验收声明，没有新物理设备证据。
- F7H-01历史文档受污染；补建矩阵不等于原报告被修复。

## Release state / verification artifact

Current version：**1.0.58 / vc59**，formula `electrocatalysis-core-v1`；databaseVersion6、backupSchemaVersion1、backupVersion1、recordSchemaVersion1；calculation ammonia-v1 / oxime-v1。当前源码、嵌入provenance与Debug sidecar身份一致，未改schema。

Current source：**dirty**。Current APK：**Debug verification only**，不是副本归档/正式Release。

- APK：`android/app/build/outputs/apk/debug/app-debug.apk`（mutable build output）。
- BuildID：`1.0.58-vc59-2a0916408c49-dirty-1cc1e1c830525a5e-mobile-20261001115720197`。
- Embedded buildTime：`2026-10-01T11:57:20.197Z`。
- APK size：4,979,509 bytes。
- APK SHA256：`cac69de5d110d9b1d504023d22ee732e56c0c7087d5c557c486ad0dae7c4764c`。
- Sidecar：`.release-work/PHASE7H_DEBUG_MANIFEST.json`（新忽略文件，不是正式archive，旧sidecar未覆盖）。
- Stable released：**NO**。

## Final verdict and next boundary

**NOT READY FOR STABLE PREPARATION**。

原因是A17/F7H-02性能预算未被当前重复测量确认，不是dirty本身、不因为已接受A15/A18或已记录Low/Moderate，也不是Stable负向门按预期失败。没有发现需要本轮自动修复的新Critical/High，因此保持0个产品源码修改。

[Stable preparation checklist](STABLE_PREPARATION_CHECKLIST.md)只作后续清单，当前挂起；先诊断/复核性能预算并更新验收结论，获授权后才进入clean baseline、版本升级、正式签名与发布流程。没有执行该清单。

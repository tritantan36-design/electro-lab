# Audit Remediation Phase 2 — Dependency Security

审计日期：2026-10-09（Asia/Shanghai）。范围仅 A02，依据 owner 的 Phase 2 执行文档。

## 最终结论

```text
AUDIT REMEDIATION PHASE 2 PASS
DEPENDENCY SECURITY REMEDIATION VERIFIED
NO UNAPPROVED PRODUCTION SECURITY FINDINGS REMAIN
EXISTING BRACES BACKPORT GOVERNANCE REVALIDATED
READY FOR POST-REMEDIATION FULL AUDIT / RELEASE PREPARATION
```

这不是 raw npm audit 全零：root full 仍真实返回 exit 1，仅有既有 braces advisory 及精确批准的 8 个传播包条目。在线安全验证器返回 `CONDITIONAL PASS / exception.applied=true`。生产依赖和两组隔离 tooling 审计均为 exit 0、零 findings。未授权任何新例外。

## Git 与身份

- 接手时 HEAD：`b5069331618ae38f4fdcd970ee30031cb5c2debb`；Phase 1 的 21 份源码、测试、审计依据和报告文件未提交，index 为空。
- 先精确提交 Phase 1：`b6c6dca`，`fix: remediate scientific and data-integrity audit findings`。未混入依赖更新。此后 working tree clean，作为 Phase 2 Starting HEAD。
- 最终已验证可执行源码 HEAD：`44216d0747413ffa721cff91c6fcff2caed6eb2e`；全量门和独立安全 fresh checkout 均对该提交执行。
- Phase 2 依赖提交：`816cba0` Capacitor；`50b6d91` Next；`85acef6` scoped Sharp；`44216d0` source-map-js。每组验证通过后仅精确暂存 package 文件，提交前后检查状态；未使用 `git add .` / `git add -A`。
- 本报告另行 docs-only 精确提交。其最终 closeout HEAD 可通过 `git log -1 --format=%H -- docs/AUDIT_REMEDIATION_PHASE_2_DEPENDENCY_SECURITY_REPORT.md` 查询，避免把文档提交误写成被工程门验证的源码提交。最终 Git 状态在交付时再次实际核对。
- App：`1.0.61 / vc62`；package id：`cn.minc.electrocatalysislab`；npm package：`electrocatalysis-lab-pwa@0.1.0`。
- Node：`v24.18.0`；npm：`11.16.0`。
- Root lock SHA256 before：`11e1140cc0f0c6eae324df0b9c9dc34a4b44d729da80940c6a2a3ff0e381ff1b`。
- Root lock SHA256 after：`5c0615c882552e8e3f21821a3437894a2629751ee474bc2e48605631811a3d29`。
- Tooling lock SHA256 unchanged：`d2d4f632c58ff2a72a93cd22b43051881ad61ae2de822e3f6aa18bf6f90e952c`。
- 最终 source SHA256：`b22baa033799115d824925235a7fdcee5b229c335091a66505f5530068e3b5e1`。现有 source digest 排除 docs，docs-only closeout 不修改该身份。

## 四组真实审计

数字区分 advisory 数量和受影响 package-entry 数量；entry severity 是 npm 的传播汇总，不等于每条 advisory 原始 severity。

| Audit | Before exit | Before distinct advisories | Before affected entries | After exit | After distinct advisories | After affected entries |
|---|---:|---:|---:|---:|---:|---:|
| root full | 1 | 10 | 15（14 High、1 Critical） | 1 | 1 | 8 High |
| root omit-dev | 1 | 7 | 2 High | 0 | 0 | 0 |
| tooling full | 0 | 0 | 0 | 0 | 0 | 0 |
| tooling omit-dev | 0 | 0 | 0 | 0 | 0 | 0 |

Before 为本阶段重新联网实际执行，不是复制旧审计。After 为安全验证器重新执行的原始四组审计。所有 raw JSON、stderr 和退出记录保留于本地 evidence，未删除 advisory 字段或篡改输出。

## Remediation matrix

全部 10 条 distinct advisory 均已在线查询 GitHub 官方 advisory API，并对照 npm 官方 registry。下表的链接直接指向相应 advisory，原始 API 响应在 evidence 中保留。

| Advisory / severity | Package / before → patched | Direct / transitive / parent chain | Runtime relevance / risk | Action / final status |
|---|---|---|---|---|
| [GHSA-rvm3-566m-v7fv](https://github.com/advisories/GHSA-rvm3-566m-v7fv) Critical | @capacitor/android 8.4.2 → 8.4.3 | Direct devDependency；实际参与 Android 产物 | Runtime Android / packaged；内部 HTTP proxy 与 app-origin 信任边界，不能以 dev 分类豁免；实际利用仍需 WebView 链接入口 | Android/core/cli 对齐 8.4.3；FIXED |
| [GHSA-3w37-wq28-93x7](https://github.com/advisories/GHSA-3w37-wq28-93x7) Moderate | next 16.3.6 → 16.3.8 | Direct production；亦被 vinext → @unpic/react 引用 | Web server `use cache` / Draft Mode；APK 不运行 Next server；不据此忽略 build/RSC 路径 | 同 major 最小安全 patch；FIXED |
| [GHSA-4jqv-mc3x-m676](https://github.com/advisories/GHSA-4jqv-mc3x-m676) Moderate | next 16.3.6 → 16.3.8 | 同上 | 自托管 SSG/ISR cache poisoning；本项目实际运行 Vinext，具体攻击路径可能不可达，未宣称已穷尽证明 | FIXED |
| [GHSA-39w2-rjm5-chcv](https://github.com/advisories/GHSA-39w2-rjm5-chcv) Low | next 16.3.6 → 16.3.8 | 同上 | Web dev MCP endpoint disclosure；非 APK server，开发环境仍需修复 | FIXED |
| [GHSA-f87g-xv8r-7p7x](https://github.com/advisories/GHSA-f87g-xv8r-7p7x) Moderate | next 16.3.6 → 16.3.8 | 同上 | App Router metadata route disclosure；共享构建/适配路径，不用不可达猜测放行 | FIXED |
| [GHSA-mcj8-r9mp-w47p](https://github.com/advisories/GHSA-mcj8-r9mp-w47p) Moderate | next 16.3.6 → 16.3.8 | 同上 | SSG/ISR cross-user substitution / DoS，server relevance，APK 不直接运行该服务 | FIXED |
| [GHSA-cjq9-62q9-8jv4](https://github.com/advisories/GHSA-cjq9-62q9-8jv4) High | next 16.3.6 → 16.3.8 | 同上 | Image SSRF，Web/server 相关；实际 Worker 图片 handler 独立验证 | FIXED |
| [GHSA-wq5f-xc86-pv6w](https://github.com/advisories/GHSA-wq5f-xc86-pv6w) High | sharp 0.35.4 → 0.35.5 | Transitive dev；Cloudflare vite-plugin / wrangler → miniflare → sharp；Next 另有已安全 0.35.5 副本 | Build/local Worker image runtime，原生 librsvg 输入处理；并非 mobile JS 中的原生图像库 | 现有 miniflare 精确 scoped override 更新一个 patch；FIXED |
| [GHSA-68fv-2mgg-jv7q](https://github.com/advisories/GHSA-68fv-2mgg-jv7q) High | source-map-js 1.2.1 → 1.2.2 | Transitive；next → postcss；@tailwindcss/postcss → postcss / @tailwindcss/node | root omit-dev 可见；主要 build-time sourcemap 路径，恶意 indexed map 可 DoS；未以构建工具身份豁免 | 现有 parent 的 ^1.2.1 范围兼容解析到 1.2.2，无新增 override；FIXED |
| [GHSA-vfj7-8cjw-p6xm](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm) High | braces 3.0.3；registry latest 仍 3.0.3，官方 patched release=null | Transitive dev；eslint-config-next → @next/eslint-plugin-next → fast-glob → micromatch → braces；vinext → vite-plugin-commonjs → vite-plugin-dynamic-import → fast-glob → micromatch → braces | Build-time glob input DoS；不进入 mobile runtime 并不等于豁免 | CONDITIONALLY ACCEPTED，仅既有 exact verified backport；新鲜重验证 PASS |

### 所有 affected package entries 与 fixAvailable

原始 before `fixAvailable` 不是升级建议，保留其真实语义：

| Entries | Before fixAvailable | 最终处理 |
|---|---|---|
| @capacitor/android | true | 8.4.3，移除 Critical finding |
| next | next 16.4.0 / isSemVerMajor=false | 不盲从建议；选覆盖全部六条 advisory 的最小 16.3.8 |
| source-map-js | true | 1.2.2；生产审计清零 |
| @cloudflare/vite-plugin, miniflare, sharp, wrangler | @cloudflare/vite-plugin 1.63.1 / isSemVerMajor=false | scoped Sharp patch 后四个条目全部退出 findings |
| @next/eslint-plugin-next, braces, eslint-config-next, fast-glob, micromatch | eslint-config-next 14.2.35 / isSemVerMajor=true | 不执行 major downgrade；保留已批准传播图与 backport |
| vinext, vite-plugin-commonjs, vite-plugin-dynamic-import | vinext 0.0.15 / isSemVerMajor=true | 不执行旧版回退；同一批准的 braces 传播图 |

fast-glob 两个 node 路径：`node_modules/fast-glob` 和 `node_modules/vite-plugin-dynamic-import/node_modules/fast-glob`；npm 统计为一个 package-entry。其余完整 `nodes/via/effects/range/fixAvailable` 见未修改的 raw JSON。最终 8 个条目严格等于上表后两组，没有第二条 advisory。

## 分组决策与兼容性

### Capacitor

- `@capacitor/android/core/cli` 从 8.4.2 对齐并精确锁定 8.4.3。Android peer 为 `@capacitor/core ^8.4.0`，CLI Node >=22，当前 Node 满足。
- app 8.1.1、filesystem 8.1.3、share 8.0.1 保持原版本，core peer 满足，`npm ls` 无 invalid peer。
- 官方 8.4.2→8.4.3 包文件 diff 仅 Bridge.java、Plugin.java、WebViewLocalServer.java、package.json；上游 Gradle 与 Manifest 无 diff。
- AGP 8.13.0、Gradle 8.14.3、Java 21、minSdk 24、compile/target SDK 36 均不变。
- 每组门：7 files / 120 tests、npm ls、build:mobile / cap sync / assembleDebug PASS。WebView 本地资源、bridge、Back、IME、安全区相关 Java/浏览器合同均继续通过。
- 未连接真机进行本轮交互验收；自动合同和 Debug 构建不冒充 device acceptance。

### Next / Vinext / Cloudflare

- next 精确 16.3.8；@next/env 与各平台 SWC 由 npm 同步更新。React / RSC 19.2.8、Vinext 0.0.50、Cloudflare vite-plugin 1.48.0、Wrangler 4.115.0 不变。
- Vinext peer React ^19.2.6、Vite ^7 || ^8、RSC plugin ^0.5.23 均满足；不强制与无相关 Next advisory 的 eslint-config-next 16.3.6 同步，以保持批准的 braces 安全图。lint 与类型检查实际通过。
- 每组门：4 files / 64 tests、npm ls、Web build、mobile build、真实 image Worker PASS。
- 最终 built Cloudflare Worker 本地执行：SSR `/` 返回 200 HTML；RSC `/.rsc` 返回 200 component stream；icon/manifest 静态资源 200；浏览器 hydration 后 Calculate/Records/Insights/Settings 导航通过且无 pageerror。
- 新检查脚本首轮误用 Next 风格 `RSC` header / `_rsc` query，得到 HTML；按已安装 Vinext 源码使用 `/.rsc` 后通过。保留失败日志；未修改产品路由或降低内容类型断言。

### Sharp

- 没有新增全局 `sharp` override。只把现有 `miniflare@4.20260722.1 → sharp 0.35.4` 更新为 0.35.5。
- 先查询 parent：审计建议的 Cloudflare vite-plugin 1.63.1 确实可带入安全 Sharp，但依赖 Miniflare **5.20261006.1-alpha**、Wrangler 4.149.0。未用广泛更新/预发布 major 工具链替代单个原生补丁。
- 当前 Miniflare 上游 exact sharp=0.35.2，不能在其父范围内自然升级；因此延续已经存在的 scoped patch 决策，而非假称该上游 exact pin 接受 0.35.5。当前选定 parent 无可直接解析的安全 Sharp；明确覆盖由真实 native runtime 测试验证。
- Sharp 0.35.5 Node >=20.9，当前 Node 支持；Windows 安装、npm ls、实际 Miniflare 的 Sharp 实例加载、PNG/JPEG/WebP/AVIF、SVG rasterization、Vinext 图片路线及坏输入检查全部通过。
- 4 files / 64 tests、Web/mobile build、image worker PASS。Next 已存在的安全 Sharp 与 Miniflare 安全版本被 npm 去重，删除重复 native optional entries；未手工改 integrity。

### source-map-js

- parent 范围 `^1.2.1` 本身接受安全的 1.2.2。先查询 PostCSS latest 8.5.29（改用 ^1.2.2）及当前 Tailwind parent，选择更窄的 `npm update source-map-js` 兼容锁更新。
- 没有升级无必要的 PostCSS/Tailwind，也没有添加 direct dependency 或 override。仅一个 leaf lock entry 的 version/resolved/integrity 由 npm 更新，package.json 不变。
- 更新时使用 ignore-scripts 避免重复生命周期操作，随后单独检查现存 braces postimage；最终 independent npm ci 仍实际重新运行 postinstall 与 patch，未跳过最终安装证明。
- 4 files / 64 tests、npm ls、Web/mobile/image worker PASS。

## Braces standing exception 新鲜验证

- 命令：`node scripts/check-security-exceptions.mjs`；exit 0，`CONDITIONAL PASS`，`exception.applied=true`，errors=[]。
- Evidence：`.release-work/security-exception-eh5Z4j/RESULT.json`；verifiedAt `2026-10-09T02:39:13.894Z`。
- 独立 detached checkout：`44216d0747413ffa721cff91c6fcff2caed6eb2e`。独立 npm ci exit 0，非 node_modules junction，安装重新应用补丁；fresh suite 32/32。
- Fresh receipt：`freshInstall.ok=true / testsPassed=32 / installExitCode=0`，verifiedAt `2026-10-09T02:38:49.966Z`，source SHA256 与本报告一致。当前工作区另跑 security suite 32/32。
- live advisory、registry latest、patch/script/security suite hashes、installed postimages、dependency graph、audit mapping 全部与既有批准事实匹配。
- Postimage aggregate：`979d174e7827d8885a3d4c38a5ed1c6cf6d60c6f2b4a8e07decdaa8434a958e8`。
- Dependency graph SHA256：`e92ad8439b3455b2a4ced2347866e34ebd364a008dcfcbc30da91108fa6c2993`。
- Policy SHA256：`8d76e711336bf21ac50cb215badca5238ccb28c22068320a5fe9432faadc72d9`。
- 所有治理文件、baseline mapping、patch、suite 均未改动；没有 Capacitor / Next / Sharp / source-map-js 例外，没有强制 override 或 audit fix --force。

## 最终工程门

| 门 | 真实结果 |
|---|---|
| npm test（--maxWorkers=2，完整发现集） | 70 files / 861 tests PASS，未跳过测试 |
| 独立专项回归 | 17 files / 342 tests PASS |
| npm run lint | PASS |
| npm run typecheck | PASS |
| npm run build | PASS |
| npm run build:mobile | PASS |
| npm run android:debug（含 sync） | PASS；184 tasks，最终 Gradle 6s |
| git diff --check | PASS |
| npm ls --depth=0 | PASS |
| node scripts/check-local-images.mjs | PASS，实际 Miniflare/Vinext handler |
| actual built Worker SSR/RSC/assets/browser smoke | PASS |
| readonly legacy signing readiness | PASS / LEGACY SIGNING CONTINUITY VERIFIED |
| independent clean security validation | CONDITIONAL PASS / exception.applied=true |

专项独立包含 Phase 1 两个测试文件、calculate management、backup、persistence、curve versioning/commands、Android Back/IME/safe-area/native、release governance、security exception、braces patch、source identity、signing。Phase 1 新增 34 unit + 11 browser 回归均包含在当前通过结果中，A01、A03、A04-A07 没有退化。

## Native 与 bundle 审计

- 相对 Phase 2 Starting HEAD，tracked native、Gradle、settings、gradle.properties、Manifest、Capacitor config、全部 src 和 tooling 文件无 diff；仅 root package.json / package-lock.json 改动。
- 生成插件注册仍为 App、Filesystem、Share，classpath 均保持原值；没有新增 plugin 或 network SDK。
- 最终 Debug APK 由 aapt 实际读取：package `cn.minc.electrocatalysislab`，1.0.61/vc62，minSdk24、target/compile36。
- 最终权限仅 INTERNET 与 AndroidX 既有 app-specific `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`（signature），未新增 dangerous permission。FileProvider authority、bridge、安全区/IME native 实现和 signing wiring 不变。
- Android SDK 36 的本机 build-tools 不含 aapt.exe，初次读取工具路径失败；使用已安装的 35.0.0/aapt.exe 读取最终 SDK36 APK 成功，没有更改编译 SDK 或构建配置。
- Web before 从 Phase 1 提交 b6c6dca 独立 fresh npm ci/build 重建；不是用旧版本截图或估算作比较。该临时 checkout 验证后已清理。

| 产物 | Before | After |
|---|---:|---:|
| Web ElectroCatalysisApp chunk bytes | 851,290 | 851,290 |
| Web 同一 gzipSync 默认级别 bytes | 242,912 | 242,911 |
| Web framework chunk bytes | 189,805 | 189,805 |
| Web client JS total bytes（11 chunks） | 1,141,712 | 1,141,712 |
| Mobile main JS bytes | 1,055,450 | 1,055,450 |
| Android Debug APK bytes | 5,012,078 | 5,012,078 |

Mobile chunk set 仍为 index/web/web2/web3，无新增 chunk；Web chunk 数量不变。时间/commit provenance 会改变内容哈希，未把哈希改变当作体积回归。Mobile build reporter gzip 约 309.5 kB，与另一个默认 gzip 级别的统计不混用。

既有 >500kB chunk warning、Vinext route classification Unknown、Gradle flatDir / Gradle9 deprecation 提示保留，没有提高 warning 阈值来隐藏它们。npm 安装还报告既有 glob deprecation / allow-scripts 提醒，未盲目批准新的生命周期权限；实际 build、native image runtime 和 fresh install 成功。A11 不在本阶段处理。

## 改动与证据

- 相对 b6c6dca：package.json 5 行替换（3 个 Capacitor、Next、scoped Sharp）；root lock diff 203 additions / 842 deletions，主要为同步官方 patch 包 metadata 及去重 native optional Sharp 副本。source-map-js 为兼容 leaf patch。锁由 npm 生成，未手改 integrity/version。
- 本地证据根：`D:/GPT/projects/electrocatalysis-lab/.release-work/phase2-security/`。
- Before 原始四组 audit：`baseline-rootFull.json`、`baseline-rootOmitDev.json`、`baseline-toolingFull.json`、`baseline-toolingOmitDev.json`；对应 exits 在 `baseline-receipts.json`。
- Live advisory API 原始响应：该目录各 `GHSA-*.json`；registry 与 parent 查询日志、各组 install/tests/build/image/native diff 日志均保留。
- Final 原始四组 audit、stderr、registry/advisory/fresh receipts：`D:/GPT/projects/electrocatalysis-lab/.release-work/security-exception-eh5Z4j/`。以 RESULT.json 的 exits/原始 audit 为准。
- 全量门 `gates-receipts.json`；专项 `targeted-receipts.json`；包体和身份 `summary.json`、`before-files.json`、`before-web-files.json`；Worker 首次失败及成功日志均保留。
- Evidence 为 ignored 本地审计文件，不自动公开上传，也不把构建产物混入源码提交。

## 保持不变 / 后续边界

- 没有修改科学公式、FE/Yield、snapshot/complete-condition、UI 或数据逻辑。没有迁移数据。
- Dexie=6；backup schema/backupVersion=1；record schema=1；formula `electrocatalysis-core-v1`；ammonia-v1/oxime-v1 均不变。
- 没有 bump App version；没有 assembleRelease、签名 APK、Release manifest、Stable archive、device acceptance、tag、push 或公开分发。
- 只读签名检查通过，旧签名 continuity 保持；未启用新 RSA key。
- 既有 Stable authority 仍为 1.0.59/vc60 exact APK SHA256 `18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc`，本轮重新读取文件哈希相符。
- `offline recovery = PENDING / NOT VERIFIED`；不宣称 public / immutable Stable distribution readiness。
- A08 documentation drift、A09 broader test debt、A10 architecture/stale code、A11 performance/build maintenance 保持未处理。
- Phase 2 在本报告交付后停止。后续全审计、A08/A09 或新的 Release Preparation 由 owner 决定。

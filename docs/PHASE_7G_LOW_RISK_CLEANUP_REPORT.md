# Phase 7G — Low-risk cleanup & final consolidation

日期：2026-10-01。项目 `D:/GPT/projects/electrocatalysis-lab`。按用户 Phase 7G 文档直接执行。保留先前未提交改动；没有修改科学语义、Schema、版号、Back/IME/恢复流程，没有commit/push/tag/release或线上部署。

## 1. Executive Summary

| Finding | 本轮结果 | 边界 |
| --- | --- | --- |
| A06 | CLOSED | High/Critical零；完整工程门禁与本地Worker图片路径通过，仍有Low/Moderate，非Stable放行 |
| A15 | ACCEPTED MAINTENANCE DEBT | 消费者清单完成；删除一条确定冗余CSS；保留公开legacy API及较大组合模块 |
| A16 | CLOSED | 当前文档与索引收口；历史报告不追溯改写 |
| A17 | CLOSED WITH PERFORMANCE BUDGET | 100/1000/10000主机合成基线、低风险优化、输出一致性及预算；手机容量未认证 |

READY FOR FINAL AUDIT。不是READY FOR STABLE。

## 2. A15 Consumer Inventory

见 [consumer inventory](PHASE_7G_CONSUMER_INVENTORY.md)，先记录runtime/test/export/dynamic/backup/compatibility/Worker消费者再清理。搜索覆盖指定关键词及shared primitives。当前没有证据支持移除公开统计字段、迁移、Worker或D1。`src/pages`为空，不为目录名制造清理工作。此前fileDelivery删除属于此前阶段，不算本轮成果。

## 3. Removed Code / CSS

仅删 `app/globals.css` 较早 `.electrolyte-drag-handle` 的 `cursor: grab`，同选择器较后规则仍有相同声明，pressed态cursor:grabbing、位置、热区及触摸规则不变。未按“大文件/未显示”删除组件或公开返回字段。没有删除APK、构建目录、数据库或缓存；生成输出可变但不清理历史归档。

## 4. Retained Compatibility / Ownership

保留calculateParallelGroups公开契约（含legacy SD映射）、insightHeadline测试/VM契约、monthly/scatter公共read-model形状；后两者UI不渲染并不代表无运行时计算。保留provenance旧别名、无snapshot/provenance旧Record、共享肟母版导入、旧单峰曲线迁移与旧模式兼容。SettingsPage为facade，SettingsPageContent/useElectroLab维护债务有明确owner，不按行数拆分。Worker/D1为当前Web入口。

## 5. A16 Documentation

更新ARCHITECTURE、DATA_FLOW、DESIGN、GLOBAL/CALCULATE/INSIGHTS/RECORDS/SETTINGS UI specs、RECORD_DETAIL、REGRESSION_CHECKLIST、APPLICATION_LAYER、DATABASE_ACCESS_ARCHITECTURE、STATISTICS_ARCHITECTURE、CALCULATION_VERSIONING、SETTINGS_PAGE_ARCHITECTURE与RELEASE_GOVERNANCE入口。新 [CURRENT_DOCUMENTATION_INDEX](CURRENT_DOCUMENTATION_INDEX.md) 区分当前约束和历史证据。

消除氨母版未启用、potential-only排名、SettingsPage单体、深层FAB、固定Android32px、22pxHeader、旧日历/独立Raw模块及勾选列等过时约定。当前文档统一描述Phase7E新IA、双峰真实标曲、统一检测动作、FE极差可靠性、RecordCard内部冻结与Phase7D单provider/IME/Back/Sheet焦点。旧Phase报告与UI_SPEC_AUDIT保留原事实及状态，不把旧OPEN改CLOSED。

## 6. A17 Performance Baseline / Bundle

完整cold/median/p95、方法与预算见 [performance baseline](PHASE_7G_PERFORMANCE_BASELINE.md)。Node24.18.0/npm11.16.0、Windows10.0.26200、i7-12800HX/24线程；fake-indexeddb合成数据不是手机实测。三规模、九条production数据链，各warm五次。100条比较为空态已明确，不冒充多电解液容量测量。

最终移动index.js：1,047,898 bytes，Node zlib gzip 304,276 bytes；全部移动JS 1,057,535 bytes、gzip合计307,704 bytes。最大Web client应用块843,722 bytes/gzip240,146；SSR应用块1,770,548/gzip393,217；另Web server index619,482/gzip146,670。Vite打印gzip使用不同压缩设置，不与Node值混为同一个测量。

复用既有bundle-inventory；mobile主要React/ReactDOM、Recharts/d3/Redux、Dexie、Lucide、write-excel-file；当前模块图未观察到Cloudflare/Miniflare/Sharp。Web SSR/RSC含Vinext/RSC等独立依赖，不能等同于Android。保留500kB警告，没有manualChunks或修改warning阈值。外部动态路径缺席与线上Worker镜像不作绝对断言。

## 7. Performance Changes

先测量后修改：formatNumber为固定zh-CN、precision整数0..20复用Intl.NumberFormat，其余参数保留原coercion/RangeError路径；不缓存日期格式，避免时区语义变化。隐藏scatter交集使用yield ID Set，保留原顺序和重复记录，不改聚合或科学数值。

10000记录VM中位1127.83→511.87ms（约54.6%降低）；全材料洞察662.11→461.41ms（约30.3%降低）。不能将联合改善全部归因于Set，也不能宣称Android同等速度。三规模九条链27个序列化输出指纹deepEqual；另新增直接locale字符串deepEqual及Set与原some返回对象deepEqual/重复顺序测试。

## 8. A06 Dependency Closure

最小可用稳定组合：plugin1.37.1→1.48.0、Wrangler4.92.0→4.115.0、Miniflare4.20260515.0→4.20260722.1/workerd1.20260722.1。Wrangler peer要求workers-types5.20260722.1，因此同步到该精确type-only版本；不使用force/legacy-peer-deps跳过真实ERESOLVE。

官方新Miniflare已使用Sharp0.35.2，旧插件patch及Miniflare4.20260721.0仍为0.34.5。Sharp0.35.2仍受影响，新增仅父包 `miniflare@4.20260722.1` 的Sharp0.35.4补丁override；先升级父包到0.35系列，再补0.35.2→0.35.4，**没有**在旧^0.34.5链强塞0.35。不是假称父包原生声明0.35.4。Next独立Sharp0.35.5没有被这个override覆盖。未选择Miniflare5 alpha、未批量追latest。

官方依据：[Sharp advisory](https://github.com/advisories/GHSA-rgj7-g3m4-5g8c)、[0.35.4 changelog](https://sharp.pixelplumbing.com/changelog/v0.35.4/)。该补丁修复libheif依赖风险，0.34→0.35按potentially breaking对待，以下回归是保留升级的依据，而非仅“安装成功”。

typecheck及Vinext五阶段SSR/RSC/Worker构建通过；local dev启动、localhost:41960根请求200（9530字符），验证后停止。`node scripts/check-local-images.mjs`实测Miniflare所用Sharp0.35.4：PNG/JPEG/WebP/AVIF输入→IMAGES变换→2px PNG；执行实际worker/index.ts image fetch分支+真实Vinext handler+真实本地IMAGES绑定，16px输出及非法3px请求400均通过。仅替代与图片无关的SSR入口和资产fetch（合成PNG）。非法图片在该binding返回200空体但不可解码，如实记录，不谎称400。没有云端部署；实际线上Cloudflare IMAGES、跨平台Linux原生二进制与攻击样本利用测试NOT VERIFIED。

| 审计证据 | Before | After | 退出码 |
| --- | --- | --- | --- |
| full preflight中的npm audit（默认cache） | 84Low/11Moderate/4High/0Critical=99 | 78Low/11Moderate/0High/0Critical=89 | 1→1 |
| 独立npm audit --json --cache .npm-cache | 未用该口径作baseline | 1Low/7Moderate/0High/0Critical=8 | 1 |
| npm audit --omit=dev（两种cache） | 0 | 0 | 0→0 |

默认缓存与项目缓存的npm parent/meta-advisory传播计数不同，两次结果分别保留，不合并或把audit退出1写PASS。二者均无High/Critical；独立当前advisory为Babel low、Vitest mocker moderate、旧esbuild moderate、fflate moderate及其父包传播。剩余低/中风险未在本轮扩大范围升级。离线audit零值不能作为安全证据。A06满足指定High/Critical关闭标准，无需风险候选文档；Stable preflight仍要求完整audit成功，当前不会放行。

## 9. Tests / Verification

| 独立门禁 | Baseline | 最终 |
| --- | --- | --- |
| npm test | 54files/586tests，exit0 | 55files/589tests，exit0 |
| npm run lint | 0 | 0 |
| npm run typecheck | 0 | 0 |
| npm run build | 0 | 0，SSR/RSC/Worker链 |
| npm run build:mobile | 0 | 0 |
| npm run android:debug | 0 | 0 |
| git diff --check | 0 | 0；仅既有LF/CRLF警告 |
| npm audit | 1，4High | 1，0High/0Critical，非全零 |
| npm audit --omit=dev | 0 | 0 |
| npm run release:check -- --full | 0，Debug ok/errors=[] | 0，Debug ok/errors=[]，各gate独立记录 |
| npm run benchmark | 新增前不适用 | before/after各exit0，独立1benchmark test |
| check-local-images | 新增前无该harness | exit0，实际本地Worker/IMAGES |
| release:manifest / release:check --manifest | 历史sidecar不覆盖 | 新PHASE7G_DEBUG_MANIFEST / check均exit0 |

原源字符串测试未删除：UI冻结项、provider/IME/native-cache边界、Back注册及依赖约束等仍有独立静态价值。真实行为由IndexedDB故障注入/恢复、Chromium工作流及interaction、应用命令、统计/calibration与本轮direct deepEqual补充；不以低测试数或新快照替代旧强行为测试。没有新增大框架。

## 10. Finding Status / Remaining Limitations

A06 CLOSED；A15 ACCEPTED MAINTENANCE DEBT（明确保留public兼容/大型owner模块）；A16 CLOSED；A17 CLOSED WITH PERFORMANCE BUDGET。当前新增主机预算是回归观察阈值，不是10000条手机响应承诺。极端集中条件/大库DOM、XLSX编码/实际交付/真机内存峰值仍需单独验收，不擅自分页重构。

用户输入文档声明Phase7D USER VERIFIED/PASS，仅按用户提供状态引用；Codex本轮没有操作手机，不把旧真机结论继承给本轮Debug。科学/Schema/恢复/导航语义及版本身份均保留。

## 11. Stable Readiness / Debug Artifact

READY FOR FINAL AUDIT，**不是READY FOR STABLE**。仍dirty、有Low/Moderate导致audit exit1、未授权新版本/clean commit/签名Release/归档/tag/release；遵守 [RELEASE_GOVERNANCE](RELEASE_GOVERNANCE.md)。

本轮门禁生成可变验证APK（不生成归档副本）：`android/app/build/outputs/apk/debug/app-debug.apk`，1.0.58/vc59、debuggable=true、4,979,510 bytes；SHA256 `0e1e36901546205f82c0a443f2917adba9ced50ac69301b1324ffae2329a4da0`。Build ID `1.0.58-vc59-2a0916408c49-dirty-1cc1e1c830525a5e-mobile-20261001095455638`；sourceSHA `1cc1e1c830525a5e9a96c936556c22eff15f40a22beecc0e3da03f3b1ee8c1df`。新忽略sidecar `.release-work/PHASE7G_DEBUG_MANIFEST.json`，实际embedded/aapt/hash与当前源码校验通过。历史Debug manifest及APK归档不覆盖。

## 12. Git Status / Diff / Log

现有大量dirty工作区保留；本轮改变生产代码仅formatNumber缓存、scatter ID查询、重复CSS声明，外加依赖/package-lock、benchmark配置/脚本/测试与当前文档。Git整体diff不能算作本轮贡献：包括此前应用/Android/架构变更及此前fileDelivery删除。最终git status为192条（含此前改动及目录级untracked）；整体82个tracked files changed、6970insertions/7459deletions，另有多项既有untracked。没有stage/commit/push、没有reset/checkout丢弃改动。

最新commit仍 `2a0916408c491b61c56ae74da5985911d13274fb` — `feat: complete app refactor through phase 5h`。复核：`git status --short`、`git diff --stat`、`git diff --check`、`git log -1`；新文档/测试为untracked时不会出现在普通diff stat。最终文档更改不改变executable sourceSHA，但Git仍dirty。

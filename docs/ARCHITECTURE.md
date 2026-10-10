# 电催化实验数据 App 架构

> CURRENT · 基础边界为 Phase 7G，Settings 部分由 2026-10-10 A10 收尾更新。文档索引见 [CURRENT_DOCUMENTATION_INDEX](CURRENT_DOCUMENTATION_INDEX.md)，发布规则唯一入口为 [RELEASE_GOVERNANCE](RELEASE_GOVERNANCE.md)。

本文按当前代码说明项目，不改变生产代码。阅读顺序建议是：先看入口，再看 `useElectroLab`，然后看计算、数据库和页面。

## Phase 4B 导出与备份边界

`features/export/recordsExport.ts` 只读取 Record 已保存的输入、检测统计和 `resultSummary/resultSnapshot`，不会调用计算器重算历史数据。Records 页传入 `buildRecordsViewModel.filteredRecords` 即得到当前筛选与排序顺序；全部导出使用未删除记录集合。CSV 与 Excel 共用同一扁平行模型，Excel 由真实 OOXML writer 生成。

`platform/fileExport.ts` 是统一的文件交付入口：Web 使用 Blob 下载，Android 使用 Capacitor Filesystem 写入 Cache 后交给 Share sheet，并在结束后清理临时文件。页面不再走 `utils/fileDelivery.ts` 兼容门面；无消费者的旧实现已删除。备份恢复由 `features/backup/restore.ts` 独占数据库替换事务；UI 只负责选取文件、展示校验预览和取得明确确认。

## Phase 4A 数据完整性边界

`buildParameterSnapshot` 继续负责模板、标曲和公式参数冻结；`buildCalculationSnapshot` 在同一领域模块中把实际 `inputSnapshot`、`parameterSnapshot`、已保存 outputs、公式版本和可选来源快照收敛为独立 `schemaVersion = 1` 的契约。`application.saveExperiment` 在写入前同步构建所有快照，再由 `persistNewExperimentRecord` 在同一个 Dexie 事务中生成稳定实验编号并写入 Record 与创建 Revision；`useElectroLab` 只协调状态重置和 UI 刷新。Dexie v6 不为旧记录伪造快照或实验编号；缺失 `calculationSnapshot` / `experimentId` 都是合法 Legacy 状态。

派生记录同时保留 live `derivedFromRecordId` 和历史 `sourceSnapshot`。实时来源可用时详情可以跳转；来源删除或缺失时只展示历史快照。Insights 仍只读取 Record 已保存的 `resultSummary/resultSnapshot`，不会读取当前模板重新计算。

## Phase 3E Insights 模式边界

`buildInsightsViewModel` 保持唯一公开入口并派生 `single-material` / `all-materials`。全材料模式按 material → 完整已保存条件分组，计算条件内主产物 Mean FE / 样本 SD / n，再选每种材料最高的条件 Mean FE；不能仅按电位合并不同条件。`InsightsPage` 只持有展开材料的 UI 状态并选择模式组件；排名是只读派生数据，不进入持久化、计算、快照、修订或备份。

## Phase 3F UI 映射边界

`buildRecordsViewModel` 负责材料、反应、时间、排序的 display labels，`useRecordsPageState` 继续独占筛选值和 Sheet 状态。`buildInsightsViewModel.summaryMetrics` 是六项既有统计的统一展示契约；页面只循环渲染一个 Summary Card。实验数量的页面图表映射已删除，底层筛选与统计函数未改变。

## Phase 3G Insights 可追溯闭环

`buildInsightsViewModel` 当前展示输出为 `comparisonContext`、模式相关六项 `summaryMetrics`、`coreAnalysis`、图表/材料排名及组内实验。`insightHeadline` 仍是公开兼容派生字段，有行为测试消费者，不是当前独立UI模块；月度/日历和独立Raw大卡不再渲染。`InsightsPage` 只持有筛选、Raw/材料展开、详情选择与滚动位置等临时状态，并复用 `useRecordDetailNavigation` / `RecordDetailPage`。因此 Insights → Record → Source → Back 会逐级返回原洞察上下文，Records 详情返回路径保持独立，导航上下文不进入 Dexie、Snapshot、Revision 或 Backup。

## 当前 UI / Android 平台边界

洞察已移除日历和独立原始实验大卡，实验行嵌入核心分析/电解液比较并打开真实详情；所有深层计算器 FAB 已删除。NH₃/NO₂⁻/肟共用检测动作区，肟两个峰真实公式与R²可见；公式说明不另造计算引擎。FE可靠性采用保存检测的最终FE极差，旧RSD字段仍兼容；RecordCard内部间距冻结，详情采用当前新IA，见各CURRENT UI规格。

Android启动在首次React绘制前设置runtime并安装键盘reveal，缓存迁移完成后render。AndroidImeViewport独占持久systemBars/cutout CSS px；IME只提供遮挡量，不写安全区，导航不随键盘移动。Back优先级为Overlay→Editor→Secondary→Internal→Root Exit；共享Sheet管理焦点与最上层Escape。完整约束引用GLOBAL_UI_SPEC，不叠加本地补偿。

`worker/index.ts` 为配置中的Vinext SSR/RSC及图片优化入口；`db` 为Web/D1边界。它们不是Android主业务路径，但不是dead code。模块清单不是所有dynamic/external路径的绝对缺席证明。

## A10 current Settings boundary

A10 已 RESOLVED。Home、calibration manager/type-list/creation/manual/fitted、reaction template UI 和 backup 纯呈现已独立，Electrolyte 现有边界无需新提取；顶层保留 route/context/confirm/file/preview 协调，科学/保存/恢复单一来源不变。详见 [Settings 架构](SETTINGS_PAGE_ARCHITECTURE.md)、[A10 收尾证据](A10_ARCHITECTURE_REFACTOR_CLOSEOUT_REVIEW.md)。当前开发状态见 [工程基线](CURRENT_ENGINEERING_BASELINE.md)，本文不是发布或性能认证。

## Settings ownership

`useSettingsPageState` 只拥有 Settings Home / section / template detail、curve manager 与导入导出 Sheet 状态。`SettingsPageContent` 组合各设置区；电解液母版的选中、编辑和恢复状态及事件处理位于独立 `ElectrolyteTemplatesPage`。`NumericRow`、`ConfirmSheet`、`SingleSelectSheet` 由 `ui/shared/InteractionPrimitives` 统一提供给 Settings、Calculate、Insights 和 Records；selector 的可选参数保持洞察页既有样式变体。`SettingsRow` 与 `SettingsSubpageHeader` 保留在 Settings 专用模块，本地等价副本已删除。模板 default patch、单模板 restore 和 UI preference reset 由 `useElectroLab` 协调；Dexie 模板写入通过 `reactionTemplateRepository`，纯转换位于 `features/templates/settings.ts`。当前草稿在 default 更新前通过 `parameterOverrides` 冻结旧值，历史记录体系无写入路径。

## 1. 项目是什么

这是一个离线优先的电催化实验记录工具。它支持四种反应模板、标准曲线换算、NH3/NO2-副产物/环己酮肟计算、检测平行统计、实验记录修订、数据洞察、CSV/Excel导出以及JSON备份恢复。

计算主要在浏览器或 Android WebView 本地执行；实验数据主要保存在 IndexedDB。网络不是实验计算的必需条件，但 Web 端的安装提示和宿主部署可能需要网络。

## 2. 总体结构

```mermaid
flowchart LR
  User[用户输入与点击]
  Web[app/page.tsx\nWeb入口]
  Mobile[mobile/index.html\nsrc/mobile/main.tsx]
  App[ElectroCatalysisApp.tsx\nApp Shell]
  Pages[ui/pages\nCalculate Records Detail Insights Settings]
  VM[viewmodels + page state hooks]
  Hook[useElectroLab.ts\nReact 状态与 UI 编排]
  Application[application/\n用户命令编排]
  Domain[features/\n记录 标曲 模板 洞察 备份]
  Calc[calculations/\n浓度 电荷 FE 产率]
  Repository[database/repositories/\nDexie持久化边界]
  Dexie[database/db.ts\nDexie初始化与种子]
  IDB[(IndexedDB\nelectrocatalysis_lab_db)]
  Web --> App
  Mobile --> App
  User --> App
  App --> Pages
  App --> Hook
  Pages --> VM
  Pages --> Hook
  VM --> Domain
  Hook --> Application --> Domain
  Hook --> Calc
  Hook --> Repository --> Dexie
  Dexie --> IDB
```

构建链是另一条线：

```mermaid
flowchart LR
  Source[React/TS源码]
  WebBuild[npm run build\nVinext Web构建]
  MobileBuild[npm run build:mobile\nVite移动端构建]
  Assets[dist-mobile\nprepare-mobile-build]
  AndroidAssets[android/app/src/main/assets/public]
  Sync[npx cap sync android]
  Gradle[Gradle assembleDebug]
  APK[app-debug.apk]
  Source --> WebBuild
  Source --> MobileBuild --> Assets --> AndroidAssets --> Sync --> Gradle --> APK
```

## 3. 入口与启动

### Web

`app/page.tsx` 直接渲染 `ElectroCatalysisApp`。`app/layout.tsx` 提供 HTML 元数据、视口和全局布局。

### Android/移动端

`mobile/index.html` 提供 `#root`，脚本入口是 `src/mobile/main.tsx`。该入口先导入全局 CSS，执行 `runNativeWebCacheMigration()`，再通过 `createRoot` 挂载 `<ElectroCatalysisApp />`。

### React 启动调用链

```text
mobile/main.tsx 或 app/page.tsx
→ ElectroCatalysisApp
→ ElectroLabErrorBoundary
→ ElectroCatalysisAppInner
→ useElectroLab
→ ensureSeedData / getTemplates / getCurves / 草稿恢复 / 记录读取
→ CalculatorPage 等页面
```

`useElectroLab` 的启动流程会初始化默认模板和标曲，读取 `experimentDrafts` 中 id 为 `active` 的草稿，读取有效实验记录，并将异常写入 `startupError`。外层 `ElectroLabErrorBoundary` 捕获渲染错误；初始化错误显示 `StartupErrorPanel`，而不是让页面白屏。

Web 端由 `ElectroCatalysisAppInner` 调用 `platform/runtime.registerWebServiceWorker()` 注册 `/sw.js`。Hook 不再注册 Service Worker；平台函数负责 native/secure-context 判断，并防止 StrictMode 或重复启动导致重复注册。Android 入口的原生缓存迁移位于 `src/mobile/nativeCacheMigration.ts`：只清理 Service Worker 和 Cache Storage，不删除 IndexedDB、业务 localStorage 或应用数据。

## 4. 页面和导航

`ElectroCatalysisAppInner` 用 `TabKey` 状态控制四个底部页面：

| 页面 | 组件 | 作用 |
| --- | --- | --- |
| 计算 | `src/ui/pages/CalculatePage.tsx` | 输入实验条件、实时计算、显示公式和结果、保存实验 |
| 记录 | `src/ui/pages/RecordsPage.tsx`、`RecordDetailPage` | 筛选、排序、查看、派生编辑、删除/恢复、修订和导出记录 |
| 洞察 | `src/ui/pages/InsightsPage.tsx` | 按时间、材料和反应形成比较范围、六项概览、最佳结论、图表/排名与可点击原始记录，并复用详情来源返回栈 |
| 设置 | `src/ui/pages/SettingsPage.tsx` | 模板、标曲、主题、备份、导入、版本和安装信息 |

App Shell 与全局导航位于 `src/app/ElectroCatalysisApp.tsx`。计算主体位于 `src/ui/pages/CalculatePage.tsx`，记录列表位于 `src/ui/pages/RecordsPage.tsx`，记录详情位于 `src/ui/pages/RecordDetailPage.tsx`，洞察主体位于 `src/ui/pages/InsightsPage.tsx`，设置入口由 `src/ui/pages/SettingsPage.tsx` 组合 `src/ui/settings/` 下的页面与标曲管理模块；共享 `BottomSheet` 位于 `src/components/shared/BottomSheet.tsx`；领域逻辑继续位于 `src/features` 和 `src/calculations`。

## 5. 目录说明表

| 路径 | 类型 | 主要作用 | 谁会调用它 | 修改风险 |
| --- | --- | --- | --- | --- |
| `src/app` | App Shell | 启动/错误边界、页面组合、导航、全局反馈及 PWA/联网状态 | Web/移动入口 | 中到高 |
| `src/components` | 共享 UI | `BottomSheet`、`MaterialFilter` 等跨页面组件 | 各页面 | 中 |
| `src/calculations` | 领域计算 | 标曲反算、氨、肟、亚硝酸根、平行统计、异常 | `useElectroLab`、测试 | 高 |
| `src/statistics` | 纯统计基础层 | 均值、样本 SD、RSD 和 OLS 线性回归 | calculations、insights、标曲 | 高 |
| `src/config` | 构建/应用元信息 | `appMeta.ts`、`buildInfo.ts` | 设置页、备份、快照 | 中 |
| `src/database` | Dexie访问 | 数据库、版本迁移、种子数据和 repositories | application、Hook、备份、测试 | 极高 |
| `src/platform` | 平台差异 | 文件交付和运行时能力分派 | 页面、App Shell | 高 |
| `src/features` | 业务模块 | 记录、标曲、模板、洞察、备份 | Hook和页面 | 高 |
| `src/application` | 应用命令层 | 保存/恢复/派生/继续实验与标曲生命周期的无 React 编排 | `useElectroLab` | 高 |
| `src/hooks` | React状态与UI编排 | 页面 UI hooks、详情导航及 `useElectroLab` 状态/刷新协调 | Page、App | 高 |
| `src/mobile` | 原生入口 | Capacitor启动、缓存迁移 | Android | 高 |
| `src/types` | 类型契约 | `domain.ts` 领域数据结构 | 全部TS模块 | 高 |
| `src/tests` | Vitest | 计算、数据库、启动、备份和洞察测试 | `npm test` | 中 |
| `android` | 原生工程 | Capacitor Android壳、Gradle、签名和资源 | `cap sync`、Gradle | 极高 |
| `docs` | 说明 | 人读文档，不进入运行时 | 开发者 | 低 |
| 根目录配置 | 构建工具 | Vite/Vinext/TypeScript/ESLint/Vitest | npm脚本 | 高 |

## 6. 关键调用链

### 统计依赖方向

`src/statistics` 是无副作用的纯数学层，不依赖 React、Dexie、features 或 UI。计算、标曲和 Insights 只在各自的业务边界把 `undefined` 映射为原有的 `null` / `0` / `NaN` 兼容语义，避免改变已保存数据和页面展示。

```text
新建实验：用户输入 → CalculatePage → lab.updateInput → useElectroLab状态
实时计算：lab输入 → calculateExperiment / calculateExperimentReplicates → buildCalculateViewModel → Detection / ResultCard / Advanced 摘要；Calculate 时间仅展示输入秒数
高级参数编辑：Advanced 摘要 → useCalculatePageState 局部草稿 → 统一 AdvancedParameterEditorSheet → 保存当前模块 input patch / 取消不写回
保存：CalculatePage → lab.saveRecord → application.saveExperiment → 快照/初始 revision → Dexie transaction → experimentRecords + experimentRevisions
基于记录修改：RecordDetailPage → RecordsPage → lab.prepareDerivedRecord → CalculatePage 草稿 → lab.saveRecord → 新 ExperimentRecord + 来源 ID
记录列表：records + filters + templates → buildRecordsViewModel → MaterialFilter / RecordCard / Empty State
记录页状态：useRecordsPageState → filters / sort / openSheet；删除、派生编辑与详情导航继续调用业务层和导航 Hook
恢复：RevisionDetailSheet → lab.restoreRevision → application.restoreExperimentRevision → revisionBelongsToExperiment → buildRevision → transaction
保存后继续：CalculatePage 保存结果 Sheet → 恒时间（保留材料/电解液/时长）或恒库伦（保留材料/电解液/电荷），两者均清空电位与检测值；另可清空或查看记录
手动标曲：SettingsPage → ManualStandardCurveEditorPage → buildManualStandardCurve → standardCurves
拟合标曲：SettingsPage → FittedStandardCurveEditorPage → linearRegression/buildFittedStandardCurve → standardCurves
当前/以往标曲：lifecycle.applyDefaultCurveSelection → standardCurves
设置页状态：useSettingsPageState → 模板 Sheet / 曲线管理 / 导出 Sheet / 备份预览与校验提示；电解液母版页面管理本地编辑状态，业务持久化由 useElectroLab/application 和 database repositories 负责
洞察：InsightsPage filters → buildInsightsViewModel → filterInsightRecords / buildMaterialInsight / aggregateFeByCompleteCondition → coreAnalysis / chartSeries / materialRanking / electrolyteComparison → 组内真实实验入口 → 共享详情
导出JSON：SettingsPage → lab.createBackup → readDatabaseSnapshot（只读一致性事务）→ createBackupPayload → platform/fileExport
导入JSON：文件选择 → validateBackup → lab.importBackup → Dexie transaction → 刷新状态
Android：npm run build:mobile → prepare-mobile-build → cap sync → assembleDebug → APK
```

## 7. 关键类型

- `ExperimentInput`：尚未保存的输入，允许空值、多个检测信号和可选 `additionalAnalytes[]`；NO₃⁻→肟的 NH₃ 使用该通用附加分析物契约。
- `ExperimentDraft`：保存到 `experimentDrafts` 的可恢复草稿。
- `ExperimentRecord`：正式实验，含原始输入、主结果、可选附加分析物结果、`parameterSnapshot`、平行结果和来源实验。
- `ExperimentRevision`：独立历史表中的一次变更，含 `beforeSnapshot`、`afterSnapshot`、`changedFields` 和原因。
- `StandardCurve`：标曲参数、来源、状态、版本、标准点和拟合指标。
- `CalculationResult`：单个检测值对应的浓度、产物量、理论电荷、FE、产率和异常。
- `SignalStatistics`、`ReplicateResult`、`ResultSummary`：检测平行的统计、逐样本结果和最终摘要。
- `InsightPoint`、`PotentialAggregatePoint`、`ComparabilityReport`：洞察图表点、同电位聚合和排除诊断。
- `BackupPayload`：完整JSON备份的顶层契约。

## 8. 高风险区域

1. **计算和单位**：电子数、氮质量/摩尔换算或稀释倍数改错，会得到看似合理但科学含义错误的FE/产率。修改后优先跑 `calculationGolden.test.ts`、`calculations.test.ts` 和 `nitriteByproduct.test.ts`。
2. **参数快照**：旧实验依赖快照而不是当前默认标曲。不能把保存逻辑改成运行时重新读取默认标曲。
3. **Dexie迁移**：`db.ts` 的版本和 stores 必须成对变化；迁移失败会影响所有旧设备数据。
4. **revision事务**：实验和历史必须在同一事务中写入，否则会出现“当前数据已变、历史没写”或孤立 revision。
5. **JSON替换导入**：必须通过验证和事务回滚，不能先清库再校验。
6. **标曲生命周期**：UI 仅呈现当前/以往；`isDefault` 的切换决定新实验标曲，但不能改变旧实验快照。底层 active/archived 仅用于旧数据兼容。
7. **Service Worker/Capacitor**：缓存、原生资源和 `android/app/src/main/assets/public` 不一致会造成覆盖安装仍显示旧前端。
8. **签名与版本**：`applicationId` 和签名证书决定能否覆盖安装；`versionCode` 决定升级顺序；不可随意生成新 keystore。

## 9. 优点与技术债

### 已做得好的地方

- 计算逻辑与React展示分离，公式集中在 `src/calculations`。
- 记录保存参数快照，标曲变化不会自动重算历史实验。
- revision、备份、洞察和真实 Dexie 测试已经覆盖关键闭环。
- 移动端禁止注册 Web Service Worker，并有一次性缓存迁移。

### 当前技术债

- `SettingsPage.tsx` 已是稳定组合门面；`SettingsPageContent` 仍较大但有明确 section/子页面边界。保留为维护债务，不按行数继续拆分。
- 根目录同时存在 Vinext/Cloudflare/Drizzle 站点脚手架和当前 Dexie 实验应用；`db/`、`worker/`、`examples/d1` 不是当前实验数据的主要存储路径，具体生产使用关系应在后续清理前再确认。
- `domain.ts` 有大量 optional 兼容字段，读取规范化很重要，但类型表达不够简洁。
- 当前测试能验证代码和构建，不能替代真机安装、键盘、安全区、WebView缓存和签名验证。

### 不宜贸然重构

不要同时重构 `db.ts`、`useElectroLab.ts`、计算模块和页面。安全改法是一次只改一条业务链，并先增加领域测试，再做UI修改。

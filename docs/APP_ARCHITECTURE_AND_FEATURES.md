# 电催化实验数据 App：架构、功能与 UI 总览

> 基于当前源码版本 `1.0.37`（`versionCode 38`）整理。本文描述实际已实现的代码，不将规划功能当作现有功能。

## 电解液母版高密度卡片布局

- 电解液管理一级页改为四张反应模板大卡；NO₂⁻→肟、NO₃⁻→肟置顶，点入后才显示所属母版。NO₂⁻→氨、NO₃⁻→氨为暂未启用卡片。
- 卡片使用 12–14px 紧凑内边距、13px 参数正文和 44px 编辑点击目标；长名称与长条件仍完整换行，默认/已自定义状态及所有编辑、恢复和 Calculate 联动逻辑不变。

## Phase 5F Update：标曲创建流程

- 一级页的新建流程改为“标准曲线类型 → Oxime 峰位（仅肟）→ 创建方式 → 既有编辑器”，符合先确定检测对象、再确定实验建立方式的操作顺序。
- NH₃ 与 NO₂⁻ 直接从类型进入创建方式；Oxime 必须先选 1.35 ppm 或 1.95 ppm，所选峰位传入并锁定在手动/拟合编辑器的新版本草稿中。
- 新建标曲保存后自动成为对应产品（肟按峰位分组）的当前标曲，旧当前转入以往；计算与 Record Snapshot 逻辑不变。

## Phase 5F：实验校准配置管理

- 标准曲线一级页只显示当前版本、公式和以往数量；“标准点拟合/手动输入”合并到唯一的新建入口。
- 类型详情按“坐标与计算规则 → 当前标曲 → 以往标曲”组织；卡片仅保留公式、R²、范围和切换动作。
- 切换当前标曲只转移同类型（肟按峰位分组）的 `isDefault`，旧当前版本继续留在可用列表；只有显式归档才进入历史列表。实验保存仍携带完整 `StandardCurveSnapshot`，计算、历史 Record、Insights、Export 与 Backup 均不重算。

## Phase 5B UI Optimization：电解液母版管理卡片

- Settings → 电解液母版采用反应模板→电解液母版的二级结构：两组肟母版分别独立持久化、备份和编辑，列表仅在所属反应模板 Bottom Sheet 中展示。
- 名称和条件文本均自然换行，不截断；卡片使用紧凑 padding 与间距，底部保留额外安全空间，方便手机端连续浏览且避免浮动操作遮挡末项。
- 编辑在轻量 Bottom Sheet 中完成，仍调用原有四槽位持久化和恢复默认逻辑；没有新增模板、删除能力、领域字段、排序写入或计算/Record 行为变更。

## Phase 5B Fix：电解液选择器修复

- Calculate 的 NO₂⁻→肟、NO₃⁻→肟实验数据区各自读取所属母版，并只显示一个“当前电解液”选择行；两种 NH₃ 页面不显示电解液控件。
- 选择 Sheet 分为“常用母版”和编辑操作：四个母版直接来自 Settings；“修改当前电解液”以当前文本为起点，“自定义输入”以空文本开始，两者均在轻量编辑 Sheet 中确认后写回本次草稿。
- 编辑结果仍只作为 `experimentalConditions.electrolyte` 的实际字符串保存，不回写母版 ID 或文本，不影响历史 Record、计算、Insights、Export 与 Backup。

## Phase 5D：实验继续模式

- 保存成功 Sheet 将单一“下一个电位”替换为“恒时间测试”和“恒库伦测试”；两者都复用反应、材料及适用的 Oxime 电解液，并清空电位和所有检测值。
- 恒时间模式保留测试时间、清空电荷；恒库伦模式保留目标电荷、清空时间，等待实验完成后填写实际耗时。新草稿不复制浓度、FE、Yield、结果快照或分析数据。
- 新 Record 在顶层、输入快照与计算追溯输入中保存 `testMode`（`constant_time` / `constant_charge`）。旧 Record 允许缺失该字段，不迁移、不补写；Record Detail、Insights、Export 与计算公式保持不变。

## Phase 5B 增补：Oxime 电解液母版与快速修改

- Settings → 实验与计算新增“电解液母版”，固定四个可编辑槽位；名称与完整文本保存在本机设置中，可恢复默认并随完整 JSON Backup 往返。
- Calculate 的 Oxime 电解液选择读取当前母版，第二项作为新 Oxime 草稿的默认条件；选中后仍可只修改本次文本或使用自定义输入。
- Record 继续只保存 `experimentalConditions.electrolyte` 的实际文本，不保存母版 ID；因此母版修改不会改变历史记录、详情、Insights、Export、Snapshot 或 Revision，也不进入计算过程。

## Phase 5C：Record Card 反应模板视觉编码

- 仅 Records collapsed card 从每条记录保存的 Reaction Template `accentColor` 注入卡片级 `--record-template-color`；Reaction 标签使用完整模板色，FE/Yield 数值使用约 80% 模板色与正文色混合。
- FE/Yield 标签、Yield 单位、Detection、条件、布局尺寸和数值来源均不变；未新增颜色配置、领域字段或数据库迁移。
- Record Detail、Calculate、Insights、导出和备份不消费该 CSS 变量，因此详情结果颜色与所有计算/数据语义保持原样。

## Phase 5B：Oxime 电解液实验条件元数据

- 仅 Oxime 模板在 Calculate 显示“电解液”，提供四个当前母版和自定义输入；选择母版后可直接修改完整字符串。原字符串保存到 `experimentalConditions.electrolyte`，不解析离子、浓度或 pH，也不参与计算。
- 草稿、正式 Record、输入快照、派生实验、revision、JSON 备份/恢复及 CSV/XLSX 导出完整保留该可选字段；旧记录不补写、不推测，NH₃ 模板保存空条件且不显示电解液 UI。
- Oxime collapsed Record 第一行保持 `电压 · 电荷 · 时间`，电解液作为独立第二行展示；详情在“原始数据”展示。NH₃ 仅显示条件第一行。
- Insights 保持原信息层级，筛选为 `Reaction | Material`、`Date Range | Electrolyte` 两排；电解液筛选和 Comparison Context 条件数量只在选中 Oxime 反应时出现。

## Phase 5A：实验编号与推荐文件名

- 新记录在 Dexie 写事务内按用户本地日期生成稳定编号 `YYYYMMDD-XX`；同日读取最大序号后加一，唯一索引阻止重复，Record 与 revision 1 同时写入。
- 旧记录不迁移补号；编辑或恢复历史版本时保留当前编号。推荐文件名由当前记录动态生成，格式为 `Material_Potential_Reaction_ExperimentID`，材料中的文件系统非法字符会被清洗。
- Record Detail 的原始数据卡内提供实验编号和推荐文件名的一键复制；Records collapsed card 保持 Phase 4C 结构不变。CSV/Excel 增加 Experiment ID 列，JSON 备份/恢复原样保留该字段。

## Phase 4C：Records 折叠摘要

- Records collapsed card 固定为 Identity → Reaction → Conditions → Detection Input → Primary Result → Recorded Time 六层；Conditions 显示电压、电荷、时间，Oxime 再追加可选电解液。
- 主产物严格来自记录保存的 Reaction template；副产物 FE 和已检测产物 FE 合计不进入 collapsed 摘要，详情中的完整原始数据、结果、追溯、修订和操作保持不变。
- 名称、反应和检测标签具备窄屏截断保护；FE/Yield 使用稳定双列和缺失值 `—`。360/393/412px 浏览器实测无横向溢出。

## Phase 4B：轻量导出与完整备份

- Records 页提供“当前结果”和“全部记录”的 CSV / Excel 导出；当前结果严格复用筛选、排序后的 ViewModel 顺序，全部记录忽略当前筛选。
- CSV 使用 UTF-8 BOM；Excel 生成标准 `.xlsx` 工作簿，数值保持为数值单元格，缺失字段为空白，不再使用 HTML 伪装 Excel。
- Web 端使用浏览器下载；Android 端写入应用缓存后调用系统分享/保存面板，不申请广泛存储权限。
- Settings 的完整 JSON 备份带 `app`、`backupVersion` 和数据库元数据；恢复前先完整校验和预览，再经二次确认执行原子 Replace，失败不会部分覆盖现有数据库。

## Phase 4A：数据完整性与计算追溯

- 新 Record 原子保存输入、参数、结果、统一 `CalculationSnapshot v1` 和可选来源快照；历史结果不受当前模板或标曲变化影响。
- 派生记录保留实时来源 ID 与创建时来源标题。来源被修改时可同时看到当前来源和历史标题；来源删除后仍保留结果与历史快照。
- Record Detail 使用紧凑“计算追溯”区块展示反应、电子数、公式版本、快照结构和历史来源，详细计算参数默认折叠；旧记录显示明确 Legacy 提示。
- Dexie 升级为 v5，迁移不改写旧记录，也不使用当前参数伪造缺失快照。Insights 继续聚合已保存结果。

## Phase 3E：Insights 双模式

- 单材料模式保留同电位聚合、样本 SD、FE/产率电位图、实验日历和 Raw Records。
- 全材料模式按 `material → potential → mean primary-product FE → max mean FE` 生成最佳性能排名。
- 排名只使用模板主产物 FE，不混入副产物；展开项只显示最佳电位对应记录。

## Phase 3F：Records 与 Insights 信息整合

- Records 的材料、反应、时间、排序筛选共用 2×2 等尺寸布局；ViewModel 提供四个真实展示摘要，清除仍复用原筛选状态机。
- Insights 固定为筛选 → 比较范围 → 数据概览 → 核心分析 → 条件满足时的电解液对比 → 原始实验；六项既有统计以 2×3 共用，月度明细等冗余模块删除，Raw Record 可进入共享详情并返回原洞察上下文。

## Settings 信息架构

- Settings Home 使用“实验与计算 / 数据 / 高级 / 关于”分组列表，并在 Settings 内部管理二级与模板三级页面返回栈。
- Reaction Template 详情只编辑未来实验默认参数；电子数以只读化学定义展示，标准曲线参数完全由原曲线管理页面负责。
- 模板更新/恢复会先为当前同模板草稿冻结旧默认参数，不修改历史 Record、Snapshot、Revision 或 Standard Curve。
- Data Management 集中既有备份、导入、导出、回收站说明与轻量存储信息；Advanced 集中主题、单模板恢复、UI preference reset 与诊断信息。

## 1. 产品定位

这是一个**离线优先**的电催化实验记录与计算应用。它在浏览器或 Android WebView 中本地完成计算、记录、统计和备份，核心目标是将“实验条件 → 产物定量 → FE/产率 → 可追溯实验记录”连成一条可复核链路。

当前内置四种反应模板：

| 模板 | 主要产物 | 检测输入 | 电子数 |
| --- | --- | --- | --- |
| NO₃⁻ → NH₃ | 氨 | 吸光度 | 8 |
| NO₂⁻ → NH₃ | 氨 | 吸光度 | 6 |
| NO₃⁻ → 肟 | 环己酮肟 | NMR 相对积分 | 6 |
| NO₂⁻ → 肟 | 环己酮肟 | NMR 相对积分 | 4 |

NO₃⁻ 制氨还可选填 NO₂⁻ 副产物，并使用独立的亚硝酸根标曲和 `n = 2` 计算。NO₃⁻ 制肟可选填 NH₃ 副产物；该检测使用通用 `additionalAnalytes[]` 契约，复用 NH₃ 标曲、NO₃⁻→NH₃ 的 `n = 8` 和既有 mg-N 产率定义，不改变 Oxime 主产物计算。

## 2. 总体架构

```mermaid
flowchart LR
  Entry[Web 或 Android 入口] --> App[ElectroCatalysisApp]
  App --> Hook[useElectroLab\n状态与业务编排]
  Hook --> UI[页面与交互组件]
  Hook --> Calc[calculations\n定量、FE、产率、统计]
  Hook --> Features[features\n记录、标曲、洞察、备份]
  Hook --> DB[Dexie 数据访问层]
  DB --> IDB[(IndexedDB\nelectrocatalysis_lab_db)]
```

### 2.1 入口与运行形态

- **Web**：`app/page.tsx` 渲染 `ElectroCatalysisApp`；非原生环境注册 Service Worker，支持 PWA 安装。
- **Android**：`mobile/index.html` + `src/mobile/main.tsx` 通过 Capacitor 挂载同一 React 应用；启动时执行原生缓存迁移，仅清理 Web 缓存，不删除实验数据。
- **构建链**：`npm run build:mobile` 生成 `dist-mobile`，`cap sync android` 同步静态资源，Gradle 生成 APK。

### 2.2 代码职责分层

| 目录/文件 | 职责 |
| --- | --- |
| `src/app/ElectroCatalysisApp.tsx` | 最终 App Shell：启动/错误边界、主页面切换、底部导航、全局 Toast、PWA 安装与联网状态、页面组合；不承载页面主体或页面专属映射 |
| `src/ui/pages/CalculatePage.tsx` | 完整计算页面：模板选择、单一输入卡、检测平行、结果与异常、保存、高级参数及计算页局部 Sheet |
| `src/ui/pages/RecordsPage.tsx` | 完整记录页面：Header、共享材料筛选、其它筛选与排序、记录列表/空态、RecordCard、派生编辑入口及 Records 局部 Sheet |
| `src/ui/pages/RecordDetailPage.tsx` | 完整实验详情页面：Header、实验编号/推荐文件名复制、基础信息、分析物结果、参数快照、来源入口、修订历史与页面局部交互 |
| `src/ui/pages/InsightsPage.tsx` | 洞察闭环页面：筛选、轻量比较范围、2×3 概览、核心结论、图表/排名、日历、Oxime 电解液同电位对比、默认收起的可点击原始实验及共享 Record Detail 返回 |
| `src/ui/pages/SettingsPage.tsx` | 完整设置页面：Header、模板默认参数、标准曲线管理与编辑、导出、JSON 备份/恢复、版本信息及其它既有设置 |
| `src/components/shared/BottomSheet.tsx` | 页面共享的底部弹层容器，避免页面反向依赖 App Shell |
| `src/hooks/useCalculatePageState.ts` | Calculate 高级参数临时 UI state：单一编辑模块、单一标曲选择器、模块隔离草稿及保存补丁；不持有实验结果或数据库状态 |
| `src/hooks/useRecordsPageState.ts` | Records 临时 UI state：材料/反应/时间/状态筛选、排序、回收站模式及单一筛选 Sheet；不持有 records，不执行删除、导航或派生编辑 |
| `src/hooks/useRecordDetailNavigation.ts` | 记录详情的选择、来源跳转与逐级返回栈；不影响 Records 筛选状态或持久化数据 |
| `src/hooks/useSettingsPageState.ts` | Settings 主页临时 UI state：模板编辑 Sheet、曲线管理视图、导出 Sheet、备份预览和校验提示；不执行默认参数保存、标曲写入、备份或恢复 |
| `src/viewmodels/calculateViewModel.ts` | Calculate 的单一动态展示映射：时间、检测区、结果区、异常摘要与高级参数摘要；不参与 FE/产率计算或数据写入 |
| `src/viewmodels/recordsViewModel.ts` | Records 的单一纯展示入口：复用既有筛选/排序规则，输出记录数量、空态、筛选摘要、材料选项和列表卡片字段；不执行导航或数据写入 |
| `src/viewmodels/recordDetailViewModel.ts` | Record Detail 的唯一动态展示映射：Hero、基础数据、来源摘要、分析物结果、实验平行与参数快照；不重算或写入记录 |
| `src/viewmodels/insightsViewModel.ts` | Insights 的单一纯展示入口：复用既有筛选与聚合规则，输出比较范围、六项概览、最佳电位/材料结论、图表/排名、日历、电解液对比、最佳点原始记录、排除说明与空态；不写库或重算实验结果 |
| `src/hooks/useElectroLab.ts` | 应用状态、启动加载、保存/编辑/恢复等业务命令的编排层 |
| `src/database/experimentRecords.ts` | 新记录编号生成、Record 与 revision 1 的原子持久化 |
| `src/features/experiments/experimentIdentity.ts` | 本地日期编号、推荐文件名、反应短标签与文件名清洗的纯函数 |
| `src/features/experiments/electrolytes.ts` | 两组反应归属的 Oxime 电解液预设、旧单组迁移、自由文本规范化、历史字段读取和筛选选项映射；不参与计算 |
| `src/calculations/` | 标曲反算、氨/肟/亚硝酸根计算、平行统计、单位与异常判断 |
| `src/features/` | 记录、参数快照、标曲生命周期、洞察聚合、JSON 备份 |
| `src/database/db.ts` | Dexie 表、版本迁移、默认数据初始化与查询 |
| `src/types/domain.ts` | 实验、标曲、模板、快照、revision、洞察等领域类型 |
| `src/mobile/`、`android/` | Capacitor Android 启动、缓存迁移与原生工程 |

App Shell 的状态 ownership 为：`tab` 负责全局页面导航，`toast` 负责唯一全局反馈，`installPrompt` / `installed` 负责 PWA 安装生命周期，`online` 负责全局网络状态。这些状态跨页面或属于应用运行环境，因此合法保留在 Root。依赖方向固定为 `ElectroCatalysisApp → Page → ViewModel/Page Hook → useElectroLab/Feature → Calculations/Database`；任何 Page 都不反向导入 Root。

## 3. 功能与实现方式

### 3.1 实验计算与平行检测

用户输入催化剂、电位、秒数时间、电荷、检测信号、反应模板和必要实验参数；`CalculatePage` 将输入交给 `useElectroLab.updateInput`。催化剂输入保留自由文本，并以输入框下拉候选复用历史材料。输入完整后，Hook 调用主产物或附加分析物计算实时得到结果，再由 `buildCalculateViewModel` 统一映射检测、结果、异常与高级参数摘要。

- **氨**：`ammonia.ts` 完成吸光度反算、稀释修正、氮浓度与物质的量换算、理论电荷、法拉第效率（FE）、氮质量和面积归一化产率。
- **肟**：Calculation 默认选择 `1.35 ppm`，也可选择 `1.95 ppm`；`curves.ts` 按峰位从当前数据库标曲读取完整参数对象，`oxime.ts` 用统一 `(signal - intercept) / slope` 反算浓度，再结合电解液体积、分子量和电子数计算 FE、质量和产率。峰位差异止于浓度换算。
- **平行检测**：同一实验中的 `signalValues` 逐个独立计算，再在 `replicates.ts` 求均值、样本标准差和 RSD。空值不参与统计；只有一个有效值时不伪造 SD/RSD。
- **附加分析物**：`additionalAnalytes.ts` 统一管理附加分析物输入、曲线映射、计算和快照。当前用于 NO₃⁻→肟的 NH₃ 检测；现有 NO₂⁻ 专用字段作为历史兼容路径保留。
- **异常提示**：`anomalies.ts`、`standardCurve.ts` 与 `units.ts` 识别零斜率、非有限数、负浓度、超出标曲范围和异常 FE。软异常允许保存，但会在结果和记录中标记。

```text
表单输入 → updateInput → 标曲反算 → 产物计算 → 平行统计 → buildCalculateViewModel → CalculatePage
```

### 3.2 标准曲线管理

应用管理氨、亚硝酸根、肟三类标曲。标曲可由手动输入斜率/截距创建，或由标准点线性回归拟合创建；拟合型记录标准点、R²、残差和有效范围。

实现重点：

- `curves.ts` 负责规范化旧数据、选择模板对应标曲及构建拟合结果；
- `lifecycle.ts` 保留底层兼容状态，UI 将非当前版本统一呈现为“以往标曲”；
- 将一条标曲设为当前时，`applyDefaultCurveSelection` 在同一事务内转移同一默认组的 `isDefault`；氨/亚硝酸根按类型分组，肟按 `type + oximeNmrPeak` 分组，因此 `1.35 ppm` 与 `1.95 ppm` 可独立维护；
- 肟的两套种子标曲和后续编辑版本都存于 `standardCurves`，Calculation 不维护第二份标曲参数；
- 已保存实验并不依赖当前默认标曲，而是保存当时的参数快照。

### 3.3 实验记录、草稿与修订历史

输入过程自动保存至 `experimentDrafts` 中的 `active` 草稿，重开应用时恢复。点击保存后，`saveRecord` 会计算结果、建立参数快照，再由 `persistNewExperimentRecord` 在一个 Dexie 读写事务中生成实验编号并写入正式记录与 revision 1。

记录支持查看、筛选、基于现有记录派生新实验、软删除和恢复历史版本：

- **基于此记录修改**：`prepareDerivedRecord` 生成带来源 ID 的新草稿，重新保存后创建新的实验记录，原记录不原地改写；
- **恢复版本**：不回写旧历史，而是以选中快照创建新的 revision；
- **保存后继续实验**：Sheet 提供恒时间、恒库伦、查看记录与清空；按模式只保留对应时间或电荷，并清空电位与全部检测信号；
- **检测平行组**：记录可带 `parallelGroupId`、标签与序号，用于同组对比。

```text
保存/编辑/恢复 → 参数快照 + revision → Dexie 原子事务
```

### 3.4 记录检索与数据洞察

记录页可按时间、催化剂、反应类型、状态等筛选。`RecordsPage` 将 records、filters 和 templates 交给 `buildRecordsViewModel`，后者复用 `applyRecordFilters` 并统一输出排序后列表、数量、空态、筛选摘要、材料选项与 RecordCard 展示字段。洞察页将 records、templates 和当前 filters 交给 `buildInsightsViewModel`；ViewModel 复用 `material.ts` 的既有统计规则，统一输出过滤记录、比较范围、六项概览、核心结论、图表/排名、SD、最佳点 raw records、排除说明与空态。

已实现的洞察展示包括：轻量比较范围、2×3 数据概览、最佳电位/材料结论、主产物 FE 电位图、Error Bar、材料排名、单材料实验日历、Oxime 电解液同电位对比、默认收起的最佳点原始实验及排除说明。电解液对比只在具体 Oxime 反应、单一材料、全部电解液且存在同电位的至少两个有效电解液组时派生；按 normalized electrolyte key 分组，复用保存主产物 FE 的既有 mean / sample SD / n，不查询数据库、不跨电位比较。Raw Record 整行进入真实详情，来源实验可逐级追溯并返回原洞察筛选/展开上下文。缺少 FE/产率的数据不会按 0 计入；`-1.40` 和 `-1.4` 会归为同一电位，但 `-1.45` 不会错误合并。

### 3.5 备份、导入和导出

- **JSON 全量备份**：包含模板、标曲、正式实验、修订历史、设置和可选草稿；
- **导入**：先以 `validateBackup` 校验 ID、引用和数值，再预览并选择合并或替换；替换导入在同一事务内执行，失败会回滚；
- **数据导出**：记录页支持 CSV/Excel，设置页提供 JSON 备份下载；
- **可追溯性**：备份带 App/构建信息、数据库版本、快照与 revision，不只导出当前展示结果。

## 4. 数据架构

数据库名为 `electrocatalysis_lab_db`，使用 Dexie 封装 IndexedDB；当前 schema 为 v6。

| 表 | 用途 |
| --- | --- |
| `reactionTemplates` | 反应模板及默认实验参数 |
| `standardCurves` | 三类标曲、状态、默认值、版本与拟合信息 |
| `experimentRecords` | 当前有效实验记录、唯一实验编号、结果、参数快照与平行组信息 |
| `experimentDrafts` | 可恢复的未保存输入 |
| `experimentRevisions` | 不可变的创建、编辑、恢复历史 |

主题、标曲 R² 阈值等轻量设置存在 `localStorage`，不在 Dexie 表中。数据库迁移负责将旧的单检测值转为数组、规范化标曲状态，并补齐平行组和参数快照字段。

## 5. UI 组成与交互结构

应用采用移动端优先的单页界面，四个主页面由底部导航切换：

| 主页面 | 主要 UI | 用户完成的任务 |
| --- | --- | --- |
| **计算** | 模板选择、实验表单、平行检测弹层、结果卡、公式卡、高级参数、NO₂⁻ 面板 | 配置实验并实时计算、保存 |
| **记录** | 筛选 Chip、记录卡、详情页、派生修改入口、修订历史抽屉 | 查找、核对、基于记录新建、恢复、导出 |
| **洞察** | 筛选、比较范围、2×3 概览、最佳结论、图表/排名、日历、可点击原始实验 | 找到关键结果、追溯支撑实验并返回继续分析 |
| **设置** | 标曲管理、模板编辑、主题、备份/导入、版本与安装信息 | 配置计算依据与维护数据 |

页面主体已按真实 ownership 完成迁移，Root 只保留全局 Shell 组件：

- `BottomNav`：四个主模块入口；
- `BottomSheet`：位于 `src/components/shared/BottomSheet.tsx`，由各页面直接依赖；页面局部 Confirm/Select Sheet 跟随所属页面；
- `CalculatePage`：独立拥有模板选择、催化剂下拉、实验/检测单卡、检测区后的清空入口、`ResultCard`、`FormulaCard`、`AnomalyList`、高级参数和保存后局部 Sheet；动态展示主要消费 `buildCalculateViewModel`，高级参数临时状态由 `useCalculatePageState` 局部管理，主产物与 NO₂⁻共用单一 `AdvancedParameterEditorSheet`；
- `ReplicateSheet`、模板选择及高级参数 Sheet 由计算页拥有；记录、洞察和设置的局部 Sheet 分别由对应页面拥有；
- `RecordsPage`：独立拥有 RecordCard、列表和 Records Sheet，并继续复用共享 `MaterialFilter`；筛选/排序结果与卡片字段统一消费 `buildRecordsViewModel`，筛选、排序和 Sheet 临时状态由 `useRecordsPageState` 管理；打开记录仍通过 `useRecordDetailNavigation` 进入独立 `RecordDetailPage`，详情中的“基于此记录修改”载入派生草稿并转到计算页；旧原地编辑页面及 Hook 层 `updateRecord` / `duplicateRecord` 生产入口已删除；
- `RecordDetailPage` 只组合 ViewModel rows 与页面回调，动态展示数据统一来自 `buildRecordDetailViewModel` / `buildParameterSnapshotSections`，详情来源导航由 `useRecordDetailNavigation` 管理；
- `InsightsPage`：独立拥有洞察 Header、筛选、轻量范围、概览、核心分析、Raw 展开、共享详情导航和局部 Sheet；主要展示数据统一消费 `buildInsightsViewModel`，页面只保留筛选、展开、详情选择与滚动位置等临时状态；
- `SettingsPage`：独立拥有设置 Header、模板参数、标准曲线管理入口、手动/拟合标曲编辑、备份恢复、导出、版本和其它既有设置；设置主页的模板/曲线/导出/备份临时状态由 `useSettingsPageState` 集中管理，编辑草稿继续由对应编辑子页面局部持有，业务数据与命令仍由 `useElectroLab` 提供。

启动阶段另有 `ElectroLabErrorBoundary` 和 `StartupErrorPanel`：初始化失败时展示可复制的诊断信息，不让界面直接白屏。

## 6. 关键数据流

```mermaid
flowchart TD
  A[填写实验条件] --> B[CalculatePage]
  B --> C[useElectroLab 状态]
  C --> D[计算与平行统计]
  D --> VM[buildCalculateViewModel\n纯展示映射]
  VM --> E[Detection / ResultCard / Advanced 摘要]
  E --> F[保存实验]
  F --> G[参数快照 + Revision]
  G --> H[(IndexedDB)]
  H --> I[记录页与洞察页]
  H --> J[JSON 备份/恢复]
```

这条链路的关键设计是：**计算依据在保存时冻结为快照，当前记录与修订历史原子写入，洞察只读取当前有效记录。** 因此后续更换默认标曲、编辑模板或恢复历史版本，不会静默改写过去实验的原始计算依据。

## 7. 当前维护边界

- `ElectroCatalysisApp.tsx` 已不再承载 Calculate、Records、Record Detail、Insights 与 Settings 主体，当前负责启动边界、主页面切换、安装/联网状态、Toast、底部导航和全局新建入口；
- 计算、数据库迁移、参数快照、revision 事务和备份替换导入属于高风险区域，修改前应补对应测试；
- Web 构建、业务测试与 Android 构建已具备，但真机上的键盘、安全区、缓存、覆盖安装与数据保留仍需实测；
- 项目中还保留 Vinext/Cloudflare/Drizzle 相关脚手架，当前实验数据的运行时主存储仍是 Dexie/IndexedDB。

## 8. 相关源码入口

- 应用壳：`src/app/ElectroCatalysisApp.tsx`
- 计算页：`src/ui/pages/CalculatePage.tsx`
- 计算页 UI state：`src/hooks/useCalculatePageState.ts`
- 记录页：`src/ui/pages/RecordsPage.tsx`
- 记录列表 ViewModel：`src/viewmodels/recordsViewModel.ts`
- 记录页 UI state：`src/hooks/useRecordsPageState.ts`
- 记录详情页：`src/ui/pages/RecordDetailPage.tsx`
- 洞察页：`src/ui/pages/InsightsPage.tsx`
- 洞察 ViewModel：`src/viewmodels/insightsViewModel.ts`
- 设置页：`src/ui/pages/SettingsPage.tsx`
- 设置页 UI state：`src/hooks/useSettingsPageState.ts`
- 业务编排：`src/hooks/useElectroLab.ts`
- 计算模块：`src/calculations/`
- 数据库：`src/database/db.ts`
- 领域类型：`src/types/domain.ts`
- Android 入口：`src/mobile/main.tsx`、`android/`
- 测试：`src/tests/`

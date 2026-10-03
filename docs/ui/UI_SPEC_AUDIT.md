# 冻结 UI 规格审计

## 2026-10-04 Insights 视觉层级

- PASS：全部材料核心标题内置单一排名卡，默认无高亮；单材料删除coverage与“各电位实验”，保留最佳值/FE/SD/n及图表列表。Level B四处标题共用InsightSectionTitle，16px/850/1.25、标题区间距12px；核心摘要14/19px，电位左右14px/650同级。
- PASS：比较范围13px灰标签、右区主副行统一右对齐，自然换行；320px、目标130%字体、长名/配方、1/3电位、浅/深色核对。10-03删除平行样数量行及二级圆角/分隔线规则保留。
- PASS：65文件/740测试、lint/typecheck/Web/mobile/Android Debug/diff；真机视觉/系统字体缩放仍NOT VERIFIED。报告：`../INSIGHTS_VISUAL_HIERARCHY_REFINEMENT_REPORT.md`。版本及Stable归档未变。

## 2026-10-03 真机反馈四项UI修复

- PASS：展开仅四条件，无平行样数量行；二级8px圆角与一级一致、13px次级字号，无摘要到对应实验的重复横线，一级分隔线/记录间divider保留。底层n/全部实验范围及导航不变。
- PASS：65文件/737测试、lint/typecheck/mobile构建及diff检查；320px二级展开computed style与截图核对。未构建新APK，本次源码真机验收PENDING。详见 `../INSIGHTS_EXPANDED_EXPERIMENT_UI_REFINEMENT_REPORT.md` 的反馈补充。

## 2026-10-03 Insights 展开实验精简

- PASS：8px分析摘要微圆角，固定四条件+n，完整配方右对齐自然换行；原组n不变，测得库伦量/时间只读保存值，缺失—；浅线、小标题分开对应实验。
- PASS：记录行日期/FE/箭头、48px热区和原recordId导航；删除“其他条件”UI但保留原范围的“该电位全部实验”。320px浅/深色、目标字体130%、n=1/n>1、缺值及多完整条件已回归；科学统计代码未改。
- PASS：65文件/737测试、lint/typecheck/Web/mobile/Android Debug构建；NOT VERIFIED：本轮UI的Android真机交互/系统字体缩放。完整证据见 `../INSIGHTS_EXPANDED_EXPERIMENT_UI_REFINEMENT_REPORT.md`。未生成Release、版本及原Stable exact artifact不变。

## 2026-10-02 Phase 8B-UI Calculate管理快捷入口

- 版本：1.0.59/vc60，未变。PASS：共享44px/21px muted管理按钮、居中标题、原关闭/拖动条/滚动与安全区规则；375px浅/深色三类浮层截图已核对。
- PASS：四反应对应管理上下文、返回Calculate及入口焦点、当前集合刷新不切反应、母版不写当前实验snapshot、NH₃/NO₂⁻与Oxime双峰、exact失效重新选择提示、高级未保存draft/Cancel语义、主动反应切换不复用旧编辑UI。
- PASS：62文件/652测试，含18项真实Chromium专项；lint/typecheck/Web/mobile/Android Debug构建及diff检查。报告：`../PHASE_8B_UI_CALCULATE_MANAGEMENT_SHORTCUTS_REPORT.md`。
- NOT VERIFIED：Android16真机返回键、IME与真实手势。本轮仅Debug编译门，不产出签名RC或副本，不改变release治理/依赖/版本/科学计算。

## 2026-09-30 数据概览上下文自适应（当前契约）

- PASS：全部材料最高FE/材料数/有效实验、总数/条件数/异常；单材料最高FE/平均FE/平均产率、总数/有效实验/平行实验组；统一3列×2行，无内部分割线。
- PASS：完整条件计数复用最佳条件键，n>=2计一重复组；有效/异常、FE/产率、可比性门控保持原定义，真实产率单位不错误补%。
- PASS：393px原卡254.42px→全部材料169.22px（缩33.5%）、单材料带单位184.72px（缩27.4%）；360/393/412px三列无横向溢出。
- PASS：38测试文件/319测试、lint/typecheck/Web/mobile构建、diff检查。详细统计来源、边界、测试和截图见 `../INSIGHTS_CONTEXTUAL_OVERVIEW_REPORT_2026-09-30.md`。

## 2026-09-30 Bottom Sheet统一优化（当前契约）

- 共享外壳：所有实际dialog均归入BottomSheet；compact内容自适应、list上限78dvh，正文独立滚动、Header固定，末尾22px+safe-area，关闭触控44px/视觉32px。
- 电解液：13px/650、56px行高；浅绿背景选中，无勾；单行overflow-x只作用于文字。极窄240px压力测试第二行文字scrollLeft=98，其他行/正文/外壳均0，行高仍56px。
- 浏览器：393px电解液列表约488.73px，compact编辑器约357.35px；360×360压力测试正文滚动208px，Header top仍84.875px。检测平行、材料、Insights电解液弹层打开/关闭正常。
- 质量门结果及影响清单见 `../BOTTOM_SHEET_UI_OPTIMIZATION_REPORT_2026-09-30.md`；不改业务/版本，无commit/push，无APK产出。

## 2026-09-30 Calculate顶部与材料排名简化（当前契约）

- PASS：主卡顶部padding18→4px，Calculate共享Header间距14→8px；DOM实测首标签距卡顶36.17→22.17px，基础行仍56px，安全区和内部间距不变。
- PASS：排名仅排名/材料/最佳FE，第一名浅绿、其他浅灰，统一20px圆角；展开仅电位及真实保存电解液/反应物，缺失显示未记录。
- PASS：360/393/412px浏览器检查，长文本换行；第二名展开不变绿；单材料仍显示原FE图、最佳电位、真实记录及日历。
- PASS：38测试文件/310测试、lint、typecheck、Web/mobile构建、diff检查；不改算法、版本或数据结构，未commit/push，未生成APK。
- 详细对比与截图见 `../TOP_SPACING_MATERIAL_RANKING_UI_REPORT_2026-09-30.md`；浏览器测试来源保留两条明确命名UI验收的合成样本。

## 2026-09-30 UI 一致性优化（当前契约）

本节覆盖下方历史审计中旧Header间距/筛选形状/检测卡结构：本轮明确授权视觉变更，不改变业务、数据结构及版本。

- PASS：Records、Insights及MaterialFilter使用同一FilterChip；360px浏览器默认四项均44px、中性背景rgb(247,247,245)、999px圆角、无阴影。Records限定反应后显示accent-soft和X，点击X恢复默认。
- PASS：四一级页面共享app-topbar，48px最低高度、center对齐，Header正文间距14px（原22px），安全区32px不变。Calculate标题/操作中心偏差0；Settings实测48px/14px。
- PASS：NH₃/NO₂⁻/Oxime共享主信息行及第二行操作；操作44px，Oxime标签“相对积分”，peak下单线（signalTop=0）；公共参数在高级参数最后。
- PASS：所有当前标曲摘要及修改弹层共用CurveSummary，公式14px最多两行，R²独立12px不可断行；标曲选择列表和计算参数未改变。
- PASS：38文件/308测试、lint、typecheck、Web/Mobile build、diff-check。360/393/412px无横向溢出；浏览器error日志为空。
- NOT VERIFIED：Android真机；未生成新APK，既有1.0.57 APK尚不包含本轮UI一致性改动。

逐文件报告与前后对比：`docs/UI_CONSISTENCY_OPTIMIZATION_REPORT_2026-09-30.md`。

## 2026-09-30 四项 UI 跟进

- 电解液筛选在所有反应及全部反应下默认展示；候选生成不再排除氨历史记录，切换反应清空旧条件筛选。NH₃筛选/全部反应候选新增回归通过；电解液比较卡本轮仍维持原Oxime显示条件。
- 输入电解液行同为56px且无额外纵向padding，长文本可增高；分隔线下方从8px增至12px，总组间距20px。浏览器实测五个输入行均56px。
- 所有反应主产物均可复用现有修改弹层，公共参数仍只读；“修改”与分析物标题均15px（浏览器实测）。肟两个峰区摘要保留，移除标曲名称，只显示公式和R²；NO₂⁻摘要也补齐已有R²展示，未引入新的统计计算。
- 质量门：37测试文件、304测试PASS，lint/typecheck/Web build/Mobile build/diff-check PASS。浏览器验证肟修改打开/取消正常，无参数提交。未更改版号、未构建APK、未commit/push。
- 截图：`outputs/ui-checks/four-ui-fixes-2026-09-30/advanced-summary.jpg`。Android真机未验证。

## 2026-09-30 计算页紧凑输入变更

按本轮要求删除“实验数据”“检测数据”标题，只修改输入主卡 JSX 与 `.compact-input-card` 专属间距，不修改业务逻辑或其他页面。

- PASS：37 个测试文件、302 项测试；lint、typecheck、Web/Mobile 构建及 diff-check 均通过。
- PASS：360px 实测四个基础参数行 56px、最后参数行到检测卡 16px、NH₃ 检测卡 74.33px、检测平行/添加检测/清空按钮 44px；标签和数值字号保持原样。
- PASS：360/393/412px 无横向溢出；检测平行弹层输入、平行摘要、添加 NO₂⁻检测、清空、切换肟模板均正常，浏览器错误日志为空。
- NOT VERIFIED：Android 真机；本轮没有生成 APK 或改变版号。

报告及截图：`docs/CALCULATE_COMPACT_INPUT_UI_REPORT_2026-09-30.md`。

## 2026-09-30 最佳条件 / 分反应母版变更

本节按本次功能要求更新历史冻结契约：四种反应均启用独立母版；默认可恢复删除/custom 真正删除；全材料使用最佳完整条件 Mean FE；单材料日历移至页尾。下方旧版本审计为历史证据，不代表这些旧限制继续有效。

| 验收项 | 状态 | 证据 |
| --- | --- | --- |
| 全材料最佳条件 | PASS | A1–A5 回归与补充分组测试；最佳条件展开显示实际条件和相应支撑实验，n=1 不显示 SD。 |
| 单材料顺序 | PASS | 原统计入口保留；浏览器实测原始实验在实验日历之前，源码契约保证电解液对比在原始实验之前。 |
| 反应隔离 | PASS | 四个 owner-keyed 独立有序列表；浏览器 NH₃ 新增/复制/排序/恢复未改变两组肟的四项默认与另一氨空列表。 |
| 桌面 / 触屏排序 | PASS | 浏览器拖动排序、菜单上移均成功；刷新后顺序持久化。 |
| 氨选择与快照 | PASS | 浏览器选择本反应母版并保存，最佳条件详情显示保存文本；B8 覆盖后续母版编辑不改变记录/输入/计算快照。 |
| 删除 / 默认 / 备份 | PASS | B1–B8、四组备份往返、旧两组兼容、settings 失败回滚测试。 |
| 360px 紧凑布局 | PASS | 卡片为拖动提示 / 名称条件 / 菜单三列；浏览器页面 scrollWidth=clientWidth=345（360px viewport 带滚动条），无横向溢出。 |
| 真机 | NOT VERIFIED | 本轮未构建 APK 或执行真机安装；验证来自自动测试与浏览器生产构建。 |

截图与完整修改清单见 `docs/INSIGHTS_BEST_CONDITION_REACTION_TEMPLATES_REPORT_2026-09-30.md`。

> Status: **FROZEN**
> Last Updated: **2026-09-30**
> 审计基线：源码版本 `1.0.37`（`versionCode 38`）；本审计包含源码、自动测试、浏览器交互与 Android debug 构建验证，未连接 Android 真机。

状态说明：**PASS** = 源码已满足且有相应证据；**PARTIAL** = 部分实现或缺少必要的实际界面验证；**FAIL** = 与冻结规格明确不符；**NOT VERIFIED** = 当前环境无法验证。

## Electrolyte Template Compact Layout

| 验收项 | 状态 | 证据 / 说明 |
| --- | --- | --- |
| 信息密度 | PASS | 默认母版卡片从约 173px 压缩到约 82–84px；360×800 生产构建首屏可连续查看四张母版，名称、状态和完整条件文本仍全部可见。 |
| 卡片层级 | PASS | 名称+状态+条件文本合并为左侧信息区，编辑入口位于右侧；移除独立底部按钮行，未引入表格、新标签体系或新颜色。 |
| 可读性与点击目标 | PASS | 参数正文为 13px/1.4，标题为 15px；编辑按钮保持 44px 最小高度。长名称和长条件实测自然换行，状态正确切换为“已自定义”。 |
| 底部避让 | PASS | 360px 下点击末卡编辑并关闭后，末卡完整滚动到浮动按钮上方，编辑入口不被遮挡。 |
| 功能边界 | PASS | 编辑 Sheet、恢复默认、四槽位持久化、Calculate 选择、历史 Record 与计算过程均未改变；验收后的临时自定义母版已恢复默认。 |
| 360 / 393 / 412px | PASS | 三宽度生产构建均显示四张母版；无横向溢出，长文本及右侧编辑入口保持可用。 |
| 自动与构建验证 | PASS | `npm test` 26 files / 218 tests、Lint、Web/Mobile build、Capacitor sync、JDK 21 Gradle assembleDebug 与 `git diff --check` 全部通过。 |
| Android debug APK | PASS | Manifest 为 `1.0.37` / versionCode `38`；APK Signature Scheme v2 验证通过，原始与副本 SHA-256 均为 `7B5D79ABE8522FAB52480EAF5521A225C0CF28CF2CFE105EDA417D2D705C776B`。 |
| Android 真机 smoke | NOT VERIFIED | `adb devices -l` 无连接设备；未将浏览器交互结果冒充真机验证。 |

## Phase 5F Calibration Creation Flow Optimization

| 验收项 | 状态 | 证据 / 说明 |
| --- | --- | --- |
| 创建顺序 | PASS | 一级页生产构建实测点击“新建标准曲线”首先显示 NH₃、NO₂⁻、环己酮肟；选择类型后才进入创建方式，已移除旧“方式优先”顺序。 |
| NH₃ / NO₂⁻ | PASS | NH₃ 手动路径与 NO₂⁻标准点拟合路径均直接进入创建方式，不出现峰位 Sheet；既有手动 k/b 与标准点拟合编辑器正常打开。 |
| Oxime 峰位 | PASS | Oxime 必须先选 1.35 ppm 或 1.95 ppm；实测 1.95 ppm→手动及 1.35 ppm→拟合均正确选中并锁定对应峰位，不回退默认峰。 |
| 默认当前状态 | PASS | NH₃ 手动、NO₂⁻拟合、Oxime 1.35/1.95 两条路径的“设为当前”checkbox 均实测默认未勾选；新版本默认进入可用列表。 |
| 复用与数据边界 | PASS | 新增流程只传递 type/sourceMode/oximeNmrPeak，继续复用两个既有编辑器、校验与保存命令；FE、Yield、标曲计算及 Record Snapshot 未改变。 |
| 360px | PASS | 移动生产构建实测类型、峰位和创建方式 Sheet 内容完整，选项自然排列，无截断或横向溢出。 |
| 自动与构建验证 | PASS | `npm test` 26 files / 218 tests、Lint、Web/Mobile build、Capacitor sync、JDK 21 Gradle assembleDebug 与 `git diff --check` 全部通过。 |
| Android debug APK | PASS | Manifest 为 `1.0.36` / versionCode `37`；APK Signature Scheme v2 验证通过，原始与副本 SHA-256 均为 `CED0E85F87BDEA17EC366EB30DB6864A9E5793F606632976CF24B432171DDFBB`。 |
| Android 真机 smoke | NOT VERIFIED | `adb devices -l` 无连接设备；未将浏览器交互结果冒充真机验证。 |

## Phase 5F Calibration Profile Management Optimization

| 验收项 | 状态 | 证据 / 说明 |
| --- | --- | --- |
| 一级管理页 | PASS | 生产构建实测只显示 NH₃、NO₂⁻、Oxime 三类配置摘要；当前版本/峰位、公式及可用/历史数量清晰，“标曲计算规则”默认折叠。 |
| 单一新建入口 | PASS | 一级页与类型详情均只有一个“新建标准曲线”入口；实测依次选择“标准点拟合/手动输入”和标曲类型，既有编辑器及拟合逻辑继续复用。 |
| 类型详情层级 | PASS | 详情按当前使用、可用标曲、历史标曲、新建入口纵向排列；公式/R²/n/范围/引用数前置，k/b 与来源收纳在“参数与来源”折叠区。 |
| 当前与可用状态 | PASS | 生命周期测试确认切换当前版本后旧当前版本保持 active/可用，只清除 `isDefault`；显式归档与历史重新启用仍沿用既有命令。 |
| 双峰 Oxime | PASS | 生产构建实测当前配置同时显示 1.35 ppm v1 与 1.95 ppm v1，各自公式、版本、R² 和可用卡片独立呈现。 |
| 快照与回归边界 | PASS | 新 Record 继续保存完整 StandardCurveSnapshot；历史隔离、编辑新版本、引用删除保护、FE/Yield、Record、Insights、Export、Backup 既有测试保持通过。 |
| 360 / 393 / 412px | PASS | 三宽度移动生产构建实测当前配置、公式、质量摘要、折叠区和操作按钮均无横向溢出；360px 底部新增 76px 避让后，新建入口不再被浮动按钮遮挡。 |
| 自动与构建验证 | PASS | `npm test` 26 files / 218 tests、Lint、Web/Mobile build、Capacitor sync、JDK 21 Gradle assembleDebug 与 `git diff --check` 全部通过。 |
| Android debug APK | PASS | Manifest 为 `1.0.35` / versionCode `36`；APK Signature Scheme v2 验证通过，原始与副本 SHA-256 均为 `EC1B78FDC3A9CCAFA8956AE2FE9690DDB065C28AC48677EDDD6690B6C7FD895F`。 |
| Android 真机 smoke | NOT VERIFIED | `adb devices -l` 无连接设备；未将浏览器交互结果冒充真机验证。 |

## Phase 5B Electrolyte Template Management UI Optimization

| 验收项 | 状态 | 证据 / 说明 |
| --- | --- | --- |
| 母版卡片信息层级 | PASS | Settings → 实验与计算 → 电解液母版已改为四张紧凑管理卡片；卡片按“母版名称 → 默认/已自定义状态 → 完整电解液文本 → 编辑入口”呈现，不再显示“母版 1/2/3/4”。 |
| 编辑与删除边界 | PASS | 每张卡片提供明确“编辑”入口，编辑 Sheet 复用既有四槽位保存逻辑；卡片和编辑器均无删除入口，恢复默认仍须二次确认。 |
| 状态与数据边界 | PASS | 默认/已自定义状态仅由当前名称和文本与内置默认母版比较得出，不新增持久化字段；数据结构、Calculate 调用、Record 与所有计算函数未改变。 |
| Calculate 联动 | PASS | 浏览器实测将第一母版名称与文本改长后，Oxime Calculate 选择器立即显示同一名称和完整文本；恢复默认后四张卡片均回到“默认母版”。 |
| 360 / 393 / 412px | PASS | 三宽度生产构建实测四张卡片均无横向溢出；长名称与完整文本自然换行，编辑按钮位于 viewport 内，卡片高度稳定为 173px。 |
| 浮动按钮避让 | PASS | 360×800 滚动到底部时末卡底边为 624.15px、浮动按钮顶边为 638px，无覆盖。 |
| 自动与构建验证 | PASS | `npm test` 26 files / 217 tests、Lint、Web/Mobile build、Capacitor sync、JDK 21 Gradle assembleDebug 全部通过。 |
| Android debug APK | PASS | Manifest 为 `1.0.34` / versionCode `35`；APK Signature Scheme v2 验证通过，副本 SHA-256 为 `91AA9E34FCA3603DC380F4C81014E997D7A00892CA1F050777F8EC478D6C38CD`。 |
| Android 真机 smoke | NOT VERIFIED | `adb devices -l` 无连接设备；未将浏览器交互结果冒充真机验证。 |

## Phase 5B Fix Electrolyte Selector Component Repair

| 验收项 | 状态 | 证据 / 说明 |
| --- | --- | --- |
| Calculation 主表单 | PASS | Oxime 生产构建实测只显示一个当前电解液选择行，不再常驻第二个文本输入；NH₃ 页面选择器数量为 0。 |
| 常用母版 | PASS | 选择 Sheet 实测显示“常用母版”和四个 Settings 来源母版；选择第一项后主表单立即显示 `1 M NaOH + 0.1 M NaNO₂ + 60 μL CYC`。 |
| 修改当前电解液 | PASS | 编辑 Sheet 正确预填当前母版文本；改为 `1 M NaOH + 0.2 M NaNO₂ + 80 μL CYC` 并确认后，仅主表单本次条件更新。 |
| 自定义输入 | PASS | 自定义编辑器实测初始为空；填写 `1 M NaOH + 0.25 M NaNO₂ + 75 μL CYC` 后主表单按完整文本显示。 |
| 母版与历史隔离 | PASS | 修改本次文本后 Settings 第一母版仍为原值；Record 继续保存 `experimentalConditions.electrolyte` 实际字符串，既有历史隔离、Insights、Export 与 Backup 测试保持通过。 |
| 360 / 393 / 412px | PASS | 三宽度生产构建实测选择 Sheet 固定四个母版，选择器与编辑 textarea 均无横向溢出且右边界在 viewport 内。 |
| 自动与构建验证 | PASS | `npm test` 26 files / 217 tests、Lint、Web/Mobile build、Capacitor sync、JDK 21 Gradle assembleDebug 与 `git diff --check` 全部通过。 |
| Android debug APK | PASS | Manifest 为 `1.0.33` / versionCode `34`；APK Signature Scheme v2 验证通过，原始与副本 SHA-256 均为 `37400C83E4E35C16695C0A3566DF3518F383C4E412DF637A3837A9CAE544AD3E`。 |
| Android 真机 smoke | NOT VERIFIED | `adb devices -l` 无连接设备；未将浏览器交互结果冒充真机验证。 |

## Phase 5D Experiment Continuation Mode

| 验收项 | 状态 | 证据 / 说明 |
| --- | --- | --- |
| 保存成功卡片 | PASS | 生产构建实测标题为“实验已保存”，分组为“继续实验”，按序提供恒时间测试、恒库伦测试、查看记录、清空；源码与 UI 均不再出现旧“下一个电位”。 |
| 恒时间模式 | PASS | Oxime 实测保留 `BiCe-CNT`、电解液和 `3600 s`；电位、电荷、积分输入及结果全部为空。专项测试同时覆盖主检测、NO₂⁻检测与附加分析物检测清空。 |
| 恒库伦模式 | PASS | Oxime 实测保留 `BiCe-CNT`、电解液和 `300 C`；电位、时间、积分输入及结果全部为空。新草稿无旧结果快照或来源记录引用。 |
| testMode 与旧记录 | PASS | 新保存流程为 Record 顶层及 `inputSnapshot` 写入 `constant_time` / `constant_charge`，CalculationSnapshot 复用同一输入；字段保持 optional，Dexie schema 未迁移，旧 Record 不补写。 |
| 作用域隔离 | PASS | 未修改计算函数、FE/Yield 算法、Record Detail、Records ViewModel、Insights 或导出 UI；JSON Backup 对可选字段自然往返。 |
| 360 / 393 / 412px | PASS | 三宽度生产构建实测两个模式入口均存在，Bottom Sheet 和操作行无横向溢出，最大右边界均在 viewport 内。 |
| 自动与构建验证 | PASS | `npm test` 26 files / 217 tests、Lint、Web/Mobile build、Capacitor sync、JDK 21 Gradle assembleDebug 与 `git diff --check` 全部通过。 |
| Android debug APK | PASS | Manifest 为 `1.0.32` / versionCode `33`；APK Signature Scheme v2 验证通过，原始与副本 SHA-256 均为 `74DC01F9DC072D81550746791A0B71E6F3A612ABBAE9873B7430E14EA7957470`。 |
| Android 真机 smoke | NOT VERIFIED | `adb devices -l` 无连接设备；未将浏览器交互结果冒充真机验证。 |

## Phase 5B Oxime Electrolyte Template & Quick Modification

| 验收项 | 状态 | 证据 / 说明 |
| --- | --- | --- |
| Settings 母版管理 | PASS | Settings → 实验与计算实测存在“电解液母版”；固定四项均可编辑名称与完整文本，不提供删除。编辑第二母版后保存成功并显示 future-only 提示。 |
| 默认与快速派生 | PASS | 切换到 Oxime 后实测默认使用已修改的第二母版；选择第一母版后可将当前文本从 `0.1 M NaNO₂` 改为 `0.2 M NaNO₂`，不回写母版。选择 Sheet 同时提供四母版与自定义输入。 |
| 历史隔离与计算边界 | PASS | Record 继续只保存 `experimentalConditions.electrolyte` 实际字符串；专项测试确认修改母版后历史 Record 原值不变。母版未进入计算函数、Record Detail 或 Records ViewModel。 |
| 恢复默认 | PASS | 实测二次确认明确“不修改当前草稿或任何历史实验记录”；确认后第二母版恢复为 `0.5 M NaOH + 0.5 M NaNO₂ + 60 μL CYC`。 |
| Backup / 旧数据兼容 | PASS | 完整 JSON Backup 往返保留四母版；旧备份或无效母版结构回退默认四项，原有 Record/Export/Insights 电解液链路保持不变。 |
| 360 / 393 / 412px | PASS | Settings 母版编辑页与 Calculate 电解液选择/修改区实测 `scrollWidth < innerWidth`；卡片、textarea、选择按钮和输入框右边界均在 viewport 内。 |
| 自动与构建验证 | PASS | `npm test` 26 files / 215 tests、Lint、Web/Mobile build、Capacitor sync、JDK 21 Gradle assembleDebug 与 `git diff --check` 全部通过。 |
| Android debug APK | PASS | Manifest 为 `1.0.31` / versionCode `32`；APK Signature Scheme v2 验证通过，原始与副本 SHA-256 均为 `5E2E36BA18595CB1730B6F64F727A3BF88B64B9A4D0DFC0CD24110EFB19862C3`。 |
| Android 真机 smoke | NOT VERIFIED | `adb devices -l` 无连接设备；未将浏览器交互结果冒充真机验证。 |

## Phase 5C Record Card Visual Coding

| 验收项 | 状态 | 证据 / 说明 |
| --- | --- | --- |
| 颜色来源 | PASS | collapsed Record 卡片通过 `reactionAccentColor` 注入 `--record-template-color`，直接复用对应 Reaction Template 的 `accentColor`，未新增独立颜色配置。 |
| Reaction / FE / Yield 编码 | PASS | Reaction 标签使用模板色 100%；FE 与 Yield 数值通过 `color-mix(in srgb, var(--record-template-color) 80%, var(--text))` 使用约 80% 模板色；指标标签与单位仍为原有 muted 色。 |
| 多模板区分 | PASS | 生产构建实测 Oxime 为 `#B88332`、NH₃ 为 `#2F8F83`；同一卡片 Reaction、FE、Yield 颜色关联一致，不同模板保持可辨识。 |
| 作用域隔离 | PASS | 颜色变量仅设置在 collapsed Records 卡片；Record Detail 实测变量为空，结果正文仍为 `rgb(17, 17, 17)`。Calculate、Insights、数据模型、数据库与计算过程均未接入该变量。 |
| 360 / 393 / 412px | PASS | 三宽度生产构建实测无横向溢出；卡片层级、指标排列、FE 不换行与电解液行布局均保持现状。 |
| 自动与构建验证 | PASS | `npm test` 26 files / 212 tests、Lint、Web/Mobile build、Capacitor sync、JDK 21 Gradle assembleDebug 与 `git diff --check` 全部通过。 |
| Android debug APK | PASS | Manifest 为 `1.0.30` / versionCode `31`；APK Signature Scheme v2 验证通过，原始与副本 SHA-256 均为 `CC54819826FE664E4A679C9A0DA488DA09FA15C7AA532AD507785CA3794FD053`。 |
| Android 真机 smoke | NOT VERIFIED | `adb devices -l` 无连接设备；未将浏览器交互结果冒充真机验证。 |

## Phase 5B Oxime Electrolyte Metadata

| 验收项 | 状态 | 证据 / 说明 |
| --- | --- | --- |
| 数据边界与计算隔离 | PASS | 元数据仅位于 `experimentalConditions.electrolyte`；不进入模板、标曲或计算函数。旧记录不补写，NH₃ 无输入 UI 且导出为空。 |
| Calculate 输入与连续实验 | PASS | 优化版生产构建实际确认四个带化学下标的预设与 Custom；选择 `0.1 M NaNO₂` 后文本框直接改为 `0.2 M NaNO₂` 并按修改值保存。“下一个电位”继续携带同一条件。 |
| Records / Detail | PASS | 实际保存记录 collapsed 的条件行仅为 `-1.1 V · 250 C · 35005 s`，电解液为独立第二行；详情“原始数据”显示同一修改值，未增加卡片层级。 |
| Insights | PASS | Filters 为 Reaction/Material、Date/Electrolyte 两排；只在 Oxime 显示，精确筛选命中保存记录；Comparison Context 显示 `1 种电解液条件 · 1 条有效记录`。 |
| Export / Backup | PASS | CSV/XLSX 增加 Electrolyte 列；专项测试确认 Oxime 原值、NH₃ 空白及完整 JSON 往返保留字段。 |
| 360 / 393 / 412px | PASS | 优化后的可编辑文本、两行 collapsed Record 与 Record Detail 均实测 `scrollWidth <= innerWidth`；条件/电解液行 DOM 与垂直位置分离，长值按可用宽度换行。 |
| 自动与构建验证 | PASS | `npm test` 26 files / 210 tests、Lint、Web/Mobile build、Capacitor sync、JDK 21 Gradle assembleDebug 全部通过。 |
| Android debug APK | PASS | Manifest 为 `1.0.29` / versionCode `30`；APK Signature Scheme v2 验证通过，原始与副本 SHA-256 均为 `641CF53FF64BF25AB858383B34CDAE2804744C5D052E5182445C97F2CBA86839`。 |
| Android 真机 smoke | NOT VERIFIED | `adb devices -l` 无连接设备；未将浏览器交互结果冒充真机验证。 |

## Phase 5A Experiment ID & Filename Helper

| 验收项 | 状态 | 证据 / 说明 |
| --- | --- | --- |
| 编号生成与并发 | PASS | `experimentIdentity` 覆盖空日、同日递增、缺号取最大值、次日重置和本地日期；真实 Dexie 并发事务生成 `20260823-01/02`，v6 唯一索引拒绝重复。 |
| 稳定性与旧记录 | PASS | `buildUpdatedRecord` 与 revision 快照保留现有 Experiment ID；恢复逻辑优先保留当前编号；旧 Record 不迁移补号且详情显示 `—`。 |
| 推荐文件名 | PASS | 实际详情生成 `Bi-Ce_1-1_Long_Material_Alpha_Beta_Gamma_-0.8V_NO3RR_20260823-01`；非法字符清洗、动态材料/电位更新与无编号回退均有测试。 |
| 复制交互 | PASS | 浏览器实际点击“复制实验编号/推荐文件名”，剪贴板分别读回完整 ID 与文件名；失败路径返回轻量 Toast，不引入新依赖。 |
| 360 / 393 / 412px | PASS | 长文件名分别自然换行，三宽度 `documentElement.scrollWidth <= innerWidth`，复制按钮右边界均在 viewport 内；Record Detail 和 collapsed card 无新增横向溢出。 |
| Backup / Export | PASS | JSON 往返保留 Experiment ID 并在写库前拒绝重复；CSV 与真实 XLSX 在 Record ID 后增加 Experiment ID，Legacy 导出空白。 |
| 自动与构建验证 | PASS | `npm test` 25 files / 205 tests、Lint、Web build、Mobile build、Capacitor sync、JDK 21 Gradle assembleDebug 全部通过。 |
| Android debug APK | PASS | Manifest 为 `1.0.27` / versionCode `28`，APK Signature Scheme v2 验证通过，原始产物与副本 SHA-256 一致。 |
| Android 真机 smoke | NOT VERIFIED | `adb devices -l` 无连接设备；未将浏览器交互结果冒充真机验证。 |

## Oxime Dual-Peak Final Acceptance

| 验收项 | 状态 | 证据 / 说明 |
| --- | --- | --- |
| 360px Calculation / Calibration | PASS | Mobile production build 实际浏览器验收；双峰按钮无文字截断或重叠，单积分输入正常，标曲摘要/详情/编辑表单均无横向溢出。 |
| 393px Calculation / Calibration | PASS | 页面 `scrollWidth = clientWidth = 378px`；峰位按钮、方程、R² 与编辑字段无 clipping。 |
| 412px Calculation / Calibration | PASS | 页面 `scrollWidth = clientWidth = 397px`；双峰标曲区分清楚，控件和卡片无横向溢出。 |
| 峰位切换交互 | PASS | 输入 `0.08748` 从 1.35 ppm 切至 1.95 ppm 后积分保持；FE 从 5.43% 即时更新为 16.51%，结果区保持既有结构。 |
| Android debug build | PASS | JDK 21 + Gradle 8.14.3，最终 `assembleDebug --no-daemon` 成功；APK `1.0.25` / versionCode `26`，APK Signature Scheme v2 验证通过。 |
| Android 真机 | NOT VERIFIED | 本轮未连接 Android 设备；不影响浏览器三宽度验收与 APK 构建结论。 |

## Global

| 契约 | 状态 | 证据 / 说明 |
| --- | --- | --- |
| 固定顶部安全区由页面外壳单独拥有 | PASS | `--app-top-safe-space: 32px` 与 `.app-shell` 统一处理；`.app-shell::before` 在滚动时遮住系统栏保护带，页面不重复增加顶部 padding。 |
| Global Page Header 垂直节奏统一 | PASS | Calculate、Records、Insights、Settings、Record Detail 共用 `.page-header`；360×800 实测顶部为 42px（32px Safe Area + 10px offset），Header 边界到 First Content 均为 22px。 |
| 内容为底部导航和原生底部 inset 预留空间 | PASS | `.app-shell` bottom padding 包含 `--nav-height` 和 `--native-safe-area-bottom`。 |
| 常规卡片使用克制圆角 | PASS | `.card` / `.settings-group` 使用 `--radius-card: 18px`；Sheet、Pill 和 BottomNav 使用独立 token。 |
| 真机不存在安全区/导航遮挡 | NOT VERIFIED | 当前无可用 ADB 设备，未做几何截图验证。 |

## Calculate Page

| 契约 | 状态 | 证据 / 说明 |
| --- | --- | --- |
| 单一实验输入外卡与内部分隔检测区 | PASS | `CalculatePage` 使用 `.input-card`、`.input-section-divider`、`.detection-section`。 |
| 保存操作不覆盖内容 | PASS | `.save-dock` 已处于普通文档流。 |
| Calculate 时间仅显示秒 | PASS | 页面只渲染秒数输入与单位 `s`，ViewModel 不再输出 `timeDisplay`；360×800 mobile production build 确认 5400 不再附带小时/分钟提示。 |
| 主页面操作顺序 | PASS | 主页面不存在“下一电位”；DOM 顺序为 `.detection-section` 后接单一“清空”操作。 |
| 催化剂选择与自由输入 | PASS | 自定义 combobox 在 focus 后于输入框下方展开，支持过滤、选择和无匹配自由文本；旧横向 `.quick-chips` 已删除。 |
| 保存后 Next Action Sheet | PASS | 实际交互确认仅渲染“下一个电位”“清空”“查看记录”3 项；下一个电位保留材料/时长并清空电位/电荷/检测信号。 |
| 真机时间和交互排版正确 | NOT VERIFIED | 尚无 Android 真机回归。 |
| NO₂⁻ 展示真实 FE 与产率 | PASS | `ResultCard` 使用 `nitriteSummary` 的 FE、`yieldRateMean`、`yieldRateSD`、`yieldUnit`。 |
| 单一结果块与分析物指标层级 | PASS | `ResultCard` 只渲染一个 `.result-card`；分析物使用 `.analyte-result-section` 与统一小标题，指标小标签为“法拉第效率 / 产率”，不再生成 `.product-result-card`。360×800 浏览器确认双分析物为 1 个结果卡、2 个分区、0 个嵌套结果卡且无横向溢出。 |
| 高级参数按分析物模块保存 | PARTIAL | 主产物与 NO₂⁻ 草稿/保存路径已分开；尚未有交互级自动测试或真机验证。 |
| 高级参数“修改”文字层级 | PASS | `.advanced-edit-action` 使用普通无边框/透明背景文字操作；浏览器计算样式为 `font-weight: 850`、`border-style: none`、`border-radius: 0`。 |
| NH₃ / NO₂⁻ 检测输入互不重叠 | PASS | `.detection-section > .form-list` 使用 12px 正常流间距；浏览器窄屏几何回归确认两个检测卡片边界分离。 |
| NO₃⁻→肟 + NH₃ 附加分析物 | PASS | 通用 `additionalAnalytes[]` 承载 NH₃ 输入；复用 NH₃ 标曲、NO₃⁻→NH₃ 的 n=8 与既有产率公式。360×800 生产构建确认“NH₃ 吸光度”、独立高级参数及单一 ResultCard 的 Oxime + NH₃ 双结果。 |

## Records Page

| 契约 | 状态 | 证据 / 说明 |
| --- | --- | --- |
| 紧凑筛选与共享材料筛选 | PASS | `RecordsPage` 引用 `MaterialFilter`；默认 filters 清空 query。 |
| 记录筛选在 Android 窄屏无溢出 | NOT VERIFIED | 缺少真机和视觉回归环境。 |
| 记录来源可解析或明确缺失 | PASS | `resolveSourceRecord` 已有自动测试覆盖 available/none/missing。 |

## Record Detail

| 契约 | 状态 | 证据 / 说明 |
| --- | --- | --- |
| 重复数据为分隔行 | PASS | `.replicate-detail-row` 使用底部分隔线、透明背景、无圆角卡片。 |
| 参数快照显示主产物及 NO₂⁻ 电子数 | PASS | 详情生成 `{productLabel} 采用电子数`，并在启用 NO₂⁻ 时生成 NO₂⁻ 对应行。 |
| 来源浏览按详情栈逐级返回 | PASS | `openSourceRecordDetail` / `backFromRecordDetail` 覆盖普通返回、B→A、C→B→A 与 missing source；页面调用同一逻辑。 |
| 仅一个可见“检测数据与计算结果”主区 | PASS | 两个 `false && (...)` legacy JSX 块已删除；五种合法结果场景的 SSR 契约测试均只渲染一个主区。 |
| 分析物标题样式统一 | PASS | 详情 NH₃、NO₂⁻ 与肟结果分区复用 `.analyte-section-heading`；360×800 浏览器确认 NH₃/NO₂⁻ 均为 14px / 850 字重且标题内无徽章。 |
| 详情操作区不与全局新建按钮重叠 | PASS | `.detail-actions` 回归普通文档流，`.detail-page` 为浮动新建入口预留 76px 独立尾部空间。 |
| NO₃⁻→肟 + NH₃ 历史详情 | PASS | 保存、刷新后详情仍显示 Oxime + NH₃；NH₃ 快照显示 n=8、保存时标曲与独立稀释倍数。旧 Oxime 测试确认不补零、不补默认 NH₃。 |

## Global Feedback

| 契约 | 状态 | 证据 / 说明 |
| --- | --- | --- |
| 保存成功 Toast 位于顶部安全区下方 | PASS | Toast 仍由 App Shell 单一管理，位置调整为 `32px + 24px`，不进入系统栏。 |

## 本轮修复历史（2026-08-22）

### Phase 4C Records Collapsed Summary Redesign

Status: **PASS（源码 / 自动测试 / 360、393、412px 浏览器） / NOT VERIFIED（Android 真机）**

- Collapsed contract：卡片只渲染名称、状态、Reaction、电压、电荷、主检测输入、Reaction 主产物 FE/Yield 与 created time；电解时间、副产物 FE、FE 合计和“已修改”附加标签已移除。
- Resolution：主产物读取 Record parameter snapshot 中 template product，检测标签读取 product + signal type；统计只复用保存记录的 mean/SD/n 与 result summary，不新增计算。
- Responsive：长名称实测 ellipsis，状态标签保持；360/393/412px 的 body scrollWidth 分别等于 360/393/412，卡片 scrollWidth 不超过自身宽度，FE/Yield 双列稳定。
- Detail regression：实测点击同一记录后仍显示 5400 s、600 C、两条检测平行、完整 FE/Yield、计算追溯、修订历史和原操作；返回 Records 后 collapsed 摘要恢复。`RecordDetailPage` 未修改。
- Engineering verification：`npm test`（24 files / 185 tests）、`npm run lint`、`npm run build`、`npm run build:mobile`、Capacitor sync、Java 21 `assembleDebug` 与 `git diff --check` 均通过；APK 为 `1.0.25`（versionCode 26），v2 签名验证通过。
- Android device：`adb devices -l` 无设备，真机 collapsed/详情视觉与点击回归为 **NOT VERIFIED**。

### Phase 4A Data Integrity & Traceability

Status: **PASS（源码 / 自动测试 / 360×800 浏览器 / Android 构建） / NOT VERIFIED（Android 真机）**

- Snapshot contract：新 Record 在写入前由单一 builder 生成 `CalculationSnapshot v1`，复用实际 input、parameter 和 saved outputs；Record 与创建 Revision 仍在同一 Dexie 事务中写入。
- Historical integrity：专项测试确认旧 Record 的 electron number、FE 和 Yield 在当前模板参数变化后不变，新 Record 使用变化后的参数；Insights Summary 与 Raw Records 读取 saved results。
- Source traceability：派生 Record 同时保留 live ID 和历史 `SourceSnapshot`；来源重命名不改变历史标题，来源软删除后解析为 missing，Record、结果和快照保持。
- Legacy：Dexie v5 不为旧 Record 补写或伪造 `calculationSnapshot`；详情显示旧版说明并继续展示原有数据。
- Browser verification（360×800）：新 Record 显示快照完整、电子数 8、公式 `electrocatalysis-core-v1`、schema v1；派生 Record 显示当前来源和历史来源，计算参数默认折叠且无横向溢出。
- Navigation：实测 Insights → Raw Record → Source → Back → Record → Back → Insights，反应筛选和 Raw 展开状态恢复，月度明细为 0。
- Engineering verification：`npm test`（23 files / 175 tests）、`npm run lint`、`npm run build`、`npm run build:mobile`、Capacitor sync、Java 21 `assembleDebug` 与 `git diff --check` 均通过；APK manifest 为 `1.0.23`（versionCode 24），v2 签名验证通过。
- Android device：当前未连接设备，真机状态为 **NOT VERIFIED**。

### Phase 3G Insights Traceability & Information Density Refactor

Status: **PASS（源码 / 自动测试 / 360×800 浏览器 / Android 构建） / NOT VERIFIED（Android 真机）**

- Information hierarchy：Insights 固定为 Filters → Comparison Context → Summary → Core Insight → Raw Records；月度明细及其专用 ViewModel 字段已删除，没有新增第二套页面状态或计算入口。
- Comparison context：单材料和全部材料均由 `buildInsightsViewModel` 输出反应、材料、时间范围、有效记录数及紧凑说明；“全部时间”作为正式时间筛选进入同一日期过滤链。
- Summary / headline：概览保持单一 Card、6 个 cells、2×3，cells 无独立卡片视觉；单材料标题指向最佳电位，全部材料标题指向最佳材料，均直接使用既有 FE 聚合结果，未改变 FE、产率、同电位聚合或排名定义。
- Core insight：单材料仅保留 FE-电位图（含 Error Bar）与 Calendar；全部材料仅保留材料排名，不渲染 Calendar 或单材料电位图。月度明细、月度分组和实验数量图均不再出现在页面层级中。
- Raw records：独立区默认折叠；选择材料排名后展开对应最佳电位记录。360×800 实测行高 48px，整行可点击并显示日期、电位与 FE；无横向溢出。
- Traceability：Raw Record 复用共享 `RecordDetailPage` 与 `useRecordDetailNavigation`。浏览器实测 Insights → C → source B → source A → back B → back C → back Insights，反应、材料、时间范围、模式、Raw 展开状态均恢复；直接详情返回时滚动位置由 `859.33px` 精确恢复为 `859.33px`。Records → Detail → Records 路径未受影响。
- Browser verification（360×800 mobile production build）：单材料为 6 个 Summary cells、1 个 FE 图、Error Bar、1 个 Calendar、0 个排名；全部材料为 6 个 Summary cells、1 个排名、0 个 Calendar；Raw Records 默认 `aria-expanded=false`，展开后 3 行，页面无月度明细或横向溢出。
- Engineering verification：`npm test`（22 files / 169 tests）、`npm run lint`、`npm run build`、`npm run build:mobile`、Capacitor sync、Java 21 `assembleDebug` 均通过；APK manifest 为 `1.0.22`（versionCode 23），v2 签名验证通过。
- Android device：`adb devices -l` 无设备，真机视觉、安全区和返回链状态为 **NOT VERIFIED**。

### Global Page Header Spacing Fix

Status: **PASS（源码 / 自动测试 / 360×800 浏览器 / Android 构建） / NOT VERIFIED（Android 真机）**

- Ownership：新增共享 `--page-header-top-offset: 10px`、`--page-header-content-gap: 22px` 与 `.page-header`；正文没有新增 top padding/margin，也未使用负 margin 或 `translateY`。
- Safe Area：`--app-top-safe-space: 32px`、`.app-shell` padding、固定保护层高度与 owner 均未修改；详情 sticky Header 使用同一个 10px Header offset，滚动 800px 后停在 42px，保护层仍为 32px。
- Browser verification（360×800）：Calculate / Records / Insights / Settings / Record Detail 的 Header top 均为 42px，Header 外框到 First Content 均为 22px；所有检查页面无横向溢出。
- Regression：标题字号、字重、右侧操作、详情按钮、卡片内部结构、BottomNav 与底部预留均未修改。
- Engineering verification：`npm test`（21 files / 165 tests）、`npm run lint`、`npm run build`、`npm run build:mobile`、Capacitor sync、Java 21 `assembleDebug` 均通过；APK manifest 为 `1.0.21`（versionCode 22），v2 签名验证通过。
- Android device：`adb devices -l` 无设备，真机视觉状态为 **NOT VERIFIED**。

### Settings Page Information Architecture Refactor

Status: **PASS（源码 / 专项测试 / 360×800 浏览器） / NOT VERIFIED（Android 真机）**

- Home：四个分组、五个统一入口、4 个轻量 list surfaces、0 个 legacy `.settings-group`，无横向溢出。
- Templates：四模板完整；详情为反应定义 / 电子转移数 / 默认高级参数。NO₃⁻→NH₃ 实测电子区 0 input / 0 button，模板详情标曲字段 0。
- Defaults：取消后重新进入仍为原值；保存 500→400 后新切换模板使用 400。单模板恢复需确认并恢复 future default；当前草稿通过 parameter overrides 保留更新/恢复前值。
- Standard Curves：只调整首页入口；生产构建仍显示原“方程约定”、手动新增、由标准点拟合、3 类曲线入口，页面无溢出。
- Data / Advanced / About：备份、导入、导出、回收站说明、存储信息、单模板恢复、UI reset 确认、诊断以及 version/build 均可达。
- Safety：纯函数测试确认 electron number、standardCurveId、历史 Snapshot/Revision 与 Curve collection 不被模板 default update/restore 修改；UI reset key 白名单不含业务表。
- Engineering verification：`npm run test`（21 files / 163 tests）、`npm run lint`、`npm run build`、`npm run build:mobile`、Capacitor sync、Java 21 `assembleDebug` 均通过；发布构建递增为 `1.0.20`（versionCode 21）。
- Android device：当前无 ADB 设备，真机状态为 **NOT VERIFIED**。

### Phase 3F Records Filter & Insights Summary Consolidation

Status: **PASS（源码 / 自动测试 / 360×800 浏览器） / NOT VERIFIED（Android 真机）**

- Records：四个控件为 2×2、同宽约 156.3px、同高 48px、同 padding 11px、同 radius 13px；默认摘要正确。长材料名使用约 12.24px、单行 hidden + ellipsis，页面无横向溢出。
- Records semantics：材料/反应/时间/排序仍使用原 state、filter、sort 和 clear reducer；ViewModel 新增四个 display labels，自定义日期压缩为 `MM/DD–MM/DD`。
- Insights：实验数量图表、专用标题和 ViewModel `dailyCounts` 页面映射已删除；FE 电位图、Error Bar 和 Phase 3E 排名保持。
- Summary：单一“数据概览”Card、6 个 cells、2×3；cells 无独立背景/圆角/阴影。单材料与全材料均实测 1 Card / 6 cells，实验数量标题 0 个；全材料仍为 3 个排名、0 个 Calendar。
- Engineering verification：`npm run test`（20 files / 157 tests）、`npm run lint`、`npm run build`、`npm run build:mobile`、Capacitor sync、Java 21 `assembleDebug` 均通过；APK manifest 为 `1.0.19`（versionCode 20）。
- Android device：当前 ADB 无设备，真机状态为 **NOT VERIFIED**。

### Phase 3E Insights All-Materials Comparison

Status: **PASS（源码 / 自动测试 / 360×800 浏览器 / Android 构建） / NOT VERIFIED（Android 真机）**

- Mode：`buildInsightsViewModel` 单一入口输出 `single-material` / `all-materials`；全部材料不渲染 Calendar 或单材料电位图。
- Ranking：复用既有同电位聚合 key、record-level mean 与 sample SD，按 `material → potential → mean primary FE → max mean FE` 取最佳电位，再按 mean FE 降序、材料名确定性排序。
- Traceability：排名项显示最佳 FE、电位、n，n=1 不显示 SD；单次展开只列最佳电位 Raw Records。
- Browser verification（360×800 mobile production build）：3 个材料排名、0 个 Calendar、展开 1 条最佳电位记录、长材料名无横向溢出；切换单材料后为 1 个 Calendar、1 个 FE 电位图、0 个排名。
- Engineering verification：`npm run test`（20 files / 156 tests）、`npm run lint`、`npm run build`、`npm run build:mobile`、Capacitor sync、Java 21 `assembleDebug` 均通过。
- Android device：ADB 列表为空，真机状态为 **NOT VERIFIED**。

### Phase 3D NO₃⁻ → Oxime NH₃ Functional Extension

Status: **PASS（源码 / 自动测试 / 浏览器 / Android 构建） / NOT VERIFIED（Android 真机）**

- Domain：新增通用 `additionalAnalytes[]` 输入/结果和 `additionalAnalyteSnapshots[]` 快照；现有 NO₂⁻专用字段保持兼容，Dexie schema、Backup schemaVersion 和 revision 顶层结构不变。
- Calculation：NH₃ 使用现有 NO₃⁻→NH₃ 模板的电子数 `n=8`、氨标曲语义和 `mg-N·h⁻¹·cm⁻²` 产率公式；Oxime 继续走原计算链。
- Browser verification（360×800 mobile production build）：NO₃⁻→肟可添加唯一“NH₃ 吸光度”；ResultCard 为 1 个外卡并显示 Oxime + NH₃，无横向溢出。NH₃ 稀释倍数由 500 改为 250 后，Oxime 保持 `138.06% / 53.97`，NH₃由 `533.51% / 19.35` 变为 `266.75% / 9.68`。
- Persistence：保存并刷新后，记录详情仍显示 Oxime + NH₃；NH₃ 参数快照为电子数 8、NH₃ 吸光度标曲和稀释倍数 250。
- Compatibility：专项测试覆盖无 NH₃ 旧行为、双分析物、曲线/稀释/FE/产率、Oxime 不变、快照、详情、备份/草稿往返和旧记录不补 NH₃。
- Engineering verification：完整测试、Lint、Web/Mobile 构建、Capacitor sync 和 Java 21 `assembleDebug` 均通过；本阶段发布包递增为 `1.0.18`（versionCode 19）。
- Android device：`adb devices -l` 无设备，真机状态为 **NOT VERIFIED**。

### Phase 3C Result Hierarchy & Analyte Heading Cleanup

Status: **PASS（源码 / 自动测试 / 浏览器 / Android 构建） / NOT VERIFIED（Android 真机）**

- ResultCard：NH₃、NO₂⁻ 与环己酮肟继续由 `buildCalculateViewModel` 提供数据；统一放入一个结果外卡，分析物使用紧凑小标题，FE/产率使用小标签，不再嵌套分析物结果卡。
- Advanced：“修改”为普通文字操作并加粗，无胶囊、边框、背景或大型按钮外观。
- Record Detail：检测结果中的 NH₃、NO₂⁻ 与环己酮肟复用计算结果的分析物标题类，无新增徽章；参数快照标题保持原有结构。
- Calculation regression：仅修改展示标签与 DOM/CSS 结构，未改计算模块、公式或结果字段；完整测试 19 files / 147 tests 通过。
- Browser verification（360×800 mobile production build）：双分析物为 1 个 `.result-card`、2 个 `.analyte-result-section`、0 个 `.product-result-card`，无横向溢出；“修改”字重 850 且无边框/背景；详情 NH₃/NO₂⁻ 标题均为 14px / 850，标题徽章数为 0。
- Engineering verification：`npm run test`（19 files / 147 tests）、`npm run lint`、`npm run build`、`npm run build:mobile`、`npm run android:sync`、Java 21 `assembleDebug` 均通过；debug APK 为 `1.0.17`（versionCode 18）。
- Android device：`adb devices -l` 无设备，真机状态为 **NOT VERIFIED**。

### Phase 3B Calculate Input & Interaction Cleanup

Status: **PASS（浏览器） / NOT VERIFIED（Android 真机）**

- Time：Calculate 仅显示秒数输入与 `s`，移除额外 `formatDuration` 展示；内部 seconds 语义与计算未修改。
- Main actions：删除主页面“下一电位”，将唯一“清空”移动到全部检测输入之后。
- Catalyst：原生 datalist 和横向候选条替换为可聚焦/搜索/选择的输入框下拉；保留列表外自由输入，并兼容旧草稿 `catalystName` 缺失。
- Saved Sheet：删除“同条件再做”，文案收敛为“下一个电位”“清空”“查看记录”三个操作。
- Browser verification（360×800 mobile production build）：下拉位于输入框下方 8px、候选可选择、无匹配自由输入可保留；主操作 DOM 顺序正确；保存后 Sheet action count 为 3；下一个电位执行后字段为 `[材料, 空电位, 原时长, 空电荷, 空检测]`。
- Engineering verification：`npm run test`（19 files / 147 tests）、`npm run lint`、`npm run build`、`npm run build:mobile`、`npx cap sync android`、Java 21 `assembleDebug` 均通过。
- Android device：当前无 ADB，状态仍为 **NOT VERIFIED**。

### Phase 3A Global Layout & Overlap Stability

Status: **PASS（浏览器） / NOT VERIFIED（Android 真机）**

- Safe Area：App Shell 保持唯一 32px 初始顶部空间，并新增固定背景保护层，滚动内容不再穿入系统顶栏；详情 sticky topbar 停靠在保护层下方，未给页面叠加第二套 padding。
- Calculate：NH₃ 与 NO₂⁻ 检测卡片使用 12px 正常流间距，不再边界贴合。
- Record Detail：底部操作栏取消 sticky 覆盖层，恢复普通文档流；详情尾部为全局“新建实验”按钮保留独立空间。
- Toast：全局保存提示由安全区下方 12px 调整为 24px。
- Browser verification（360×800 mobile production build）：检测卡片间距 `12px`；详情操作区与全局新建按钮间距约 `18px`、`overlap=false`；详情 sticky topbar 为 `top: 40px`；保存 Toast 实际顶部为 `56px`。
- Engineering verification：`npm run test`（19 files / 147 tests）、`npm run lint`、`npm run build`、`npm run build:mobile`、`npx cap sync android`、Java 21 `assembleDebug` 均通过。
- Android device：当前未连接真机，状态仍为 **NOT VERIFIED**。

### Phase 2E App Shell 与旧记录复制入口收口

Status: **PASS**

- Root ownership：`ElectroCatalysisApp.tsx` 仅保留启动/错误边界、页面切换、BottomNav、全局 Toast、PWA 安装与联网状态；页面不反向依赖 Root。
- Legacy：删除 Root 的 `StandardCurveEditorPage` 兼容 re-export、`useElectroLab` 中无生产调用的 `updateRecord` / `duplicateRecord` 暴露，以及保存后 Sheet 中“复制本条记录”的旧入口。
- 派生编辑：记录详情仍只通过 `prepareDerivedRecord` 进入 Calculate，并在保存时创建带来源 ID 的新记录；不存在原地编辑页面。
- Visual impact：Safe Area、BottomNav、卡片层级和现有页面结构未修改；“同条件再做”继续清空电荷与检测信号。
- Verification：`npm run test`（147）、`npm run lint` 通过；Android 真机仍为 NOT VERIFIED。

### Global Card Radius

Status: **PASS**

- Before：普通 `.card` 使用 28px。
- After：新增 `--radius-card: 18px`、`--radius-control: 12px`、`--radius-sheet: 24px`、`--radius-pill: 999px`；普通 `.card` 与 `.settings-group` 改用 card token，BottomSheet、确认 Sheet、Pill 与 BottomNav 使用独立 token。
- Verification：`npm run test`（113）、`npm run lint`、`npm run build`、`npm run build:mobile`、`android:sync`、`assembleDebug` 均通过。

### Legacy Record Detail Block

Status: **PASS**

- Evidence：旧渲染代码由字面量 `false && (...)` 守卫，所有模板、旧备份、修订和缺失可选字段均无合法入口。
- Implementation：删除两套 legacy JSX，仅保留 analyte-based `record-analyte-results`。
- Verification：SSR 测试覆盖 NO₃⁻→NH₃、NO₃⁻→NH₃ + NO₂⁻、NO₂⁻→NH₃、NO₃⁻→肟、NO₂⁻→肟；每种情况仅有一个可见结果主区。

### Source Traceback Stack

Status: **PASS**

- Implementation：`openSourceRecordDetail` 仅在来源存在时将当前详情压栈；`backFromRecordDetail` 每次只弹出一层。
- Verification：自动测试覆盖 Records→A→Back→Records、B→A→Back→B、C→B→A→Back→B→Back→C，以及 missing source 不压栈。

## 当前修复优先级

1. **P1：** 连接 Android 真机，对 Phase 3 全链路进行最终视觉与覆盖升级验收。
2. **P2：** 真机核验 NO₃⁻→肟 + NH₃ 输入、高级参数、保存、刷新详情以及旧数据保留。
## 标准曲线管理两态收敛（1.0.38）

| 检查项 | 结果 | 证据 |
|---|---|---|
| 一级信息密度 | PASS | 移除新建按钮 76px 底部外边距；页面按规则、新建、三类卡片自然流排列。 |
| 状态与详情 | PASS | UI 仅使用当前/以往；详情卡仅显示公式、R²、范围和切换动作，无详情新建入口。 |
| 新建与切换 | PASS | 新建默认设为当前，旧当前转为以往；底层事务仍保留历史实验快照。肟按两峰独立切换。 |

## 标曲详情与电解液母版分区（1.0.39）

| 检查项 | 结果 | 证据 |
|---|---|---|
| 标曲详情 | PASS | 当前/以往卡默认紧凑，点击“标曲详情”可展开名称、来源、k/b、单位、日期、质量、备注及标准点；不修改标曲或实验快照。 |
| 电解液分区 | PASS | Settings 先显示 NH₃“暂未启用”占位；未接入计算、草稿、记录、备份或编辑。Oxime 四母版的既有数据链路未改变。 |
| 操作一致性 | PASS | Oxime 恢复默认改为紧凑次级按钮，编辑改为 44px 圆形图标按钮；生产构建在 360/393/412px 下已验收。 |

## 反应归属电解液母版（1.0.40）

| 检查项 | 结果 | 证据 |
|---|---|---|
| 一级从属关系 | PASS | 一级页按 NO₂⁻→肟、NO₃⁻→肟、NO₂⁻→氨、NO₃⁻→氨显示四张反应模板大卡，不平铺子母版。 |
| 二级管理 | PASS | 两张肟卡分别打开各自 Bottom Sheet，四条母版可独立编辑和恢复；旧单组本机数据自动复制到两组。 |
| 计算边界 | PASS | 两种肟计算页只读取所属反应模板母版；两种制氨计算页均无电解液控件，且未启用卡不写入设置或备份。 |

## 单个标曲详情追溯（1.0.41）

| 检查项 | 结果 | 证据 |
|---|---|---|
| 信息层级 | PASS | “标曲详情”展开后默认显示公式、k、b、R² 与适用范围；基础信息保持折叠。 |
| 原始标准点 | PASS | 由标准点拟合的标曲可默认折叠查看全部原始输入点，使用序号 / 浓度 / 信号值三列，空白点与重复浓度以事实标签呈现。 |
| 手动标曲 | PASS | 明确显示“手动输入参数 / 该标曲未记录原始标准点”，不生成空白标准点区域。 |

## 标曲详情去重（1.0.42）

| 检查项 | 结果 | 证据 |
|---|---|---|
| 摘要唯一性 | PASS | 公式、R² 与适用范围仅在标曲卡摘要展示；详情内移除重复公式、k/b、R² 与范围。 |
| 详情职责 | PASS | 展开区只呈现新增追溯信息：拟合标曲的原始标准点或手动标曲的数据来源，以及默认折叠的基础信息。 |
| 数据边界 | PASS | 仅调整 JSX 与样式，不修改标曲拟合、计算、保存结构或历史实验快照。 |

## 标曲详情二级层级与摘要对齐（1.0.43）

| 检查项 | 结果 | 证据 |
|---|---|---|
| 二级层级 | PASS | 数据来源与基础信息均为标曲详情下的同级折叠项，共用轻量左侧缩进轨道，标题和内容同时内收。 |
| 来源内容 | PASS | 手动标曲显示手动输入参数及无原始点说明；拟合标曲显示标准点拟合、点数、线性回归方式和完整原始点。 |
| 摘要对齐 | PASS | 公式下方 R² 与范围分别保留在独立方格中，标签靠左，数值靠右。 |

## 标曲摘要固定行与新建入口顺序（1.0.44）

| 检查项 | 结果 | 证据 |
|---|---|---|
| 摘要固定行 | PASS | 删除 ≤380px 下范围跨整行规则，R² 与范围在所有支持宽度下固定为同一行两个等宽方格。 |
| 新建入口 | PASS | 标准曲线管理首页按规则、NH₃/NO₂⁻/Oxime 产品卡片、新建标准曲线排列。 |
| 数据边界 | PASS | 仅变更布局顺序与响应式样式；创建流程、拟合、计算和历史快照保持不变。 |

## Phase 5G Oxime 电解液对比（1.0.45）

> 执行日期：2026-08-26；环境：Windows 本地 production mobile preview。

| 检查项 | 结果 | 证据 |
|---|---|---|
| 显示边界 | PASS | 仅具体 Oxime 反应 + 单材料 + 全部电解液 + 同电位至少两个有效电解液组时显示。 |
| 信息层级 | PASS | 浏览器实测中位于核心分析之后、原始实验之前；为单一 Card 内文字行，无嵌套 Card 或新图表。 |
| 聚合与切换 | PASS | 复用保存主产物 FE 的同电位 mean / sample SD / n；两个可比电位可用 chip 切换，默认规则与稳定排序通过。 |
| normalized 去重 | PASS | `NaNO₂ / NaNO2`、`μL / µL / uL`、空格和 `+` 差异复用统一 key；历史 Record 和 Snapshot 未改写。 |
| 响应式 | PASS | 360/393/412px 下页面、模块与 selector 均无横向溢出；长电解液可换行，FE 右侧保持对齐，Raw Records 不遮挡。 |
| 自动回归 | PASS | 27 个测试文件 / 232 项测试、lint、Web build、mobile build、Capacitor sync 和 `git diff --check` 全部通过。 |

## 电解液选择器长文本布局（1.0.46）

| 检查项 | 结果 | 证据 |
|---|---|---|
| 共享布局 | PASS | Calculation 母版选择与 Insights 筛选共用 `electrolyte-option-row` / `select-row-copy`；未选中项不保留勾选列。 |
| 紧凑 accessory | PASS | 选中项勾选区固定为 24px，其他项为 0px；不再为普通项保留无效左边距。 |
| 响应式 | PASS | 360/393/412px 实测无横向溢出；Calculation 首条母版 360px 单行，真正超长文本自然换行，主文本与副标题左对齐。 |

## Phase 7E 授权覆盖（2026-10-01）

本节覆盖旧规格中与 Phase 7E 冲突的信息层级冻结约束；其余颜色、间距、数据及交互规则继续有效。

- 本轮授权移除日历、独立原始实验卡和深层 FAB；新增组内实验入口及详情新层级。
- 数据/科学冻结继续有效，仅可靠性判定改为 FE 极差。记录卡内部样式冻结；详见 PHASE_7E_PRODUCT_INFORMATION_ARCHITECTURE_REPORT.md。

## Phase 7E UI 一致性补充（2026-10-01，覆盖冲突旧约定）

执行依据：`docs/DESIGN.md` 的 Phase 7E Supplement。共享展开行默认卡片底色，仅展开高亮，分隔线由容器唯一负责；单材料主层只展示最佳完整条件 Mean FE，其他条件下沉展开；所有检测卡平行数和附加操作在底部同一动作区；详情单次结果与聚合结果只隔一条线，不重复产物标题；计算主卡不展示 FE 极差说明，但判断及深层明细保留。Records 数量上下外部间距为 10.5 px，内部卡片冻结。

回归证据：`src/tests/phase7eConsistency.test.tsx`、`src/tests/phase7eWorkflow.test.ts`；阶段记录见 `docs/PHASE_7E_UI_CONSISTENCY_REFINEMENT_REPORT.md`。

## Phase 7D IME 授权补充（2026-10-01）

覆盖旧 SystemBars sole-provider 与可视 viewport 底部锚点约定：应用 AndroidImeViewport 唯一提供持久 safe area，SystemBars inset handling 禁用，全窗口 adjustNothing。IME 仅作用于内容 reveal；底部导航 computed bottom/y 在模拟 IME 前后不变。短 Sheet 临时增高、长 Sheet body 独立滚动；safe token 不变，不重复叠加安全区。Web/iOS installer 无操作。自动化依据 androidIme.test.ts、phase7dInteraction.test.ts；真机保持 NOT VERIFIED，详见 PHASE_7D_ANDROID_IME_BOTTOM_NAV_REPORT.md。

# Settings 页面冻结规格

> CURRENT · 源码核对：2026-10-01（Phase 7G）。文档索引见 [CURRENT_DOCUMENTATION_INDEX](../CURRENT_DOCUMENTATION_INDEX.md)，发布规则唯一入口为 [RELEASE_GOVERNANCE](../RELEASE_GOVERNANCE.md)。

> Status: **FROZEN**
> Last Updated: **2026-09-30**

## 首页信息架构

Settings Home MUST 使用分组列表，不得将每个入口渲染为独立大 Card：

- 实验与计算：反应模板、标准曲线、电解液母版
- 数据：数据管理
- 高级：高级设置、诊断信息（独立二级页，默认不展开）
- 关于：应用信息

## Reaction Templates

- 模板列表 MUST 覆盖四种现有反应；详情 MUST 分为反应定义、只读电子数、默认高级参数。
- electron number 是固定化学定义，MUST 使用 label-value row 展示；MUST NOT 使用 input、disabled input 或编辑操作。
- 可编辑默认项仅限现有模板字段：电解液体积、电极面积、稀释倍数、电压参比、平行 RSD 阈值及适用的 NO₂⁻默认稀释倍数。
- 保存只影响 future defaults；取消不得写回；当前既有草稿 MUST 保留打开模板详情前的默认参数语义。
- 历史 Record、Snapshot、Revision MUST NOT 被模板默认值更新或恢复操作修改。

## Standard Curves

- 一级管理页 MUST 按“标题 → 坐标与计算规则 → 产品卡片 → 新建标准曲线”排列，只显示三类校准配置的当前版本、公式和以往标曲数量，不默认铺开 k/b 或以往列表。
- “方程约定” MUST 折叠为“标曲计算规则”；“手动新增/标准点新建” MUST 合并为单一“新建标准曲线”，再选择标准点拟合或手动输入。
- 一级页“新建标准曲线”流程 MUST 按“选择标准曲线类型 → Oxime 峰位（仅肟）→ 创建方式 → 既有编辑器”执行，不得先询问创建方式。NH₃、NO₂⁻ 无峰位步骤。
- Oxime 创建流程所选 1.35 ppm / 1.95 ppm MUST 作为新标曲版本峰位传入编辑器，进入编辑器后不得意外回退为 1.35 ppm 或被重复改选。
- 新建标曲保存后 MUST 自动成为对应产品的当前标曲，原当前标曲转入以往标曲；历史实验快照不变。
- 类型详情 MUST 按“标题 → 坐标与计算规则 → 当前标曲 → 以往标曲”纵向排列；详情页不得提供新建入口。
- 单曲线摘要只显示必要版本/峰位、公式、R²、范围与切换操作；详情不得重复公式/k/b/R²/范围。数据来源与基础信息同级且都低于详情一级；按创建方式简述手动输入或真实标准点，基础信息默认折叠。
- UI 状态只使用“当前 / 以往”。同一产品只有一条当前标曲，其余均为以往；“设为当前”可直接切换任一以往标曲。肟按 `1.35 ppm` 与 `1.95 ppm` 分组，各自仅有一条当前标曲。
- 已被实验引用的标曲 MUST NOT 永久删除，只能归档；历史记录继续使用保存时的完整标曲快照，不读取当前参数重算。
- 环己酮肟 MUST 分别维护 `1.35 ppm` 与 `1.95 ppm` 两套标曲；默认定量峰为 `1.35 ppm`。初始参数分别为 `k=0.09107, b=-0.00359, R²=0.9996` 与 `k=0.02979, b=-0.00315, R²=0.9993`。
- 两个峰位 MUST 独立编辑、独立选择各自当前标曲；设置一个峰位的当前标曲不得归档或修改另一峰位。R² 只展示，不参与浓度反算。
- 旧单一肟标曲可作为历史标曲保留，但 MUST NOT 继续作为新计算的正式入口；历史快照不得被补写峰位或重新计算。
- 模板详情 MUST NOT 包含曲线斜率、截距、R²、范围或曲线选择。

## Reaction-owned Electrolyte Templates

- 电解液母版 MUST 位于 Settings → 实验与计算，不新增一级导航；一级页按 NO₂⁻→肟、NO₃⁻→肟、NO₂⁻→氨、NO₃⁻→氨排序，四张大卡分别对应四个计算模板。
- 四种反应 MUST 各自进入二级 Bottom Sheet，独立维护有序母版列表，支持新增、编辑、复制、删除和恢复默认；所属反应固定，不可在编辑器中切换。
- NO₂⁻→氨与 NO₃⁻→氨 MUST 支持管理和 Calculate 选择；分别提供用户指定的 1 条亚硝酸根制氨、5 条硝酸根制氨默认配方，顺序与浓度保持原文，不补造 PBS 浓度。旧安装仅一次追加缺失默认母版，保留自定义、已编辑/隐藏的母版及顺序，不修改当前输入或历史实验。后续备份恢复仍原样保留空列表。
- 母版“恢复默认”MUST 使用紧凑次级按钮；点击卡片主体直接编辑，不保留右侧更多/编辑按钮或中间操作菜单。
- 四组列表、数组顺序、hidden 状态和自定义母版 MUST 使用既有 reaction-keyed 本机离线设置持久化并纳入完整 JSON Backup；旧单组 Oxime 母版只迁移到两组肟，旧两组备份缺失氨组时补空列表。
- 修改或恢复母版只影响对应反应模板以后新建/切换的草稿，不得修改当前草稿或任何历史 Record、Snapshot、Revision。
- 一级页不得平铺子母版；子母版仅在所属反应模板的二级 Sheet 中按体系名称、状态、完整电解液文本、编辑入口排列。
- 名称 MUST 使用小于页面标题的卡片标题字号并完整自然换行；电解液文本不得截断或横向溢出。卡片间距和 padding 应支持手机端连续浏览，但不得牺牲点击目标与可读性。
- 系统默认母版按本反应内置 ID 识别，名称/文本匹配时显示“默认母版”，修改时显示“已自定义”；新增/复制项显示“自定义母版”。系统默认项删除用可选 `hidden` 保存，自定义项真正移除；恢复默认仅重置当前反应默认内容/顺序/隐藏状态，保留 custom。
- 排序 MUST 只更新当前反应数组顺序；桌面/触屏均只通过左侧手柄 Pointer 拖动激活（5px阈值，无长按延迟），主体滑动保持纵向滚动。手柄兼容空格/回车选中、上下方向键排序、Escape退出；不得在菜单保留编辑/上移/下移。删除和恢复默认 MUST 复用 ConfirmSheet 二次确认。
- 卡片内部 MUST 使用32px手柄列+自适应主信息列、6px间距；手柄透明热区扩展至44px宽、至少44px高。右侧无操作列，名称/轻量状态标签优先同排、极端长度自然换行；配方保持13px可读文字及自然换行。
- 编辑 MUST 使用共享BottomSheet紧凑表单：顶部反应上下文+只读已保存状态、母版名称、电解液配方、简短保存说明、取消/保存，最后是分隔线及复制/危险删除操作。不得添加“基础信息/配方内容”重复标题或底部操作长说明；textarea默认3行、最低88px，保留多行及手动扩展。新建项不显示复制/删除。复制仍使用已保存内容，未保存修改不自动写入；删除确认取消保留编辑输入，成功返回所属反应列表。
- 拖动当前卡片 MUST 实时translate3d、无transition，轻微scale1.015；其他卡片140ms让位，释放160ms归位后通过原命令持久化一次。中点阈值附4px死区，边缘48px区使用逐帧渐进滚动，释放/取消/关闭/卸载立即停止。取消不写入，隐藏母版与反应隔离规则不变。

## Data Management

- MUST 迁移现有完整 JSON 备份、校验后导入、实验记录导出。
- MUST 显示回收站入口说明与已删除记录数，复用 Records 的 Trash mode，不建立第二套数据或删除逻辑。
- Storage Info MUST 仅显示记录数、曲线数、模板数、数据库版本与本地存储说明，不做复杂容量分析。

## Advanced Settings

- MUST 分为显示、默认参数、界面与恢复三组；删除不可配置的“数据显示”。显示保留主题切换，仅在 Web/PWA 支持安装且未安装时显示安装操作，原生隐藏；默认参数行仅显示反应简称，点击仍进入既有恢复确认。重置界面偏好放在最后一组。诊断信息不得混入高级设置正文。
- 恢复模板 MUST 二次确认，只重置该模板 future defaults，不修改标准曲线或历史数据。
- 重置 UI preferences MUST 二次确认，只清筛选、排序、展开、主题等界面偏好；MUST NOT 删除 Records、Curves、Template defaults、Snapshots、Revisions 或 Backup data。

## Application Information

- MUST 仅显示版本（version · versionCode）、数据存储、更新说明、开源许可四项。不得重复显示 App 介绍、Build ID、构建信息、运行状态或计算说明。
- version 与 versionCode MUST 与当前源码及 Android 配置一致；Build ID、Git commit、dirty/clean、构建时间、既有计算/Schema/数据库版本、平台与网络统一放在独立诊断页，不新增不存在的数据源。

## 深层导航

- Phase 8B-UI：计算页快捷入口可直接挂载反应模板列表、反应所属电解液列表、分析物/峰位标曲详情，不经过Settings首页；电解液快捷路径以二级页面显示同一列表正文（普通Settings路径仍使用原Sheet）。Back直接回Calculate；内部编辑器先退出编辑再返回Calculate。

- Phase 7E 后 Settings 与 Records 深层页面均 MUST NOT 显示计算器 FAB；只保留正常底部导航、Header 返回与既有 Android Back 层级，不清空计算草稿。

## State Ownership

- 电解液母版二级列表使用共享list Sheet；正式母版编辑表单、备份提示/预览、确认操作使用共享compact Sheet。统一Header、关闭按钮、独立正文滚动与22px+safe-area末尾间距；母版不再提供纯操作菜单，管理正文配方仍自然换行。
- `useSettingsPageState` owns Settings-only section/detail/sheet state，不执行 backup/import/template persistence。
- 业务写入继续由 `useElectroLab` 与 feature/database layer 承担。

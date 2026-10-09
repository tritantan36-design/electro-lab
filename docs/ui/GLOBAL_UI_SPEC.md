# 全局 UI 冻结规格

> 2026-10-09 CURRENT CONTRACT POINTER：标曲局部契约统一以 [CURRENT_CALIBRATION_UI_CONTRACT](../CURRENT_CALIBRATION_UI_CONTRACT.md) 为准。下方冲突的旧标曲布局/创建/范围/规则说明约定为 **superseded / historical**；保留原文，非当前UI变更要求。其他全局安全区、导航、token及命中规则继续冻结有效。

> CURRENT · 源码核对：2026-10-01（Phase 7G）。文档索引见 [CURRENT_DOCUMENTATION_INDEX](../CURRENT_DOCUMENTATION_INDEX.md)，发布规则唯一入口为 [RELEASE_GOVERNANCE](../RELEASE_GOVERNANCE.md)。

> Status: **FROZEN**
> Last Updated: **2026-10-01**
> 适用范围：所有现有页面与后续 UI 修改。与本文件冲突的视觉改动必须先更新本规格和审计。

## 实现入口

2026-10-08标曲交互收口优先覆盖此前局部约定：统一三行摘要、独立详情分流、标题旁轻量新建入口；手动两卡、拟合四模块，不重复结果/标准点/默认行为说明。细则以DESIGN和SETTINGS_PAGE_SPEC的“标曲交互收口”段为准；不改变全局布局、安全区、底部导航及IME所有权。

2026-10-08模板/标曲管理局部覆盖见SETTINGS_PAGE_SPEC与DESIGN的同日约定：两主卡、48px紧凑输入行、44px操作命中、轻量同行指标，不改变全局安全区或导航。

### Insights 视觉层级（2026-10-04）

- 仅Insights的Level B卡片标题复用InsightSectionTitle，16px/850/1.25、标题区到内容12px；数据概览/核心分析/电解液对比同级，页面标题/小标题/字段字号不强行统一。全部材料核心标题在排名卡内；单材料删重复列表标题及coverage行，图表和完整条件语义不变。
- 最佳电位值19px为最大，标签/FE14px次级；电位列表两侧14px/650。比较范围13px灰色标签+右区统一右对齐，无负margin或硬编码横移。此前移除的平行样数量行不恢复。

### Insights 展开实验 UI（2026-10-03）

- 真机反馈更新：展开条件删除平行样数量行，只保留四字段，不改底层n；二级摘要同样8px圆角，13px次级字号，二级记录列表去掉重复顶部线。以下原n展示约定为本次反馈前状态。

- 仅洞察分析项摘要使用8px微圆角高亮，不增加阴影或描边。展开固定为电位、电解液、库伦量、测试时间、平行样数量；复用保存条件及单位formatter，缺值为—。n仍取当前完整条件组，测得电荷/时间不同则逐个列出，不推断或平均。
- 条件区后为浅色1px分割线和“对应实验（实际记录数）”；记录行只显示日期时间、FE、箭头，48px命中区域及原导航不变。删除“其他条件”UI入口，保留原范围的“该电位全部实验”；统计、筛选和分组不变。

### Phase 8B-UI 管理入口（2026-10-02）

- 计算页反应、电解液、主/副分析物标曲选择 Sheet 共用 BottomSheet 的可选 leadingAction；标题继续居中，左侧 Settings2 为21px、44px透明命中区、muted色、8px轻圆角，按压为accent-soft，focus-visible可见。右侧关闭样式及拖动条不变。
- 管理跳转关闭所有选择/高级参数浮层；深层页复用现有设置页面和 Back 控制器，返回计算页恢复入口焦点，不自动重开浮层。不改变安全区、IME、浮层高度/滚动或底部导航。

- 页面外壳与全局变量：`app/globals.css` 的 `:root`、`.app-shell`、`.bottom-nav`。
- 页面切换与顶栏：`src/app/ElectroCatalysisApp.tsx`。
- Android 由应用 `AndroidImeViewport` 唯一提供 `--safe-area-inset-*`（持久 systemBars/navigationBars + cutout 的 CSS px）；`SystemBars.insetsHandling: disable` 防止第二次 parent padding。MainActivity 启用 edge-to-edge / adjustNothing，全窗口 WebView 保持原尺寸。`src/mobile/main.tsx` 首次渲染前设置 runtime 并安装全局 Android 输入 reveal。IME 独立提供 `--app-ime-bottom`，不能写入安全区。

## 冻结契约

- 页面 MUST 使用 `.app-shell` 作为唯一主内容顶部 inset 消费者。Web保留现有32px视觉留白；Android的 `--app-top-safe-space` MUST 为 `var(--safe-area-inset-top, env(safe-area-inset-top, 0px))`：应用 provider 提供真实持久系统栏 inset，显式0有效。显式0优先，不叠加原始WindowInsets、固定状态栏高度或Web视觉留白。Header仅保留10px普通视觉间距。
- Page Header 垂直节奏 MUST 由共享 `.page-header` 单独拥有：`--page-header-top-offset: 10px`，Header 边界到 First Content 为 `--page-header-content-gap: 14px`（本轮缩短8px）；允许范围分别为8–12px与12–16px。一级 `.app-topbar` MUST 使用48px最低高度及flex center对齐标题/操作；无右侧操作也保持此高度，不修改安全区或标题字号。
- Records/Insights 的筛选入口 MUST 复用共享 `FilterChip`，材料选择由 `MaterialFilter` 使用同一入口；默认状态统一44px中性胶囊，已限定用accent-soft及清除X，无独立材料亮白底或记录方框覆盖。
- 页面正文 MUST NOT 再为 Header 到 First Content 叠加 `padding-top` 或 `margin-top`；不得用负 margin、`translateY` 或页面级独立数值修正标题位置。
- 主内容 MUST 保留底部导航高度与原生底部 inset：`--nav-height + 28px + --app-bottom-safe-space`。Android token 为 `var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px))`，显式0优先；Web token为env fallback，不再引用原生物理px或用max叠加第二provider。
- 底部导航 MUST 固定于完整物理窗口底部，仅消费真实 bottom safe area；Android IME 可以覆盖导航，不得隐藏或上移导航。IME 只改变内容可见边界并触发输入 reveal，不得 translate AppShell。键盘关闭时保留当前滚动所需最小正文尾部空间，避免 scroll clamp 跳动。
- 色彩 MUST 使用 `--bg`、`--card`、`--text`、`--muted`、`--accent` 等语义变量；新增硬编码色值仅可用于图表数据色或明确的状态色。
- 字体 MUST 维持系统无衬线栈，正文可读优先；页面标题使用重字重，数值使用清晰的层级。
- 常规卡片 SHOULD 使用克制圆角、细边框和轻阴影；禁止把每个信息行再次包成独立胶囊卡。
- 交互控件 MUST 有明确的正常、禁用和危险状态；危险操作不得只依赖颜色表达。
- UI 文案 MUST 使用已有术语：`实验记录`、`高级参数`、`标曲`、`FE`、`产率`、`NO₂⁻`。不得同页混用同义命名。
- Insights MUST 遵守 `INSIGHTS_PAGE_SPEC.md`：单材料保留电位分析及组内实验入口；全部材料按最佳完整条件 Mean FE 直接排名并可展开实验。所有模式删除日历及独立原始实验卡。
- Settings MUST 遵守 `SETTINGS_PAGE_SPEC.md`：首页使用分组列表；模板电子数只读；标准曲线内部布局与流程保持冻结。

## 禁止项

- 所有Bottom/Select/Filter/Confirm Sheet MUST 复用 `BottomSheet` 外壳：compact默认随内容（上限82dvh/760px），list随内容且上限78dvh/760px；不得指定固定大高度（Android IME 输入期间可临时增高至安全顶部下的可用窗口高度）。拖动条与居中Header在滚动正文外，正文独立纵向滚动，末尾22px加统一 `--app-bottom-safe-space`；Android IME 时改为22px + max(safe bottom, 实测 body 遮挡量)，不得 safe + IME 重复累计。关闭按钮视觉圈32px、触控44px，不改变关闭/确认逻辑。保留既有白底、大圆角、阴影。
- 电解液选择行 MUST 无左侧勾/radio，仅背景表达选中；13px/650字重、最低56px。配方单行，真实溢出仅该文字区域横向滚动并隐藏滚动条；不得让整个Sheet、列表或页面横向滚动。非选择器的电解液正文继续自然换行。
- Calculate 顶部紧凑布局是明确例外：仅 `.calculate-page` 将共享 `--page-header-content-gap` 覆盖为8px；不新增定位补偿，其他页面保持14px，Safe Area不变。
- MUST NOT 在各页面自行处理顶部安全区或为同一区域重复添加 padding。
- MUST NOT 用页面级固定补偿修改 `--app-top-safe-space` 或原生 inset；sticky二级Header仅复用外壳安全位置，不新增布局padding。安全区职责变更须先审计并同步本规格。
- MUST NOT 以 `position: sticky` 将保存操作压在内容、结果或底部导航之上。
- MUST NOT 用虚构的计算结果填充空态；无结果时必须显示空态或输入引导。
- MUST NOT 在未更新本规格、页面规格及审计的情况下改变已冻结的信息层级。

## 弹层键盘与焦点

- 共享BottomSheet负责显式initialFocusRef/首个正文控件/关闭/容器回退焦点、Tab/Shift+Tab循环、焦点containment、关闭后返回trigger及trigger卸载后的安全回退。
- Escape按现有DOM Overlay顺序只调用最上层onClose；busy确认沿用不可中途关闭规则，不改Back Controller。
- FilterChip使用同一视觉胶囊，打开与清除为兄弟button；清除44px热区、明确aria-label、键盘可激活，不冒泡触发打开。

## Android系统返回

- 仅原生Android启用App层的单一Capacitor backButton监听；Web/iOS不注册，不改浏览器history。
- 优先级：最上层Overlay → Editor → Secondary Page → Internal State → Root Exit。一次事件仅调用一个既有关闭/返回回调；根Tab不强制切回Calculate。
- BottomSheet统一注册onClose，Confirm/Select复用同一外壳；设置Header、标曲编辑/详情及实验详情注册既有onBack。未保存输入处理与可见X/返回按钮一致，不另造保存规则。
- React状态提交前150ms内重复Back不重入；监听及UI注册卸载时清理，包括异步注册晚于卸载的情况。不改浮层视觉或添加双击退出、侧滑模拟和Predictive动画。

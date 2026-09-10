# 全局 UI 冻结规格

> Status: **FROZEN**
> Last Updated: **2026-08-22**
> 适用范围：所有现有页面与后续 UI 修改。与本文件冲突的视觉改动必须先更新本规格和审计。

## 实现入口

- 页面外壳与全局变量：`app/globals.css` 的 `:root`、`.app-shell`、`.bottom-nav`。
- 页面切换与顶栏：`src/app/ElectroCatalysisApp.tsx`。
- Android 原生安全区变量：`android/app/src/main/java/cn/minc/electrocatalysislab/MainActivity.java`。

## 冻结契约

- 页面 MUST 使用 `.app-shell` 作为唯一主内容安全区所有者；顶部固定为 `--app-top-safe-space: 32px`，不得再为主内容叠加原生顶部 inset。
- Page Header 垂直节奏 MUST 由共享 `.page-header` 单独拥有：`--page-header-top-offset: 10px`，Header 边界到 First Content 为 `--page-header-content-gap: 22px`；允许范围分别为 8–12px 与 20–24px。
- 页面正文 MUST NOT 再为 Header 到 First Content 叠加 `padding-top` 或 `margin-top`；不得用负 margin、`translateY` 或页面级独立数值修正标题位置。
- 主内容 MUST 保留底部导航高度与原生底部 inset：`--nav-height + 28px + --native-safe-area-bottom`。
- 底部导航 MUST 固定于可视区域底部；主内容、保存区、弹层不得被其遮挡。
- 色彩 MUST 使用 `--bg`、`--card`、`--text`、`--muted`、`--accent` 等语义变量；新增硬编码色值仅可用于图表数据色或明确的状态色。
- 字体 MUST 维持系统无衬线栈，正文可读优先；页面标题使用重字重，数值使用清晰的层级。
- 常规卡片 SHOULD 使用克制圆角、细边框和轻阴影；禁止把每个信息行再次包成独立胶囊卡。
- 交互控件 MUST 有明确的正常、禁用和危险状态；危险操作不得只依赖颜色表达。
- UI 文案 MUST 使用已有术语：`实验记录`、`高级参数`、`标曲`、`FE`、`产率`、`NO₂⁻`。不得同页混用同义命名。
- Insights MUST 遵守 `INSIGHTS_PAGE_SPEC.md`：单材料保留电位分析与日历；全部材料使用最佳主产物 FE 排名且不渲染日历。
- Settings MUST 遵守 `SETTINGS_PAGE_SPEC.md`：首页使用分组列表；模板电子数只读；标准曲线内部布局与流程保持冻结。

## 禁止项

- MUST NOT 在各页面自行处理顶部安全区或为同一区域重复添加 padding。
- MUST NOT 修改 `--app-top-safe-space`、原生 inset 或 App Shell ownership 来移动 Page Header。
- MUST NOT 以 `position: sticky` 将保存操作压在内容、结果或底部导航之上。
- MUST NOT 用虚构的计算结果填充空态；无结果时必须显示空态或输入引导。
- MUST NOT 在未更新本规格、页面规格及审计的情况下改变已冻结的信息层级。

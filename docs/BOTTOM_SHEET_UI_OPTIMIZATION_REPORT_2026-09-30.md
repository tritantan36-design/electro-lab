# Bottom Sheet统一布局优化报告

日期：2026-09-30。依据用户附件，仅调整展示层；保留本轮前工作区已有修改。

## 统一策略

- compact：默认height:auto，无固定最小大高度，随内容收缩；极端内容/低视口仍以上限82dvh/760px保护可达性。
- list：同样内容自适应，上限78dvh/760px，不强制填满最大高度。
- 拖动条和居中标题在滚动正文外。正文min-height:0并overflow-y:auto；末尾22px加native/env底部安全区较大值，避免重复累加安全区。
- Header正文间距6px，拖动条下间距14→6px。关闭图标18px、视觉圈32px、点击区域44×44px。
- 保留白底、大圆角、轻阴影。原来已有auto高度但整个Sheet滚动，本次明确模式并消除外壳重复布局，未宣称删除不存在的固定height。

## 电解液列表

| 项目 | 原规则 | 新规则 |
|---|---|---|
| 主文本 | 14px / 800 | 13px / 650 |
| 副文本 | 12px / 700，间距4px | 12px / 600，间距2px |
| 配方行 | 自动换行增高 | 最低56px，配方单行横向滚动 |
| 选中态 | 浅绿背景，无勾 | 保持浅绿背景，无勾 |
| 操作卡padding | 上下10px | 上下7px，标题/说明间距4→2px |
| 常用母版/分隔线间距 | 4/8px、10px | 2/4px、6px |

横向滚动仅在strong/em文字容器发生，隐藏滚动条，不增加箭头/渐变/提示。短文本无溢出则静态展示。Sheet、Body、Grid显式允许收缩，避免长内容把文字区撑宽。未修改文本、顺序、数量、选中值或回调。

## 修改文件

以下均位于 `D:/GPT/projects/electrocatalysis-lab/`：

- `src/components/shared/BottomSheet.tsx`：compact/list、统一Header/关闭按钮、独立Body；支持现有局部body布局及原scrim标签。
- `src/ui/shared/InteractionPrimitives.tsx`：ConfirmSheet复用compact；SingleSelectSheet复用list，保留确认/取消、onSelect返回false行为及选择指示控制。
- `src/components/filters/MaterialFilter.tsx`：材料筛选迁到list外壳；查询/计数/选择逻辑不变。
- `src/ui/pages/CalculatePage.tsx`：反应选择、检测平行迁至共享外壳；电解液有母版时list、无母版时compact；保留全部处理函数。
- `src/ui/settings/ElectrolyteTemplatesPage.tsx`：二级管理列表标记list，其他菜单/编辑为默认compact；母版管理与排序不变。
- `app/globals.css`：模式高度、Body滚动、Header、关闭按钮、安全留白与电解液字体/单行滚动，操作卡间距。
- `src/tests/uiConsistency.test.tsx`：新增共享渲染及电解液单行约束两项回归，包括confirm、list、无勾、44px触控、可收缩Grid。
- `docs/ui/GLOBAL_UI_SPEC.md`、`CALCULATE_PAGE_SPEC.md`、`INSIGHTS_PAGE_SPEC.md`、`SETTINGS_PAGE_SPEC.md`、`UI_SPEC_AUDIT.md`：更新冻结契约与证据。
- `docs/BOTTOM_SHEET_UI_OPTIMIZATION_REPORT_2026-09-30.md`：本报告。

## 影响范围及审计

搜索BottomSheet/SingleSelectSheet/ConfirmSheet/InteractionPrimitives/SettingsPrimitives/Modal/Sheet及role=dialog；现在仅共享BottomSheet拥有dialog/backdrop外壳，无独立手写dialog。

list：Records/Insights/Settings的SingleSelectSheet、材料搜索、Calculate反应选择、有母版电解液选择、Settings母版二级列表。

compact：少量选项/编辑/高级参数、检测平行、保存成功、日期范围、导出、版本预览/恢复、备份校验/预览及所有确认框。

内部独立布局保留：反应网格、平行数据及统计、母版管理卡片、编辑表单、备份/版本内容等。仅外壳统一；SettingsPrimitives只是页面行/页头，不是弹层，不改。标准曲线页面的内部卡片不改。管理正文及计算主页面长电解液仍自然换行，只有选择器单行滑动。

## 浏览器验证

本地测试来源：`http://127.0.0.1:41958/`。没有新建/删除母版、提交电解液编辑、保存科研记录或改变计算参数；复用之前明确命名的UI验收样本。

- 393×852：四条母版+两个操作的Sheet实测约488.73px；配方行56px，字体13px/650，底部padding22px，关闭区域44px。compact编辑器约357.35px，不填满视口。
- 360×360低高度测试：Sheet约280.79px（78dvh）；Body约208px但内容416px。滚动后Body scrollTop=208，Header top始终84.875px，确认独立滚动。
- 240px极窄压力测试：第二行文字宽151px、内容249px，横向滚动98px；其他三行scrollLeft=0，Sheet/Body横向滚动均0，四行仍56px，document宽225px不超过视口。此为溢出机制压力测试，不作为常规手机宽度设计目标。
- 检测平行、材料选择、Insights电解液筛选均能正常打开/关闭；筛选“全部电解液”浅绿背景、没有左侧勾。
- 自定义编辑通过取消退出，不写回草稿。临时viewport已重置。

截图：`outputs/ui-checks/bottom-sheet-2026-09-30/` 下 `electrolyte-list-393.png`、`compact-editor-393.png`、`insights-electrolyte-393.png`。

## 质量门

| 命令 | 结果 |
|---|---|
| npm test | PASS：38文件、312测试 |
| npm run lint | PASS |
| npm run typecheck | PASS |
| npm run build | PASS |
| npm run build:mobile | PASS |
| git diff --check | PASS |

构建仍有既有500kB chunk与Web路由静态分析提示，不是错误。首次测试命中旧页头禁止translateY的宽范围契约，已将关闭按钮改为top/bottom+auto margin居中，不修改测试契约。

未改业务逻辑、数据/数据库/backup schema、母版内容/排序、provenance或版本号。未commit、未push、未构建APK。本次浏览器检查不等于Android/iOS真机验收，原生安全区及手势仍待真机验证。

# 电解液母版布局与编辑交互收敛

## 1. 卡片布局

- 移除右侧44px更多操作列；左侧手柄列由44px收窄至32px，图标仍18px，透明伪元素将热区扩展至44px宽，最低44px高。手柄与主信息区间距6px。
- 中间使用 minmax(0, 1fr)，标题15px、配方13px、轻量状态标签10px。标题/标签优先同排，极端长文本继续自然换行，不截断配方。
- 修正通用.card规则覆盖紧凑内边距的问题；母版列表Sheet局部横向padding12px，卡片窄屏padding12px，标题/标签间距5px。
- 375px浏览器检查：四个常用肟母版标题与默认标签均同排；主信息区实测宽238.33px（第一次修正前为203px）。

## 2. 交互入口

点击卡片主体直接进入编辑，左侧手柄继续排序。删除原更多按钮及纯操作中间Sheet。

复制/删除仅位于既有母版编辑界面的底部，保存操作之后。复制依旧复制已保存版本，不自动保存当前编辑；新增未保存母版不提供复制/删除。删除继续ConfirmSheet二次确认：取消回到原编辑输入，成功关闭编辑返回所属反应列表，失败仍保留输入。

## 3. 正式编辑UI

采用现有共享BottomSheet表单模式（compact，内容自适应高度，上限82dvh、正文独立滚动），而非新全屏页面或空操作菜单。结构为所属反应说明 → 基础信息/只读已保存状态/名称 → 配方内容/原电解液文本 → 取消与保存 → 次级复制和危险删除。

复用原输入字段、按钮、状态胶囊、色彩token、关闭入口与安全区处理。没有新增配方结构化字段，不改变保存数据结构。

## 4. 修改文件

以下路径相对于 D:/GPT/projects/electrocatalysis-lab：

| 文件 | 目的及核心变化 |
| --- | --- |
| src/ui/settings/ElectrolyteTemplatesPage.tsx | 删除actionId/更多Sheet，接入正式表单，复用原作用域命令，管理删除确认返回状态 |
| src/ui/settings/ElectrolyteTemplateEditor.tsx | 纯展示表单：基础信息、配方及底部复制/危险删除 |
| app/globals.css | 紧凑双列卡片、热区、轻量标签、表单分组与不竖排的操作按钮 |
| src/tests/templatePointerSort.test.ts | 同步无菜单/主体编辑/底部操作/32px视觉与44px热区相关契约，保留原排序验证 |
| src/tests/uiContracts.test.ts | 更新编辑入口与删除按钮所在组件的冻结契约 |
| src/tests/electrolyteTemplateEditor.test.tsx | 新增已有/新建表单静态渲染测试 |
| docs/ui/SETTINGS_PAGE_SPEC.md | 同步新的列表与编辑交互契约 |
| docs/DESIGN.md | 同步母版UI专用规则，避免继续要求旧右侧编辑入口 |
| docs/ELECTROLYTE_TEMPLATE_UI_REFINE_REPORT_2026-09-30.md | 本报告 |

## 5. 测试与验收

- 新增2项静态渲染测试：现有母版字段/只读状态/保存后底部操作；新建母版不显示复制、删除和已保存默认状态。
- 修改现有契约检查：主体直接编辑、无更多按钮/菜单、删除危险语义与确认返回、主体纵向滚动及热区布局。
- 原拖动几何、键盘/Pointer实现契约、持久化和反应隔离测试继续通过。排序Hook、application命令及存储结构未修改。
- 浏览器375px实测列表同排、正式表单、按钮非竖排、删除确认及取消回编辑；没有执行实际删除/复制/保存来改动用户母版，也未在浏览器实际拖动排序。
- 未进行Android真机、软键盘或深色模式人工验收。本次新增样式沿用现有主题token，无固定新颜色。
- 截图：work/electrolyte-refine-list-375.png、work/electrolyte-refine-editor-375.png。

## 6. 质量门

| 命令 | 结果 |
| --- | --- |
| npm test | PASS，43文件/348测试 |
| npm run lint | PASS |
| npm run typecheck | PASS |
| npm run build | PASS |
| npm run build:mobile | PASS |
| git diff --check | PASS |

首次测试发现旧契约仍要求右侧更多入口及在页面文件中直接查找删除文字；已按新设计更新契约并重新全量通过。构建存在非阻塞的大于500kB chunk提示及Web路由静态分类提示。

## 7. 数据及Git边界

母版/数据库/备份schema、默认判定规则、四反应隔离、复制/删除命令、排序持久化、版本号均未改动。保留已有工作区其他修改。

未commit，未push；本轮未构建新的APK。

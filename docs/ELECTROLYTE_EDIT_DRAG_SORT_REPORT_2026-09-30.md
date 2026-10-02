# 电解液母版编辑与拖动排序优化

日期：2026-09-30。项目：`D:\GPT\projects\electrocatalysis-lab`。

## 1. 编辑流程

Before：管理菜单内包含编辑、复制、上移、下移和删除；整张卡片通过 HTML 原生 draggable 排序，触屏支持不足。

After：卡片文字主体直接进入现有编辑 Sheet，继续编辑名称和完整电解液文本；左侧手柄负责排序，右侧菜单仅保留复制/删除。默认母版编辑仍使用原业务命令，不增加业务字段。

## 2. 排序交互

- 项目没有现有 sortable library，本轮移除整卡原生 HTML 拖放，增加局部 Pointer 排序 Hook，不新增依赖。
- 仅手柄捕获 pointer，移动5px即激活，无长按延迟。卡片主体保持 `touch-action: pan-y`，手柄单独使用 `touch-action: none`。
- 拖动卡片逐帧 `translate3d`、无 transition、scale1.015；其余卡片140ms让位；释放后160ms归位，再通过原 reaction-scoped 命令持久化一次。
- 基于原始卡片中点确定目标，加入4px死区；反向拖回使用同一边界的反向阈值，避免必须回到起点才能撤回让位。
- 位移计算支持不同卡片高度，并补偿 Sheet 滚动量。
- 边缘区域48px以内逐帧渐进自动滚动，最大420px/s。释放、pointer cancel、capture丢失、关闭列表或组件卸载停止滚动。取消不写入排序。
- 键盘同样使用手柄：空格/回车选中，上下方向键立即调整并保存，空格/回车结束，Escape退出；没有新增排序按钮或模式入口。
- 预览期间不写业务数据；排序确认继续调用既有 `reorderElectrolyteTemplate` 和 `onUpdateTemplates`，保留隐藏项、不同反应隔离与原有持久化/备份结构。

## 3. 菜单

删除编辑、上移、下移。保留复制、删除母版，使用现有 compact BottomSheet。复制与删除命令不变，删除继续二次确认。

## 4. 卡片视觉

- 名称与默认/已自定义标签统一使用现有 flex-wrap：优先同一行，空间不足自然换行。
- 名称15px/880，配方13px/650，保持主次层级。
- 手柄图形保持 GripVertical，弱化辅助色，实际点击区44px。
- 右侧菜单点击区44px，内圆32px，比原圆更轻量。
- 上下padding由12px缩至11px，约8.3%；保持原卡片圆角与颜色。拖动增加轻微阴影，尊重 reduced-motion 设置。

## 5. 修改文件

| 项目相对路径 | 目的与核心变化 |
| --- | --- |
| `src/ui/settings/ElectrolyteTemplatesPage.tsx` | 直接编辑、精简菜单、绑定独立拖动手柄与排序预览 |
| `src/ui/settings/useTemplatePointerSort.ts` | Pointer capture、5px激活、几何阈值、逐帧滚动、短动画、取消清理与键盘辅助 |
| `app/globals.css` | 手柄触控范围、主体滚动、32px菜单视觉、轻微拖动反馈及padding |
| `src/tests/templatePointerSort.test.ts` | 8项几何/交互源码契约/顺序恢复与反应隔离回归 |
| `docs/ui/SETTINGS_PAGE_SPEC.md` | 更新冻结交互规格 |
| `docs/ELECTROLYTE_EDIT_DRAG_SORT_REPORT_2026-09-30.md` | 本报告 |

## 6. 验证

| 实际命令 | 结果 |
| --- | --- |
| `npm test` | PASS：40个文件，337项测试 |
| `npm run lint` | PASS |
| `npm run typecheck` | PASS |
| `npm run build` | PASS |
| `npm run build:mobile` | PASS |
| `git diff --check` | PASS |

构建有非阻塞大包/静态路由分类提示，diff检查有LF/CRLF提示；无编译错误或空白错误。

自动测试覆盖激活常量、中点与死区、反向拖回、可变高度位移、边缘速度、原命令的排序持久化/隐藏项/反应隔离、直接编辑/两项菜单契约及CSS滚动/动画约束。尚未执行浏览器真实拖动或Android真机跟手验收，不将几何测试等同于真机体验验收。

未改变默认母版定义、复制/删除/恢复命令、计算逻辑、数据库/backup schema或版本号。本轮未打包APK。

## 7. Git

未commit，未push。保留原有工作区改动。

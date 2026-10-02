# 计算页实验输入区紧凑化报告

日期：2026-09-30。项目：`D:\GPT\projects\electrocatalysis-lab`。

## UI 修改摘要

删除“实验数据”“检测数据”两个重复 section 标题，不增加替代文字。实验参数和检测区仍位于唯一主卡内，保留浅分割线。

仅在计算页输入主卡增加 `.compact-input-card` 样式作用域：四个基础参数行更紧凑、组间距 16px、检测卡仅减少上下 padding、检测区列表 gap 6px、清空上方 padding 8px。检测平行、平行数量、添加检测、清空保证 44px 点击高度；清空宽度、圆角、文案和逻辑不变。顶部反应选择器沿用原样。

现有四反应电解液行保持原样，不删除或压缩其内容；组间距从最后的电解液行到检测卡计算，而不是越过电解液从总电荷量起计算。字段标签和右侧数值排列、字号、字重、颜色、检测卡左右 padding/圆角/边框均保留。

## 修改文件

| 文件路径（项目内） | 修改目的与核心变化 |
| --- | --- |
| `src/ui/pages/CalculatePage.tsx` | 删除两个标题，给输入主卡加样式作用域；没有修改事件处理和计算代码。 |
| `app/globals.css` | 新增仅输入主卡生效的尺寸/间距覆盖；不修改共享 `.form-row` 和其他页面样式。 |
| `src/tests/uiContracts.test.ts` | 新增紧凑样式契约：无重复标题、局部作用域、56px 行高、16px 组间距、44px 操作、不覆盖字体。 |
| `src/tests/appStartup.test.tsx` | 更新旧标题渲染断言，保持检测内容在清空之前。 |
| `docs/ui/CALCULATE_PAGE_SPEC.md` | 冻结本轮紧凑布局契约。 |
| `docs/ui/UI_SPEC_AUDIT.md` | 添加本轮验收证据，不覆盖历史审计。 |
| `docs/CALCULATE_COMPACT_INPUT_UI_REPORT_2026-09-30.md` | 本报告。 |

## 前后对比

| 项目 | 修改前 | 修改后 |
| --- | --- | --- |
| Section title | 实验数据、检测数据 | 均删除 |
| 四个基础参数行 | min-height 66px | 56px（减少约15%） |
| 组间距 | 分割线上下各18px，另有检测标题及其间距 | 7px + 1px分割线 + 8px = 16px |
| 单信号检测卡 | 12px上下padding、66px行，最少92px | 4px上下padding，360px实测74.33px（约减少19%） |
| 检测卡到添加检测 | 12px列表gap + 4px margin | 6px |
| 清空上方 | 12px padding | 8px |
| 检测平行/添加检测/清空 | 原有不同点击高度 | 至少44px，未缩小字体 |

92px 为原CSS的最小盒模型高度（66 + 24 + 2）；长文本、平行摘要和肟定量峰存在时卡片仍允许自然增高，不设固定裁切高度。

## 验证结果

| 命令 | 实际结果 |
| --- | --- |
| `npm test` | PASS：37 files，302 tests |
| `npm run lint` | PASS |
| `npm run typecheck` | PASS |
| `npm run build` | PASS |
| `npm run build:mobile` | PASS |
| `git diff --check` | PASS |

第一次测试发现旧启动测试仍要求保留标题，已同步更新；新增契约测试的否定断言书写错误也已修正，再次完整执行以上质量门通过。构建有既有大chunk/路由分类提示，Git有LF/CRLF提示，均未造成失败。

浏览器使用独立本地测试源 `http://127.0.0.1:41957/`，不操作用户原有实验数据。360/393/412px 视口均无横向溢出；360px 文档 clientWidth/scrollWidth 均345px（15px滚动条），393px均378px，412px均397px。检测平行弹层输入0.426/0.427/0.425后显示 `0.426 ± 0.001`；添加NO₂⁻检测、清空、反应切换及肟双峰控件展示正常。验证完已清空测试草稿并返回NO₃⁻→NH₃，没有保存实验记录。浏览器error日志为空。

截图：

![360px氨模板](../outputs/ui-checks/compact-input-2026-09-30/calculate-360.jpg)

![412px肟模板](../outputs/ui-checks/compact-input-2026-09-30/oxime-412.jpg)

本轮未连接Android真机，不能把浏览器视口验证视为真机验收。

## Git 与范围

未 commit，未 push，未构建 APK，未修改版本号。没有修改业务逻辑、计算逻辑、数据模型、数据库、backup或provenance。结果区、保存区、顶部标题/反应选择器、底部导航及其他页面未修改。

开始时工作树已包含前期多阶段未提交改动，本轮保留它们；上面的文件清单只列本轮修改，不把工作树全部差异归属于本次任务。

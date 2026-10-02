# 单材料摘要及母版编辑去冗余交付

## 单材料核心分析

旧布局：最佳电位、FE/n、数据覆盖分别占一行。

新布局：第一行集中显示灰色最佳电位标签、19px加粗电位、12px次级FE Mean/SD/n；第二行仅显示数据覆盖，距第一行6px，摘要距图表12px。第一行flex-wrap，在窄屏或较长SD文案下允许FE下沉，主电位不缩小、不横向滚动。全部材料模式未变。

图表继续以现有series.length是否非零判断显示，单个电位仍显示ScatterChart，不增加“暂无趋势”或多点门槛。坐标轴、系列、Mean/SD/n、ErrorBar、电位排序和筛选均未修改；n=1继续使用null SD，无伪造±0。

## 母版编辑

删除“基础信息/配方内容”标题，不保留标题空位；默认状态标签并入顶部只读反应上下文，展示文本去掉“电解液模板”后缀，不改变实际所属反应。

字段标签/无障碍名称改为“电解液配方”，仍绑定原text及原onTextChange。保存说明简化为“保存不会修改已有实验或历史记录”；删除底部“以下操作针对已保存母版……”长句。底部仍保留轻分隔线、次级复制及危险删除，保存仍唯一主操作。

表单间距18px，字段标签到控件7px；textarea由4行改为3行，min-height88px，仍多行、自然换行且可手动扩展。沿用原主题token及输入样式，无新固定颜色。

## 修改文件

路径相对于D:/GPT/projects/electrocatalysis-lab。

| 文件 | 修改目的及核心变化 |
| --- | --- |
| src/ui/shared/InsightCoreSummary.tsx | 电位与FE放入同一结果行容器 |
| src/ui/settings/ElectrolyteTemplateEditor.tsx | 删除重复section标题，顶部上下文/状态合并，改配方标签及说明，缩短textarea |
| app/globals.css | 可换行结果行、摘要紧凑间距、表单上下文与3行textarea样式 |
| src/tests/insightCoreSummary.test.tsx | 新结果行契约，新增单点图门槛/系列/ErrorBar回归检查 |
| src/tests/electrolyteTemplateEditor.test.tsx | 验证新字段、旧标题/长说明消失、默认状态及底部操作保留 |
| docs/ui/INSIGHTS_PAGE_SPEC.md | 同步单材料紧凑摘要及单点图要求 |
| docs/ui/SETTINGS_PAGE_SPEC.md | 同步无重复标题的编辑表单规格 |
| docs/DESIGN.md | 同步母版编辑信息层级 |
| docs/SINGLE_MATERIAL_TEMPLATE_EDITOR_CLEANUP_REPORT_2026-09-30.md | 本报告 |

## 测试与验证

新增单点图结构回归测试，修改原两组件静态渲染测试；原ViewModel的n=1无SD、n>1 Mean/SD、唯一电位及完整条件平行组测试继续通过。本轮没有修改ViewModel或任何业务命令。

| 命令 | 结果 |
| --- | --- |
| npm test | PASS：43文件、349测试 |
| npm run lint | PASS |
| npm run typecheck | PASS |
| npm run build | PASS |
| npm run build:mobile | PASS |
| git diff --check | PASS |

Web/移动端构建存在非阻塞的大于500kB chunk提示；Web还有路由静态分类提示。未进行本轮浏览器截图、深色模式人工或Android真机验收；窄屏换行由CSS规则保证，仍需人工视觉确认。

## 工程边界及Git

未修改最佳电位算法、FE/Mean/SD/n、平行分组、筛选或图表数据；未修改母版保存/复制/删除/默认状态判定、反应隔离、历史快照、数据库/备份schema及版本号。

未commit，未push；未生成新APK。既有其他工作区修改保留。

# 计算页顶部间距与洞察材料排名 UI 优化

日期：2026-09-30。按用户附件执行，仅改展示层，保留已有工作区修改。

## 前后对比

| 项目 | 修改前 | 修改后 |
|---|---|---|
| Calculate主卡顶部padding | 18px | 4px |
| Header到主卡 | 14px | 8px（仅Calculate） |
| 标签到卡顶DOM实测 | 36.17px | 22.17px |
| 输入整体上移 | — | 卡内14px+卡位置6px=20px |
| 基础参数行高 | 56px | 56px |
| 排名主行 | 排名/名称/FE/重复说明/短横线 | 仅排名/名称/最佳FE |
| 排名背景 | 展开项绿色矩形 | 固定第一名浅绿，其他浅灰；统一20px圆角 |
| 排名展开 | Mean FE/SD/n及完整条件 | 仅电位、电解液/反应物 |

原padding仅18px，未机械减去24–32px，以实际标签位置达到20–24px为准。安全区、左右padding、字号、圆角、内部行距及44px触控高度不变。

删除“当前筛选范围内最佳条件”和展开区重复Mean FE/SD/n、体积、面积、时间展示；模型数据均保留。仅排名组件过滤显示字段，不改变最佳完整条件选择、聚合、FE、排序、筛选。原始实验真实支撑记录及单材料洞察保持原样。

## 本轮修改文件（均位于 D:/GPT/projects/electrocatalysis-lab）

- `app/globals.css`：Calculate顶部padding和共享Header token局部覆盖；排名圆角、固定第一名高亮、中性背景、详情padding，删除不用的说明/短横线样式。
- `src/ui/pages/InsightsPage.tsx`：删除主行重复内容，按rank=1高亮，展开只显示两个条件字段。
- `src/tests/uiConsistency.test.tsx`：增加两项布局/展示源代码契约回归。
- `docs/ui/CALCULATE_PAGE_SPEC.md`：冻结顶部间距，保留内部布局契约。
- `docs/ui/GLOBAL_UI_SPEC.md`：明确Calculate共享token覆盖例外。
- `docs/ui/INSIGHTS_PAGE_SPEC.md`：替换旧的全字段展开规格。
- `docs/ui/UI_SPEC_AUDIT.md`：登记验收。
- `docs/TOP_SPACING_MATERIAL_RANKING_UI_REPORT_2026-09-30.md`：本报告。

## 实际验证

| 命令 | 结果 |
|---|---|
| npm test | PASS，38文件、310测试 |
| npm run lint | PASS，exit 0 |
| npm run typecheck | PASS，exit 0 |
| npm run build | PASS，exit 0 |
| npm run build:mobile | PASS，exit 0 |
| git diff --check | PASS，exit 0 |

构建有既有500kB chunk提示和Web路由静态分析提示；Git有LF/CRLF提示，均非失败。

浏览器在本地测试来源 `http://127.0.0.1:41958/` 新增两条合成样本 `UI验收-A` / `UI验收-B`（非科研数据，未改写已有记录），FE分别3.24%和2.09%。核验第一名浅绿色/第二名浅灰，均20px圆角；展开第二名仍不变绿。第一名展开仅电位和保存的电解液，第二名缺失时显示“未记录”。360/412px文档宽度不超过视口，393px保存截图，长电解液自然换行。单材料筛选后仍显示最佳电位、FE图、原始实验、日历，不显示全材料排名。

截图位于：

- `D:/GPT/projects/electrocatalysis-lab/outputs/ui-checks/top-spacing-material-ranking-2026-09-30/calculate-393.png`
- `D:/GPT/projects/electrocatalysis-lab/outputs/ui-checks/top-spacing-material-ranking-2026-09-30/insights-expanded-393.png`

浏览器验收不等于Android真机验收。本轮未生成APK，现有APK未更新；仅构建Web/mobile资源。未修改版本号、计算/统计算法、数据库结构、backup或provenance源码。未commit，未push。

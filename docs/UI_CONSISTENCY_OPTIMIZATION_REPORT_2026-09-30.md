# UI 一致性与信息密度优化报告

日期：2026-09-30。项目：`D:\GPT\projects\electrocatalysis-lab`。

## 1. 七项修改摘要与前后布局

| 项目 / 原问题 | 修改方式 | 最终效果 |
| --- | --- | --- |
| Insights filter：全部材料独立亮白底 | 材料入口也使用共享FilterChip | 四项默认背景/边框/阴影/高度/圆角/箭头规则统一；限定状态使用accent-soft和清除X |
| Records filter：独立方框样式 | 删除Records专属胶囊覆盖，复用与Insights同一primitive | 两页均44px高、999px胶囊、同边框/padding/active/clear；原2×2筛选项与业务值不变 |
| Page Header：标题/操作底对齐、正文留白22px | 共享app-topbar改center/48px，header-content-gap改14px | 标题与操作中心一致，缩短8px留白；Settings/Insights无右侧操作也保持同高，安全区和标题字号不变 |
| Current Curve：公式与R²随机换行、主公式过重 | 共用CurveSummary，公式14px/760、最多两行；次行12px灰色R² | R²及数值完整同一行；修改弹层与主摘要使用同一实现，箭头居中；标曲选择列表保留名称 |
| NH₃ card：标签/检测平行堆叠、数值偏下 | 标签与值位于第一主行，检测平行移到第二操作行 | 左右主轴对齐，平行摘要仍沿用原逻辑；操作44px |
| NO₂⁻ card：移除挤在标题旁 | 第一行标签/数值，第二行左检测平行/右移除 | 移除保留危险语义及原事件处理，与NH₃布局一致 |
| Oxime card：双线和长标签 | signal行去掉上边框，peak区只保留底线；文案改“相对积分” | 与NH₃/NO₂⁻同一检测卡结构，仅额外保留峰位选择；双峰计算/选择逻辑未变 |
| Advanced Params ordering：公共参数先显示 | 页面展示顺序为专属/副产物模块在前、common在最后 | 低频只读体积/面积后置；ViewModel/数据内容及编辑流程不变，不新增折叠 |

第二行44px触控区域保持独立，检测卡允许随平行摘要/内容自然增高，不以总高度为目标牺牲点击性。

## 2. 共享组件变化

修改前确认：MaterialFilter已共用搜索/选择弹层；FilterChip在两页各有一份重复实现；Header已有共享CSS但app-topbar用flex-end；三种检测共用DetectionInputPanel。

- 新增轻量展示primitive `FilterChip`；Insights、Records、MaterialFilter三处共用。MaterialFilter保持原搜索、计数、选中、onChange/onClear，兼容现有compact参数。
- 新增轻量展示primitive `CurveSummary`，仅拆分已有格式化字符串，不进行拟合或R²计算；主摘要、双峰摘要、修改弹层三处共用。
- Header复用已有`.topbar/.page-header/.app-topbar`，不新增重复PageHeader组件；检测继续复用DetectionInputPanel，不复制不同产物卡片。

## 3. 修改文件

以下路径相对于项目根目录，只有本轮改动列在此表；工作树原有其他阶段改动保持不动。

| 文件 | 修改目的 / 核心变化 |
| --- | --- |
| `src/ui/shared/FilterChip.tsx` | 新增统一中性/限定/清除胶囊入口 |
| `src/components/filters/MaterialFilter.tsx` | 用FilterChip替换独立材料入口，保留弹层业务 |
| `src/ui/pages/InsightsPage.tsx` | 移除重复FilterChip，使用共享入口 |
| `src/ui/pages/RecordsPage.tsx` | 移除重复FilterChip，使用共享入口 |
| `src/ui/shared/CurveSummary.tsx` | 独立公式/R²展示层，无计算逻辑 |
| `src/ui/pages/CalculatePage.tsx` | 共用CurveSummary、检测操作第二行、短积分文案、公共参数后置 |
| `src/viewmodels/calculateViewModel.ts` | 仅将Oxime显示标签缩短为“相对积分” |
| `app/globals.css` | 共享Header/筛选尺寸、公式层级、检测操作布局、单分隔线；不改语义主色/安全区 |
| `src/tests/uiConsistency.test.tsx` | 4项新增共享渲染/限定/公式/布局契约测试 |
| `src/tests/uiContracts.test.ts` | 更新共享摘要/Header间距/积分文案契约 |
| `src/tests/calculateViewModel.test.ts` | 更新Oxime显示标签预期，计算预期未改 |
| `src/tests/additionalAnalytes.test.ts` | 更新Oxime显示标签预期，副产物逻辑预期未改 |
| `docs/ui/GLOBAL_UI_SPEC.md` | Header及共享筛选冻结规则 |
| `docs/ui/CALCULATE_PAGE_SPEC.md` | 分层公式、检测二级结构、单线、短文案、后置common规则 |
| `docs/ui/INSIGHTS_PAGE_SPEC.md` | 默认材料与其他入口统一 |
| `docs/ui/RECORDS_PAGE_SPEC.md` | 替换旧方框规则为共享胶囊 |
| `docs/ui/UI_SPEC_AUDIT.md` | 本轮验收记录，保留历史证据 |
| `docs/UI_CONSISTENCY_OPTIMIZATION_REPORT_2026-09-30.md` | 本报告 |

## 4. 验证结果

| 命令 | 实际结果 |
| --- | --- |
| `npm test` | PASS，38文件 / 308项测试 |
| `npm run lint` | PASS，无新增警告 |
| `npm run typecheck` | PASS |
| `npm run build` | PASS |
| `npm run build:mobile` | PASS |
| `git diff --check` | PASS |

首次测试中6处旧视觉预期（长积分文案、22px间距、旧strong摘要）失败，已按本轮明确需求更新；移除共享化后未用的图标import，再完整跑质量门通过。构建仍有既有大chunk/路由分类提示，Git有LF/CRLF提示，非阻塞错误。

浏览器：独立源 `http://127.0.0.1:41958/`，未操作用户既有实验数据，未保存任何实验记录。

- 360px默认筛选四项均44px、rgb(247,247,245)、边框一致、999px圆角、box-shadow none。Records限定反应浅强调/X正常，清除恢复全部反应。
- Calculate Header实测48px；标题/反应选择中心差0；正文gap14px。Settings实测同为48px/14px；四一级页均沿用同一CSS规则。
- NH₃/NO₂⁻标签值同一行、检测平行及移除第二行，操作均44px。编辑弹层公式和R²分行。
- 393px肟峰区底线0.6667px（设备渲染），signal顶部0px；只保留一条，显示“相对积分”。
- 412px高级参数顺序“环己酮肟 → 公共计算参数”；两个R²行nowrap。无横向溢出：360/393/412px文档宽与scrollWidth分别同为345/378/397px（15px滚动条）。
- 浏览器error日志为空。Android真机未验证；本轮未生成APK。

截图位于 `outputs/ui-checks/consistency-2026-09-30/`：`detection-360.jpg`、`curve-editor-360.jpg`、`insights-360.jpg`、`records-360.jpg`、`oxime-393.jpg`、`advanced-412.jpg`。

## 5. Git与工程边界

未commit，未push。未修改版本号（仍1.0.57 / versionCode58），未修改FE/产率/标曲拟合/稀释倍数计算、平行逻辑、保存、数据库/backup schema、provenance、电解液母版业务及页面导航。

上轮1.0.57 APK保持原样，**不包含本轮UI一致性修改**；本轮产出为已验证源码与浏览器构建。

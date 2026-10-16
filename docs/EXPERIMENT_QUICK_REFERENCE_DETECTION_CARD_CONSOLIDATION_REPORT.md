# Experiment Quick Reference — Detection Card Consolidation

## 1. Executive Summary

2026-10-16：仅在显色/检测试剂详情 presentation 层，将 8 个平级卡片整合为 3 张完整检测方法主卡。原配方、浓度、质量、体积、波长、步骤及备注不变。

## 2. Scope / Non-Scope

范围：ExperimentQuickReferencePage、局部分组 CSS、结构/浏览器测试和设计说明。不改变标曲、已合并的环己酮肟NMR定量、一级入口、Settings shared hooks、导航、lifecycle、native、数据库或计算。保留此前未提交的 NMR 内容/排版修改，不将其算成本轮配方修改。

## 3. Starting Git / Source Identity

HEAD：`49f31128517ef9eae7ce1758387727144238d8c7`。起点工作区已有 8 个修改文件，index 无已暂存修改：app/globals.css、docs/CURRENT_ENGINEERING_BASELINE.md、docs/DESIGN.md、docs/ui/SETTINGS_PAGE_SPEC.md、experimentReferenceData.ts、experimentReference.test.tsx、phase7eWorkflow.test.ts、ExperimentQuickReferencePage.tsx。它们承载此前连续验收反馈，未回退/覆盖。

原始 data 文件 SHA256：`8d61af6a0d6f12d99ff59ec2b850fd5d9b5fa72c020385158cbf191c47a4343f`。基线运行期间还产生 Chromium debug.log，属于诊断输出，不纳入最终源码身份。

## 4. Previous UI Structure

NH3：A/B/C/检测步骤四张卡；NO2：显色剂/检测步骤两张卡；NO3：预处理/检测步骤两张卡。总计 8 张平级圆角主卡。

## 5. New Detection Grouping

3 张主卡依次为 NH₃ / NH₄⁺、NO₂⁻、NO₃⁻。保留原 source 顺序，内部使用 h3 子标题和内容区宽度的 1px `--line`，15px/650 标题、12px 分区留白，不增添子卡背景、阴影、折叠或控件。方法副标题直接读取各组首个 source section 的 subtitle；NH3 原“碱性水杨酸体系”限定也完整保留。

## 6. NH3 Card

NH₃ / NH₄⁺ 主卡内部顺序：溶液 A → 溶液 B → 溶液 C → 检测步骤。化学式、无水柠檬酸三钠、硝普钠二水合物、原质量/定容/工作液、655 nm、全部检测顺序及数值原样渲染。

## 7. NO2 Card

NO₂⁻ 主卡：显色剂配置 → 检测步骤；保留 Griess 法、540 nm、完整配方、步骤及数值。

## 8. NO3 Card

NO₃⁻ 主卡：检测试剂 → 检测步骤；不使用“显色剂”命名。保留 220/275 nm、HCl、NH₂SO₃H 工作液、浓盐酸稀释备注和校正吸光度公式。

## 9. Data Contract Preservation

本轮未编辑 experimentReferenceData.ts。presentation metadata 仅含主卡标题、子标题及 source section 分组索引，不复制配方/波长/步骤；ReferenceSectionBody 在所有页面复用原 section 内容渲染，其他页面 DOM 层级及样式保持不变。

数据测试继续逐项断言具体配方、浓度、质量/体积、波长和全部步骤；新增结构测试断言 3 张卡、3 个 h2、8 个有序 h3，并核对每一 source row/step/subtitle/note 均出现。源 sections 数量 8 固定断言，避免索引分组悄然遗漏。

## 10. Navigation / Persistence Boundary

入口及 Back 保持 Settings → 实验速查 → 显色/检测试剂配置。没有新增 mutation、状态、Dexie/localStorage/LabApi/repository 依赖；真实浏览器测试核对五张表和 preferences 访问前后快照一致，既有 Back controller 回归保持。

## 11. Responsive Review

浏览器测试 PASS：覆盖 320/375px、light/dark，无横向溢出，并断言各子分区边界对齐内容父容器。四张验收截图位于 `outputs/quick-reference/detection-{light|dark}-{320|375}.png`，已逐一目视复核：浅深色可读、质量/体积右对齐、化学式窄屏自然换行、分隔线随内容区对齐。320px 原共享页标题自然换为两行，未为此调整共享 header。全页截图中的固定底部导航位于 viewport 高度处，不是新增遮挡或内容删除；页面仍可滚动阅读。

## 12. Tests / Gates

修改前执行实际 5 文件基线：初次沙箱 Chromium 本机访问 `ERR_NETWORK_ACCESS_DENIED`，28 browser tests 失败、37 非浏览器测试通过；原命令提升执行权限重跑：5 文件 / 65 tests PASS，69.38s。未降低 timeout、跳过断言或安装依赖。

修改后专项 data/render：11 tests PASS。`npm test -- --maxWorkers=2`：73 文件 / 925 tests PASS，134.66s（19:29:54 开始，未并行构建）；包含完整 phase7eWorkflow、Settings、数据与科学逻辑回归，无跳过/弱化。`npm run lint`、`npm run typecheck`、`git diff --check`、建议的 `npm run build` 全部 PASS。Web 构建保留既有 >500kB chunk、Vinext route Unknown 及 plugin timings 提示，未改告警阈值。未触及 shared architecture/native，按文档不强制 Mobile / Android Debug；未运行 Release。

## 13. Stable Boundary

保持 1.0.61 / vc62，未 bump、签名、Release、Stable promotion、tag、push。canonical authority 起点/终点 SHA256：`12a3aa71dd5f2e7856eb09aed9681b4182df03e3715c630d0846dd493468b043`。outputs/releases、outputs/apk、authority、package/lock/appMeta 共 95 个受保护文件逐路径/hash复核完全一致。data 文件 SHA256 仍为第 3 节值。Offline recovery 仍 DEFERRED / PENDING / NOT VERIFIED，不宣称 public / immutable readiness。

## 14. Final Git / Source Identity

未将此前 8 文件的未提交修改混入自动 commit，无暂存、commit、git add . / -A。HEAD 保持第 3 节值；工作区 9 modified + 1 untracked 报告（原 8 modified 保留，另更新 CURRENT_DOCUMENTATION_INDEX.md）。Chromium 自动生成的根 debug.log 已移至 `.release-work/quick-reference/detection-consolidation-chromium-debug.log` 保留，不进入源码。

最终开发 source digest（electrocatalysis-source-v2-lf）：`d35650a69dbf776dd280a23355ef38d9ab01e9d21f43692c93b24c9319b293e2`。它包含此前累计的未提交开发修改，不是仅本轮 diff，更不替换冻结 Stable provenance。

## 15. Final Verdict

PASS — 3 detection objects = 3 primary cards；配方和步骤原样、无复制；全量 tests / lint / typecheck / diff-check / Web build PASS；四种 responsive 截图与边界断言通过，只读、导航和 Stable 边界不变。保留未提交累计开发修改，不自动扩大至其他页面、功能或 APK 发布。

# XLSX 按独立电解记录交替底色（修订）

2026-10-21。本轮明确取代上一版跨催化剂 Sheet 交替配色；[上一轮报告](XLSX_MATERIAL_SHEET_COLORS_REPORT.md)及原文件、失败/通过日志保留为历史，不作为当前规则。

## 实现与变更范围

- `src/features/export/recordsExport.ts`：每个材料分表维护独立的原记录 ID → 颜色映射，按该次已排序数据流首次出现的 ID 依次使用 `#EAF5EC` / `#EAF3FA`。每张表从绿色开始，不使用电位/条件/日期/旧平行组/检测编号计色。
- 身份链：保存记录 `record.id` → `projectResearchRecord` 的 `recordId` 列 → `appendWorkbookRow` 在文本转义前读取原 ID。保留原 `sortResearchRecords` 的材料/数值电位/日期/ID 排序及整条实验内部检测顺序。缺失/重复 ID 仍由原有检查拒绝，不新增字段或推断身份。
- 同一 ID 的所有产物/通道/检测平行共享颜色。复制材料数据单元格后添加 fill，包含空值单元格，不染总表或表头。“仅汇总记录”仍按原规则分流到辅助 Sheet，样式和位置不变，不参与色序。
- `src/tests/researchXlsxColors.test.ts`：替换已过时的跨 Sheet 颜色期望，增加筛选重编号、同条件同日期不同 ID、缺失/重复 ID 原拒绝规则及 Excel 安全转义显示碰撞的回归。既有其他科研/逐点映射测试不改。
- 其余仅本报告与当前工程基线/文档索引；不改列定义、计算、统计、保存模型、数据、分享、依赖/lock、签名、安全或版本。

## 真实 XLSX 与截图

证据：`outputs/audits/xlsx-record-colors-20261021/`。`before/actual.xlsx` 为改动前原实现生成文件，`final/actual.xlsx` 为修订后实际 writer 文件，均为合成数据，不是用户实验数据。

A 分表三个独立保存记录的催化剂、反应、电位、库伦量、时间、电解液、日期相同，部分 FE 也相同；仅永久 ID 不同。实际解包的行顺序和有效填充严格为：A 两个 NH₃ 点与一个 NO₂⁻ 点共三行绿色，B 两个 NH₃ 点两行蓝色，C 一个 NH₃ 点一行绿色。B/C 材料分表各自从绿色开始。筛选只含记录 B/C 时，B 两行重置绿色、C 一行蓝色。

真实 OOXML 回读比较所有 Sheet 的行/列、中文表头、工作表名、类型、原始值、保存的 FE/产率、单位、身份、number format、列宽、冻结与筛选；除 fill 样式引用外 Worksheet XML 一致。独立解包结果与每行填充见 `INDEPENDENT_READBACK.json`，包括字体/边框/number format 资源不变及不存在 Table 样式覆盖。全部序列化数据单元格包括空值均检查有效填充，不只检查第一列。

Artifact Tool 只读导入实际文件，渲染并目视检查 `before/A.png` 与 `final/A.png`、`final/B.png`、`final/C.png`；没有用其他库重写文件。深色文字可读，无分隔空行、合并或新增数据行。原生 Excel/Origin、Android 真机未执行，不将渲染等同于原生验收。

## 工程与保护检查

初始修订测试在上一版实现下 2 FAIL / 4 PASS，原字节日志保留，不抹去失败。专项/完整测试、lint/typecheck、Web/Mobile、文档门禁与 npm 原字节日志 manifest/hash 见本目录 `VALIDATION.json`；未改原 timeout、2 workers 或无关断言。精确提交仅上述两个代码/测试路径和三个文档。

最终结果：专项 5 文件 / 62 项 PASS；完整 101 文件 / 1294 项 PASS、零 skip；lint/typecheck/Web/Mobile 与 10 项文档维护测试 PASS。构建原有大 chunk/路由静态分类警告保留，不调整其阈值。可执行源码摘要 `9a937c7b4ddf37639d90f99287bdde48aa24e01071d2ab2625e6e7148fd2033b`（`electrocatalysis-source-v2-lf`），不是冻结 RC 的来源。

102 项发布保护路径与上次已授权交付后的原基线逐一比较；原两版 Stable 归档与交付 generation/mirrors、冻结 RC 全目录以及上一轮样式证据均检查不变，结果见 `verified.json` / `postcommit.json`。

当前冻结 Release RC `161b9a6de9cfd357e63ab8dbc80526c188ac0d876a677d81881e85125e4701df` 不包含本轮改动，exact 真机验收仍 PENDING。附件中“RC 尚被阻塞”是历史描述，不能覆盖后来已完成的候选或据此跳过门禁。

本轮不构建/重签/收录 APK，不执行 fresh 安全或新完整 Release，不修改 1.0.63/vc64 目标版本，不晋升。若将本功能纳入后续 RC，必须重新冻结包含本次改动的 clean source 并执行规定的 main/fresh、安全、签名与 Release 验证；新 exact APK 需单独真机验收。

Local Stable 仍为 1.0.62/vc63（`532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`），上一版 1.0.61/vc62 不变。Offline Recovery PENDING / NOT VERIFIED；两份原日志 2107 bytes 的 RETENTION FAIL、17 条历史二进制缺件及远程 Linux CI 状态不变。

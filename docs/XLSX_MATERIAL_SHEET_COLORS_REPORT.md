# XLSX 催化剂分表浅色背景实施报告

2026-10-21。独立导出样式修改，不是新 RC / Stable 发布认证。

## 实现与范围

- `src/features/export/recordsExport.ts`：只在 `workbookSheets` 的材料分表写入阶段，按既有确定性顺序为数据单元格增加背景。第 1/3/5…张 `#EAF5EC`，第 2/4/6…张 `#EAF3FA`。不是奇偶行、实验或产物交替。
- 原总表和材料分表共享单元格对象，因此使用浅复制后添加 `backgroundColor`，不回写总表。表头不复制重设，辅助“仅汇总记录”不参与计数，不生成额外行。
- 接口已核对当前 `write-excel-file` README 的 Cell `backgroundColor` 支持；未增加库、Table/banded-row、列或持久化字段。科学计算、分组、排序、通道、保存逐点结果及分享流程不改。
- `src/tests/helpers/readResearchXlsx.ts`：独立 ZIP/OOXML 解码增加 `cellXfs → fillId → fill` 有效填充解析，同时保留去填充后的样式描述。
- `src/tests/researchXlsxColors.test.ts`：四项真实 writer 回归，包括四材料、同材料多实验、多检测平行、NH₃/NO₂⁻、单材料筛选、长特殊名称、仅汇总、空结果及独立总表导出。

## 真实文件验收

证据目录：`outputs/audits/xlsx-material-colors-20261021/`。

修改前实际生成的 `before/actual.xlsx` 原字节保留。`final/baseline.xlsx` 复现原无数据填充布局，与该修改前文件逐表 XML/值/格式/有效样式一致；`final/actual.xlsx` 为新实现。专项真实回读比较全部逻辑行、数值类型及精度、number format、工作表名/顺序、表头、筛选、冻结行、列宽和非填充样式。新旧 Worksheet XML 仅移除样式引用编号后完全一致。既有逐点 FE / 产率对应测试一起通过，未修改其期望。

四材料实际顺序 A/B/C/D，数据区有效填充为绿/蓝/绿/蓝；A 中两个独立实验、NH₃/NO₂⁻及各检测平行全部同绿。总表、全部表头、仅汇总表和空结果没有被染色或添加数据。实际文件无 Excel Table 样式覆盖静态填充。

内置 Artifact Tool 只读导入、渲染 `before/A.png` 与 `after/A.png`、`after/B.png`，已目视检查深色文字、浅底色及原表头。测试文件仍由原 writer 生成，不经 Artifact Tool 重写。原生 Excel/Origin 和 Android 真机未执行，不能用渲染替代其验收。

## 验证与证据

- 初始新增测试在旧实现下 2 FAIL / 1 PASS，日志保留；随后新增独立总表用例。
- 新增测试的第一次 typecheck 出现 `backgroundColor` 联合类型收窄错误，已局部修正，原失败日志保留；不修改产品逻辑以迎合测试。
- 最终专项 5 文件 / 59 项 PASS；最终全量 101 文件 / 1291 项 PASS（零 skip），保留原 2 workers 和 timeout。lint/typecheck、Web/Mobile 构建和 10 项文档检查 PASS；构建原有大 chunk/路由静态分类警告保留，不调整阈值。原字节 npm 日志 archive/hash 见证据目录 `VALIDATION.json`。
- 本轮可执行源码摘要 `1cff1fb5988102c1b24ff12106879cbd9fd771217d72e11d4036a6e962402799`（`electrocatalysis-source-v2-lf`）；精确提交包含 1 个生产文件、2 个测试文件及 3 个对应文档，没有其他源码或工具链改动。
- 102 项发布保护路径逐一与 `outputs/rc63-remediation-20261021/final/POST_COMMIT.json` 比较。两版 Stable 原归档及交付 generation/mirror 只读校验；`verified.json`、`postcommit.json` 保存实际结果。

## 发布边界与剩余事项

文档所称“BLOCKED / NO RELEASE RC”是此前历史状态，不能回写或覆盖后来已生成的冻结候选。现有 exact Release RC `161b9a6de9cfd357e63ab8dbc80526c188ac0d876a677d81881e85125e4701df` 及其 manifest/inventory/provenance 保持原样；**它不包含本次着色功能**，真机验收仍 PENDING。

本轮不构建/签名/收录 APK，不改版本，不进行新的 fresh checkout/live 安全或完整 Release 验证。新增源码若要进入下一 RC，必须重新冻结 clean commit/source，执行其主/fresh、安全、签名及全部 Release 门禁，生成新的 exact APK 并独立真机验收；不能继承旧 RC 的 PASS。

当前 Local Stable 仍为 1.0.62 / vc63，SHA256 `532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`；上一版仍 1.0.61 / vc62。Offline Recovery PENDING / NOT VERIFIED；原两份 2107 bytes 日志 RETENTION FAIL、17 条历史二进制缺失及远程 Linux CI 剩余状态不变。本轮只作独立、精确可回滚源码及对应测试/文档提交，不夹带安全补丁、超时修改或历史凭证更新。

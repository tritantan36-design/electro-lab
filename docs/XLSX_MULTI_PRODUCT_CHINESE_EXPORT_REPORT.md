# XLSX多产物与中文列导出

2026-10-20。基线 `cd48d46298507737b7975deb9539f6dfd434a87c`，开始时worktree/index clean。本轮仅迭代已有只读科研导出；不建设新计算模块、不改变数据库或发布APK。

## 初始核查与映射差异

Owner文档以旧58列工作簿为参考，但当前源码已是48列绘图表、57列仅汇总表：电解重复编号/条件计数及绘图9项汇总列已经移除，本轮不重复删除、不恢复它们。整条实验电压/创建时间/记录ID排序、独立永久分组、原检测顺序、4位显示与汇总分流沿用。

实际差异是：原第13列Primary Product按主模板产品复制到全部通道，导致NO₂⁻副产物行可能误标主产物；原始检测值单位在第44列；大部分表头英文，列定位/样式依赖展示标题。现将product前移到第3列、signalUnit前移到第11列，仍保留48个语义字段。9项历史汇总结果仅在专表并全部中文化。有效时间由ISO文本改成原时间对应的Excel数值日期，以UTC格式显示；无效时间原文保留，不能变成零或当前时间。

先核查了应用服务、repository和真实持久化类型：

| 通道 | 身份来源 | 原始值与已保存逐点结果 | 产品/单位 |
| --- | --- | --- | --- |
| primary | parameterSnapshot.template.product、record.signalType、冻结峰位 | record.signalValues/signalValue及inputSnapshot；record.replicateResults[].result | ammonia→NH₃（氨），oxime→环己酮肟；只用本通道曲线信号单位和本点/本通道产率单位 |
| nitriteByproduct | 保存的nitriteByproduct专用通道 | nitriteByproduct.signalValues及输入快照；replicateResults[]直接保存FE/产率 | NO₂⁻（亚硝酸根）；不借主产物结果/曲线/单位 |
| additional:<analyte> | additionalAnalytes[].analyte | 对应保存通道signalValues及输入；该通道replicateResults[].result | 当前domain支持ammonia→NH₃（氨），不复制主模板产品；未知标识保留原文并标记 |

`getExperimentRecordsByIds`调用Dexie原始bulkGet；应用服务只选范围ID，不normalize历史结果，不接当前标曲重算。原始点仍须序号及信号值同时匹配唯一逐点结果；原复制汇总检测、非有限值和ID拒绝规则保留。已有数据即使通道enabled为false也不丢；重复附加通道身份安全拒绝，避免同一身份被默默混用。通道保存的errorMessage只进入自身行的完整性状态。

反应类型不是检测产物。NO₂⁻→肟记录不因反应物名称生成NO₂⁻检测行。未知/缺失产品只显示原标识/未记录产物及未识别状态，不回退成氨或肟。当前持久化模型一个主通道只保存一个冻结NMR峰；跨记录1.35/1.95 ppm仍保留各自身份，不在导出中人为合成双峰重复。

## 单一列定义

`src/features/export/researchColumns.ts`以稳定key绑定导出语义，集中定义中文title、kind、宽度、format及数组顺序。`researchRows.ts`按key构造值，所有Sheet按同一schema投影；不再用英文字面标题定位催化剂、计数、ID或样式。类型中连续量用number；检测编号/曲线版本/计数/数据结构版本用integer；公式/软件/计算规则版本是原字符串，不能误转整数。

| 序号/key | 中文标题 |
| --- | --- |
| 1 catalyst | 催化剂名称 |
| 2 reaction | 反应类型 |
| 3 product | 检测产物 |
| 4 potential | 电压（V） |
| 5 charge | 库伦量（C） |
| 6 duration | 电解时间（s） |
| 7 electrolyte | 电解液 |
| 8 detectionItem | 检测项目 |
| 9 detectionOrdinal | 检测平行编号 |
| 10 rawMeasurement | 原始检测值 |
| 11 signalUnit | 原始检测值单位 |
| 12 pointFE | 法拉第效率（%） |
| 13 pointYield | 产率 |
| 14 yieldUnit | 产率单位 |
| 15 electrodeArea | 电极面积（cm²） |
| 16 recordId | 记录ID |
| 17 experimentId | 实验编号 |
| 18 createdAt | 记录创建时间 |
| 19 notes | 备注 |
| 20 channel | 检测通道 |
| 21 nmrPeak | 核磁峰位（ppm） |
| 22 rawCatalyst | 原始催化剂名称 |
| 23 rawSource | 原始数据来源 |
| 24 pointStatus | 逐点计算结果状态 |
| 25 dataStatus | 数据完整性状态 |
| 26 actualPointCount | 实际原始点数 |
| 27 statisticsCount | 参与统计点数 |
| 28 summaryCount | 历史汇总点数 |
| 29 rawState | 原始检测值状态 |
| 30 potentialState | 电压数据状态 |
| 31 voltageReference | 电压参比基准 |
| 32 curveId | 标准曲线ID |
| 33 curveVersion | 标准曲线版本 |
| 34 curveSlope | 标准曲线斜率 |
| 35 curveIntercept | 标准曲线截距 |
| 36 concentrationUnit | 浓度单位 |
| 37 dilution | 稀释倍数 |
| 38 volume | 电解液体积（mL） |
| 39 electronNumber | 反应电子数 |
| 40 formulaVersion | 公式版本 |
| 41 appVersion | 计算时软件版本 |
| 42 calculatedAt | 结果计算时间 |
| 43 recordStatus | 实验记录状态 |
| 44 anomalyFlags | 异常标记 |
| 45 calculationVersion | 计算规则版本 |
| 46 schemaVersion | 记录数据结构版本 |
| 47 snapshotVersion | 计算快照版本 |
| 48 groupId | 电解实验分组ID |

仅汇总表49–57列：信号均值、信号标准差、历史保存点数、法拉第效率均值（%）、法拉第效率标准差（%）、产率均值、产率标准差、历史保存法拉第效率（%）、历史保存产率。无原始点按通道仅保留一行，原值各自保存；检测编号/逐点量为空，不从均值反造点，也不销毁历史唯一结果。没有这类记录不生成空汇总表。

所有绘图表相同48列与筛选A:AV，汇总57列与筛选A:BE，冻结首行。总表/催化剂表不按产品拆表，催化剂名保持保存原文；系统保留名参与重名处理。永久ID只在后部；同实验各产品按稳定通道顺序相邻，通道内原始数组编号重置1。不同记录不按同日、催化剂、电压、电解液合并，库伦量/时间按各自原值。

普通连续量`0.####`，极小/极大非零量`0.####E+00`，整数`0`；只改显示，不toFixed/round、不把百分数除100。有效时间使用Date类型及`yyyy-mm-dd hh:mm:ss" UTC"`格式，不依赖设备时区；文本ID不变成数值。危险文本仍按String类型及防公式注入规则处理。保存的单位字符串保留，不统一不同产品单位。

## 实测与证据

最终源码digest `2eac8b788a7dcf4c37395c248820a2b98890acf4d0fb2fbb1073a290f2a91a78`。证据目录：`outputs/audits/xlsx-multi-product-20261020/`。

| 项目 | 本轮实测 |
| --- | --- |
| 专项真实XLSX | 2文件45测试PASS；`TARGETED.log`，其中39项科研XLSX测试 |
| Canonical full | 96文件1239测试PASS、零skip，139.91s；`FULL_TEST.log`。既有并发、timeout和科学负例不变 |
| lint / typecheck | PASS；`LINT.log` / `TYPECHECK.log` |
| 独立解析/版式 | 应用生成合成样例，总表8行、催化剂A5行、催化剂B3行、仅汇总1行数据；4表全中文表头，5幅预览已视觉核查；`INDEPENDENT_ARTIFACT_INSPECTION.json` |
| Web / Mobile | PASS；`WEB_BUILD.log` / `MOBILE_BUILD.log`。原路由分类/chunk-size提示保留，没有提高限制隐藏警告 |
| 文档与保护 | 10项维护测试、当前导航检查通过；`BEFORE.json` / `AFTER.json`核验两版Stable原字节/签名/权威/镜像和当前102路径hash不变；精确提交后另写`POST_COMMIT.json` |

新增10项真实回读覆盖：独立48列中文预期；同次NH₃×2/NO₂⁻×3及`13.6588942045`精度；独立多产物实验相邻/不同电荷时间；制肟反应物与产品分离/附加氨；仅副产物；缺FE/产率与重复点/本通道错误状态；多产物仅汇总；未知/缺失产品；停用但有数据/重复通道身份；UTC日期、非法日期及长文本ID。保留原单产物、双峰、无结果、零/非有限值、命名/注入、1000记录/3000点、Web/Android平台边界与首次离线/交互回归。预期中文表头在测试中独立写出，不只拿产品schema自我验证。

精确范围为新增列schema、2个导出实现、合成夹具与2个回归测试，以及导出规格/本报告/当前索引/工程基线，共10条路径；没有修改repository/应用范围选择、科学计算、数据库、UI或平台API。npm原字节隔离归档和manifest/hash按既有入口保留。
`FINAL_VERIFICATION.json`再次核对最终源码digest、6组最终npm日志manifest及原字节hash、保护集及交付generation一致；提交后的Git状态以`POST_COMMIT.json`为准。

## 未执行与发布边界

没有新依赖/锁文件/安全策略修改；canonical全量保留既有安全与发布负例。此次没有live/fresh npm audit、独立fresh checkout或Android Debug构建，不能引用以前源码PASS作为本轮结果，更不宣称audit clean。只读保护核查验证原Stable包/签名/权威/交付镜像，不是新包签名认证。

Current Stable仍1.0.62 / vc63，SHA256 `532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`；Previous仍1.0.61 / vc62，SHA256 `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`。本轮不改102条当前保护路径（原98项及前轮已授权更新的4项Debug交付索引），不重写原receipt/provenance、历史FAIL或旧验收。原2份2107 bytes日志RETENTION FAIL及17条历史二进制缺口不追改。

Android device smoke、新源码真机、原生Excel/Origin打开及远程Linux CI继续PENDING / NOT EXECUTED。Offline recovery继续PENDING / NOT VERIFIED。本轮无新APK、重签、版本递进、Stable晋升、tag/push/公开分发或清理；现有Debug不包含本轮功能。

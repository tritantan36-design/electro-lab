# 模板参数与标准曲线管理执行报告

日期：2026-10-08（客户端日期）。本轮为源码/UI工作流验证，不是Release或真机验收。

## Phase A 前置调查与范围

- HEAD：89a8d8044f1c8f7f73a85badfc5ae51db81dbed5；开始时工作区干净。
- 实际版本：src/config/appMeta.ts 的 1.0.60 / vc61；package.json 的 0.1.0 是私有工具版本。
- 四模板共用 SettingsPageContent.tsx 的 TemplateDetailPage。默认值写入复用 updateTemplateSettings；电子数只读。
- 标曲管理、类型详情、手动与拟合编辑器均在 SettingsPageContent.tsx；Settings 普通导航与 CalculateManagementContext 快捷入口复用同一路径。
- StandardCurve 已有 id/type/oximeNmrPeak/name/version/isDefault/slope/intercept/rSquared/validMin/validMax/points/createdAt/updatedAt/establishedAt/parentCurveId/supersededByCurveId。没有独立显示编号，复用版本号和现有 ID，不新增编号或 schema。
- 保存由 standardCurveCommands + standardCurveRepository 的 Dexie 单表事务完成，刷新由 useElectroLab 的 getCurves/setCurves 完成。当前保存会归档 parent；未引用 edit 可以原地更新，Phase B 才处理。
- 精确选择语义在 resolveCalculationCurve；本轮不改该实现。引用检查、删除保护、历史快照及备份保持原有边界。
- 源码中拟合编辑器只挂载一次 CurveFitCard（真正的“拟合结果”），不是两个结果组件；保留单一结果，将详细残差指标下沉，不误删图表。

| 范围 | Phase A | Phase B |
| --- | --- | --- |
| 模板两主卡、紧凑只读电子数、解释折叠 | 仅布局 | 不涉及 |
| 标曲名称/公式/轻量质量摘要、规则下移、新建入口 | 仅布局/已有新建导航 | 摘要进入预填编辑 |
| 手动/拟合密度及单一结果层级 | 仅布局 | 新版本保存及退出保护 |
| id/version/parent/current/事务 | 不修改 | 复用既有字段和事务，小范围收敛 |
| 计算/schema/历史实验/签名/Release/版本 | 禁止修改 | 禁止修改 |

## Phase A 结果

开始/结束HEAD均为89a8d8044f1c8f7f73a85badfc5ae51db81dbed5。开始干净；结束为本任务8个文件的未提交改动（CSS、三份规格、页面、两个测试、报告），未stage/commit。

- 四模板统一两张主卡；反应物/产物/主产物/副产物语义行保留。主电子数来自template.electronNumber；NO₃⁻制氨保留NO₂⁻电子数2和默认稀释倍数；两种肟保留NH₃电子数6/8；NO₂⁻制氨无副产物行。公共体积、面积、稀释、参比和FE极差偏好原值/保存路径不变。
- 48px紧凑输入行；电子数和FE说明折叠可访问，安全区/IME和底部导航未改。
- 类型管理页新建复用CalibrationCreationFlow，设为当前保留在历史项；名称/版本/公式/R²/范围摘要共用同一渲染函数，规则置底。总览规则在最终收口时也置底。
- 手动编辑器拆基本信息/参数/唯一结果，拟合保留标准点、唯一CurveFitCard、真实拟合图。详细SSE/s²/s等折叠；空白点、添加、删除、部分填写、重复浓度及原拟合规则均保留。
- Phase A最终独立执行 npm test（66文件/791测试）、npm run lint、npm run typecheck、npm run build、npm run android:debug（内部执行build:mobile及Capacitor sync）、git diff --check，均exit0。开始Phase B前已报告该结果。
- 浏览器320px浅/深色、指标同行、两主卡和单一拟合结果回归通过；截图位于outputs/template-calibration-management-{light,dark}-320.png、outputs/calibration-fit-editor-320.png。查看截图后去掉拥挤的第二个标题操作，历史项仍可切换当前。

## Phase B 实现与数据边界

Phase B开始HEAD同上，只有已知Phase A改动。无需schema、迁移或大规模服务改造；复用StandardCurve既有parentCurveId和分析物级version规则。

1. 当前“查看与编辑”、以往“基于此创建新版本”进入现有StandardCurveEditorPage，保留manual/fitted实际来源、峰位锁定、系数/R²/范围/备注/日期和真实标准点。标题/来源文字区分当前与历史上下文；新建仍走原流程。
2. 两种编辑器保存都生成createId("curve")的新ID，parentCurveId指向源曲线，名称不自动拼接机器编号。显示复用vN和现有ID的短文本（完整ID保留title），未新建日期流水编号。无修改提示后不创建副本。
3. standardCurveCommands.ts是唯一数据层修改：保存拒绝覆盖已存在ID；同一Dexie事务内检查源分析物/峰位、分配递增版本、取消同组旧current标记、插入新曲线。UI当前保存均setAsDefault=true；false调用明确保留为非当前。重复同ID请求拒绝，UI同步ref锁同时阻止两保存入口重复提交。
4. 旧source不再被派生操作归档/失活/补写supersededBy或updatedAt；旧current只更新isDefault=false。历史源已非当前时保持逐字段相同。手动“设为当前”继续复用原选择规则，只更新选择状态字段，不bulkPut归一化后的科学参数/日期。
5. 保留旧点、系数、R²、范围、name/id、建立/创建/更新时间；不修改任何历史实验、快照、修订或计算结果。没有跨存储补偿问题：本次写入均在已有单表Dexie事务内，真实中途故障测试确认回滚。
6. UI缺失范围直接使用持久化缺值显示—，不把normalizer内置fallback冒充实际保存范围。新保存可选范围也保留原输入缺值。未修改normalizeStandardCurve、resolveCalculationCurve、默认峰、计算/统计或预览/正式保存的来源解析器。
7. useCurveEditorSession共享脏草稿确认、Android/editor Back、失败保留输入、busy及同步锁；复用ConfirmSheet和既有useBackLayer。成功后原useElectroLab刷新曲线；快捷返回复用refreshCalculationSource，不另建缓存。
8. 特别边界：计算页主摘要在新current后刷新；管理前已打开的未保存高级参数草稿继续保留其明确curveId/稀释值，不静默改绑。取消后重新打开的无ID草稿使用新current。已有明确ID的历史/计算选择不会fallback到新current。

### Phase B 文件

- UI：src/ui/settings/SettingsPageContent.tsx、src/ui/settings/useCurveEditorSession.tsx、app/globals.css。
- 应用命令：src/application/standardCurves/standardCurveCommands.ts；repository/db/schema、类型模型和backup实现未修改。
- 测试：curveVersionedEditing.test.ts、phase7eWorkflow.test.ts、calculateManagementWorkflow.test.ts、androidBack.test.ts、appStartup.test.tsx、uiContracts.test.ts及两个仅测试隔离源的fixture。
- 规格：DESIGN.md、ui/SETTINGS_PAGE_SPEC.md、ui/GLOBAL_UI_SPEC.md；历史报告正文不重写。

### 回归覆盖与实际重试

- 新增12项真实fake-indexeddb/Dexie版本测试：v2→v3、历史派生、旧对象不变、重复提交、并发版本分配、插入中途故障完整回滚、无效/缺源/错峰拒绝、NH₃/NO₂⁻/两肟峰隔离、实验A/B快照不变、备份恢复和手动切current。
- 新增浏览器工作流：manual/fitted真实预填、无修改、脏草稿取消/丢弃、双入口同tick保存只一次、空白点保留、长名称320px、多历史、编辑后旧points不变；Android Back、真实DB保存故障/输入保留/重试和Calculate刷新。
- 原有精确ID无fallback、科学计算、Oxime双峰、backup严格校验、Android/IME/焦点测试全量继续运行。未更改resolveCalculationCurve的既有explicit-ID峰选择语义：选择器本身按峰过滤，源派生则命令拒绝错峰。
- 初次新增备份测试误将支持的旧容器兼容补齐metadata当成突变；改用真实反应匹配fixture，保持对参数/输入/结果快照及summary的精确相等断言，未修改restore实现。
- 新hook首轮lint发现render读ref，初始草稿改用useState快照；首轮typecheck发现Playwright动态runtime结果缺静态类型，补StandardCurve[]注解。
- 旧文案/返回注册位置断言随新UI和共享hook同步，保留创建方式/电子数/无原生重复监听等行为检查。既有Insights异步图表一次过早断言改为等待真实SVG，再保留原数量/值断言。
- 新快捷测试最初错误假定可覆盖未保存高级参数draft；源码证据确认该draft必须保留，增加主摘要刷新、旧draft身份和取消重开三步断言。随后修正“.advanced”匹配两个details的唯一定位；不是产品改写或放宽计算断言。

## 最终验证与发布边界

| 最终实际命令 | 结果 |
| --- | --- |
| npm test | PASS，67文件/805测试，最终独立一轮28.22s，exit0 |
| npx vitest run src/tests/calculateManagementWorkflow.test.ts | PASS，19测试，exit0 |
| npm run lint | PASS，exit0 |
| npm run typecheck | PASS，exit0 |
| npm run build | PASS，exit0 |
| npm run build:mobile | PASS，由npm run android:debug → android:sync执行，exit0 |
| npm run android:debug | PASS，Gradle BUILD SUCCESSFUL，184 tasks，exit0 |
| git diff --check | PASS，exit0；只有已有CRLF→LF提示，无空白错误 |

上述最终源码在完整测试后未再修改。构建仍有已知大chunk、Vinext路由静态分类未知及Gradle deprecated/flatDir警告，不当作新增错误或宣称warning-free。测试/编译因本机浏览器/Gradle缓存需求在批准的非沙盒执行环境运行；没有为通过测试调整依赖/安全审计。

最终HEAD仍89a8d8044f1c8f7f73a85badfc5ae51db81dbed5；Git为17个本任务路径的未提交改动（含3个新增路径），index空；没有任何commit/stage或处理未知更改。新报告和CURRENT_DOCUMENTATION_INDEX已更新。

- 未进行人工真机验收：PENDING；浏览器模拟不能替代Android设备验收。
- 当前仍1.0.60 / vc61，无版本/签名/安全例外变更；无Release artifact、tag/push/公开发布/Stable晋升。
- 只进行了允许的Debug编译，没有对既有APK重新构建覆盖或重签。只读复核既有1.0.60 RC SHA仍25ae2c9685a0aaefd9483244dad28922998ccbd3b772815170131e28a58cb63d；已验收1.0.59 Local Stable authority仍18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc。
- offline recovery继续PENDING / NOT VERIFIED，不宣称public/immutable Stable readiness。

## 结论

```text
PHASE A UI REFINEMENT PASS
PHASE B CURVE VERSIONED-EDIT WORKFLOW PASS
NO HISTORICAL CURVE / EXPERIMENT MUTATION
NO RELEASE OR VERSION CHANGE
```

“NO HISTORICAL CURVE MUTATION”指历史科学参数、点、名称、身份和时间不被编辑覆盖；显式current状态切换是必要且已经单独说明的允许变动。真机验收仍PENDING。

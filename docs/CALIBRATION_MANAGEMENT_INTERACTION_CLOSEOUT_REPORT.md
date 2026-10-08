# 标准曲线管理交互收口报告

日期：2026-10-08。执行用户提供的 calibration_management_interaction_closeout 文档。

## 范围与前置状态

开始HEAD：89a8d8044f1c8f7f73a85badfc5ae51db81dbed5。开始已有17个未提交路径，均为上一轮模板/标曲管理实施内容，已识别并保留，没有回滚、暂存或提交。上一轮报告 TEMPLATE_AND_CALIBRATION_MANAGEMENT_UI_VERSIONING_REPORT.md 保持历史记录。

本轮只修改标曲展示、导航、编辑器呈现、相关测试及规格/报告。上一轮 standardCurveCommands.ts 的事务实现、curveVersionedEditing.test.ts 的真实Dexie版本化回归保持不变；与HEAD比较时看到的这些dirty内容属于上一轮，不是本轮新增事务改写。

## 实施结果

- 新建 CalibrationSummaryCard / CalibrationSummary 共享三行摘要：第一行名称和保存日期的月份/版本同字号同权重；第二行公式更大、更粗、青绿；第三行R²和范围同行。长文本可换行，不省略有效信息。
- NH₃、NO₂⁻、肟1.35、肟1.95总览及类型/历史列表共用该摘要。当前每组一张，历史多张；缺失保存的R²或范围显示—，不使用normalize带来的builtin范围填补。月份/版本复用已有字段，不新增编码或schema。
- 删除列表当前Tag、完整ID/时间、查看与编辑、内联标曲详情、来源/质量说明及动作区。整卡点击进入独立 StandardCurveDetailPage；总览的分组文字入口仍可进入对应当前/历史列表。
- 新建标曲为“当前标曲”标题旁青绿文字，16px/850、44px命中，无加号或大型胶囊。坐标与计算规则仍最后折叠。
- 详情页包括一次摘要、基本信息、科学参数、来源与版本、按需折叠原始标准点及操作。公式/R²/范围不重复；科学区提供k/b、实际限值、拟合点数/空白信息。缺失日期/备注/父版本不伪造；存在但不可用的父版本显示不可用，不展示完整ID。
- 当前详情主操作“基于此修改”；历史详情主操作“基于此创建新版本”，次操作“设为当前”。编辑页显示“修改标曲”，保留预填及来源版本；仅一条“保存后将创建新版本；原标曲保留为历史，历史实验不变”短提示。
- 无修改保存仅提示“没有需要保存的修改”，不创建行。保存失败保留输入，双击仅一次提交；脏草稿Back确认和Android Back仍复用useCurveEditorSession/ConfirmSheet。
- 新建手动页仅基本信息与标曲参数两主卡，删除“参数结果”、重复公式/R²/范围/来源卡和历史默认说明；通用方程只在参数区一次出现。
- 新建拟合页保留基本信息、标准点、唯一拟合结果、真实拟合图和保存。删除底部重复“标准点详情”；SSE、残差方差、回归误差等明细仍折叠，范围输入仍可折叠设置，空白标记/点输入/删除命中保留。
- 两种新建页都无自动成为当前/原当前转历史/历史实验不变说明；已有编辑才有版本短提示。统一模块标题及只读类型/输入字段层级，无新增说明大卡。

## 计算、数据与导航边界

没有修改科学计算、FE/Yield、resolveCalculationCurve、显式ID、双峰计算语义、历史参数快照、数据库/备份schema、平台适配或Release治理。

已有保存事务继续新ID、新版本、实际parentCurveId、同一Dexie事务切换当前；旧曲线只改变current标记。原历史实验及快照不重新绑定或重算。版本编号沿用原规则，不引入新算法。

新建保留CalibrationCreationFlow类型→峰位→方式；有类型/峰位上下文时不重复询问。详情Back回原列表；编辑Back回来源详情。Calculate快捷入口仍保留反应/峰位作用域、未保存高级参数及exact curve ID，不静默换绑。

## 验证

最终工作区工程门：

| 门 | 结果 |
| --- | --- |
| npm test | PASS：68文件 / 816测试 |
| npm run lint | PASS，无警告 |
| npm run typecheck | PASS |
| npm run build | PASS |
| npm run build:mobile | PASS |
| npm run android:debug | PASS |
| git diff --check | PASS |

构建存在既有bundle >500kB、Gradle flatDir/deprecation提示，不涉及本轮失败或依赖升级。

新增calibrationInteractionUi测试覆盖全部默认分析物/峰位三行结构、无动作/ID/Tag、缺失R²/范围、不重复详情摘要、父版本/空白点、新建两方式去冗余及已有编辑唯一短提示。

真实浏览器phase7eWorkflow覆盖四类整卡→独立详情、同级标题字体/公式更突出、320px/长名称/130%局部字体/浅深主题、肟1.95上下文和保存按钮可达、当前/历史手动与拟合预填编辑、双击防重入及唯一当前。calculateManagementWorkflow继续覆盖Android Back、保存失败不改DB、失败后重试、Calculate草稿和exact选择ID不丢失。curveVersionedEditing真实Dexie测试继续覆盖原事务与历史不变语义。

截图在outputs/calibration-closeout-*、outputs/calibration-versions-long-name-320.png、outputs/calibration-fit-editor-320.png；只使用隔离测试origin/虚拟数据，未操作用户真实实验库。

## 版本、构建与剩余验收

### 人工浏览器反馈：标准点统一列标题

2026-10-08追加：标准点只在顶部保留单行浓度/吸光度列标题，肟按实际信号显示相对积分面积；每行删除重复文字，保留序号、两个输入与删除操作。列标题和输入复用同宽网格，自动空白识别及isBlank/includesBlank保存不变，无障碍名称包含标准点序号/字段及空白状态。22项浏览器/渲染测试、typecheck、lint、diff-check通过，包含列数/位置、无重复标签、自动空白与版本化保存回归。只改UI，无APK重建，真机待验。

### 人工浏览器反馈：小绿圆、自动空白与紧凑点行

2026-10-08追加：添加点视觉绿圆缩为24px（白加号24px），外部透明点击区域保持44px；浓度数值=0自动isBlank=true，非零/清空为false，删除勾选框，在标签显示“浓度（空白）”。既有标曲进入编辑仅初始化新草稿按浓度识别，旧曲线/历史快照不被回写，新版本沿用原isBlank/includesBlank字段与事务。回归模块未改，所有有效点仍原样参与拟合，不强制过原点或扣空白。点行间gap=0、上下padding各4px，输入和删除仍44px命中。补充0/0.0/非零/清空切换、保存标记、预填、旧曲线不变及k=.3/b=.1回归断言；npm test -- --maxWorkers=2完整68文件/816测试、typecheck、lint及diff-check全部通过。无新schema/版本/签名/Release或APK，真机仍待验。

### 人工浏览器反馈：添加点圆形绿底

2026-10-08追加：标准点添加按钮改为44px青绿色圆形实底与白色加号，位置、命中区域、aria-label及添加逻辑保持不变。补充浏览器圆角/前景色/非透明背景断言，沿用原新增点行为回归；仅CSS视觉修改，未构建APK或改变计算、数据及版本。

### 人工浏览器反馈：一级合并图标列表与创建字号收口

2026-10-08追加：首页四类型入口复用反应模板实际使用的settings-list-surface和SettingsRow，合并为单张圆角大卡；青绿折线图标、名称、右箭头，内部相邻项各一条分隔线。移除此前单项卡样式，三层导航、绿色横向新建和灰色页尾不变。创建/编辑的标准点序号、空白标签、拟合指标标签统一14px，指标值与公式19px；原基础表单14/19px继续共用模板字号变量，辅助单位/状态徽标/图表轴仍沿用通用样式。只改UI和测试/规格，未改计算、数据、签名、版本或构建APK。

验证：首次默认并发全测814/816通过，releaseSigning与sourceIdentityReproducibility各一项超过既有5秒测试时限；未改测试时限或相关代码。npm test -- --maxWorkers=2完整重跑68文件/816测试全部通过，typecheck及diff-check通过；移除改用共享行组件后未使用的ChevronRight导入，lint复核通过。实际浏览器验证单一卡容器、四图标、首行无横线/其余单线、320px/局部130%字体及浅深色；新增拟合真实输入后对比指标/公式字号，截图在outputs/calibration-closeout-overview-*与calibration-fit-editor-320.png。

### 人工浏览器反馈：规则统一为页尾注明

2026-10-08追加：新增共享CalibrationRulesNote，首页、类型列表、详情（含不可用状态）、手动/拟合新建及已有修改页的最后正文统一显示坐标/单位/正反算说明。去掉原规则卡片、图标和折叠交互，使用与电解液母版页注明相同的14px灰字、400字重、1.65行高；位置在保存/详情动作之后。移除手动参数卡重复的通用方程说明，实际公式与科学字段仍保留。36项相关测试、typecheck、lint和diff-check通过，覆盖四类三层页面及编辑返回的页尾位置/字体/无卡片，以及两种创建SSR页尾。仅展示调整，原计算/数据/签名/版本不变；浏览器预览可刷新，未重建APK，真机仍待验。

### 人工浏览器反馈：管理三层导航

2026-10-08追加：管理首页删除当前曲线摘要、当前标曲标题及轻量新建按钮，仅四个类型名称卡；恢复横向整行绿色“新建标曲”主按钮。点击类型进入原第二层当前/以往列表，列表布局及轻量新建保持不变；点击当前或历史曲线进入第三层独立详情，Back逐层返回。肟双峰仍独立，首页新建依次选择类型/峰位/方式；计算快捷入口仍按上下文直接进入第二层。没有计算、存储、版本/签名或Release修改，未重建APK。45项浏览器导航/快捷入口/契约测试、typecheck、lint及diff-check通过；包含四类型逐层往返、第一层无摘要/当前标题、整行新建打开类型选择、第二层原三行摘要及双峰隔离。320px/局部130%字号/浅深色截图更新，真机仍待验。

### 人工浏览器反馈：创建方式、标准点操作与行间距

2026-10-08追加四项：新建大标题分别“手动输入参数”/“标准点拟合”，删除重复方式副标题，已有编辑仍“修改标曲”；拟合表单删除适用范围输入入口；添加标准点仅青绿24px加号、44px命中，保留aria-label/title；只读类型放入同一form-list，使名称行自动获得与其他行相同分隔线、48px行高，无额外间隔。未改变线性回归、范围推导或版本化保存：新拟合仍从fit取范围，已有曲线保存继续保留原范围状态，历史实验不变。相关34项测试、typecheck、lint及diff-check通过，含实际行边界相接/等高、加号新增与删除点回归、标题及无范围输入断言。仅UI调整，预览热更新；未重建APK，真机仍待验。

### 人工浏览器反馈：详情顶部摘要简化

2026-10-08追加：仅详情顶部摘要删除R²/范围，保留名称/月版本与公式两行；名称及月版本16px，与基本信息小标题一致，公式19px。R²移到科学参数单次展示，实际上下限继续保留，列表三行及对应字号不变。只调整UI，不改计算、持久化、版本、签名或Release；未重建APK。补充SSR顶部无指标断言及四分析物/峰位浏览器两行/字号对比，22项相关测试、typecheck、lint及diff-check通过。完整构建结果仍指主轮记录，此追加未重复完整构建，真机待验。

### 人工浏览器反馈：标曲与模板字号统一

2026-10-08追加样式调整：标曲创建/编辑和模板共用字号变量（标题16px、标签14px、数值19px、普通辅助说明14px、折叠入口13px），模板原字号不变。标曲标准点输入由15px统一为19px、标签由12px统一为14px，拟合公式由16px统一为19px；基本表单原已共用14/19px，现显式共用变量。紧凑列表/独立详情层级不变，无源码计算/保存/版本/签名改动，也未重建APK。浏览器预览服务可热更新。补充实际computed-style对比、320px无横向溢出回归；相关12项浏览器测试、typecheck、lint、diff-check通过。上表816项及构建为交互收口主轮结果，此追加未重复完整构建或真机验收。

版本仍1.0.60 / vc61；没有修改签名、启用新RSA key、更改security exception、构建Release、生成Release manifest、Stable archive、tag/push/GitHub Release。无Git暂存或提交，本轮保持dirty开发状态。

验证Debug位于 android/app/build/outputs/apk/debug/app-debug.apk；它不是新Release或已验收Stable，不继承既有APK的真机验收。

现有Release Candidate SHA256仍25ae2c9685a0aaefd9483244dad28922998ccbd3b772815170131e28a58cb63d。

Stable authority仍为1.0.59/vc60 exact artifact SHA256：18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc。

**人工Android真机验收：PENDING / NOT VERIFIED。** 需要人工检查窄屏/系统字体、实际IME/系统导航安全区、Android实体Back、整卡详情与创建编辑切换、真实实验不丢失。浏览器及编译通过不代替这项验收。offline recovery仍PENDING / NOT VERIFIED；不宣称public/immutable Stable distribution readiness。

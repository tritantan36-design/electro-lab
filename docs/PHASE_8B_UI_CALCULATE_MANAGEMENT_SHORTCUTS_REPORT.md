# Phase 8B-UI — Calculate management shortcuts

日期：2026-10-02。实施基线：`61a6d80b6dd1d46ade3e78be07a3f49a3a8704e7`。

## 范围与结论

计算页反应、电解液、主/副分析物标曲选择浮层增加统一管理快捷入口，直达所属管理页面，返回保留当前实验。仅 UI/navigation 与对应数据源读取；不改科学计算或持久化结构。

版本保持 **1.0.59 / versionCode 60**。提示词中版本升级/发布前置状态描述已落后于实际基线；本轮没有升级、降级、签名迁移或发布治理修改。

## 变更文件

| 文件 | 变更 |
|---|---|
| `src/components/shared/BottomSheet.tsx` | 可选共享 leadingAction，统一 Settings2 管理按钮 |
| `src/ui/shared/InteractionPrimitives.tsx` | SingleSelectSheet 透传同一入口 |
| `app/globals.css` | 管理入口44px热区、21px图标、muted颜色、轻量按压/焦点态；反应定位高亮 |
| `src/navigation/calculateManagement.ts` | 仅导航用 discriminated context 和返回焦点目标 |
| `src/app/ElectroCatalysisApp.tsx` | 复用页面切换 owner，管理跳转、返回刷新及焦点；原计算页保持挂载，隐藏并 inert |
| `src/hooks/useElectroLab.ts` | 按 templates/curves/electrolytes 重新读取对应原数据源，不调用 setInput |
| `src/ui/pages/CalculatePage.tsx` | 三类管理入口、高级编辑暂停/恢复、不可用提示；主动切换反应/清空仍丢弃过期编辑UI |
| `src/ui/settings/SettingsPageContent.tsx` | 直接列表/类型详情入口，当前反应高亮，肟峰位过滤，返回 Calculate |
| `src/ui/settings/ElectrolyteTemplatesPage.tsx` | 复用同一列表正文；快捷路径直接进入指定反应二级页，普通 Settings 路径仍为原 Sheet |
| `src/tests/calculateManagementWorkflow.test.ts` | 18项真实 Chromium 应用工作流专项测试 |
| `src/tests/fixtures/management.html`, `management.tsx` | 隔离合成数据和故障注入；不访问用户浏览器/真机数据 |
| `src/tests/uiContracts.test.ts` | 更新旧源码字符串断言为 exact resolver 与共享列表契约 |
| `src/tests/appStartup.test.tsx` | 修正 nitrite-only 合法测试草稿缺失 reactionTemplateId；保留结果断言 |
| `docs/ui/GLOBAL_UI_SPEC.md`, `CALCULATE_PAGE_SPEC.md`, `SETTINGS_PAGE_SPEC.md`, `REGRESSION_CHECKLIST.md`, `UI_SPEC_AUDIT.md` | 新入口规格与回归记录 |
| 本报告 | 实施与验收证据 |

## 共享外壳与可达性

三个主入口及 NH₃/NO₂⁻ 副分析物标曲入口均使用 BottomSheet 原 header 的可选 leadingAction，不复制三套头部。标题依然居中，右侧关闭按钮保持原44px命中/32px圆形视觉，顶部拖动条不变。左侧透明44×44px按钮、21px Settings2、次级文字色、8px轻圆角，只在按压时使用 accent-soft；没有常驻“管理”字样或同权重大圆形装饰。

aria-label分别为 `管理反应模板`、`管理电解液母版`、`管理标曲`。键盘可达，focus-visible可见；测试覆盖三类入口的Tab约束、Escape、嵌套浮层逐级关闭与返回焦点。管理二级页进入时聚焦返回按钮。

375×812浅色/深色截图均已查看：`outputs/phase8b-ui/{reaction,electrolytes,curves}-{light,dark}.png`。标题居中、热区44px、无横向溢出。浮层尺寸、header固定/正文滚动、IME、安全区与底部导航CSS未改。

## 三条流程与上下文

1. Calculate → 选择反应类型 → 管理 → 反应模板列表。有效当前 reactionId 高亮；无有效反应不传 reactionId、不伪造默认定位。编辑沿用原 TemplateDetailPage。
2. Calculate → 选择电解液 → 管理 → 当前反应的电解液列表。反应固定，直接进入 scoped secondary page，无需再选反应。列表、新增、编辑、复制、排序、隐藏/删除及恢复默认沿用原实现与命令。
3. Calculate → 高级参数 → 选择标曲 → 管理 → 对应分析物类型详情。主产物由原模板解析；副分析物明确传 ammonia/nitrite；Oxime 传当前选择浮层的1.35/1.95峰位，类型详情仅展示该峰位。普通 Settings 标曲总览与双峰详情不受影响；没有新增详情新建入口或重设计标曲卡。

导航上下文统一 `source=calculate, returnTo=calculate`，仅保存 kind、所需 reactionId/analyte/peak 与高级模块返回目标。实验反应、标曲ID、电解液和数值仍由原 input/高级draft state持有，没有第二份业务状态。

## 返回与草稿

- 反应/电解液选择浮层进入管理前关闭。标曲管理同时暂停原高级参数浮层与标曲选择浮层；两者均解除 overlay/focus 注册，没有隐藏残留 Back layer。
- 管理页 Back 直接回 Calculate；编辑器 Back1退出编辑，Back2回 Calculate。使用原 Back 控制器优先级，不改 overlay/editor/secondary/internal/exit规则。点击底部“计算”也使用同一返回刷新流程。
- 返回不重新打开浮层，恢复对应反应按钮、电解液按钮或高级模块“修改”按钮焦点。
- Calculate保持挂载，高级参数使用原drafts和selectorPeak；暂停只控制可见性，再次主动点“修改”才恢复未保存值。取消仍不提交。真正切换反应/清空使旧编辑UI失效，不把旧分析物draft带入新反应。
- 四反应测试逐一比较往返前后持久草稿：reaction/material/potential/charge/time/electrolyte/信号平行样等不变；NH₃/NO₂⁻副检测也单独覆盖。

## 刷新与科学选择契约

- 返回只通过原 getTemplates/getCurves/preferences adapter 读取对应集合。读取失败提示重试，留在管理页，草稿保留；不重置输入，不调用 reaction-switch。
- 模板管理保存继续调用原 updateTemplateSettings/freezeExistingDraftDefaults：当前实验保留原默认参数语义，新的默认值影响以后新建/选择。测试修改默认稀释至777，确认当前草稿没有变成777；另注入模板显示名称变化，返回后 selector确实读到新集合而 reactionId不变。
- 现有产品没有内置反应删除入口，本轮不新增删除。测试通过隔离DB故障注入移除当前集合项，返回提示“当前反应不可用，请重新选择”，保留输入，隐藏结果/公式、禁用保存，不显示其他反应的fallback结果。无反应时选择Sheet也不高亮其他项。
- 电解液管理不改当前实验文本snapshot。实际编辑母版后列表/selector更新，原草稿“已填写实验条件，不能被母版覆盖”原样保留；反应集合、顺序、默认与隐藏语义不改。
- resolveCalculationCurve本体未修改。高级参数显示也使用同一个 exact resolver：显式ID只能解析对应类型可用合法峰位标曲；失效为null，不换当前标曲。没有ID仍读取对应current曲线；Oxime默认峰仍1.35。
- 显式历史1.95标曲失效的真实浏览器测试确认：ID保留、保存禁用、显示重新选择提示，重新打开高级编辑仍保留原ID并提示。副分析物失效也有对应提示。
- FE/yield、Mean/sample SD/n、完整条件分组、记录IDs/provenance、backup/restore、schema及持久化写入命令全部不改。

## Consistency matrix

以下PASS是自动化浏览器与原Back控制器证据，不代表Android16真机验收。

| Flow | Reaction shortcut | Electrolyte shortcut | Curve shortcut | Context | Back | Draft preserved |
|---|---|---|---|---|---|---|
| NO₂ → NH₃ | PASS | PASS | PASS | PASS | PASS | PASS |
| NO₃ → NH₃ | PASS | PASS | PASS | PASS | PASS | PASS |
| NO₂ → Oxime | PASS | PASS | PASS | PASS | PASS | PASS |
| NO₃ → Oxime | PASS | PASS | PASS | PASS | PASS | PASS |
| NO₃ → NO₂ | NA（无独立反应模板） | NA | PASS（NO₃→NH₃副检测） | PASS | PASS | PASS |

专项还覆盖无反应总览、缺失反应、默认参数编辑/刷新、母版snapshot、高级未保存稀释倍数、两个Oxime峰位、两个副分析物、exact历史曲线失效、内部编辑器返回、底部计算入口返回、主动反应切换与键盘约束。

## Quality gates

| Gate | 结果 |
|---|---|
| npm test（最终全量） | PASS：62文件/652测试，含18项本轮浏览器测试 |
| npm run lint | PASS |
| npm run typecheck | PASS |
| npm run build | PASS |
| npm run build:mobile | PASS（android:debug→android:sync完整执行该命令） |
| npm run android:debug | PASS：assembleDebug |
| git diff --check / staged --check | PASS |

Web/mobile有既存大chunk告警；Gradle有flatDir/弃用API告警，均非编译失败，本轮未调整依赖/工具链或审计策略。初轮测试修正旧断言/夹具后完整复跑。一次并行mobile构建触发浏览器fixture的Vite热重载导致测试失败；专项fixture忽略生成目录、Back注入等两帧完成注册，最终全量测试在无并行构建干扰下通过，未删减业务断言。

Android16设备上的物理返回键、软键盘/IME与真实手势：**NOT VERIFIED**。现有Back/IME自动回归通过且相关原生源码未改，不能据此声明真机PASS。Debug APK只用于质量门，不是签名RC；没有生成/替换 releases 下正式APK及副本。

## 提交隔离

仅提交本轮源码、测试、规格和报告；提交信息：`feat: add calculate shortcuts for reaction, template and curve management`。

原有未提交清理文件 `docs/CURRENT_DOCUMENTATION_INDEX.md`、`docs/android.md`、`docs/PROJECT_FILE_CLEANUP_AUDIT_2026-10-02.md`、`docs/PROJECT_FILE_RETENTION_POLICY.md` 原样留在工作区，不混入本轮提交。因此不声称整个工作区clean。package/lock、Drizzle/esbuild、签名文件、Android版本配置、manifest工具、release governance、审计策略均无本轮diff；没有push。

结论：**CALCULATE MANAGEMENT SHORTCUTS VERIFIED / REACTION–ELECTROLYTE–CURVE MANAGEMENT ACCESS COMPLETE / UI–NAVIGATION ONLY / NO SCIENTIFIC CONTRACT CHANGE**（Android真机部分仍待人工验证）。

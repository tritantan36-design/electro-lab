# Development friction remediation — Phase 4

2026-10-19 · **PHASE 4 ENGINEERING COMPLETE / LOCAL VERIFICATION PASS**。
本轮执行测试与样式契约整改4A–4D；不是产品重设计、新版本或Stable晋升。
新源码的真机抽查 **PENDING / NOT EXECUTED**，未拿旧APK验收替代。

## 1. 实施结果与范围

先建立[保护项迁移映射](TEST_STYLE_CONTRACT_MIGRATION.md)，再补测试、验证新旧并存、
做故障负例，之后才移除已被覆盖的标曲实现锁。全量文本候选按文件/行保留在
`final/SOURCE_LOCK_CANDIDATES.json`：62文件、1007个候选行。
这是保守盘点，不是把所有toContain/toMatch都判定为无用测试。

| 原保护项 | 已完成替代 | 保留的实际保护 |
| --- | --- | --- |
| uiContracts标曲整组源码路径/子串、JSX拼写、lifecycle源码regex | calibrationBehaviorContract真实组件三层导航、创建流程、上下文、详情动作和可见内容 | phase7eWorkflow真实Dexie新版本/当前切换、旧记录不变、两峰隔离；科学lifecycle测试不删 |
| calibrationInteractionUi的class顺序、HTML尾部regex、h2拼接与直属section数量锁 | 可访问标题/字段、真实标准点展开、页尾最后可见文本、规则唯一、列表与详情分工 | 纯curveForDisplay/curveRange缺失值、零值、半缺范围和I/A公式语义继续独立测试 |
| 摘要隐藏内部元数据及页尾内容保护 | 可见摘要禁止内部ID/完整时间戳及多余详情操作；规则位于所有控件之后且为最后可见文本 | 不要求固定class排列、直接子节点或HTML序列化方式 |
| 标曲CSS重复字号覆盖 | 使用现有management字号变量，消除冗余font-size及重复margin声明 | 字号数值、token、行距/间距、颜色、密度与实际布局不变 |

未批量删除其他模块的源码/架构锁。科学单位/峰区、计算golden、历史快照、事务/恢复、
revision ownership、重复保存、Back/focus/SafeArea/IME、安全与签名测试均保留。
仍需逐组按意图审查的静态断言明确保留，不宣称全库已完全去除实现耦合。

## 2. 新旧并存与负例证据

新增19项浏览器契约，使用项目锁定Chromium和实际管理组件。先新旧并存43项PASS，
再移除对应实现锁；原真实数据库工作流不改。展示夹具的save回调只观测调用边界，
不冒充真实持久化或数据库回滚；真实存储/事务由保留的原工作流和全量测试验证。

五类测试专用Vite虚拟转换分别注入真实被测模块，不修改磁盘产品文件：

| 故障 | 实际捕获结果 |
| --- | --- |
| 绕过手动编辑器单位校验 | 不再显示单位拒绝且错误调用save，被断言捕获 |
| 存储调用载荷斜率被改为999 | 与输入0.123不符，被精确载荷断言捕获 |
| 移除同步防重复保存锁 | 同一tick两保存入口产生2次调用，被次数断言捕获 |
| Tab事件被阻止而无法循环焦点 | 实际首尾焦点断言失败 |
| R²/范围强制改单列 | 两项实际top坐标不同，布局断言失败 |

上述五个独立负例实际exit1，均有转换前后不同hash、模块路径和完整失败日志。
正常canonical运行不启用转换。合法class顺序调整正例实际执行并PASS；不将它扩大表述为
任意组件/文件搬迁都已演练。证据为`verified-{unit,storage,duplicate,focus,layout,reorder}.json/.log`。
这些选择性负例命令使用test-name过滤，其他用例因此显示未运行；canonical full没有新增skip/retry，
原workers=2、navigation/suite timeout和保留的业务断言未放宽。

## 3. CSS与视觉验证

仅修改`app/globals.css`的等价标曲字号覆盖：标题16、标签14、数值19等仍复用原management变量，
不新增视觉token或删除未知旧选择器。不修改产品TS/TSX逻辑、科学计算或数据/schema。

矩阵为320/375/430 × light/dark × 100%/125%浏览器缩放，共12组。
测量覆盖首页/表单/详情关键布局、字号、行高、颜色、边框、margin/padding；
截图覆盖类型列表、详情、手动编辑、拟合编辑四视图，含长名称/公式、空值和多行内容。
125%为浏览器缩放，不宣称Android系统字体缩放的实机结论。

首轮12份测量完全一致，但10/48张拟合图PNG存在动画帧差异，未把它记为全量视觉PASS。
保留原`VISUAL_COMPARISON.json`及截图。随后暂复原仅本轮未提交CSS，修改前后都使用相同
reduced-motion条件重采（Recharts原生支持），未遮罩或设置像素容差，也未改变产品动画。

**静态结果：12/12测量JSON完全一致，48/48截图逐字节一致。**
`VISUAL_COMPARISON_STILL.json`记录前后hash；最终main与fresh采集还与该静态结果再次精确对照。
已抽看代表性的深色长名称详情、拟合图前后和320px/125%手动表单。
原真实App的安全区/IME/BottomSheet/导航测试也随full执行，但没有新的真机结果。

## 4. 最终干净基线与完整验证

工程基线：`167a721e1be92758ffdad3b02a897495a1857937`，clean。
Canonical source：`dd0397c5c72c31919bd898e11fd61bd613d4a85149c47d714ca4de5bd1f51385`。
之后仅精确提交本报告、迁移映射、工程状态与索引；最终docs-only commit和clean状态见
`final/FINAL_VERIFICATION.json`，不在本文自引用SHA。

| 实际执行项 | 结果 |
| --- | --- |
| 最终专项（含真实App管理/科学完整性浏览器工作流） | 6文件 / 104 PASS |
| 主工作区canonical full | 86文件 / 1150 PASS，零跳过 |
| 独立fresh checkout、npm ci、项目浏览器、canonical full | 86文件 / 1150 PASS，零跳过 |
| 主工作区lint / typecheck / diff-check | PASS |
| 主工作区Web / Mobile / Android Debug | PASS |
| 当前/上一版Stable exact核验 | 均PASS |
| fresh检出迁入原冻结材料核验 | PASS，原构建与本轮核验器身份分列 |
| 实时/fresh安全检查与独立安装 | CONDITIONAL PASS，原例外不变 |
| legacy私钥就绪检查 | LEGACY SIGNING CONTINUITY VERIFIED |
| 原受保护发布文件 | 102路径，0 hash变化 |

安全root-full仍真实exit1，仅GHSA-vfj7-8cjw-p6xm、8个High affected entries；
root omit-dev及两个Drizzle audit仍exit0/zero，当前/fresh安全suite各32项PASS。
15份原始安全证据及hash清单保存在`final/security-evidence/`；不宣称audit clean。
成功且检查干净的本轮fresh工作区通过Git移除，旧/未知/失败工作区未清理。

首轮clean2319b23的main/fresh各1150 PASS完整保留在`closeout/`。
收尾补强内容保护后，所有最终门从167a721重新运行在`final/`，没有借用旧源码PASS。
早期夹具错误、未获转换证据的正例尝试、动画截图差异及一次自动审批服务额度失败均保留在
[DEVELOPMENT_FAILURES](../outputs/audits/development-friction-phase4-20261019/DEVELOPMENT_FAILURES.md)。
审批失败时命令未执行；owner继续后按原host-permission流程重试，没有绕过审批。

精确工程提交：`cd3c983`补行为/矩阵映射；`3a0755a`替换标曲实现锁；
`2319b23`等价CSS收敛；`167a721`补齐摘要隐私和最后可见页尾保护。
完整证据：[阶段4目录](../outputs/audits/development-friction-phase4-20261019/)，最终结果位于`final/`。

## 5. 保持不变与待验证事项

当前Local Stable仍1.0.62/vc63，exact APK SHA256：
`532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`。
上一版1.0.61/vc62保留；原manifest、provenance、owner验收及authority/镜像/交付generation不变。
本轮CSS/测试源码不是旧APK的构建来源，不能替换其033a9fc/8bd564c5身份。

没有新Release构建/重签、版本变更、依赖/安全policy变更、实际晋升/退役、APK删除、tag/push或公开分发。
Debug仅由canonical工程门生成，不是新Stable候选。未执行远程Linux CI或新人工真机抽查。
阶段3历史审计的17条旧二进制缺失未处理，本轮未重跑全库history audit，也不把旧缺件改为PASS。
**Offline recovery继续PENDING / NOT VERIFIED**，无public/immutable readiness声明。

## 6. 下一步：阶段5计划（尚未执行）

1. **5A，能力隔离：**先确认Android/Web/PWA/Worker/D1/R2矩阵。默认建议保留D1工具并按显式能力隔离无关安装/生成任务，不删除整个Web栈；现存依赖/锁和四audit不能隐藏。依赖退役或policy调整先单独review。
2. **5B，小API与校验边界：**按实际成员收窄一个目标页面API；将应用层依赖完整backup模块的纯记录校验整理为单一共享实现，保留兼容re-export、旧数据语义和事务负例，不机械重写全App。
3. **5C，一致性与编排：**统一/校验数据库版本来源而不bump schema；绘制gate依赖图，去掉同轮无意义重复构建，保留独立fresh/安全职责；复用必须绑定真实来源和输入hash。
4. **5D，分步验证：**各组精确提交、专项负例，最终clean main/fresh及工程/安全/签名完整验证；旧Stable证据不变，列明真正减少的重复工作和仍需owner决定的事项。

详细实施/验收：[NEXT_PHASE_PLAN](../outputs/audits/development-friction-phase4-20261019/NEXT_PHASE_PLAN.md)。
阶段5需另行授权；阶段6再处理active文档和历史scratch/worktree整理，本轮不自动进入。

# Phase 4 — test/style protection mapping

2026-10-19。先建立映射，再补测试；本页不授权产品变化或科学保护删除。

## 本轮替换范围

| 原保护项/脆弱形式 | 保护意图 | 已有行为覆盖（保留） | 新增覆盖/拟替换内容 |
| --- | --- | --- | --- |
| uiContracts的标曲整组源码路径/子串、JSX顺序、lifecycle源码regex | 三层页面、类型/峰位上下文、创建方式、详情动作、版本化当前切换 | phase7eWorkflow三层/4类型/2方式/旧版本不变/真实Dexie保存；calculateManagementWorkflow草稿/失败/Back | calibrationBehaviorContract真实组件语义/页面流程；删除这组源码位置锁，不删除科学lifecycle行为测试 |
| calibrationInteractionUi的class顺序、HTML尾部regex、h2精确拼接、硬性直属section数量 | 页尾规则唯一、字段可访问、内容不重复、紧凑信息层级 | 同上及现有320px排版/保存回归 | 同一新浏览器契约按可访问标题、可见内容/操作和坐标验证；保留纯curveForDisplay/curveRange缺失值测试 |
| globals.css标曲heading/font重复声明和覆盖 | 原16/14/19字号、布局、留白 | phase7eWorkflow模板/标曲对照、旧safe-area/IME测试 | 320/375/430 × light/dark × 100%/125%矩阵；实际DOM/CSS测量和截图，修改前后比较 |

## 不替换/不降低

- standardCurve、calculationGolden、nitriteByproduct、auditRemediationPhase1：单位、峰区、回归/反算、缺失值科学语义。
- phase7eWorkflow、calculateManagementWorkflow：真实持久化、新ID/parent版本、双峰隔离、失败输入保留、dirty退出、同步防重入、Back/focus。
- backup/restore/repository事务与历史快照测试、release/security/signing/provenance测试全部保留。
- androidSafeArea、androidIme、androidBack及现有BottomSheet/focus行为测试保留。原源码架构/安全区锁不能没有等价证据就批量删除。
- uiContracts的非标曲部分与其他历史source/CSS锁本轮保留，分类后分批迁移，不把全库匹配都叫无用测试。

## 负例与收口要求

新旧并存先PASS，再删除映射内的实现锁。测试专用Vite transform负例仅运行独立负例命令，
故意注入单位校验、存储调用、同步防重入、focus trap及布局错误；实际行为断言必须失败。
不修改产品文件来注入，不开放生产bypass，不加大timeout/减少workers/新增skip。
合法组件包装/提取的正例应继续通过语义契约。保留每次命令/退出码/日志和可视测量。

CSS只合并证明冗余的标曲声明，不删除未知/旧选择器，不修改全局token、颜色、字体值或布局。
若实际前后布局不同，停止该CSS变更，不把新的视觉方案当成验收基线。

完整完成状态、验证基线、负例结果与仍保留项见后续阶段4报告，不以本映射页代替验证。

## 完成核对 — 2026-10-19

已按上表完成选定迁移，见[阶段4执行报告](DEVELOPMENT_FRICTION_PHASE_4_REPORT.md)。
先新旧并存43 PASS，再替换；最终104专项、main/fresh各1150 full PASS。
新增契约还明确保留可见摘要不泄露内部ID/完整时间戳，规则说明为最后可见正文，而非固定HTML尾部。
五类负例均由实际行为断言抓住；class重排正例有模块转换前后hash并PASS，
不夸大为已执行任意文件搬迁。12组测量与48张静态截图前后完全一致。
科学/事务/导航/平台保护及未选中的静态锁继续保留，不把全库候选匹配当成删除清单。
新源码真机抽查PENDING；完整基线/证据/剩余范围以执行报告为准。

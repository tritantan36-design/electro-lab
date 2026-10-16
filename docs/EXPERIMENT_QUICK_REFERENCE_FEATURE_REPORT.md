# Experiment Quick Reference Feature Report

后续增量入口（2026-10-16）：原 NMR 两页已按 owner 反馈合并；[检测试剂卡片整合](EXPERIMENT_QUICK_REFERENCE_DETECTION_CARD_CONSOLIDATION_REPORT.md)、[常用电解液配方](EXPERIMENT_QUICK_REFERENCE_COMMON_ELECTROLYTE_RECIPES_REPORT.md) 记录后续执行与验证。下文是初始实现的历史证据，不追改其四模块、SHA 或门禁结果；当前功能契约见 DESIGN / SETTINGS_PAGE_SPEC。

2026-10-16 · Settings → 实验速查 · READ-ONLY QUICK REFERENCE。

## 1. Executive Summary

新增设置首页入口、四模块纵向列表及直接展示完整内容的详情页。内容为 owner 文档确认的静态只读配方；没有创建配置系统、存储、自动联动或第二计算来源。复用现有 SettingsRow、Header、reducer 与 Back controller。

## 2. Scope / Non-Scope

实现标曲配置、显色/检测试剂、NMR 制样及 NMR 测试流程。没有编辑/新增/删除/搜索/收藏/复制/同步/导入导出/版本历史；不接入计算、记录、曲线版本、反应/电解液模板、preferences、DB 或 backup。无新依赖、无 schema 或科学算法变化；不 bump、不 Release、不换签名、不晋升、不 tag/push。

## 3. Starting Git / Source Identity

按提示词先 STOP，因为存在上轮清理的六份未提交文档。Owner 明确允许后精确提交为 `806f1e5d107e23d2d795eb19a3413d1652f90b2a`（docs: record APK retention and workspace cleanup），随后 worktree/index clean。这是实际功能 START_HEAD；START_SOURCE_DIGEST `ebf223c423f8fbe074d076e4630c453dfe06ee3f7888aba1fa75249b30e77a83`。修改前重新读取工程入口、索引、DESIGN、Settings 架构/源码/shared primitives 与相关测试，不依赖旧示例 SHA。

## 4. Information Architecture

Settings“实验与计算”末行：实验速查 / 标曲、显色剂与 NMR 实验信息。列表四行依序为标曲配置方案、显色/检测试剂配置、NMR 样品配置、NMR 测试方案，复用一张 settings-list-surface，不是宫格。详情在第二层直接显示完整章节，没有第三级 route 或折叠才能看到的核心答案。

## 5. Reference Data Contract

`src/features/experiment-reference/experimentReferenceData.ts`：readonly interfaces、四个 ID union、`as const satisfies readonly ...[]` 常量。每模块包含 title/description/intro/sections；章节包含可选 rows、steps、note。保留化学式、固定有效位、单位和辅助名称，属于本功能产品内容契约，不作为任何已保存曲线或计算默认值。

`src/ui/settings/experiment-reference/ExperimentQuickReferencePage.tsx` 是 stateless props-only 两层呈现，不依赖 LabApi。CSS 只使用既有 card/theme token、16px section 标题、14px内容、12px辅助名与可换行左右参数行；按 DESIGN 补充说明，不新增颜色体系。

## 6. Calibration Preparation

浓度以 N 计，ppm = mg-N·L⁻¹。NH₄⁺-N/NO₃⁻-N 0–2.00 ppm，点为 0/0.25/0.50/1.00/1.50/2.00。NO₂⁻-N 常用 0–0.20 ppm，点为 0/0.025/0.050/0.100/0.150/0.200；备用 0–0.50 ppm，点位不固定。

100 ppm-N、50 mL = 5.000 mg N：NH₄Cl 19.10 mg，KNO₃ 36.09 mg，NaNO₃ 30.34 mg，KNO₂ 30.38 mg，NaNO₂ 24.63 mg。注明纯品理论质量/按纯度修正及 K/Na 盐只表示同 N 浓度称量不同，不推断其他条件等价。

## 7. Detection Reagents

NH₃/NH₄⁺ 靛酚蓝655 nm：A为水杨酸5.00 g、无水 Na₃C₆H₅O₇ 5.00 g、NaOH4.00 g、水定容100 mL；B为 Na₂[Fe(CN)₅NO]·2H₂O 1.00 g、水定容100 mL；C为0.050 M NaClO工作液。样品先稀释，加B200 μL、A2.00 mL、NaClO1.00 mL，室温20 min，水参比。

NO₂⁻ Griess540 nm：C₆H₈N₂O₂S4.00 g、C₁₂H₁₆Cl₂N₂0.20 g、浓H₃PO₄10.0 mL、水定容50 mL；稀释样品加显色剂100 μL，20 min、水参比。不猜固定样品量。

NO₃⁻ UV220/275 nm：1.0 M HCl工作液及0.8 wt% NH₂SO₃H；稀释样品加前者100 μL及后者10 μL，20 min、水参比，A=A₂₂₀−2A₂₇₅。保留酸入水提示，不固定浓盐酸批次浓度或样品总体积。

## 8. NMR Sample

¹H NMR：电解液200 μL + D₂O200 μL + 10 mM DMSO内标液200 μL = 600 μL。DMSO参考2.50 ppm，肟主定量1.35 ppm、备用1.95 ppm。NMR标曲范围暂不固定；没有恢复旧DMSO母液体积换算。

## 9. NMR Protocol

重复显示¹H NMR和必要峰位，使本页独立可查。步骤为相位校正 → 基线校正 → DMSO定参考2.50 ppm → 预定义固定积分区间 → 相对积分。不添加未确认 NS/D1/pulse program/spectral width/receiver gain。

## 10. Navigation / Back

现有 useSettingsPageState 增加 experiment-reference section、referenceModule 与打开/返回动作；切换section或回Settings清空detail selection。无独立 hook/store/context/router。共享 SettingsSubpageHeader 注册唯一当前 secondary layer：详情Back回列表，列表Back回Settings。浏览器调用真实 appBackController 验证不退出根；既有 androidBack suite 验证原生监听及优先级。没有声称本轮已做 Android 真机人工 Back 验收。

## 11. Data / Persistence Boundary

新 feature/UI 不 import Dexie、repository、useElectroLab、localStorage、RestoreCoordinator 或 LabApi mutation。UI无输入/修改按钮，仅共用返回。真实浏览器通过只读五表 transaction 及所有 localStorage key/value 对比每个详情前后快照，包含原 draft updatedAt；没有剔除时间戳来掩盖写入。curves/records/drafts/templates/revisions/preferences 一致。test fixture 仅复用现有种子App，production backup payload/schema 不改。

## 12. Tests

修改前 baseline：5 files / 70 tests PASS（settingsPageState、settingsInformationUi、phase7eWorkflow、androidBack、uiContracts）。新增9项 data/render/reducer测试及3项真实App/browser行为，共12项；原断言保留，无新增 skip/only，无扩大 timeout。

| Gate | Actual result |
| --- | --- |
| 新内容+既有纯UI专项 | 5 files / 54 tests PASS |
| 新 browser 专项 | 3 PASS；-t reference仅筛选本次专项，原25项在full内运行 |
| 第一次完整 npm test -- --maxWorkers=2 | 73 files / 923 tests PASS；94.56 s |
| 最终串行 npm test -- --maxWorkers=2 | 73 files / 923 tests PASS；87.74 s；17:16:34 开始；exit0 |
| npm run lint | PASS，原始canonical命令 |
| npm run typecheck | PASS |

环境记录：首次浏览器找不到sandbox profile下的binary，指向既有 `C:/Users/minc/AppData/Local/ms-playwright` 后遇localhost访问拒绝；执行权限重试baseline通过。没有安装新浏览器/依赖。初次 typecheck 仅发现新增测试回调参数类型，lint 仅发现新增测试 loop `module` 命名，均已修复。

原lint还误扫此前迁入 `.release-work/legacy` 的完整历史 checkout/生成bundle；仅在现有 eslint globalIgnores 加 `.release-work/**`，与Git忽略/owner临时目录规则一致。未排除主 src/tests/app/scripts 或改规则severity。修正后直接 npm run lint PASS。排除临时目录的中间CLI重试不替代最终canonical门。

一轮后续 full 与移动构建并发触发 Vite HMR，主动停止、不计为验收；构建结束后再串行全量验证，不用受干扰结果覆盖第一次PASS或最终门禁。

另一次真实全量结果为68 files PASS/5 files FAIL、918 PASS/5超时（246.04 s），涉及旧date/editor/Escape/模板测试及新速查测试；失败保留，不宣称通过。清理本轮复制完成使命的 Gradle caches/wrapper、停止所有构建并恢复原浏览器日志环境后，最终原命令923项全部通过。没有改源码/测试超时/断言来换取PASS；临时目录监听/资源开销是环境相关推断，未冒称精确性能归因或引入A11优化。原Gradle缓存/SDK与构建日志保留。

## 13. Build Gates

Web `npm run build` PASS；`npm run build:mobile` PASS；`npm run android:debug -- --stacktrace` PASS，184 actionable tasks、28 executed/156 up-to-date、BUILD SUCCESSFUL 1m6s。最初Debug因本次进程 ANDROID_PREFS_ROOT 与 ANDROID_USER_HOME 冲突失败，移除冲突的进程变量后重试；没有改全局环境。SDK/JDK与既有Debug key只读，Gradle缓存从已有缓存复制到项目内部，Android用户目录/TEMP/TMP/Chromium诊断日志均指向项目内。

实际Debug为1.0.61/vc62、debuggable=true、4,656,032 bytes，SHA256 `7cceed3bc7399fe6be1d6c894e3812af4250d6e96430f38b7f867a5621acbf53`；嵌入开发 source `ae5ba09c6b71ad78e4de417e409e67011b3a704b2acaee1bbb8ea77d5f169013`、dirty工作来源806f1e5。这是验证产物，不是新Stable/Release；不收录到 outputs/apk，不复用旧真机PASS。按两份Stable保留规则，验证后不永久保留临时Debug APK。

已核对该Debug的完整SHA后精确删除临时APK，报告保留其身份；原Stable包不动。可重建Gradle caches/wrapper副本已清理，原用户Gradle缓存未修改；编排/Android/Chromium诊断材料留在项目内部 `.release-work/quick-reference/`。最终无新增永久APK副本。

已有大chunk、Vinext route unknown、Gradle flatDir/deprecation警告保留；不调warning阈值或开启A11优化。没有调用创建项目外worktree的安全Release流程。

## 14. Stable Boundary

起点/收尾重新枚举 outputs/releases、outputs/apk、canonical authority、package/locks、appMeta、security/signing policies 共100 protected文件，路径/hash一致。当前1.0.61/vc62 APK `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`、manifest `0a89829f2d6f62acb21e758050aa5e630c6da7d190383c4c89081942dce03362`、冻结executable5b26010/source985b0b38…原样，LATEST_STABLE byte-identical。前版1.0.59 Stable不变；无新版本、签名政策、安全exception或promotion。Offline recovery DEFERRED / PENDING / NOT VERIFIED，不认证public/immutable readiness。

## 15. Final Git / Source Identity

END_SOURCE_DIGEST `ae5ba09c6b71ad78e4de417e409e67011b3a704b2acaee1bbb8ea77d5f169013`，为新增功能/UI/tests及单项临时目录lint排除的开发source，不覆盖Stable provenance。精确stage本轮16份文件（最终以实际cached name-status为准），提交意图 `feat: add experiment quick reference`。本报告所属实际commit可用 `git log -1 --format=%H -- docs/EXPERIMENT_QUICK_REFERENCE_FEATURE_REPORT.md` 查询，避免自引用未来SHA；最终Git状态以交付时实读为准。无tag/push。

## 16. Final Verdict

**EXPERIMENT QUICK REFERENCE FEATURE PASS**。Settings entry IMPLEMENTED；index 4 MODULES VERIFIED；calibration/reagents/NMR sample/protocol内容测试通过；READ-ONLY / NO PERSISTENCE VERIFIED；既有Back controller与Settings navigation自动回归通过；FULL TEST / LINT / TYPECHECK / WEB / MOBILE / ANDROID DEBUG BUILD PASS。100 protected文件路径/hash原样，Stable authority及其artifact不变。精确提交后停止，不自动启动其他功能/发布任务。

Next：owner UI/content review。没有自动增加编辑/搜索/复制或Release/版本晋升。本轮人工检查了320px浅/深色截图；浏览器同时验证320/375px无横向溢出。截图证据在 `outputs/quick-reference/0..3-light/dark-320.png`。

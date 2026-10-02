# Current documentation index

最后源码核对：2026-10-01 / Phase 7J。CURRENT 文档描述当前源码；阶段报告记录当时事实，不等价于当前验收，也不能被追溯改写。7J定向日期/normalize优化后5/5完整原预算PASS、135指纹一致、604测试及完整门通过，A17/F7H-02 CLOSED；READY FOR STABLE PREPARATION / AWAITING USER AUTHORIZATION。未执行提交/版本升级/Stable发布。7H/7I当时失败报告原样保留。

| 文档 | 状态 | 用途 | Current / historical | 替代/优先于 | 最后核对 |
| --- | --- | --- | --- | --- | --- |
| [ARCHITECTURE](ARCHITECTURE.md) | CURRENT | 架构、平台入口、维护债务 | Current | 早期整页单体描述 | 2026-10-01 |
| [DATA_FLOW](DATA_FLOW.md) | CURRENT | 保存/计算/洞察/备份业务链 | Current | 早期 potential-only / 独立原始实验展示 | 2026-10-01 |
| [DESIGN](DESIGN.md) | CURRENT | 设计语言与现行 UI 合同 | Current | 旧禁用氨母版、深层 FAB 约定 | 2026-10-01 |
| [GLOBAL_UI_SPEC](ui/GLOBAL_UI_SPEC.md) | FROZEN/CURRENT | Safe Area、IME、Back、Sheet/焦点 | Current | 各页临时 inset 补丁 | 2026-10-01 |
| [CALCULATE_PAGE_SPEC](ui/CALCULATE_PAGE_SPEC.md) | FROZEN/CURRENT | 检测动作、双峰、公式说明、可靠性 | Current | 早期检测重复布局 | 2026-10-01 |
| [INSIGHTS_PAGE_SPEC](ui/INSIGHTS_PAGE_SPEC.md) | FROZEN/CURRENT | 双模式、完整条件、组内实验 | Current | 日历/独立原始实验/仅按电位排名 | 2026-10-01 |
| [RECORDS_PAGE_SPEC](ui/RECORDS_PAGE_SPEC.md) | FROZEN/CURRENT | 列表筛选与冻结卡片 | Current | 仅 Phase 5D 时期详情层级限制 | 2026-10-01 |
| [RECORD_DETAIL_SPEC](ui/RECORD_DETAIL_SPEC.md) | FROZEN/CURRENT | 详情新 IA 与历史追溯 | Current | 旧主区顺序 | 2026-10-01 |
| [SETTINGS_PAGE_SPEC](ui/SETTINGS_PAGE_SPEC.md) | FROZEN/CURRENT | 设置分区与曲线/母版管理 | Current | 新建曲线居上、深层 FAB | 2026-10-01 |
| [APPLICATION_LAYER](APPLICATION_LAYER.md) | CURRENT | 命令边界与 Hook 职责 | Current | 页面直接业务写入描述 | 2026-10-01 |
| [DATABASE_ACCESS_ARCHITECTURE](DATABASE_ACCESS_ARCHITECTURE.md) | CURRENT | 仓库/事务职责 | Current | 未收敛的写入口描述 | 2026-10-01 |
| [STATISTICS_ARCHITECTURE](STATISTICS_ARCHITECTURE.md) | CURRENT | 唯一数值语义与兼容 SD 契约 | Current | 不适用 | 2026-10-01 |
| [CALCULATION_VERSIONING](CALCULATION_VERSIONING.md) | CURRENT | provenance 与科学版本边界 | Current | 以 App 版本代替公式身份 | 2026-10-01 |
| [SETTINGS_PAGE_ARCHITECTURE](SETTINGS_PAGE_ARCHITECTURE.md) | CURRENT | composition、子页及共享组件 | Current | SettingsPage 单体实现描述 | 2026-10-01 |
| [REGRESSION_CHECKLIST](ui/REGRESSION_CHECKLIST.md) | FROZEN/CURRENT | 当前UI回归与未验证项记录 | Current | 旧固定32px/禁用氨/日历检查项 | 2026-10-01 |
| [RELEASE_GOVERNANCE](RELEASE_GOVERNANCE.md) | CURRENT | 唯一发布治理入口 | Current | 分散的版本/APK/dirty 发布规则 | 2026-10-01 |
| [PHASE_7_FINAL_FINDING_MATRIX](PHASE_7_FINAL_FINDING_MATRIX.md) | CURRENT AUDIT STATE | A01–A19状态与F7H新问题；A17/F7H-02已关闭 | Current final audit | 优先于7G READY与本轮文档的预期状态，不改写旧报告 | 2026-10-01 |
| [PHASE_7H_FINAL_AUDIT_CLOSEOUT](PHASE_7H_FINAL_AUDIT_CLOSEOUT.md) | FINAL AUDIT SNAPSHOT | 独立gate、5轮性能、证据边界与NOT READY判定 | Historical snapshot of current audit | 不等价于正式Release认证 | 2026-10-01 |
| [STABLE_PREPARATION_CHECKLIST](STABLE_PREPARATION_CHECKLIST.md) | READY / AWAITING AUTHORIZATION | 后续准备清单，尚未执行 | Current next-stage checklist | 已解除性能前置阻断，仍不能未经授权commit/bump/sign/release | 2026-10-01 |
| [PHASE_7I_PERFORMANCE_VALIDATION_REPORT](PHASE_7I_PERFORMANCE_VALIDATION_REPORT.md) | VALIDATION SNAPSHOT | 5fresh runs/20samples/原预算、GC/环境及1/5全PASS | Historical performance audit snapshot | 优先于7H未定位状态，不覆盖7H历史测量 | 2026-10-01 |
| [PHASE_7I_PERFORMANCE_DIAGNOSTIC_REPORT](PHASE_7I_PERFORMANCE_DIAGNOSTIC_REPORT.md) | DIAGNOSTIC SNAPSHOT | 日期/normalize/clone热点与因果置信度；等待授权7J | Historical diagnostic boundary | 不是生产优化、不是Android SLA或Stable发布认证 | 2026-10-01 |
| [PHASE_7J_TARGETED_PERFORMANCE_REMEDIATION_REPORT](PHASE_7J_TARGETED_PERFORMANCE_REMEDIATION_REPORT.md) | CURRENT REMEDIATION SNAPSHOT | 8生产文件最小优化；5/5全预算/135指纹/604测试/完整门 | Latest performance closeout | 优先于7H/7I当前性能状态，不改写历史 | 2026-10-01 |
| [PHASE_7J_OPTIMIZATION_EVIDENCE](PHASE_7J_OPTIMIZATION_EVIDENCE.md) | OPTIMIZATION EVIDENCE | 单步验证、缓存所有权/上界、等价性和因果边界 | Current optimization contract | 无长期用户数据缓存，不改变科学/存储语义 | 2026-10-01 |
| [PHASE_7G_CONSUMER_INVENTORY](PHASE_7G_CONSUMER_INVENTORY.md) | AUDIT SNAPSHOT | 删除/保留证据 | Historical snapshot | 不重写旧消费者清单 | 2026-10-01 |
| [PHASE_7G_PERFORMANCE_BASELINE](PHASE_7G_PERFORMANCE_BASELINE.md) | AUDIT SNAPSHOT | 主机合成基线与预算 | Historical snapshot | 不替代真机性能验收 | 2026-10-01 |
| [PHASE_7G_LOW_RISK_CLEANUP_REPORT](PHASE_7G_LOW_RISK_CLEANUP_REPORT.md) | CLOSEOUT SNAPSHOT | 本轮 finding 与 gate 事实 | Historical snapshot | 仅更新当前 finding，不改旧报告 | 2026-10-01 |
| 其余 PHASE_* / UI_SPEC_AUDIT / 历史 BUILD_REPORT / RELEASE_NOTES | HISTORICAL | 当时审计/验收/构建证据 | Historical | 上述 CURRENT 文档描述现状 | 保留原日期，不重新认证 |

Phase 7D 真机 USER VERIFIED / PASS 仅引用用户本轮文档所声明状态；Codex 未在本轮运行手机，不扩展到新 APK。当前未提交工作区及 Debug 不等于 Stable。所有发布约束均引用 RELEASE_GOVERNANCE，不复制或降低放行条件。

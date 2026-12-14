# Current documentation index

## 2026-12-14 最新 Local Stable：1.0.65 / vc66

[exact 验收](EXACT_APK_DEVICE_ACCEPTANCE_1_0_65_VC66.md)与[晋升报告](STABLE_PROMOTION_1_0_65_VC66_REPORT.md)：53e1aedfd76d…，原包原签名晋升；previous 1.0.64/vc65。下方条目保留历史语义，当前身份以 LOCAL_STABLE_AUTHORITY.json 为准。Offline Recovery / Linux CI 仍待验。


## 2026-12-09 最新 Local Stable：1.0.64 / vc65

[exact 验收](EXACT_APK_DEVICE_ACCEPTANCE_1_0_64_VC65.md)与[晋升报告](STABLE_PROMOTION_1_0_64_VC65_REPORT.md)：8ee439f156c7…，原包原签名晋升；previous 1.0.63/vc64。下方条目保留历史语义，当前身份以 LOCAL_STABLE_AUTHORITY.json 为准。Offline Recovery / Linux CI 仍待验。


## 2026-12-01 当前工程入口

当前治理源码、最新验证、冻结RC、Local Stable和独立待验事项统一见 [受控修复入口](CONTROLLED_REMEDIATION_2026_12_01.md)。1.0.64/vc65冻结RC待exact真机，1.0.63/vc64仍为Local Stable。治理提交不替换原APK来源。下方逐轮状态保留其历史上下文，当前事实以上述入口和唯一Stable机器权威为准。


2026-10-20 · 仅导航，不叠加阶段状态日志，不另立工程/Stable authority。
当前说明见[工程基线](CURRENT_ENGINEERING_BASELINE.md)；旧入口完整原文见[截至阶段5的历史索引](HISTORICAL_CURRENT_DOCUMENTATION_INDEX_THROUGH_PHASE_5.md)。
历史文件中的Current、OPEN、FAIL/PASS、SHA与版本均为当时事实，不覆盖本页入口，也不授权再次执行旧命令。

## 当前工作与操作边界

| 用途 | 入口 |
| --- | --- |
| 最新工程说明与未完成事项 | [CURRENT_ENGINEERING_BASELINE](CURRENT_ENGINEERING_BASELINE.md) |
| 本次GitHub同步工程快照 | [最终速查UI、105项专项及原失败边界](GITHUB_SYNC_PREPARATION_2026_11_17.md)；后续展示修订以此为准，原报告保留 |
| 实验速查稀释与矩阵初始阶段 | [静态稀释方案与独立核算](QUICK_REFERENCE_CALIBRATION_DILUTION_REPORT_2026_10_31.md)、[矩阵初版与EPERM记录](CALIBRATION_MATRIX_UNIT_SIMPLIFICATION_REPORT_2026_10_31.md) |
| 测试截图隔离及历史清理记录 | [隔离修复](TEST_SCREENSHOT_OUTPUT_ISOLATION_REPAIR_2026_10_26.md)、[最终清理与未恢复截图](PROJECT_CLEANUP_CONFIRMATION_2026_10_26.md)；RETENTION FAIL不追改 |
| XLSX 材料分表底色（修订） | [每表内按独立记录绿/蓝交替与真实回读](XLSX_EXPERIMENT_GROUP_COLORS_REPORT.md)；已纳入exact验收通过的1.0.63 Local Stable |
| 1.0.63 / vc64 Stable | [exact人工验收](EXACT_APK_DEVICE_ACCEPTANCE_1_0_63_VC64.md)、[lifecycle晋升与原包保护](STABLE_PROMOTION_1_0_63_VC64_REPORT.md)；6daecec8…，无rebuild/resign；[构建时RC证据](RELEASE_CANDIDATE_1_0_63_VC64_LATEST_XLSX_REPORT.md)、[旧候选修复](RC63_SECURITY_AND_LIFECYCLE_REMEDIATION_REPORT.md)、[早期FAIL](RELEASE_PREPARATION_1_0_63_VC64_REPORT.md)均保留 |
| 当前洞察历史/图表UI跟进 | [材料历史Tabs、共用逐电位详情与FE图实测](MATERIAL_COMPARISON_HISTORY_TABS_POLISH_REPORT.md)；只读呈现，不继承Stable真机验收 |
| 材料对比审计修复 | [参比保护、未入图记录入口及每次运行证据保留](MATERIAL_COMPARISON_AUDIT_REMEDIATION_REPORT.md)；原审计反例不改写，非新Release认证 |
| 材料对比控件精修 | [双行选材卡、紧凑历史Tab及图例删除Stop项](MATERIAL_COMPARISON_SELECTOR_TABS_UI_POLISH_REPORT.md)；图表/统计不改，真机待验 |
| Development Friction 最终结论 | [F01–F13逐项审计、五类流程与剩余事项](DEVELOPMENT_FRICTION_FINAL_AUDIT.md)：6 RESOLVED / 7 PARTIAL；不是全部解决或新Release认证 |
| 后续npm日志保留修复 | [受管入口、原字节归档与真实npm回归](NPM_LOG_RETENTION_REPAIR_REPORT.md)；原2份2107 bytes仍RETENTION FAIL，旧receipt不重写 |
| XLSX科研导出 | [原始点映射调查](RAW_POINT_EXPORT_MAPPING.md)、[实现与验证报告](XLSX_RESEARCH_EXPORT_IMPLEMENTATION_REPORT.md)；不继承Stable验收 |
| XLSX当前中文多产物契约 | [统一中文列定义、逐通道产品与真实文件验证](XLSX_MULTI_PRODUCT_CHINESE_EXPORT_REPORT.md)；48列绘图/57列仅汇总，永久分组、检测编号与排序保留 |
| 上一轮绘图/历史汇总分离 | [移除汇总绘图列及电解重复编号](XLSX_PLOT_EXPORT_REFINEMENT_REPORT.md)；后续中文列名/产品映射以上方契约为准，原报告保留 |
| 上一轮电解实验/检测平行分层 | [独立分组与排序实现历史](XLSX_EXPERIMENT_HIERARCHY_REPORT.md)；其中电解重复编号及58列已由上方契约取代，原报告保留 |
| 阶段6结果/验证 | [初始登记报告](DEVELOPMENT_FRICTION_PHASE_6_REPORT.md)、[原目录候选](DIRECTORY_CLEANUP_REVIEW_PHASE_6.md)、[最终逐路径审批方案](PHASE_6_CLEANUP_FINAL_OWNER_APPROVAL_PLAN.md)、[已授权两批清理执行报告](PHASE_6_CLEANUP_EXECUTION_REPORT.md)；旧计划中的待授权/零回收仅为当时事实 |
| 能力/安装/单轮gate | [能力矩阵](PROJECT_CAPABILITY_BOUNDARIES.md)：D1默认安装裁剪仍待独立评审 |
| 文档维护方法 | [自动检查与历史保留](maintenance/README.md) |
| 开发与冻结产物任务 | [task profiles](RELEASE_TASK_PROFILES.md)、[lifecycle](RELEASE_LIFECYCLE.md) |
| 唯一Current Local Stable机器权威 | [LOCAL_STABLE_AUTHORITY.json](LOCAL_STABLE_AUTHORITY.json)，版本/hash/previous角色以此为准 |
| 查找APK/交付 | [统一入口](../outputs/apk/INDEX.md)、[交付规则](APK_DELIVERY_RULES.md) |
| Current exact验收/晋升证据 | [1.0.63验收](EXACT_APK_DEVICE_ACCEPTANCE_1_0_63_VC64.md)、[1.0.63晋升](STABLE_PROMOTION_1_0_63_VC64_REPORT.md) |
| Previous exact证据 | [1.0.62验收](EXACT_APK_DEVICE_ACCEPTANCE_1_0_62_VC63.md)、[1.0.62晋升](STABLE_PROMOTION_1_0_62_VC63_REPORT.md)；1.0.61已转retired历史，原包/证据未删 |
| 保留/清理规则 | [retention](PROJECT_FILE_RETENTION_POLICY.md)；仅S05–S11已按精确授权执行，其他候选不等于删除授权 |
| 发布/签名/安全 | [治理](RELEASE_GOVERNANCE.md)、[签名](RELEASE_SIGNING_SETUP.md)、[standing decision](BRACES_STANDING_VERIFIED_BACKPORT_EXCEPTION_DECISION.md)；不是audit clean或新认证 |

## 现行工程契约

| 范围 | 文档 |
| --- | --- |
| 架构与数据流 | [Architecture](ARCHITECTURE.md)、[Data flow](DATA_FLOW.md)、[Application](APPLICATION_LAYER.md)、[Database](DATABASE_ACCESS_ARCHITECTURE.md)、[Statistics](STATISTICS_ARCHITECTURE.md)、[Settings](SETTINGS_PAGE_ARCHITECTURE.md) |
| 科学计算与版本 | [Formulas](formulas.md)、[Golden cases](calculation-golden-cases.md)、[Versioning](CALCULATION_VERSIONING.md) |
| UI设计与标曲优先级 | [Design](DESIGN.md)、[Current calibration UI](CURRENT_CALIBRATION_UI_CONTRACT.md)；标曲冲突优先后者，其他全局token/导航不废止 |
| 全局/页面UI | [Global](ui/GLOBAL_UI_SPEC.md)、[Calculate](ui/CALCULATE_PAGE_SPEC.md)、[Records](ui/RECORDS_PAGE_SPEC.md)、[Record detail](ui/RECORD_DETAIL_SPEC.md)、[Insights](ui/INSIGHTS_PAGE_SPEC.md)、[Settings](ui/SETTINGS_PAGE_SPEC.md) |
| 数据追溯/备份/UI回归 | [Traceability](data/DATA_TRACEABILITY_SPEC.md)、[Export/backup](data/EXPORT_AND_BACKUP_SPEC.md)、[Regression checklist](ui/REGRESSION_CHECKLIST.md) |

这些契约不是新真机验收证明。原scientific/schema/事务、安全和UI语义不因整理变更。

## 独立阶段证据，不冒充当前状态

- 开发/发布摩擦整改：[阶段1](DEVELOPMENT_FRICTION_PHASE_1_REPORT.md)、[阶段2](DEVELOPMENT_FRICTION_PHASE_2_REPORT.md)、[阶段3](DEVELOPMENT_FRICTION_PHASE_3_REPORT.md)、[阶段4](DEVELOPMENT_FRICTION_PHASE_4_REPORT.md)、[阶段5](DEVELOPMENT_FRICTION_PHASE_5_REPORT.md)、[阶段6](DEVELOPMENT_FRICTION_PHASE_6_REPORT.md)。
- 已完成架构与测量：[A10 closeout](A10_ARCHITECTURE_REFACTOR_CLOSEOUT_REVIEW.md)、[A11 measurement](A11_PERFORMANCE_MEASUREMENT_BASELINE_REPORT.md)、[测量复现](../scripts/performance/README.md)、[测试迁移保护映射](TEST_STYLE_CONTRACT_MIGRATION.md)。
- 旧完整入口：[工程状态历史快照](HISTORICAL_CURRENT_ENGINEERING_BASELINE_THROUGH_PHASE_5.md)、[索引历史快照](HISTORICAL_CURRENT_DOCUMENTATION_INDEX_THROUGH_PHASE_5.md)。原报告/旧schema/UI锁/验收/FAIL/PASS不改写，F7H-01历史污染不“清洗”。
- 逐文件分类：[A08 inventory](A08_DOCUMENTATION_INVENTORY.md)是历史盘点；本轮目录/文档普查在[阶段6证据目录](../outputs/audits/development-friction-phase6-20261019/)。

Offline recovery仍PENDING / NOT VERIFIED；public/immutable readiness未认证。历史17项旧缺件不因此变PASS。
不从旧报告自动恢复pending任务；不自动安装、构建、签名、删除、提交产品源码、晋升、tag/push或公开分发。

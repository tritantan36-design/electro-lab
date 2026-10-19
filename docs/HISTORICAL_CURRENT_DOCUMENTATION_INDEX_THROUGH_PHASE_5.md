# Historical snapshot — NOT CURRENT AUTHORITY

本页仅保留阶段5收尾时的旧入口原文。下方Current、未实施、待验收及版本/SHA均为当时事实；当前状态请看[工程入口](CURRENT_ENGINEERING_BASELINE.md)与[当前索引](CURRENT_DOCUMENTATION_INDEX.md)。

<!-- original:start -->
# Current documentation index

2026-10-19 当前开发维护：[阶段5执行报告](DEVELOPMENT_FRICTION_PHASE_5_REPORT.md)、[能力矩阵/单轮门禁边界](PROJECT_CAPABILITY_BOUNDARIES.md)。Calibration窄API、纯record校验共享边界、数据库版本一致性及单轮Mobile构建复用已实施；78专项、主/fresh各1173 full及主工程门PASS，安全仍原例外CONDITIONAL PASS、legacy签名PASS，102项保护hash不变。5A默认D1安装裁剪未实施，待独立评审，非全部子项关闭。工程clean bfff44c/source2d3389c4；Stable/版本/依赖及原验收来源不变，无Release构建/重签/晋升/历史APK删除。阶段6计划见报告，尚未执行；offline recovery PENDING / NOT VERIFIED。

以下阶段4及更早段落为当时历史维护快照，当前工程状态以上方阶段5入口及CURRENT_ENGINEERING_BASELINE为准。

2026-10-19 当前开发维护：[阶段4执行报告](DEVELOPMENT_FRICTION_PHASE_4_REPORT.md)、[测试保护映射](TEST_STYLE_CONTRACT_MIGRATION.md)。选定标曲源码/HTML锁已由行为测试替代，等价CSS覆盖已收敛；clean167a721/source dd0397c5，104专项、main/fresh各1150 full及工程门PASS，五负例捕获/class重排正例PASS，12组测量/48张静态图一致。Fresh安全仍CONDITIONAL PASS，legacy签名PASS，102项保护文件不变。无版本/Stable/依赖变更或Release重建/重签/历史APK删除；新源码真机抽查PENDING。阶段5计划见报告，未执行；offline recovery PENDING / NOT VERIFIED。

以下阶段3及更早段落是当时历史维护快照，当前工程维护状态以上方阶段4入口为准。

2026-10-19 当前开发维护：[阶段3执行报告](DEVELOPMENT_FRICTION_PHASE_3_REPORT.md)与[交付/生命周期入口](RELEASE_LIFECYCLE.md)。定向交付与独立历史审计、密封计划、授权prepare/apply/recover及精确退役保护落地；clean eb526a5/source f4cfddca，165专项、main/fresh各1135 full及工程门PASS，fresh安全仍CONDITIONAL PASS，legacy签名PASS。102份保护文件hash不变，无真实晋升/退役、APK删除、版本/产品/Stable修改。历史审计17条旧缺件继续FAIL/NOT REVERIFIED，不影响无关目标开发。阶段4详细计划见报告，尚未执行；offline recovery PENDING / NOT VERIFIED。

以下阶段2和阶段1段落为当时历史维护快照；当前维护状态以上方阶段3入口为准。

2026-10-19 当前开发维护：[阶段2执行报告](DEVELOPMENT_FRICTION_PHASE_2_REPORT.md)与[任务profile/冻结核验入口](RELEASE_TASK_PROFILES.md)。只读doctor、独立exact verifier、原构建Git blob历史安全证明已落地；clean8c10c68/source9be0f403，184专项、main/fresh各1034 full及工程门PASS、fresh安全仍原例外CONDITIONAL PASS。102份受保护文件不变，当前Stable/版本/产品不变；阶段3计划见报告，尚未执行、需另行授权。首轮沙箱失败原证据保留，未放宽测试。

以下阶段1说明为当时历史维护快照，阶段2状态以上方入口为准。

2026-10-18 开发维护：[降低开发/版本递进阻塞的阶段 1](DEVELOPMENT_FRICTION_PHASE_1_REPORT.md)已实现并本地验证。独立版本契约、项目锁定浏览器与受管 scratch/bootstrap 落地；clean4833cf5/source240704c1，main 与独立 fresh checkout 各1005 full PASS，工程门PASS、fresh安全仍原例外CONDITIONAL PASS。Linux CI配置已补齐但未实际远程执行。产品/版本/当前Stable authority未变；下一步阶段2（生命周期/历史安全边界）尚未执行，需另行授权。

## Current Local Stable — 2026-10-18 / 1.0.62 / vc63

**STABLE PROMOTION PASS / EXACT-ARTIFACT DEVICE ACCEPTANCE PASS / LOCAL ARCHIVE COMPLETE.**
见[当前 authority](LOCAL_STABLE_AUTHORITY.json)、[晋升报告](STABLE_PROMOTION_1_0_62_VC63_REPORT.md)、[本次 exact 人工验收](EXACT_APK_DEVICE_ACCEPTANCE_1_0_62_VC63.md)与[清单](STABLE_PREPARATION_CHECKLIST.md)。当前 APK SHA `532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`，原 manifest `7fdee4d9a73a096ba64e40272fca27a6bc5947cce53bdba88514c1a629a0e6cf`。未重建/重签；包内来源仍033a9fc/8bd564c5，不冒充工具维护基线36ce8ec/292fbb65。991 full及工程门PASS，fresh安全仍原例外CONDITIONAL PASS。上一版Stable 1.0.61保留，1.0.59二进制按新授权删除、所有历史证据保留。Offline recovery PENDING / NOT VERIFIED，无 public/immutable readiness、tag/push/公开发布。

## Historical development and release journal — 以下为当时快照

2026-10-18：[历史 Stable metadata-only 兼容修复](RETIRED_STABLE_METADATA_COMPATIBILITY.md)已获 owner 授权；删除 1.0.59 APK 后保留原历史 PASS 证据，不把缺失二进制当作当前可验证 Stable。当前仍是晋升前状态，后续实际结果另记。

## 当前导航 — A08 / 2026-10-10

2026-10-18 本轮收尾：owner 已授权撤回中断前的阶段 4 增量，只提交阶段 1–3 工具修复，再从 clean baseline 执行完整工程门及现有冻结 RC 验证。[本轮执行报告](../outputs/toolchain-closeout/REPORT.md)记录实际 commit、source digest、逐门结果及 STOP/验收出口；不重新制作 RC、不晋升 Stable，不改正式 authority/LATEST_STABLE。下方“未提交”等叙述是此前阶段快照。

2026-10-18 后续：[发布工具阶段 1–3 修复](RELEASE_TOOLCHAIN_REMEDIATION_STAGES_1_3.md)已实施，真实 collector 两次成功（5 个现存 APK、0 新 APK 字节、0 删除）；215 份旧受保护文件 hash 不变，旧验收 receipt 原字节保留。交付兼容阻塞已解除；新增可信归档定位及只读清理引用计划。当前 Stable 仍 1.0.61/vc62，冻结 1.0.62/vc63 RC 仍待 exact 真机验收；未重建/重签/晋升。本段是下方当时 RC62-DELIVERY-01 阻塞快照的后续，不追改旧报告或冻结 APK 证据。

2026-10-18：[RC62-VERSION-01](RC62_VERSION_01_CONTRACT_ALIGNMENT_REPORT.md)已解决，仅同步独立严格预期为owner授权1.0.62/vc63。Clean033a9fc / source8bd564c5，27专项、945全量及产物级再跑945全部通过，所有工程/签名门PASS、fresh安全CONDITIONAL PASS。[Exact Release RC532e754d… / manifest7fdee4d9…已验证，待owner真机验收](1_0_62_VC63_RELEASE_CANDIDATE_PREPARATION.md#15-2026-10-18-current-result--exact-rc-verified)。另有RC62-DELIVERY-01：collector拒绝旧Debug验收状态字段差异，未覆盖旧记录或更新全局INDEX/CATALOG；直接使用报告内RC路径。不声称全部交付收录PASS；当前Stable仍1.0.61/vc62，未晋升/tag/push，offline recovery未验证。

2026-10-16 feature evidence：[实验速查功能报告](EXPERIMENT_QUICK_REFERENCE_FEATURE_REPORT.md)（初始证据）、[检测试剂卡片整合报告](EXPERIMENT_QUICK_REFERENCE_DETECTION_CARD_CONSOLIDATION_REPORT.md)、[常用电解液配方报告](EXPERIMENT_QUICK_REFERENCE_COMMON_ELECTROLYTE_RECIPES_REPORT.md)。当前为四类静态只读内容与两层返回，新增500 mL常用电解液，NMR 保持合并为“环己酮肟NMR定量”；不更新冻结 Stable authority，不重开 A08/A10/A11。

Post-A08 一次性历史残留卫生：见 [cleanup report](HISTORICAL_RESIDUAL_CLEANUP_REPORT.md)、[inventory](HISTORICAL_RESIDUAL_CLEANUP_INVENTORY.md)、[exact delete manifest](HISTORICAL_RESIDUAL_DELETE_MANIFEST.md)。仅清理无引用的生成缓存，不更改当前工程/Stable authority 或重开技术阶段。

唯一工程状态入口：[CURRENT_ENGINEERING_BASELINE](CURRENT_ENGINEERING_BASELINE.md)。本索引仅导航，不另立工程/Stable authority。逐文件分类见 [inventory](A08_DOCUMENTATION_INVENTORY.md)，验证见 [A08 report](A08_DOCUMENTATION_BASELINE_CONSOLIDATION_REPORT.md)。

| 角色 | 当前入口 / 分类 |
| --- | --- |
| 当前工程基线 | CURRENT_ENGINEERING_BASELINE：A08/A10 RESOLVED；A09 IMPROVED / ONGOING / NON-BLOCKING；A11 BASELINE COMPLETE，A11-2 DEFERRED / NOT JUSTIFIED AT EXPECTED NORMAL SCALE |
| 当前架构/路线 | [Architecture](ARCHITECTURE.md)、[Settings](SETTINGS_PAGE_ARCHITECTURE.md)、[plan](POST_1_0_61_ARCHITECTURE_PLAN.md) 当前摘要；计划下方旧路线 HISTORICAL |
| 当前标曲契约 | [CURRENT_CALIBRATION_UI_CONTRACT](CURRENT_CALIBRATION_UI_CONTRACT.md) 优先于 DESIGN/GLOBAL_UI_SPEC/SETTINGS_PAGE_SPEC 冲突的旧标曲段；未冲突全局 token、安全区/导航仍有效 |
| UI/数据契约 | [DESIGN](DESIGN.md)、[Global](ui/GLOBAL_UI_SPEC.md)、[Calculate](ui/CALCULATE_PAGE_SPEC.md)、[Records](ui/RECORDS_PAGE_SPEC.md)、[Detail](ui/RECORD_DETAIL_SPEC.md)、[Insights](ui/INSIGHTS_PAGE_SPEC.md)、[Settings](ui/SETTINGS_PAGE_SPEC.md)、[traceability](data/DATA_TRACEABILITY_SPEC.md)、[export/backup](data/EXPORT_AND_BACKUP_SPEC.md)；不是新验收证明 |
| 发布/安全规则 | [治理](RELEASE_GOVERNANCE.md)、[签名](RELEASE_SIGNING_SETUP.md)、[交付](APK_DELIVERY_RULES.md)、[standing braces decision](BRACES_STANDING_VERIFIED_BACKPORT_EXCEPTION_DECISION.md)；政策不变，不宣称新 audit clean |
| Current Local Stable | [LOCAL_STABLE_AUTHORITY.json](LOCAL_STABLE_AUTHORITY.json)，1.0.61 / vc62 / 37936e2db212…；outputs/apk/LATEST_STABLE.json 是原字节镜像，不是第二权威 |
| Exact Stable EVIDENCE | [验收](EXACT_APK_DEVICE_ACCEPTANCE_1_0_61_VC62_UI_REFRESH.md)、[promotion](STABLE_PROMOTION_1_0_61_VC62_REPORT.md)、[closeout](STABLE_CLOSEOUT_AUDIT_1_0_61_VC62.md)、[RC preparation](RELEASE_PREPARATION_1_0_61_VC62_UI_REFRESH_REPORT.md)；冻结证据不随开发改写 |
| A10 EVIDENCE | [closeout](A10_ARCHITECTURE_REFACTOR_CLOSEOUT_REVIEW.md)及各专项；旧 A10_2 综合报告 SUPERSEDED scope，不代表编辑器未迁出 |
| A11 EVIDENCE | [measurement](A11_PERFORMANCE_MEASUREMENT_BASELINE_REPORT.md)、[复现方法](../scripts/performance/README.md)；旧 decision pending 为当时状态，当前优化暂缓 |
| Historical / Superseded | 旧 [NEXT baseline](POST_1_0_61_NEXT_DEVELOPMENT_BASELINE.md)、root DEVELOPMENT_STATUS、旧指南/阶段报告；1.0.59 Historical Stable、07ee NOT PROMOTED RC、Debug 非 Stable |
| Deferred | offline recovery DEFERRED / PENDING / NOT VERIFIED；A11-2 暂缓；不是正常开发 blocker，public/immutable readiness 未认证 |

后续更新当前基线和本导航，执行报告保留阶段证据；不追改旧 SHA、PASS/FAIL、版本或 F7H-01 历史污染。

## Historical index journal — 非当前状态权威

以下全部为按日期保留的旧入口快照，包括写有 “Current”、OPEN、pending、readiness 的旧标题/表格；不能覆盖上方入口或要求再次执行 A10/A11 优化。

## Current development cycle — post-1.0.61 — 2026-10-10

**A11 PERFORMANCE MEASUREMENT BASELINE COMPLETE / MEASUREMENT PASS**。见 [性能基线报告](A11_PERFORMANCE_MEASUREMENT_BASELINE_REPORT.md)。真实 Chromium/App/IndexedDB，100/500/1000 balanced/history-heavy 与 5/50/200 points；正式 warm/count/cold 三组独立证据，3 warm-up/10 measured、20 次详情往返。压力规模热点为 history-heavy group（约248ms）及200点fitted UI（open241/update203ms），不是单次OLS；Settings/manager入口、单条详情不建议优化。仅新增测试测量 harness/结果/docs，0 production optimization；开发 source 72b01e0d…，不覆盖冻结 Stable provenance。A11 MEASURED/BASELINE COMPLETE/OPTIMIZATION DECISION PENDING，A11-2 未执行，需单独授权并确认真实规模。A10 RESOLVED，A08/A09/offline 状态不变；以下保留历史快照。

**A10 ARCHITECTURE REFACTOR CLOSEOUT PASS / A10 RESOLVED**。已基于实际源码、Git history、state/hook owner、静态依赖图及测试差异独立收尾复核；Settings 顶层保留合理导航/跨域协调，业务单一来源，无发现循环、存储越界或实质测试弱化。新跑 20 文件/318 专项、72 文件/911 全量及 lint/typecheck PASS，126 protected 文件路径/hash 不变，冻结 Stable APK/manifest 实读校验一致。见 [A10 收尾审计](A10_ARCHITECTURE_REFACTOR_CLOSEOUT_REVIEW.md)。开发 source 仍 cee026d2…，不覆盖冻结 Stable provenance。A08 OPEN NON-BLOCKING、A09 IMPROVED/ONGOING、A11 OPEN/MEASURE BEFORE OPTIMIZE；offline recovery DEFERRED/PENDING/NOT VERIFIED。仅 docs-only 收尾，不构建、不发布、不进入后续阶段；以下为历史快照。

**A10-5 BACKUP / RESTORE UI EXTRACTION PASS**。先审查再决定最小提取：一个 props-only 文件承接数据管理 rows/counts 与 preview body；fileRef/input、parse/validator 调用、preview/confirm state、overlay registration、export/restore/toast callback 全保留父层。RestoreCoordinator、autosave pause/drain、DB snapshot/replacement、settings/UI compensation、delivery 原实现未改。216 baseline / 242 targeted / 911 full（maxWorkers=2）及 lint/typecheck/diff PASS；新增两项真实浏览器回归覆盖导出失败不假成功、preview Back/confirm cancel 不写数据及恢复成功后同文件重选。重新枚举126份 protected 文件路径/hash 均未变，冻结 Stable 不动、无构建/Release。见 [A10-5 执行报告](A10_5_BACKUP_RESTORE_UI_EXTRACTION_REPORT.md)。开发 source `cee026d2dab57077c4badb7cd2a086cf92211b63ad27ab005176bbd1bcfea496` 不覆盖 Stable provenance。A10 阶段执行 COMPLETE / READY FOR CLOSEOUT REVIEW，整体 RESOLVED 尚需架构收尾复核；已停止，不进入 A11/A08/Release。下文保留历史阶段快照。

**A10-4 BOUNDARY REVIEW PASS / NO FURTHER EXTRACTION NEEDED**。现有 ElectrolyteTemplatesPage、纯 Editor 和 PointerSort 已独立；Settings 只转接 route/context/entry，耦合清单 A–E=NO、F=YES。不修改生产代码、不造 forwarding-only wrapper；仅复用原 Chromium fixture 补一项键盘排序行为回归。147 baseline / 168 targeted / 909 full 及 lint/typecheck/diff 全部 PASS；重新枚举126份 protected 文件路径与 SHA 无变化，冻结 Stable/manifest/authority 原字节不变。见 [A10-4 边界报告](A10_4_ELECTROLYTE_TEMPLATE_MANAGEMENT_BOUNDARY_REVIEW_REPORT.md)。测试文件计入 canonical source，开发 digest 合法更新为 `693cb115a4805985e5b6e95043e3c40dc67685e13c5bb28e4cfd3ab29b561be8`，不覆盖 Stable provenance。A10 overall OPEN，已停止在 A10-4；A10-5 Backup/Restore UI boundary review 未执行、需另行授权。下文保留历史阶段快照。

**A10-3 REACTION TEMPLATE MANAGEMENT EXTRACTION PASS**。模板列表、详情和高级设置恢复入口的纯展示已迁至 reaction-templates；父层继续持有 Settings/editor/confirm state、Calculate context 与业务协调。只读定义/固定电子数、未来默认值、旧草稿冻结、历史快照、独立 FE preference/partial-success 和单模板 restore 不变。源码提交 f1875be，198 baseline / 206 targeted / 908 full 及 lint/typecheck/diff 全部 PASS；126 protected 路径/hash 无变化，冻结 Stable 未动，无构建/Release。见 [A10-3 执行报告](A10_3_REACTION_TEMPLATE_MANAGEMENT_EXTRACTION_REPORT.md)。开发 source 为 `e96b3524a5e483f51bbd65a40500f9be43cae75b231c71edcca61a2c4bef0723`，不覆盖 Stable provenance。A10 overall OPEN，已停止，A10-4 boundary review 待另行授权；下文保留历史阶段快照。

**A10-2c CALIBRATION EDITOR EXTRACTION PASS**。Manual（b88508b）与 Fitted（948ddf8）分别完成机械迁出、完整验证和独立提交；共享纯字段 UI 独立，dispatcher/元数据 helper 原位，CreationFlow/Manager/Detail/session/科学算法/保存事务不变。Manual 179 targeted / 899 full，Fitted 180 targeted / 900 full，lint/typecheck/diff 全部通过；126 份 protected 文件路径和 SHA256 无变化。见 [A10-2c 执行报告](A10_2C_CALIBRATION_EDITOR_EXTRACTION_REPORT.md)。开发 source 为 `128bdcde7b04b0984fc6b1284393cc94e67891a6eefd89236213c3d33fab7d45`，不覆盖冻结 Stable provenance。无 APK/Release，A10 仍 OPEN，已停止，A10-3 待另行授权。下文保留各此前阶段快照。

**A10-2b CALIBRATION CREATION FLOW EXTRACTION PASS**。从实际clean e147c0e基线重新机械迁出CreationFlow，保留manager的稳定component bridge；Manual/Fitted、dispatcher、session、保存和科学规则原位不变。167 baseline / 178 targeted / 898 full测试及lint/typecheck通过，126份受保护文件无变化。见 [A10-2b 执行报告](A10_2B_CALIBRATION_CREATION_FLOW_EXTRACTION_REPORT.md)。A10整体OPEN，已停在本阶段，A10-2c需另行授权；Stable 1.0.61/vc62 exact artifact/provenance未变，无Release。下文保留A10-2a及更早阶段快照。

**A10-2a CALIBRATION MANAGER / TYPE LIST EXTRACTION COMPLETE**。仅管理器/类型列表独立迁出，创建流程、两编辑器和 session 原位不变；新增四组 current/history→detail→Back 行为回归，增强 Calculate 双峰 detail/return/草稿验证。Owner新文档已将范围收口为仅A10-2a，之前创建流程迁出已恢复、未提交编辑器迁出已撤回，Git历史保留。见 [A10-2a 专项报告](A10_2A_CALIBRATION_MANAGER_TYPE_LIST_EXTRACTION_REPORT.md)。A10仍OPEN；下一步A10-2b待授权。Stable 1.0.61/vc62 exact artifact/provenance不变，不做Release。

**A10-1 SETTINGS HOME PRESENTATION EXTRACTION COMPLETE**。设置首页分组已机械迁出为纯展示 `SettingsHomeSections`；原导航回调、state、Back、Calculate管理上下文及业务入口不变。见[A10-1执行与验证报告](A10_1_SETTINGS_HOME_EXTRACTION_REPORT.md)。仅完成A10-1，不自动进入A10-2a；版本和冻结Stable authority/artifact未修改。下段保留原规划快照。

**NEXT DEVELOPMENT BASELINE ESTABLISHED / ARCHITECTURE PLAN COMPLETE**。见[开发基线](POST_1_0_61_NEXT_DEVELOPMENT_BASELINE.md)与[Settings架构计划](POST_1_0_61_ARCHITECTURE_PLAN.md)。调查起点clean `c094f97`，开发source `8bfb1556151e1db75c8881d56bef97fb93d901b21ede24f5e95ca144ad3d8316`；后续HEAD可变化，冻结1.0.61 Stable与原5b26010/985b0b38 provenance不可变。本轮只规划/docs-only，不执行A10、不bump或Release。推荐另行授权A10-1纯Settings shell/home导航呈现提取；A09跟随A10，A11先测量，A08最低优先级，A08–A11仍OPEN / NON-BLOCKING P3。Owner将offline recovery **DEFER / SKIP FOR NOW**，保持PENDING / NOT VERIFIED、不阻断本轮开发；不因此认证public/immutable distribution readiness。

## Current Local Stable — 2026-10-09 / 1.0.61 / vc62

**STABLE PROMOTION PASS / EXACT-APK DEVICE ACCEPTANCE PASS — OWNER CONFIRMED.** 当前authority见[LOCAL_STABLE_AUTHORITY.json](LOCAL_STABLE_AUTHORITY.json)，交付镜像为outputs/apk/LATEST_STABLE.json。APK SHA `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`，manifest SHA `0a89829f2d6f62acb21e758050aa5e630c6da7d190383c4c89081942dce03362`。exact验收RC逐字节归档至 `outputs/releases/1.0.61-vc62-2026-10-09-local-stable-37936e2db212/`，未重建、重签或换包。

见[人工验收记录](EXACT_APK_DEVICE_ACCEPTANCE_1_0_61_VC62_UI_REFRESH.md)与[Stable晋升报告](STABLE_PROMOTION_1_0_61_VC62_REPORT.md)。冻结executable commit仍5b26010，source `985b0b3805f724a2e1f6b2a7ef17674efa1731578f7e4f35e3bd9501340355dc`；docs-only提交不改变包内来源。安全仍为已批准单braces verified-backport CONDITIONAL PASS，不是audit clean。

旧1.0.59/vc60保持Historical Stable；旧07ee RC保留NOT PROMOTED。交付工具的硬编码历史Stable P3风险已定向修复：collector动态读取并验证canonical authority，无历史/Debug/RC fallback；失败保留输出。见[定向修复报告](STABLE_DELIVERY_AUTHORITY_HARDCODED_REFERENCE_REMEDIATION.md)及[交付规则更新](APK_DELIVERY_RULES.md)。本轮工具/scripts/tests source digest合法变化，不改变已验收Stable APK绑定的5b26010 / 985b0b38 provenance，真实交付outputs原字节保留。offline recovery PENDING / NOT VERIFIED，无tag/push/GitHub Release/public distribution；A08更广债务及A09–A11仍open。

下方为发布准备/旧阶段的历史快照，其PENDING或旧authority描述不认证当前状态。

## Current RC — 2026-10-09 / 1.0.61 / vc62 latest calibration UI

**RELEASE PREPARATION PASS / VERIFIED SIGNED RELEASE CANDIDATE / READY FOR EXACT-APK DEVICE ACCEPTANCE / NOT STABLE.** 用户授权精确提交8文件后，冻结 clean HEAD `5b26010`，source SHA `985b0b3805f724a2e1f6b2a7ef17674efa1731578f7e4f35e3bd9501340355dc`。新独立 fresh 安装、70文件/863全量、27文件/485专项、完整工程门、实时安全 CONDITIONAL PASS、旧签名及 artifact-aware full 全部通过。

当前 exact RC SHA256：`37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`。包含全部最新标曲UI修复；统一交付见 outputs/apk/INDEX.md 与 LATEST_RELEASE_CANDIDATE.json。见[新RC实际报告](RELEASE_PREPARATION_1_0_61_VC62_UI_REFRESH_REPORT.md)。

本exact新 APK 人工验收现为 **PASS — OWNER CONFIRMED / READY FOR STABLE PROMOTION**，见[验收记录](EXACT_APK_DEVICE_ACCEPTANCE_1_0_61_VC62_UI_REFRESH.md)。没有伪造未提供的设备或逐项元数据。Promotion完成前Stable authority仍18a53e；旧07ee候选保留。offline recovery PENDING / NOT VERIFIED，无tag/push/public distribution；A08更广债务及A09–A11仍open。

## Previous RC — historical LF restart snapshot

**RELEASE PREPARATION PASS / VERIFIED SIGNED RELEASE CANDIDATE / READY FOR EXACT-APK DEVICE ACCEPTANCE / NOT STABLE.** clean冻结HEAD `a666059`，授权仅root lock行尾CRLF→LF（内容与已提交blob一致、无可提交diff）；新fresh完整861测试/全部工程门、440专项、实时安全、旧signer及artifact-aware full通过。root full仍真实exit1/单braces advisory/8High条目，另三组零，standing CONDITIONAL PASS。exact RC SHA256 `07ee5c75217949009166e507697d886794bf5a9eb693bedb90ebbf7e281590bf`；统一交付见outputs/apk/INDEX.md及LATEST_RELEASE_CANDIDATE.json，manifest与待真机清单同目录。见[LF重启实际报告](RELEASE_PREPARATION_1_0_61_VC62_LF_RESTART_REPORT.md)。

新exact artifact真机验收PENDING，offline recovery PENDING / NOT VERIFIED；旧18a53e Stable authority不变，无Stable promotion/tag/push/公开分发。A08更广债务及A09–A11仍open。下方CRLF阻断及其他失败为历史记录，不改写或移用为PASS。

## Earlier preparation baseline and attempts — historical snapshots

**本轮执行结果：RELEASE PREPARATION BLOCKED / PRE-BUILD GATE FAILED / NO NEW RC。** 冻结docs-only HEAD `37d6294`，fresh npm ci成功，但root lock raw SHA不一致（main CRLF、fresh/committed LF，JSON与canonical source SHA相同），依要求在fresh identity门停止，未构建Release/manifest或运行本轮完整工程/安全门。见[本轮实际报告](RELEASE_PREPARATION_1_0_61_VC62_REPORT.md)。下方READY仅指此前独立审计的进入资格，不是本轮执行PASS；需另行授权行尾规范化后重新冻结验证，不静默修复。

**POST-REMEDIATION FULL AUDIT PASS / NO P0/P1 BLOCKERS / READY FOR RELEASE PREPARATION / NOT STABLE.** 当前科学/数据整改与依赖整改已经独立复审：70文件/861测试及全部工程门PASS，production/tooling audits零；root full真实exit1，仅既有braces单advisory/8High受影响条目，standing backport经新live/fresh验证CONDITIONAL PASS。旧签名readiness PASS。此为进入发布准备资格，不是新Release或真机验收PASS。

依据：[Phase1科学与数据](AUDIT_REMEDIATION_PHASE_1_SCIENTIFIC_DATA_INTEGRITY_REPORT.md)、[Phase2依赖安全](AUDIT_REMEDIATION_PHASE_2_DEPENDENCY_SECURITY_REPORT.md)、[Post-remediation独立复审](POST_REMEDIATION_FULL_AUDIT_2026_10_09.md)。当前标曲契约唯一入口：[CURRENT_CALIBRATION_UI_CONTRACT](CURRENT_CALIBRATION_UI_CONTRACT.md)；冲突的旧局部UI MUST均为superseded / historical，不触发产品改动。

本轮授权：精确docs提交、冻结1.0.61/vc62源码、独立fresh全工程与实时安全验证、批准legacy签名Release、manifest/artifact-aware验证及冻结RC；执行结果待本轮报告，不以旧记录替代。A08仅状态/契约指针收口，仍有更广文档债务；A09–A11均OPEN / NON-BLOCKING P3。旧Stable authority仍为18a53e3a完整hash对应1.0.59/vc60；offline recovery=PENDING / NOT VERIFIED。禁止自动Stable promotion/tag/push/公开分发。

## Historical status snapshots — below, not current release authority

下方旧PASS/FAIL、源码SHA与artifact身份原样保留，仅反映当时状态；整改前“需授权修复/SECURITY FAIL CLOSED”不再代表上述当前基线。

2026-10-09 / 1.0.61/vc62实际发布阻断：精确源码提交 `12fa723`，816测试与clean main全部六工程门/diff PASS，旧签名readiness PASS；最新审计root full exit1/14 High+1 Critical、omit-dev exit1/2 High，tooling两组零。仅安全fresh npm ci/32回归PASS，不等于fresh full工程验证。安全门FAIL CLOSED，未生成新Release/manifest或晋升Stable，旧authority/offline pending保持。需另行授权定向依赖修复后重新启动发布。见[实际发布记录](RELEASE_1_0_61_VC62_VERIFICATION_REPORT.md)。下方准备段保留为历史状态。

2026-10-08 / 用户确认启动1.0.61/vc62：精确提交标曲管理本轮修改，执行clean main/fresh验证与旧签名Release构建。当前验证PENDING，不继承旧APK的验收。新exact artifact真机验收前不晋升Stable；现有18a53e authority与offline recovery PENDING保持。见[本轮发布记录](RELEASE_1_0_61_VC62_VERIFICATION_REPORT.md)。

2026-10-08 / 一级标曲入口进一步复用反应模板分组列表：四项合并同一圆角卡，增加青绿图标，三层导航/绿色新建/灰字页尾保持；新建与修改表单含标准点、拟合指标统一标签14px/数值19px层级。当前浏览器UI迭代，无新APK或Release，真机待验。验证记录见[交互收口报告](CALIBRATION_MANAGEMENT_INTERACTION_CLOSEOUT_REPORT.md)最新反馈段。

2026-10-08 / 人工预览反馈：标曲管理调整为类型名称→当前/历史列表→独立详情三层，首页恢复横向绿色新建按钮，第二层保持原布局；创建方式标题、绿色加点、类型分隔线及详情顶部字号等反馈已落实。追加45项导航/快捷入口/契约测试及静态检查通过，当前仅浏览器UI迭代，未重建APK/Release、未提交或变更Stable。见[交互收口报告](CALIBRATION_MANAGEMENT_INTERACTION_CLOSEOUT_REPORT.md)的反馈补充，下方首轮总览摘要描述为历史状态。

2026-10-08 / 标曲管理交互收口：四类三行摘要→独立详情→版本化编辑，列表去动作/Tag/ID/说明，手动两卡、拟合去重复标准点区，新建无历史提示。沿用上一轮原子保存事务，科学逻辑/schema/版本/签名未改。68文件/816测试及全部工程门PASS，仅Debug编译；未提交、无Release或Stable变更，真机仍PENDING。见[交互收口报告](CALIBRATION_MANAGEMENT_INTERACTION_CLOSEOUT_REPORT.md)。下方同日上轮描述为历史实施记录。

2026-10-08 / 模板与标曲管理：紧凑两主卡、名称/公式优先及规则置底；当前/历史预填编辑总是新ID、新版本，复用Dexie原子保存，历史参数/实验快照不变。67文件/805测试及全部工程门通过；未提交、未bump、未生成Release或晋升Stable，真机验收仍pending。见 [模板与标曲执行报告](TEMPLATE_AND_CALIBRATION_MANAGEMENT_UI_VERSIONING_REPORT.md)。本轮开发源码不继承下方exact RC/Local Stable验收。

2026-10-04 / 重新启动1.0.60/vc61 Release完成：clean `e0964a3` 的main/fresh各790测试及全部门通过，真实旧签名non-debuggable Release已冻结；新manifest/独立检查/artifact-aware Stable full PASS，standing exception CONDITIONAL PASS（root full真实exit1/8 High/单GHSA，另三组零）。新APK SHA **25ae2c9685a0aaefd9483244dad28922998ccbd3b772815170131e28a58cb63d**，统一入口 `outputs/apk/INDEX.md` / `LATEST_RELEASE_CANDIDATE.json`。**VERIFIED SIGNED RELEASE CANDIDATE / READY FOR EXACT-ARTIFACT DEVICE ACCEPTANCE**，尚非新accepted Stable；旧18a53e authority及offline pending不变，无tag/push/公开发布。见 [本轮Release报告](RELEASE_1_0_60_VC61_RESTART_VERIFICATION_REPORT.md)。

2026-10-04 / Governance v2最终PASS：实现 `8be060a`，790测试及全部工程门/npm ls/图像检查PASS，实时standing validator CONDITIONAL PASS；root full真实exit1/8 High/单GHSA，另三组零；新独立fresh npm ci/五postimage/32安全回归/源码身份PASS。**SECURITY EXCEPTION GOVERNANCE V2 VERIFIED / STANDING VERIFIED-BACKPORT EXCEPTION ACTIVE / READY TO RESTART 1.0.60/vc61 RELEASE WORKFLOW**。本阶段无Release/manifest/Stable归档/真机/tag/push，旧authority与offline pending不变。见 [最终报告](SECURITY_EXCEPTION_GOVERNANCE_V2_VERSION_INDEPENDENT_BACKPORT_REPORT.md)。下方实施PENDING和v1阻断均为历史快照。

2026-10-04 / Security Exception Governance v2 implementation：用户文档授权将唯一braces backport例外改为本项目1.x/security-identity绑定。版本变化本身不再过期，但必须每次live/fresh完整验证，任何安全事实漂移/2.x/撤销仍FAIL CLOSED。当前验证PENDING，不生成Release；见 [standing decision](BRACES_STANDING_VERIFIED_BACKPORT_EXCEPTION_DECISION.md) 和 [v2报告](SECURITY_EXCEPTION_GOVERNANCE_V2_VERSION_INDEPENDENT_BACKPORT_REPORT.md)。下方v1阻断和历史状态原样保留。

2026-10-04 / 1.0.60/vc61实际验证收尾：源码精确提交 `2d67db9`，758测试及六工程门/diff-check PASS，批准旧签名检查PASS；root full exit1/8 High/单GHSA，另三组零。security governance FAIL CLOSED（旧例外仅1.0.59/vc60），因此停止Release，NOT STABLE。验证生成的Debug已收录统一入口，不继承旧验收。见 [实际结果](STABLE_1_0_60_VC61_EXECUTION_2026_10_04.md)。原Stable authority/hash不变，后续需安全治理新授权；下方准备段保留为执行前快照。

2026-10-04 / 重新授权1.0.60/vc61：用户允许精确提交现有Insights UI/交付工具及对应测试文档、沿用旧签名执行完整验证与Release构建。当前 SOURCE PREPARATION / VALIDATION PENDING / NOT STABLE；1.0.59安全例外不延伸、新Release需独立验收。见 [本次执行记录](STABLE_1_0_60_VC61_EXECUTION_2026_10_04.md)。原Stable authority及10-03撤销历史不变。

2026-10-04 / APK统一交付：现有APK按完整hash收录到 `outputs/apk/INDEX.md`，Debug/历史Release/Stable引用分区，原文件与exact Stable证据不动。后续统一使用 `npm run apk:debug` 生成并核验副本，`npm run apk:collect` 只收录；不自动改版本/签名/晋升Stable/删除。见 [生成规则](APK_DELIVERY_RULES.md) 与 [整理报告](APK_ORGANIZATION_REPORT_2026-10-04.md)。本轮没有重新构建APK，最新入口是最新已生成Debug，不认证当前新增交付工具源码。

2026-10-04 / Insights视觉层级收口：全部材料核心标题内置排名卡，单材料删coverage/各电位实验标题，Level B共享标题、核心摘要/电位列表同级化、比较范围右对齐；保留10-03无平行样数量行。740测试及全部工程门通过，仅Debug编译，无新Release或版本/Stable变更。[本轮报告](INSIGHTS_VISUAL_HIERARCHY_REFINEMENT_REPORT.md)。

2026-10-03 / 用户撤销本次Stable升级：canonical版本恢复1.0.59/vc60，保留此前Insights UI及验收APK。1.0.60/vc61准备已CANCELLED，未构建Release、未扩大安全例外、未公开发布；升级验证已结束，历史结果见[撤销记录](STABLE_1_0_60_VC61_PREPARATION_REPORT.md)。下方1.0.60准备段为撤销前历史状态。

2026-10-03 / 1.0.60-vc61用户授权Stable准备：本轮Insights源码/测试/文档及canonical版本精确提交后完整验证；旧签名保持，旧braces例外不自动扩展。当前SOURCE PREPARED / VALIDATION PENDING / NOT STABLE，见[版本准备报告](STABLE_1_0_60_VC61_PREPARATION_REPORT.md)。原1.0.59 exact artifact authority不变，离线恢复仍PENDING，未授权tag/push/公开发布。

2026-10-03 / 真机截图反馈追加修复：Insights展开删除平行样数量行、二级摘要统一8px圆角/13px字号、二级列表去重复横线；原统计和导航不变。65文件/737测试、lint/typecheck/mobile构建通过；本次未重新打APK。当前UI以[展开UI报告的真机反馈补充](INSIGHTS_EXPANDED_EXPERIMENT_UI_REFINEMENT_REPORT.md)为准，下方初次UI状态仅为此前执行记录。

2026-10-03 / 当前工作区新增 Insights 展开实验UI开发改动：8px微圆角、四条件+n、轻分隔记录列表、去电压/“其他条件”入口；原完整条件统计与导航不变。65文件/737测试及lint/typecheck/Web/mobile/Android Debug验证通过。报告：[INSIGHTS_EXPANDED_EXPERIMENT_UI_REFINEMENT_REPORT](INSIGHTS_EXPANDED_EXPERIMENT_UI_REFINEMENT_REPORT.md)。以下Phase 8C acceptance/local Stable authority仍仅针对原SHA artifact，不覆盖本轮新源码或Debug包；没有新Release或版本变更。

2026-10-03 / Phase 8C 最新状态：**VERIFIED SIGNED RELEASE CANDIDATE / PATCHED-DEPENDENCY EXCEPTION VALID / EXACT-ARTIFACT DEVICE ACCEPTANCE PASS / READY FOR LOCAL STABLE ARCHIVE / RELEASE CLOSEOUT**。用户直接报告对 SHA `18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc` 的人工覆盖/数据保留/功能验收 PASS，非历史 APK 替代或 agent adb 测试。现有 1.0.59/vc60 APK 与原 manifest 已逐字节核对并本地归档至 `outputs/releases/1.0.59-vc60-2026-10-03-local-stable-18a53e3a/`；无重构建、重签名、版本/安全例外/科学/schema/UI/数据变更。当前 local Stable authority 只指向该 SHA。**offline recovery=PENDING / NOT VERIFIED；public/immutable Stable distribution 仍阻断**，未 tag/push/公开发布。以 [Phase 8C exact-artifact 验收与本地收尾报告](PHASE_8C_EXACT_ARTIFACT_DEVICE_ACCEPTANCE_LOCAL_STABLE_CLOSEOUT.md) 为最新 authority；下方均为原阶段快照。

2026-10-03 / 修复后的 Phase 8B-RC v2：**VERIFIED SIGNED RELEASE CANDIDATE / READY FOR PHASE 8C DEVICE ACCEPTANCE**。经用户明确授权修复内嵌 sourceDigestFormat，clean 源码提交 `c393565`、摘要 b913...；main/fresh 各 731 测试及完整门通过。1.0.59/vc60 非 Debug Release 已沿用批准旧证书，冻结 APK SHA **18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc**；新 manifest、独立交叉校验和 artifact-aware Stable full preflight 通过。安全治理仅当前批准例外 CONDITIONAL PASS，root full 真实 exit 1 / 8 High，其余三组零。真机验收 PENDING，离线恢复未验证，**对外/不可逆 Stable 发布仍阻断**；未 archive/tag/push/发布。以 [RC v2 最终报告](PHASE_8B_RC_V2_CLEAN_RELEASE_CANDIDATE_REPORT.md) 为最新状态，下面阻断记录及其他阶段均保留为历史快照。

2026-10-03 / Phase 8B-RC v2 当前状态：**BLOCKED — APK 内嵌 sourceDigestFormat 缺失 / NOT READY FOR PHASE 8C**。新的 clean main 与 fresh 完整工程门各 723 测试通过；实时 main 例外校验 CONDITIONAL PASS，root full 仍 exit 1 / 8 High，其余三组零；legacy readiness 通过。直接提取两份新 Debug APK 证明当前构建没有写入文档要求的摘要格式字段，已暂停 Release；未生成新 RC/manifest 或执行 artifact-aware Stable preflight，未提交成功收尾。需明确授权最小来源修复和新 clean baseline 后重新验证。离线恢复及真机仍 PENDING。以 [RC v2 execution report](PHASE_8B_RC_V2_CLEAN_RELEASE_CANDIDATE_REPORT.md) 和 [checklist](STABLE_PREPARATION_CHECKLIST.md) 为最新状态；以下均保留原阶段快照。

2026-10-03 / Phase 8B-RC-G 当前治理状态：**SECURITY EXCEPTION GOVERNANCE VERIFIED / READY TO RESTART PHASE 8B-RC**，仅当前 1.0.59/vc60、braces@3.0.3、GHSA-vfj7-8cjw-p6xm 单条例外。root full 仍真实 exit 1 / 8 High 包条目，其余三组审计 exit 0 / 零；不是 audit clean。723 项测试、工程门、live/fresh 校验和完整预检入口条件通过。未构建 Release APK，需从新 clean baseline 重启 RC。以 [RC-G report](PHASE_8B_RC_G_PATCHED_DEPENDENCY_SECURITY_EXCEPTION_REPORT.md)、[owner decision](BRACES_PATCHED_DEPENDENCY_SECURITY_EXCEPTION_DECISION.md) 和 [RELEASE_GOVERNANCE](RELEASE_GOVERNANCE.md) 为当前依据；下方 A2 和更早内容保留为历史快照。

2026-10-03 / Phase 8B-RC-A2 当前状态：**PARTIAL — TECHNICAL BACKPORT VERIFIED / REGISTRY AUDIT STILL BLOCKED / PHASE 8B-RC NOT READY**。最小 braces 安全回补、32 项专项测试、两次独立 fresh npm ci 和主目录 687 项测试/全部工程门已验证；root full 仍有同一 advisory 对应的 8 High 包条目，其余三组 audit 为零。未构建新 Release APK，未降低发布门槛。以 [A2 report](PHASE_8B_RC_A2_BRACES_SECURITY_BACKPORT_REPORT.md)、[provenance](BRACES_SECURITY_BACKPORT_PROVENANCE.md) 和 [reachability](BRACES_SECURITY_BACKPORT_REACHABILITY.md) 为当前依据；以下内容保留为历史阶段快照。

2026-10-02 / Phase 8B-R3 当前签名状态：Release variant 已收口为沿用既有 legacy certificate，new RSA key preserved/inactive、rotation deferred；历史策略覆盖验收为 owner acceptance PASS，当前新 RC 仍需逐 artifact 验证。以 [8B-R3 closeout](PHASE_8BR3_LEGACY_SIGNING_CONTINUITY_CLOSEOUT.md) 和 [覆盖验收](LEGACY_SIGNING_OVERLAY_UPGRADE_ACCEPTANCE.md) 为准。下方清理增补和 Phase 7J 内容保留为各阶段快照，不代表后续签名或新 RC 验收状态。

2026-10-02 增补：已生成 1.0.59 / vc60 本地验证包，签名轮换候选包安装失败原因未定位；另外交付旧签名覆盖验证包，尚未收到真机结果。首次 Stable 基线已获批准，但不等于实际真机验收或对外发布。项目文件分类及 APK 保留边界以 [PROJECT_FILE_RETENTION_POLICY](PROJECT_FILE_RETENTION_POLICY.md) 为准；下方 Phase 7J 状态为当时快照，不改写历史结论。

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
<!-- original:end -->

# Current Engineering Baseline

## 2026-12-14 最新 Local Stable：1.0.65 / vc66

[晋升与 exact 验收](STABLE_PROMOTION_1_0_65_VC66_REPORT.md)已完成；SHA256 `53e1aedfd76df69276b048d6967886ee27d3de94c6f7e0809de4fd01cc26875a`，原构建 `79692926e3e19c15c663b272e1b9444536a4ba4c`，无 rebuild/resign。previous 1.0.64/vc65；现有治理在途修改保留，未并入原 APK 来源。Offline Recovery 仍 PENDING / NOT VERIFIED，远程 Linux CI 仍 PENDING；下方旧状态按历史语义保留。


## 2026-12-09 最新 Local Stable：1.0.64 / vc65

[晋升与 exact 验收](STABLE_PROMOTION_1_0_64_VC65_REPORT.md)已完成；SHA256 `8ee439f156c7b86634e96a420ee04c334a3db24669d8b8c6848b65eadf347629`，原构建 `9e0fcd58ab7e58b5815cf94f3a0e1b4f6bdadaa5`，无 rebuild/resign。previous 1.0.63/vc64；现有治理在途修改保留，未并入原 APK 来源。Offline Recovery 仍 PENDING / NOT VERIFIED，远程 Linux CI 仍 PENDING；下方旧状态按历史语义保留。


## 2026-12-01 当前工程入口

当前治理源码、最新验证、冻结RC、Local Stable和独立待验事项统一见 [受控修复入口](CONTROLLED_REMEDIATION_2026_12_01.md)。1.0.64/vc65冻结RC待exact真机，1.0.63/vc64仍为Local Stable。治理提交不替换原APK来源。下方逐轮状态保留其历史上下文，当前事实以上述入口和唯一Stable机器权威为准。


2026-10-20 · Development Friction收尾、npm日志修复及XLSX只读科研导出。此页仅说明当前工程；唯一 Stable 机器权威仍为 [LOCAL_STABLE_AUTHORITY.json](LOCAL_STABLE_AUTHORITY.json)。
[F01–F13 最终审计](DEVELOPMENT_FRICTION_FINAL_AUDIT.md)：6 RESOLVED / 7 PARTIAL，不宣称全部解决。
旧状态保留于[历史快照](HISTORICAL_CURRENT_ENGINEERING_BASELINE_THROUGH_PHASE_5.md)，不自动恢复旧任务。

## 当前 Local Stable：1.0.63 / vc64

2026-10-21 [最新源码候选与 exact 验收入口](RELEASE_CANDIDATE_1_0_63_VC64_LATEST_XLSX_REPORT.md)：构建源 `85c13af5b0d706107e3774c686f6718f8924daf2`，source `9a937c7b4ddf37639d90f99287bdde48aa24e01071d2ab2625e6e7148fd2033b`。已纳入[按独立记录交替底色](XLSX_EXPERIMENT_GROUP_COLORS_REPORT.md)，每材料从绿色开始，同记录跨产物/平行同色，总表/辅助表不改；不再使用跨 Sheet 交替规则。

新 exact Release RC SHA256 `6daecec8a0f4cc2ee0b341caf6d683017ba3e37f7a3fe008b706fc18fde38130`：主/fresh/实际artifact-aware full各101文件1294测试及工程门PASS，旧签名、manifest/原始provenance/native校验PASS；当前安全只原braces例外重新验证后的CONDITIONAL PASS。首次1个30000ms浏览器超时、registry TLS错误和fresh未完成证据保留，原时限/并发不变；一次超时外因未确定，不宣称已根治。

Owner 已回复“此包人工验收 PASS”，仅绑定上述 exact SHA。[验收记录](EXACT_APK_DEVICE_ACCEPTANCE_1_0_63_VC64.md)及[现行 lifecycle 晋升报告](STABLE_PROMOTION_1_0_63_VC64_REPORT.md)：Current 1.0.63/vc64，Previous 1.0.62/vc63；无 rebuild/resign。原包移动到唯一 Stable archive，原 RC metadata/provenance 不改；1.0.61 转 retired historical 但二进制未删。此次102保护项中仅 authority/4个派生索引共5项按sealed计划更新，其余97不变，LATEST_DEBUG未变。apply当前live/fresh安全仍原例外CONDITIONAL PASS，generation/mirrors/native/验收绑定复核PASS。前一候选 `161b9a6d…` 及所有旧报告保留；本页下方旧待验/未晋升文字均限于各轮当时事实，不覆盖此最新身份。Offline Recovery仍PENDING / NOT VERIFIED。

## 保留的 Phase5 工程验证身份（历史，不是原 APK 来源）

<!-- engineering:start -->
Verified engineering commit: `bfff44c081742a83eb547db658a7007247c269b9`
Verified engineering source: `2d3389c446801b4bcf098800ac86fae684b6465b5f108bf70aedc0f3f6e429a2`
Engineering closeout commit: `5e1e3bc67deff11e1f16faecfa522a38d68eaea1`
<!-- engineering:end -->

[Phase5](DEVELOPMENT_FRICTION_PHASE_5_REPORT.md)/[原证据](../outputs/audits/development-friction-phase5-20261019/final/)：
主/fresh各91文件1173测试PASS；主lint/typecheck/Web/Mobile/Android Debug通过；live/fresh安全仅原例外CONDITIONAL PASS，非audit clean。
上述是保留的Phase5工程/构建/fresh安全基线；[后续npm日志修复](NPM_LOG_RETENTION_REPAIR_REPORT.md)当时只新增全量测试/lint/typecheck，不追改为当时已执行新Web/Mobile/Android或fresh安全。旧收尾的17文件218专项及10项文档测试是当时结果，不覆盖下方新一轮工程验证。

## 最新完整工程验证（XLSX功能，不是新RC或Stable）

可执行实现提交 `be40c21887def0593afed83672dfac51c0c3b9c7`；源码digest `8bda648bf6f3a868ba22405d5037390249f174c90d1d5094e92e3b284e6987ef`。
[独立报告](XLSX_RESEARCH_EXPORT_IMPLEMENTATION_REPORT.md)及 `outputs/audits/xlsx-research-export-20261020/final-frozen/`：主/fresh各96文件1218测试PASS、零skip；主/fresh lint/typecheck，主Web/Mobile/Android Debug及只读旧签名检查通过；live/fresh安全维持原例外CONDITIONAL PASS，非零漏洞结论。
实测真实XLSX回读、全部/筛选/详情下载及生产Worker首次断网生成；没有新增Release构建、版本递进、签名或Stable晋升。上方保留的历史工程身份和下方两版Stable原始来源均不被新源码覆盖。

## 上一轮限定范围验证：两级重复导出

[独立电解实验 / 检测平行分层](XLSX_EXPERIMENT_HIERARCHY_REPORT.md)：58列、永久记录ID派生分组、条件内电解展示编号、原顺序检测编号；同电位按创建日期/永久ID排序，不跨记录合并或统计。源码digest `50cbe5726866b9fd51bd54911b711a01189fe323ec76087ebe67808a5f9059fa`，主工作区96文件1225测试、专项31测试、lint/typecheck/Web/Mobile及10项文档检查通过，Stable/102保护不变。
本次没有新fresh/Android Debug/live安全检查，不能覆盖上方最后完整工程验证身份；不是新RC或Stable，真机待验。

## 上一轮限定范围验证：绘图表简化与仅汇总分流

[当前导出契约及回归](XLSX_PLOT_EXPORT_REFINEMENT_REPORT.md)：绘图48列/仅汇总57列；删除电解重复编号及其条件计数、绘图9项均值/SD/汇总结果列。保留逐点对应、每通道检测编号、永久记录分组/后置身份、整组相邻及电位/日期/ID排序。数值最多显示4位小数，仅改格式不改底层精度。
源码digest `272a382219cc40bd6a6b88868b40eb13853dd76caa8c51aa51d4af78bfa4b84f`；主工作区96文件1229测试、专项35测试、lint/typecheck/Web/Mobile及10项文档维护测试通过，当前102保护hash与两版Stable未变。提交后保护核验见本轮报告/receipt；此限定跟进不替换最后完整工程验证身份。前轮Debug包不含这次变更；新源码真机、独立fresh/Android Debug/live安全检查未在本轮执行，不授予Release/Stable身份。
当前102路径按前轮已授权Debug收录后的基线保护（原98项不变、4项交付索引已在前轮更新）；本轮不修改这些索引或两版Stable。

## 当前限定范围验证：中文多产物XLSX

[当前48列/57列导出与逐通道映射](XLSX_MULTI_PRODUCT_CHINESE_EXPORT_REPORT.md)：主产物、副产物NO₂⁻和附加氨各自对应保存值与结果；第三列为真实检测产物，检测项目/峰位仍独立。全部表头中文化，由稳定key/schema统一定义顺序、类型、宽度与格式，不靠展示标题定位。未知产物保留原标识并标记；不从反应物名称推断检测产品。有效时间为UTC数值日期，长ID为文本，不改变数值底层精度。
源码digest `2eac8b788a7dcf4c37395c248820a2b98890acf4d0fb2fbb1073a290f2a91a78`；96文件1239测试、专项45测试、lint/typecheck/Web/Mobile及10项文档维护测试通过，独立回读4个Sheet/版式检查通过，两版Stable及当前102保护hash不变。最终验证与提交后状态见本轮报告/receipt；没有新的fresh/Android Debug/live安全检查，不覆盖上方最后完整工程基线或Stable身份。Android device smoke、原生Excel/Origin、新源码真机继续PENDING。

## Current / Previous Local Stable

2026-10-21 发布准备：[1.0.63 / vc64 RC报告](RELEASE_PREPARATION_1_0_63_VC64_REPORT.md)。Owner授权版本单文件提交`afb037ce214677669d0b214cfb539065cc78d0f8`，源码digest `6b861ec16fea923a060c1b8134ecd52241ed677d8d7009426e36401ffb92e6e6`。主1276测试/lint/typecheck/Web/Mobile/Android Debug通过；fresh全量1275 PASS/1生命周期测试5000ms超时，单独71项复跑PASS不能代替full FAIL。主/fresh当前安全均因Vite新增3公告FAIL CLOSED，原braces例外不适用新图。**BLOCKED / NO RELEASE RC**；无assembleRelease、manifest、重签、收录或晋升。102保护项中仅授权appMeta改变，其他101项及原Stable/交付索引不变。下一步须另行授权定向安全修复与超时根因调查，不提高timeout、不扩例外；修复后重启clean主/fresh完整门。

2026-10-21 限定UI跟进：[性能对比选材卡与历史Tab](MATERIAL_COMPARISON_SELECTOR_TABS_UI_POLISH_REPORT.md)。顶部色点归入A/B标签、名称最多两行，历史Tab去重复色点并提高未选中对比度；材料选择浮层局部修复长英文换行。图例删除因Tooltip缺少材料名且本轮禁止改Tooltip，按Stop条件暂缓。源码digest `3fd2ca87c6e90799eff16046b24b97f098982fb432a16241f6d9f1bd3128ed50`；99文件1276测试、专项35项、lint/typecheck/Web/Mobile/Android Debug及10项文档检查PASS，102保护/原两版Stable/图表数据及工具链源文件不变。构建provenance如实记录提交前dirty差异，提交后只复核同一digest；没有新Release、fresh安全、真机验收或Stable认证，未收录新APK。原历史缺件与Offline recovery状态不变。

材料对比后续[审计修复](MATERIAL_COMPARISON_AUDIT_REMEDIATION_REPORT.md)：参比不一致/未知阻止合图，未入图真实历史保留入口，浏览器截图/几何改为每轮独立目录及原字节manifest/hash。源码digest `dcfd9fa55c99a5936c84cf068c002c97c6a2dd89628cb530d975c222a08e4ecc`；99文件1275项、lint/typecheck、Web/Mobile/Android Debug及10项文档回归PASS；102保护路径和旧79份审计证据Hash不变。未修改科学/数据库/依赖安全政策、版本或Stable，未收录新APK交付；新源码真机/新完整Release仍未认证。

当前洞察UI跟进见[材料历史Tabs与FE图布局报告](MATERIAL_COMPARISON_HISTORY_TABS_POLISH_REPORT.md)。全部材料历史由双展开入口收敛为单面板Tabs，与单材料复用逐电位详情；两张FE–电位图统一响应式布局。源码digest `db2d2e9651f3cb2810bcfad608c926b7a93393dc2b56d3ba123eb30ccca3c52b`；98文件1263测试、lint/typecheck/Web/Mobile/Android Debug通过，102当前保护文件与两版原Stable不变。该限定源码验证不替换上方历史工程身份或下方Stable来源，不表示新增Release/fresh安全/真机认证；未收录新Debug交付，真机PENDING。

<!-- stable-current:start -->
Current Local Stable: **1.0.63 / vc64**
APK SHA256: `6daecec8a0f4cc2ee0b341caf6d683017ba3e37f7a3fe008b706fc18fde38130`
Original build commit: `85c13af5b0d706107e3774c686f6718f8924daf2`
Original build source: `9a937c7b4ddf37639d90f99287bdde48aa24e01071d2ab2625e6e7148fd2033b`
<!-- stable-current:end -->

<!-- stable-previous:start -->
Previous Local Stable: **1.0.62 / vc63**
APK SHA256: `532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`
<!-- stable-previous:end -->

[Current验收](EXACT_APK_DEVICE_ACCEPTANCE_1_0_63_VC64.md)/[晋升](STABLE_PROMOTION_1_0_63_VC64_REPORT.md)、
[Previous验收](EXACT_APK_DEVICE_ACCEPTANCE_1_0_62_VC63.md)/[晋升](STABLE_PROMOTION_1_0_62_VC63_REPORT.md)只绑定各自exact原包。
[交付入口](../outputs/apk/INDEX.md)及LATEST_STABLE/generation是派生镜像。新工程源码没有继承旧包验收；旧签名延续，新RSA不启用。

## 当前边界与剩余事项

2026-10-20 后续功能开发：[XLSX科研导出](XLSX_RESEARCH_EXPORT_IMPLEMENTATION_REPORT.md)替换实验记录CSV用户入口，保留真实原始点与保存逐点结果，不修改计算/schema/锁文件。工程验证已完成，真机及原生Excel/Origin打开仍待执行；ADB未发现可用设备/模拟器。

| 项目 | 当前结论 |
| --- | --- |
| 普通开发 / 新RC / 冻结核验 / 晋升 / 历史审计 | 按[最终审计的五类流程](DEVELOPMENT_FRICTION_FINAL_AUDIT.md)、[profiles](RELEASE_TASK_PROFILES.md)、[lifecycle](RELEASE_LIFECYCLE.md)分开；doctor不是认证 |
| 版本/历史证据/定向交付 | 已有正式入口和负例；源/目标/签名/当前安全失败仍应阻塞相关Release |
| D1默认安装裁剪 | PENDING；postinstall/两锁/四audits及fresh安装未减少，见[能力矩阵](PROJECT_CAPABILITY_BOUNDARIES.md) |
| 测试/CSS/API整改 | 标曲试点和纯校验/版本一致性/单轮Mobile去重已实施；其他实现锁、CSS、页面API仍PARTIAL，未统一全部数据库版本声明 |
| 历史目录清理 | S05–S09/S11依赖、S10 checkout已授权清理，见[执行报告](PHASE_6_CLEANUP_EXECUTION_REPORT.md)；其他路径未删、C组4条失效登记未prune；正式dev/mobile watcher未统一 |
| 保护与磁盘 | 102项原保护hash/两版原APK不变；移除3.112GB逻辑bytes，窗口卷可用增加约3.353GB，非独占物理回收证明 |
| 历史二进制 | 17条仍FAIL / NOT REVERIFIED；本轮未重跑全库history，不阻有效目标的独立开发 |
| npm日志保留机制 | **已修复，按Owner授权精确提交**：每运行隔离与原字节/hash归档；92文件1186测试、lint/typecheck通过，使用 `node scripts/npm-run.mjs -- ...`；裸npm兜底日志不是永久证据，见[修复报告](NPM_LOG_RETENTION_REPAIR_REPORT.md) |
| 历史日志保留偏差 | 原2份2107 bytes缺件继续RETENTION FAIL / NOT RECOVERED；旧审计receipt不变，不因新机制通过追改为PASS，102发布保护集不受影响 |
| 当前工程源码的Release/真机状态 | **1.0.63/vc64 exact签名APK经Owner总体真机PASS并晋升Local Stable**，仅绑定6daecec8…；未提供的设备/逐项数据不补写，后续源码修改不继承验收 |
| 后续新源码真机 / 远程Linux CI | 后续任何新源码需另行验证；远程Linux CI仍PENDING / NOT EXECUTED，本机fresh及本包Owner验收均不能替代 |
| A08/A10、A09、A11 | 维持原收口；相关修改维护行为保护；正常规模性能重构仍DEFERRED / NOT JUSTIFIED |

Offline recovery: **PENDING / NOT VERIFIED**

Public / immutable distribution未认证；现行安全例外/失效条件不变。此前XLSX只读导出及入口已纳入本exact Stable。本轮仅按Owner验收晋升同一原包、更新权威和文档；无新增清理、APK rebuild/resign、版本/科学计算/数据/schema/依赖/政策修改、tag/push或公开分发。

## 日常入口

[当前索引](CURRENT_DOCUMENTATION_INDEX.md)仅导航；[文档检查](maintenance/README.md)不另加产品阻断门。
UI遵循[DESIGN](DESIGN.md)及[当前标曲契约](CURRENT_CALIBRATION_UI_CONTRACT.md)，科学/事务与[发布治理](RELEASE_GOVERNANCE.md)不降级。
下一步可按任务范围开发功能；D1安装裁剪、真机/Linux/offline及其他清理均独立授权，不执行历史报告中的过时“下一步”。

本轮日志修复工程提交、source digest及提交后clean/Stable/102复核记录见 `outputs/audits/npm-log-retention-closeout-20261020/POST_COMMIT.json`；不替换上方最后完整工程验证身份或Stable原构建来源。

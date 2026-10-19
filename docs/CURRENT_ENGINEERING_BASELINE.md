# Current Engineering Baseline

2026-10-20 · Development Friction scoped closeout。此页仅说明当前工程；唯一 Stable 机器权威仍为 [LOCAL_STABLE_AUTHORITY.json](LOCAL_STABLE_AUTHORITY.json)。
[F01–F13 最终审计](DEVELOPMENT_FRICTION_FINAL_AUDIT.md)：6 RESOLVED / 7 PARTIAL，不宣称全部解决。
旧状态保留于[历史快照](HISTORICAL_CURRENT_ENGINEERING_BASELINE_THROUGH_PHASE_5.md)，不自动恢复旧任务。

## 最后完整工程验证（不是原 APK 来源）

<!-- engineering:start -->
Verified engineering commit: `bfff44c081742a83eb547db658a7007247c269b9`
Verified engineering source: `2d3389c446801b4bcf098800ac86fae684b6465b5f108bf70aedc0f3f6e429a2`
Engineering closeout commit: `5e1e3bc67deff11e1f16faecfa522a38d68eaea1`
<!-- engineering:end -->

[Phase5](DEVELOPMENT_FRICTION_PHASE_5_REPORT.md)/[原证据](../outputs/audits/development-friction-phase5-20261019/final/)：
主/fresh各91文件1173测试PASS；主lint/typecheck/Web/Mobile/Android Debug通过；live/fresh安全仅原例外CONDITIONAL PASS，非audit clean。
当前docs提交不改变该产品source；本轮仅17文件218专项及10项文档测试，不冒充新full/构建/fresh安全。

## Current / Previous Local Stable

<!-- stable-current:start -->
Current Local Stable: **1.0.62 / vc63**
APK SHA256: `532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`
Original build commit: `033a9fc77dc34a979d02df072bb95fde47977590`
Original build source: `8bd564c5a0902d83a26b561d1de79977265b3acc7f856fa1fbaa5bc01dcfde66`
<!-- stable-current:end -->

<!-- stable-previous:start -->
Previous Local Stable: **1.0.61 / vc62**
APK SHA256: `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`
<!-- stable-previous:end -->

[Current验收](EXACT_APK_DEVICE_ACCEPTANCE_1_0_62_VC63.md)/[晋升](STABLE_PROMOTION_1_0_62_VC63_REPORT.md)、
[Previous验收](EXACT_APK_DEVICE_ACCEPTANCE_1_0_61_VC62_UI_REFRESH.md)/[晋升](STABLE_PROMOTION_1_0_61_VC62_REPORT.md)只绑定各自exact原包。
[交付入口](../outputs/apk/INDEX.md)及LATEST_STABLE/generation是派生镜像。新工程源码没有继承旧包验收；旧签名延续，新RSA不启用。

## 当前边界与剩余事项

| 项目 | 当前结论 |
| --- | --- |
| 普通开发 / 新RC / 冻结核验 / 晋升 / 历史审计 | 按[最终审计的五类流程](DEVELOPMENT_FRICTION_FINAL_AUDIT.md)、[profiles](RELEASE_TASK_PROFILES.md)、[lifecycle](RELEASE_LIFECYCLE.md)分开；doctor不是认证 |
| 版本/历史证据/定向交付 | 已有正式入口和负例；源/目标/签名/当前安全失败仍应阻塞相关Release |
| D1默认安装裁剪 | PENDING；postinstall/两锁/四audits及fresh安装未减少，见[能力矩阵](PROJECT_CAPABILITY_BOUNDARIES.md) |
| 测试/CSS/API整改 | 标曲试点和纯校验/版本一致性/单轮Mobile去重已实施；其他实现锁、CSS、页面API仍PARTIAL，未统一全部数据库版本声明 |
| 历史目录清理 | S05–S09/S11依赖、S10 checkout已授权清理，见[执行报告](PHASE_6_CLEANUP_EXECUTION_REPORT.md)；其他路径未删、C组4条失效登记未prune；正式dev/mobile watcher未统一 |
| 保护与磁盘 | 102项原保护hash/两版原APK不变；移除3.112GB逻辑bytes，窗口卷可用增加约3.353GB，非独占物理回收证明 |
| 历史二进制 | 17条仍FAIL / NOT REVERIFIED；本轮未重跑全库history，不阻有效目标的独立开发 |
| 日志保留偏差 | 本轮npm自动轮转导致2份旧缓存诊断日志缺失，共2107 bytes；整体保留检查未通过，102发布保护集不受影响，详见最终审计 |
| 新源码真机 / 远程Linux CI | PENDING / NOT EXECUTED；已配置workflow、本机fresh和旧exact验收均不能替代 |
| A08/A10、A09、A11 | 维持原收口；相关修改维护行为保护；正常规模性能重构仍DEFERRED / NOT JUSTIFIED |

Offline recovery: **PENDING / NOT VERIFIED**

Public / immutable distribution未认证；现行安全例外/失效条件不变。无新增显式历史清理，npm日志轮转偏差如上；无Release重建/重签、版本/科学/数据/schema/UI/依赖/政策修改、晋升、tag/push或公开分发。

## 日常入口

[当前索引](CURRENT_DOCUMENTATION_INDEX.md)仅导航；[文档检查](maintenance/README.md)不另加产品阻断门。
UI遵循[DESIGN](DESIGN.md)及[当前标曲契约](CURRENT_CALIBRATION_UI_CONTRACT.md)，科学/事务与[发布治理](RELEASE_GOVERNANCE.md)不降级。
下一步可按任务范围开发功能；D1安装裁剪、真机/Linux/offline及其他清理均独立授权，不执行历史报告中的过时“下一步”。

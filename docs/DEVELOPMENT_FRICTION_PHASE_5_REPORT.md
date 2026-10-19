# Development friction remediation — Phase 5

2026-10-19 · **LOCAL ENGINEERING VERIFICATION PASS；5A 安装裁剪子项仍待单独评审**。
5B/5C及本轮5D验证已完成；不将能力盘点等同于已取消D1默认安装。
本轮不是新版本、Release构建、Stable晋升或依赖退役。

## 1. 实施与提交

工程冻结基线 `bfff44c081742a83eb547db658a7007247c269b9`，
source `2d3389c446801b4bcf098800ac86fae684b6465b5f108bf70aedc0f3f6e429a2`。
以下为分组精确提交，未使用全目录暂存：

| 分组 | commit | 结果 |
| --- | --- | --- |
| 窄页面API | a254802 | calibration只消费5个实际成员，编辑器wrapper使用同一窄契约；不改hook/状态来源 |
| 纯记录校验边界 | 9ff533d | application导入共享validation，旧backup/nested入口兼容re-export；只有一份实现 |
| 能力检查边界 | e0bd5c0 | local元数据与D1已安装能力检查分离；保留所有依赖、默认postinstall和安全门 |
| 数据库一致性 | 9d00090 | manifest reader独立比较Dexie最高声明与backup DATABASE_VERSION；不bump、不改升级步骤 |
| 单轮gate图 | bfff44c | clean同源Mobile只构建一次，hash绑定后sync/assemble；独立fresh验证不复用旧PASS |

详细[能力矩阵与使用边界](PROJECT_CAPABILITY_BOUNDARIES.md)区分Android、本地Web/PWA、
Web/Worker scaffold、D1和R2。hosting d1/r2均null、D1 schema为空不能推导出整个Web栈无用。

### 5A 保留的安装裁剪缺口

`node scripts/project-capabilities.mjs check local` 不要求已安装D1 CLI，但仍检查两锁及固定包元数据。
这只是metadata检查，不是运行环境/安全/发布认证。`check d1`检查真实安装，
`install d1`沿用现有隔离锁工具安装。未知profile/action/额外参数拒绝。

**普通 npm ci 跳过D1安装尚未实施**：默认postinstall和fresh安全安装仍保持原行为。
`install local`明确拒绝，不暗中注入环境开关。没有删除D1、改变依赖图或修改security policy。
原计划这项不能算全面完成；需要单独评审开发安装裁剪如何与强制完整candidate/fresh安装隔离，
证明无法污染Release证据后再实施。此次没有声称安装耗时已减少。

### 5B 等价性与API

- calibration API由完整hook返回类型收窄为curves、saveStandardCurve、setDefaultStandardCurve、
  curveR2WarningThreshold、setCurveR2WarningThreshold。编译契约检查原API可赋值、无关记录/恢复命令不暴露。
- src/validation/recordValidation.ts及nestedValidation.ts是纯共享边界，不依赖backup/UI/数据库。
  backup兼容入口保留相同函数引用，application实验命令不再导入完整backup模块。
- 迁出前先跑合法当前/历史记录、固定错误路径和负例。跨入口引用/输出等价、无输入突变、
  非有限值、单位、峰位、记录与嵌套ownership、计算快照篡改均覆盖；原事务/恢复/修订回归保留。
- 独立对照迁出前Git源：10个函数体完全一致（仅移除export修饰符比较），整个nested validator文本一致。
  [机械等价证据](../outputs/audits/development-friction-phase5-20261019/final/MECHANICAL_EQUIVALENCE.json)。
- 开发首轮迁出曾遗漏backup也使用的字段helper导入，原备份专项捕获；改为共享导出/导入后原测试通过。
  未修改错误语义、计算或断言以消除此失败。

### 5C 单轮复用不是缓存放行

正式preflight使用 `scripts/quality-gate-plan.mjs`：
`test → lint → typecheck → Web → Mobile+prepare → sync该批资源 → assemble Debug`。

复用范围仅限同一次调用。输入绑定Git状态/commit、source digest、版本和formula版本；
配置及两锁已包含在源digest中；输出绑定实际dist-mobile整树hash和嵌入来源。sync/assemble前后复核。
无持久化PASS/receipt可用于下一轮；dirty/unknown开发源走原Android重建路径，Stable仍先拒绝脏来源。

本次实际Web/Mobile各一次；相比旧“build:mobile后再android:debug→sync→build:mobile”少一次Mobile构建。
未减少任何原测试/安全/签名门；没有测得或承诺固定时间百分比。
[实际单轮命令与资源hash](../outputs/audits/development-friction-phase5-20261019/final/QUALITY_PLAN.json)。
独立调用、源/Git/版本漂移、错来源、资源改变、命令失败及dirty/unknown回退均有专项正反例。
数据库版本仍6，Dexie历史upgrade和backup兼容范围不变。

## 2. 验证与证据

[完整证据目录](../outputs/audits/development-friction-phase5-20261019/final/)；
[门禁命令/时序](../outputs/audits/development-friction-phase5-20261019/final/GATES.json)；
[工程汇总](../outputs/audits/development-friction-phase5-20261019/final/SUMMARY.json)；
[docs-only提交后最终复核](../outputs/audits/development-friction-phase5-20261019/final/FINAL_VERIFICATION.json)。

| 验证 | 实际结果 |
| --- | --- |
| 专项9文件 | 78 PASS |
| 主工作区canonical full | 91文件 / 1173 PASS，零skip |
| 独立fresh checkout canonical full | 91文件 / 1173 PASS，零skip |
| 主lint/typecheck/diff/Web/Mobile/Android Debug | PASS |
| 当前及上一版原exact APK/native/signature/provenance | PASS |
| live/fresh安全、原32-test补丁suite | 原例外CONDITIONAL PASS，非audit clean |
| legacy signing readiness | PASS，未签新Release |
| 主/fresh静态布局对照 | 12组测量、48张图均与阶段4逐字节一致 |
| 原发布保护文件 | 102项hash无变化 |
| 独立fresh原包迁入核验 | PASS；原metadata不改，原构建与验证器身份分列 |

完整独立fresh检出重新npm ci、安装/启动锁定Chromium并全量测试；不是复用主工作区node_modules/PASS。
fresh安全另建独立安装并运行原32项suite，两类fresh不能相互冒充。
主工程门已完整执行；未宣称独立fresh又单独执行Web/Android构建或远程Linux CI。
成功fresh checkout通过Git移除，仅清理本轮已验证归属的临时树，未知/历史失败树不删。

四项真实audit结果保留：root full exit1、单一GHSA-vfj7-8cjw-p6xm/8项High传播条目；
root omit-dev、tooling full、tooling omit-dev均exit0/zero。原policy/补丁/graph/postimage/suite身份未改。
15份原始安全证据及hash inventory已收录，不伪装zero vulnerabilities或更改例外。

## 3. Stable与受保护证据

当前Local Stable仍1.0.62/vc63：
`532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`。
上一版仍1.0.61/vc62：
`37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`。

原manifest/receipt/人工验收/provenance/签名/authority保持原hash；新的工程验证来源不替换APK原构建来源。
最终复核包括authority、LATEST_STABLE、delivery index/generation及current/previous角色、两个APK字节和签名。
没有Release rebuild/resign、版本/科学计算/schema/UI/依赖或安全policy修改、实际晋升/退役、历史APK删除、
tag/push/GitHub Release/公开分发。

独立历史审计的17条旧二进制缺失继续单列 **FAIL / NOT REVERIFIED**；本轮未重新执行整库历史审计，
不能把两个Stable核验PASS扩大成所有历史产物完整。新源码真机验收仍PENDING。
**Offline recovery仍PENDING / NOT VERIFIED**，不声明public/immutable Stable readiness。

## 4. 下一步

[阶段6详细实施计划](../outputs/audits/development-friction-phase5-20261019/NEXT_PHASE_PLAN.md)：先只读登记活跃文档、
重复状态和worktree/scratch所有权/占用，再统一当前导航；对删除/归档候选逐项列出依据并另获精确授权。
历史报告正文与原发布证据不重写；不以“清理”名义放宽安全或删除未知/脏/失败现场。
阶段6尚未执行。D1本地安装裁剪作为独立待审项，不自动并入清理。

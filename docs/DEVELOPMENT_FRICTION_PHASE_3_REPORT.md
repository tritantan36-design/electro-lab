# Development friction remediation — Phase 3

2026-10-19 · **PHASE 3 COMPLETE / LOCAL ENGINEERING VERIFICATION PASS**。
本轮对应阶段2后续计划3A–3D，不是早期RC流程中同名阶段。
这是交付/晋升/退役工具链整改，不是实际新版本晋升或历史APK清理。

## 1. 完成情况

| 规划 | 本轮实现 |
| --- | --- |
| 3A 显式目标与只读计划 | target/current/previous/retired、逐文件角色/SHA/动作/原因；指定目标收录与独立历史审计分离 |
| 3B 一致发布与恢复 | 单一authority、密封计划、prepare/apply/recover journal、共享锁、回滚、死进程恢复与幂等 |
| 3C 精确退役 | 独立owner授权、仅原inventory中的指定退役APK、current/previous及其同SHA别名保护、保留原证据 |
| 3D 完整验证 | 专项故障注入、clean main/fresh full及工程门、fresh安全、旧签名、102项保护文件hash核对 |

用法见[RELEASE_LIFECYCLE](RELEASE_LIFECYCLE.md)。`apk:collect`默认dry-run；
`apk:debug`改为构建后定向收录。指定RC仍为release-history，不自动获得Stable地位。
旧broad collector保留兼容/取证和旧回归入口，不再作为日常npm交付入口。

日常交付不再递归核验并改写全部历史receipt；原目录行仅保留，不冒充重新认证。
`apk:history-audit`独立只读，逐条保留失败。目标/current/previous损坏仍必须阻止相关操作；
无关历史缺件不再全局阻塞正常开发。这是范围分离，不是豁免历史审计。

## 2. 晋升、退役与恢复边界

晋升只接收已存在、已exact验收并固定inventory的本地不可变归档，不隐式生成归档或重建APK。
owner授权、验收和请求均hash固定；计划绑定干净Git/source、路径/hash/size/dev/ino。
同字节换文件、来源漂移、reparse、并发、陈旧授权和跨计划恢复均拒绝。

创建独立Stable receipt/generation，更新派生镜像和pointer，最后替换唯一canonical authority作为晋升提交点。
切换时reader遇到pointer/authority不一致会fail closed，等待恢复，不提供虚假一致快照。
旧RC/Stable receipt、manifest和原验收字节不追改，也不增加永久Stable APK镜像。

退役要求另行精确授权，只允许已声明退役且原归档列出的单个APK。先移至本事务隔离位置，
提交metadata-only可用性，再删除那个隔离文件。普通提交前故障恢复旧二进制与旧索引；
提交后删除失败保留journal/lock供恢复，拒绝删除外来替换文件。原manifest、验收、签名、安全、inventory全部保留。

普通失败回滚；真实进程终止按提交点回滚或前滚；重复apply/recover仍检查实际最终状态。
活进程、外部冲突或未知状态保留证据并拒绝自动恢复，没有force/bypass开关。
测试用真实子进程执行apply并主动终止，不手写假的journal模拟成功。
仅native/archive认证和实时网络边界在单元夹具中适配；文件、计划、锁、发布、回滚与恢复真实执行。

这是进程终止恢复，不是多文件原子文件系统、主机断电保证或offline recovery认证。
本轮成功且检查干净的fresh工作区通过Git移除；既有未知/失败/历史工作区未清扫。

## 3. 冻结安全证明与当前检查

检查发现晋升若沿用严格new-build policy-file SHA校验，会重新引入阶段2刚解除的历史耦合。
现使用原构建Git blobs中的root/Drizzle两套lock与当前审计覆盖关系：旧lock项不可删除/替换，
生产依赖不可变，只允许额外dev verifier。例外目标的批准状态、项目scope、backport、postimage、
suite、advisory及graph身份仍须匹配当前事实，不要求旧policy文件hash等于今天的hash。

实际apply仍执行真实当前live/fresh安全checker，不接受上传PASS代替；新Release严格当前规则不变。
另用真实旧033a9fc构建的lock与本轮安装状态运行I/O覆盖证明PASS，见`closeout/FROZEN_SECURITY_IO.json`。
未修改安全政策JSON、任何例外范围、指纹、32项安全测试或签名政策。

## 4. 本轮发现并修复的额外阻塞根因

早期三轮正式full失败原日志保留：均在初始导航30s超时。诊断记录管理页HTTP约37s、
Node loop delay约36s，没有页面错误，发生在focus/editor交互之前。
Vite默认HTML发现和Tailwind默认候选扫描各自独立于watcher ignores。
先限制Vite entries为真实fixture是有效隔离，但单独不足以解决超时；保留这一失败结论。
随后真实CPU profile定位Tailwind PostCSS `Once`约16.8s self time。

最终夹具使用相同Tailwind插件，只把候选base限制到真实src UI/fixture；产品CSS、PostCSS配置、
token、布局和业务断言不变。真实Vite/PostCSS正反例检查合法UI utility仍生成，报告/历史候选不混入。
原workers=2、navigation timeout=30000ms、suite timeout与断言全部保留；canonical命令没有新增retry/skip。

独立历史审计另发现两份合法原RC receipt：同SHA后来晋升后，读取器误要求原角色也改为Stable。
已修正读取分类并增加6项正反例。原RC角色与未验收状态保留，不能从RC receipt授予Stable；
来源、签名、SHA等不可变身份仍严格检查。没有为了通过而追改原历史记录。

过程证据见[失败日志说明](../outputs/audits/development-friction-phase3-20261019/VALIDATION_FAILURE_JOURNAL.md)、
`IMPLEMENTATION_DIAGNOSTICS.md`、`cpu-live/`、`verified/retained-browser-diagnostics/`。
最初测试子进程适配器的14项启动错误也如实记录，不冒充成功恢复或完整落盘原始日志。

## 5. 最终验证与精确提交

工程冻结基线：`eb526a59b0224a4ee34607060af6c5143f82bbf9`，clean。
Canonical source：`f4cfddca56cba86592c8842ff1f7e092df246c71855df8f68862d91fb073a82d`。
之后仅精确提交本报告、工程基线入口与文档索引；最终commit/status见`closeout/FINAL_VERIFICATION.json`，避免本文自引用SHA。

| 实际执行项 | 结果 |
| --- | --- |
| 专项正反例、真实子进程故障/恢复 | 7文件 / 165 PASS |
| 主工作区canonical full | 85文件 / 1135 PASS，零跳过 |
| 独立fresh checkout、npm ci、项目浏览器、canonical full | 85文件 / 1135 PASS，零跳过 |
| lint / typecheck / diff-check | PASS |
| Web / Mobile / Android Debug | PASS |
| current/previous Stable exact核验 | 均PASS |
| fresh内迁入原冻结材料exact核验 | PASS，原构建和新核验器身份分列 |
| 实际新Debug定向收录 | dry-run PASS；未发布索引或新永久APK |
| 当前live/fresh独立安全安装验证 | CONDITIONAL PASS，未变更原批准例外 |
| legacy私钥就绪验证 | LEGACY SIGNING CONTINUITY VERIFIED |
| 原受保护文件 | 102路径，0 hash变化 |

安全root-full仍真实exit1，仅GHSA-vfj7-8cjw-p6xm、8个High affected entries；
root omit-dev与两套Drizzle audit exit0/zero。当前和fresh安全suite各32项通过。
15份原始安全证据复制至`closeout/security-evidence/`并记录hash，不宣称audit clean。

独立history audit仍真实exit1：26个结果行中9项通过、17项旧二进制缺失。
关键current/previous验证通过；两份原RC正确分类，1.0.59为metadata-only历史证明。
17条缺件保持NOT REVERIFIED、原失败和旧receipt不变，不恢复/重建旧APK，不称全库历史PASS。
这些未通过项只属于相关历史审计/清理范围，不阻塞本轮有效目标的开发验证。

工程精确提交依次：`bb1c6ea` journal；`4225100`定向交付；`271e839`冻结安全覆盖；
`63ca581`显式计划；`93b8ecb`Vite发现边界；`f966895`Tailwind夹具边界；`eb526a5`旧RC读取分类。
完整证据：[closeout](../outputs/audits/development-friction-phase3-20261019/closeout/)，
包括BASELINE、GATES、逐门log、SUMMARY、PROTECTED_BEFORE、HISTORY_AUDIT、exact及最终核验记录。

## 6. Stable及未执行事项

当前仍为1.0.62/vc63，exact APK SHA256：
`532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`。
原manifest：`7fdee4d9a73a096ba64e40272fca27a6bc5947cce53bdba88514c1a629a0e6cf`。
原executable033a9fc/source8bd564c5不变，不冒充本轮工具来源。
上一版1.0.61 APK和全部原证据保留；1.0.59二进制未重建。

没有真实晋升或退役、实际APK删除、Release重建/重签、版本变更、科学计算/schema/UI/数据修改、
新密钥启用、tag/push/公开分发。未执行远程Linux CI或新人工真机验收。
**Offline recovery继续PENDING / NOT VERIFIED**；不宣称public/immutable distribution readiness。

## 7. 下一步：阶段4实施计划（尚未执行）

1. **4A，保护映射：**盘点源码子串/文件位置/DOM/CSS实现锁，建立“原保护意图→行为覆盖→欠缺负例→替代测试→可移除断言”清单。没有替代证据就不删除旧测试。
2. **4B，先补后换：**优先处理标曲UI合法提取/重排的实现锁；用真实编辑、保存/取消、输入保持、返回、focus测试及可逆错误负例，先新旧并存，再精确替换。
3. **4C，局部CSS收敛：**按DESIGN与CURRENT_CALIBRATION_UI_CONTRACT合并重复/冲突规则，不改已验收字体、密度、颜色和交互。覆盖320/375/430、浅深色、长名称/公式、空值/多行及字体缩放；保留截图和测量。
4. **4D，验证交接：**科学单位/峰区、历史快照、事务/恢复、重复保存、focus/Back/SafeArea/IME不得降级；clean专项/full/fresh、工程门、安全、签名和102项发布保护复验。若必须改变可见UI，先取得owner选择。

详细验收计划：[NEXT_PHASE_PLAN](../outputs/audits/development-friction-phase3-20261019/NEXT_PHASE_PLAN.md)。
需另行授权，不自动进入阶段4。阶段5再处理能力/API/重复gate编排，阶段6再做active文档和历史scratch整合。

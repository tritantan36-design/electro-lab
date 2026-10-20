# 材料对比审计修复与验证

2026-10-20 · Owner授权“制定修复计划后执行”。基线`2c3e36fc92484a7b22274e8bb64c19464d84b90c`，开工Git/index clean。原只读审计保留于`outputs/audits/material-comparison-audit-20261020/MATERIAL_COMPARISON_AUDIT.md`，不把原反例或历史PASS/FAIL改成新结果。

## 1. 计划与最小范围

1. MC-01：先补模型反例，再为有效入图候选增加保存参比身份和兼容性门，阻止未知、材料内部混合及选中A/B不一致；不推断/转换电位、不修改保存数据或科学公式。
2. MC-02：保留现有最佳条件均值、逐电位/对应实验/全部实验；将未被这些组覆盖的保存记录补为可追溯的“未入图实验”，不伪造点/FE/最佳组。
3. MC-03：取消固定历史截图目录，生成每轮独立受管目录；原字节manifest/hash验证，连续运行不覆盖，失败和中断不伪装PASS，无新增清理能力。
4. 定向真实回归→原canonical full→lint/typecheck→Web/Mobile/Android Debug→Stable/102保护及历史证据复核→精确提交本轮文件。新Release/版本/Stable不在本轮。

## 2. 已实现

### MC-01：参比兼容

`materialComparison.ts`只读保存快照：记录级`voltageReference`优先，否则使用当时保存的模板快照。只统一首尾/连续空白及`V vs`前缀/大小写用于身份比较，不做参比换算，不修改原值。空白、未知、未记录等标记为unknown。

参比来自沿用既有可用FE/电位规则的候选记录，而非全局所有历史。内部mixed/unknown不生成该材料的最佳图点，避免先跨参比选最高均值；保留全部真实历史。面板还检查当前所选A/B的参比是否一致。未选C材料、缺FE未入图记录和无记录空态不误阻塞正常选材。产品兼容性门原样保留。

混合/未知参比显示专门原因，不误报成“缺少FE或电位”；兼容时原mean、sd、count、recordIds、真实电位及误差棒直接沿用，原黄金例50/0与36/40仍选择38。

### MC-02：所有保存历史均有入口

模型以已有逐电位`allRecords`的ID集合检查完整`history`，差集生成`unplottedHistory`。有有效电位组时在其后显示“未入图实验（n）”；原FE/电位及缺失占位均保留，点击使用原record ID和原详情/返回链。整个材料都不能入图时继续显示完整原历史，参比不兼容也可读。

只扩展共用`ExperimentRows`的可选标题/电位副行，单材料默认展示不变。没有修改FE/产率计算、normalizer、条件键、数据库/保存/备份或XLSX。

### MC-03：每次运行隔离及可验证保留

新增限定用途脚本`scripts/browser-evidence.mjs`，不是发布治理替代物。浏览器测试输出到项目内`outputs/test-evidence/material-comparison/run-*`，运行ID由独立目录生成，旧日期审计目录不再作为写入目标。

- `RUN.json`原始记录为IN_PROGRESS；文件通过排他写入/不覆盖路径创建，所有路径受项目边界、真实目录/身份检查约束。
- 收尾写入独立`MANIFEST.json`：文件原始字节数及SHA256、COMPLETED/FAILED/INTERRUPTED状态、`releaseCertified=false`。COMPLETED只表示证据收尾完成，不替代Vitest/npm的PASS。
- 校验拒绝原字节变化、额外文件、路径逃逸、伪造所有权、重复seal、已seal写入、被替换目录和非普通manifest；不创建LATEST指针、不提供清理API、不调用删除旧证据。
- 实际进程中断来不及收尾时，原文件与IN_PROGRESS保留，无完成manifest；绝不从缺少manifest推断PASS。
- 本轮报告已绑定实际运行目录和manifest Hash；后续full只能写新的run目录，原报告图片/几何不随重跑改变。

## 3. 回归证据

本轮目录：`outputs/audits/material-comparison-remediation-20261020/`。

| 证据 | 结果 |
| --- | --- |
| 修复前反例 `RED_MODEL.log` | 3项新增反例失败、原12项通过，保留原失败与npm原字节归档 |
| `TARGETED_01.log` | 5文件42项PASS；含参比跨材料/内部混合/未知、混合历史真实详情、独立证据目录负例 |
| `EXPECTED_FAILURE_RETENTION.log` | 专用隔离探针故意断言失败；实际manifest为FAILED，原4bytes保留。不是正式门禁失败被豁免，不进入canonical include |
| `EXPECTED_INTERRUPTION.txt` | 真实进程提前退出，原文件/RUN保留、没有MANIFEST；canonical单测也验证子进程退出码23和无伪造完成 |
| lint / typecheck | `LINT_01.log`、`TYPECHECK_01.log` PASS |

| 最终门禁 | 结果 |
| --- | --- |
| 原canonical full | **99文件1275项PASS，零skip**；`FULL_01.log`，maxWorkers仍2、原timeout不变 |
| Web生产构建 | PASS；`WEB_BUILD.log` |
| Mobile + prepare + Capacitor sync + Android Debug | PASS；`ANDROID_DEBUG.log`，Gradle BUILD SUCCESSFUL |
| 文档维护/入口与历史身份 | 10项PASS、当前入口检查PASS；`DOC_TEST.txt`、`DOC_CHECK.txt` |
| Stable/102保护及旧审计79文件 | `VERIFIED_FULL.json`、`AFTER_BUILD.json` PASS；提交后补存`POST_COMMIT.json` |
| npm日志与浏览器证据 | `EVIDENCE_VERIFICATION.json`逐一验证8次npm运行manifest及归档原字节，包括预期红测/失败探针 |

最终源码digest `dcfd9fa55c99a5936c84cf068c002c97c6a2dd89628cb530d975c222a08e4ecc`（`electrocatalysis-source-v2-lf`）。开发构建如实记录基线HEAD+本轮未提交diff、`gitDirty=true`及该源码digest，不伪装clean RC；提交后源码digest/clean状态再核验，签名/发布身份不继承。

两轮真实浏览器证据各45文件，全部Hash校验通过；原截图目录79个审计文件在两轮执行后仍未变化：

| 运行目录（相对项目） | manifest SHA256 | 状态 |
| --- | --- | --- |
| `outputs/test-evidence/material-comparison/run-ONahs5` | `f4f943b71d35e4785a03562db4e4d7bb7710bac0e3e79622469c5b8f6162748d` | 定向运行证据COMPLETED |
| `outputs/test-evidence/material-comparison/run-lAYqpU` | `29249c96695d7f0af828727bad28d7cf8818ca756593fff1c33b97068e089598` | canonical full证据COMPLETED |
| `outputs/test-evidence/material-comparison-failure-proof/run-GKrt8c` | `d712b8c6c95a04c4ae81cfa76bf9ad8d6c5f7302b89c0e303e06c363836c8791` | 故意失败探针FAILED，非PASS |
| `outputs/test-evidence/material-comparison-interruption-proof/run-GOjxOt` | 无MANIFEST；partial.bin原字节已核验 | IN_PROGRESS，未伪造完成 |

MC-01/02/03在本轮限定实现及回归层面标记RESOLVED；该结论不代表新Release/真机验收PASS，也不回写原审计发现。原测试/开发/发布体系保留，没有通过降低门槛解决问题。

6项新证据单测涵盖连续运行与首轮Hash、失败/中断、真实子进程提前退出、不覆盖/路径逃逸/伪造所有权/重复seal、字节篡改/额外文件、目录替换。正式浏览器增加2项负例/追溯测试，保留原宽度/主题/125%矩阵、Tooltip、真实电位间距、键盘及返回断言；没有减少原并发、提高timeout、skip测试或更改科学预期。

## 4. 历史保护及未执行事项

本轮guard将上一轮提交后的102项保护Hash逐一比较，并调用现有Stable原归档验证器（含Hash/签名）及delivery generation/root镜像一致性检查。同时固定上轮实现/审计目录共79份原报告、日志、图片、几何与receipt，修复前后逐字节Hash对照；没有回填/重写旧审计证据。

Current Stable仍1.0.62/vc63，SHA256 `532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`；Previous仍1.0.61/vc62，SHA256 `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`。未改版本、重新构建/重签原包、收录Debug交付、更新authority/generation、tag/push/Release或公开分发。

没有变更依赖/lock、安全策略、签名、数据库schema、科学计算、保存数据或XLSX。本轮新增browser-evidence脚本仅处理测试证据，不改现有release/security/npm日志门。新源码真机、新完整Release、独立fresh安全、远程Linux CI不由此认证；Offline recovery仍PENDING / NOT VERIFIED；原2份2107bytes日志RETENTION FAIL与17项历史二进制缺件保持原状态。

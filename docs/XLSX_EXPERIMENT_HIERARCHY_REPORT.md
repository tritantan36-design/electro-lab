# 独立电解实验 / 检测平行分层导出

2026-10-20，基于已提交的XLSX实现 `54f8f82` 继续，修改前工作区clean。

## 本轮契约

- 每条保存记录是独立电解实验，不按条件、日期或旧parallelGroupId合并。后置`电解实验分组ID = electrolysis:<原记录ID>`，跨分表、筛选、导出顺序保持一致；保留原记录ID、实验ID、日期供追溯，不改持久化模型。
- 第一屏在检测项之后显示`电解重复编号 / 检测平行编号`。原`Replicate Ordinal`改为明确的中文检测编号，不重复保留同义列；增加电解编号及后置分组ID，总计58列。生成器按表头定位原催化剂列，不因插列错误分表。
- 排序为催化剂原名→电位数值降序→实验创建时间升序→永久记录ID升序。创建时间而非修改时间；比较实际时间值，等价时区时间按ID排序，缺失/非法日期最后且标记。实验整体排序后展开通道及原始测量，组内点不交错。
- 电解编号仅在本次导出范围、同催化剂/反应模板ID/电位/电解液原文条件内递增；筛选后可变化，不能替代永久ID或证明实验条件完全相同。非法电位不能建立可比条件，独立编号，不猜测。
- 同一记录的检测编号按每通道原数组顺序从1开始，通道/峰位仍区分身份。缺失原始点只输出原有信息行，检测编号为空，不根据汇总n造点。
- 分组键只是标识，不是统计运算。所有点FE/产率与原记录摘要仍来自已保存结果；没有跨独立电解的统计，也没有将两层重复混为同一n。
- 缺失/重复永久记录ID拒绝导出，不能用展示编号补救。主/筛选/详情以及后台Worker共用相同排序和编号预处理。

## 验证范围

新增真实XLSX回读覆盖：同条件同日期两个独立实验、同旧parallelGroupId不合并、日期/时区/ID稳定排序、分表与总表一致、条件计数不混反应/电解液、跨筛选永久分组不变、汇总行不造检测编号、日期缺失、永久ID负例。保留原逐点/单位/峰位/缺值/注入/大数据断言，仅按新列语义迁移位置。

## 本轮实际验证

证据目录：`outputs/audits/xlsx-experiment-hierarchy-20261020/`。本轮可执行源码digest：`50cbe5726866b9fd51bd54911b711a01189fe323ec76087ebe67808a5f9059fa`。

| 检查 | 实测结果与证据 |
| --- | --- |
| 专项 | 2文件31测试PASS，含25项真实XLSX回读测试；`TARGETED.log` |
| Canonical全量 | 96文件1225测试PASS、零skip，143.56s；`FULL_TEST.log`，保持既有并发、timeout和原断言 |
| lint / typecheck | PASS；`LINT.log` / `TYPECHECK.log` |
| Web / Mobile | PASS；`WEB_BUILD.log` / `MOBILE_BUILD.log`；保留构建原有chunk-size和路由分类提示，不宣称无警告 |
| 独立文件回读及版式 | 实际应用生成`hierarchy-fixture.xlsx`，总表及材料表各6行数据、58列；独立Artifact工具只读解析H:I编号、W:Y身份/时间及BF永久分组，两个渲染图已人工视觉检查；`INDEPENDENT_ARTIFACT_INSPECTION.json` |
| 文档 | 10项维护测试PASS，当前索引/链接及历史快照校验PASS |
| Stable / 发布保护 | `BEFORE.json`、`AFTER.json`核对current/previous原包、签名、权威/镜像及102项原始hash，全部不变；提交后另记录`POST_COMMIT.json` |

新增7项回读回归覆盖两层重复、同日/同旧parallelGroupId独立记录、稳定排序、多条件计数、筛选后永久身份、缺失数据及ID负例；多通道原有回归补充同组身份与通道内编号断言。未使用之前1218项PASS替代本轮结果。

本轮精确范围：2个导出实现文件、1个回归测试文件、导出规格/当前索引/当前工程基线与本报告，共7条路径。所有npm验证使用隔离原字节日志归档入口，保留各运行manifest及hash；测试夹具不是用户真实数据。

## 未执行与身份边界

此次纯导出投影跟进没有重跑独立fresh、Android Debug或live/fresh安全审计；这些检查的上一轮结果仍只绑定原实现源码，不作为本轮新结果。当前变更不涉及依赖、原生代码或平台交付适配。原生Excel/Origin打开、新源码真机和远程Linux CI仍PENDING / NOT EXECUTED，未构建新APK/RC。

Current Local Stable仍为1.0.62 / vc63，原包SHA256 `532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`；Previous仍为1.0.61 / vc62，SHA256 `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`。没有重建、重签、晋升或替换原provenance。Offline recovery继续PENDING / NOT VERIFIED；历史17条二进制缺口及原2份2107 bytes日志RETENTION FAIL / NOT RECOVERED均不追改。

不修改科学计算、统计模块、数据库/schema、依赖、签名、安全政策、版本或Stable原包；无tag/push/公开分发或新增清理。

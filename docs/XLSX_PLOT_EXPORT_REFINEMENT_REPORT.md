# XLSX绘图表与历史汇总分离

2026-10-20，基于clean实现提交 `a22bfe00518fa1cd601b498457b60fd1d56b1897`。最小范围只读导出修改，不触碰科学计算、数据库、UI、依赖、安全/签名政策、版本或Stable。

## 现行结果

- 完全移除电解重复编号及条件计数Map。按催化剂原名、电位降序、创建时间升序、永久记录ID升序对完整实验排序，再按原通道/数组展开。检测平行从1编号；不同电解记录不合并、不跨记录统计，各自库伦量/时间/电解液保持实际值。
- 绘图总表及催化剂表48列，前12列包含原始值、逐点FE/产率/单位，不含任何Signal Mean/SD、Saved n、FE Mean/SD、Yield Mean/SD、Saved Aggregate FE/Yield。永久分组ID及原记录ID/实验ID/日期仅后置保留。
- 没有原始测量的通道只进入末尾「仅汇总记录」，57列，共享前48列并后置9项原汇总结果；缺失项不推算、不同摘要来源不互相覆盖，不制造检测编号或原始点。全部无原始数据时总表仅表头，没有假材料数据表。混合通道按通道分离，使用同一永久身份追溯。
- 原始数组有非法点时保持原位置及缺值状态，不当作汇总行静默丢点。已有原始点但无可信逐点结果时，逐点结果空白，不重算/不复制均值。
- 数字底层原值保持；普通小数 `0.####`，整数/编号 `0`，非零绝对值小于1e-4或大于等于1e10用 `0.####E+00`。FE本来是百分数值，不除以100或改成Excel百分比。两类表独立映射列宽、样式、冻结及筛选区域，固定汇总表名参与材料表去重。
- 同步投影与后台异步生成共用行分流/Sheet装配；保留批次yield、原离线Worker、安全文本及大文件门，不新增依赖。

## 验证

证据位于 `outputs/audits/xlsx-plot-cleanup-20261020/`。最终可执行源码digest：`272a382219cc40bd6a6b88868b40eb13853dd76caa8c51aa51d4af78bfa4b84f`。专项真实文件回读包含旧记录、混合通道、缺值/非法值、重复身份、不同条件、按日期ID排序、全部/筛选/单条、两种产品和峰位、逐点映射、57/48列筛选、命名冲突及样式XML数值格式/底层精度。

| 检查 | 本轮实际结果 |
| --- | --- |
| 最终专项 | 2文件35测试PASS，其中29项真实XLSX测试；`TARGETED_FINAL.log` |
| 最终canonical全量 | 96文件1229测试PASS、零skip，143.34s；`FULL_TEST_FINAL.log`。首轮1228测试是补充最终排序断言前的独立结果，保留但不用来认证最终源码 |
| lint / typecheck | PASS；`LINT_FINAL.log` / `TYPECHECK_FINAL.log`；原断言、超时、并发及TS规则未放宽 |
| 独立文件检查 | 应用实际生成合成夹具，绘图总表与材料表各6行数据/48列，汇总表1行数据/57列；独立Artifact工具只读回读原始小数、两组永久身份及历史汇总，3表/4区域图均已视觉核对；`final-artifact/INDEPENDENT_ARTIFACT_INSPECTION.json` |
| Web / Mobile | PASS，见`WEB_BUILD.log` / `MOBILE_BUILD.log`；既有路由分类/chunk-size提示保留，不调整限制来隐藏警告 |
| 文档 | 10项维护测试、当前导航/身份/历史快照检查通过；最终检查见`DOC_TEST_FINAL.log` / `DOC_CHECK_FINAL.json`，另保留收尾文档复查 |

新增4项真实回读测试分别覆盖移除全部冗余列、混合原始/汇总通道及同步/异步映射、四位显示与底层精度/整数编号、独立汇总记录排序。既有逐点匹配、错位/重复点负例、缺值、注入、1000记录/3000点及真实浏览器离线/下载/交互断言保留；针对删除列和汇总分表迁移原位置断言。

精确8条路径：2个导出实现、XLSX回读测试和其独立样式解析辅助、导出规格、本报告、当前工程基线及文档索引。没有新增产品模块、统计算法或持久化字段。npm验证均经既有隔离原字节日志归档入口；`FINAL_VERIFICATION.json`收尾校验最终源码与六组最终日志manifest/hash，并保留初次typecheck失败归档。

初次typecheck发现新增测试夹具的NitriteByproductSummary缺少必填字段及可空快照访问；只补齐测试类型字段与已知存在快照断言。`TYPECHECK_01.log`与失败原始npm日志归档保留，不降低TS配置/门禁。

## 保护及剩余边界

当前Stable仍1.0.62 / vc63，SHA256 `532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`；上一Stable仍1.0.61 / vc62，SHA256 `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`。前轮Debug收录已授权改变4项交付索引，本轮以收录后完整102路径冻结值核查，不能将它们误报为原最初102项全部不变；其余98项原值及两版Stable不变。

本轮不构建/重签/晋升Stable，不自动生成新验收APK；前一Debug不包含本轮优化，不作为本轮产物。原生Excel/Origin、新源码真机及远程Linux CI仍待独立执行。Offline recovery继续PENDING / NOT VERIFIED；历史17条二进制缺口及原2份2107 bytes日志RETENTION FAIL / NOT RECOVERED不追改。没有新增清理、tag、push或公开分发。

本轮未重跑独立fresh、Android Debug或live/fresh安全审计：没有依赖/原生/平台边界改动，工程门的历史结果不替代本轮结果，也不据此声明新Release认证。`FINAL_SOURCE.json`和`AFTER.json`实测两版原包/签名/权威/镜像及当前102项hash不变；精确提交后再写`POST_COMMIT.json`，工作区/源码状态以对应receipt为准。

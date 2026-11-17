# 标曲配置矩阵与浓度单位精简

2026-10-31。Owner 在前置核查后明确要求继续实现，本轮补齐“各浓度点”矩阵并精简单位；不改中间工作液布局，不追加其他功能。限定UI/数据专项通过，完整回归门禁未全PASS，不能认证Release就绪。

## 改动范围

- `src/ui/settings/experiment-reference/ExperimentQuickReferencePage.tsx`：仅各标准点改为横向矩阵，三种分析物共用同一展示组件。列为目标浓度，行为来源浓度、取用体积、加水体积、得到体积。
- `app/globals.css`：仅 experiment-reference-matrix 局部规则。复用卡片/分隔线/主题色、14px/700字重、数值右对齐；参数列固定，表内横向滚动、键盘可操作，不撑宽页面。
- `src/tests/referenceDilution.test.ts`：覆盖三张表全部列标题/来源/体积映射、无重复浓度单位、工作液仍有单位。保留原独立物料/体积核算。
- `src/tests/referenceDilutionBrowser.test.ts`：覆盖320/375/430px、深浅主题、横向滚动、固定首列、末端空白列、字体与“范围/常用点”一致，以及原导航/无持久化写入检查。
- 本报告。不改任何配方数据源、原报告或历史凭据。

## 展示前后

| 项目 | 原纵向展示 | 当前矩阵 |
| --- | --- | --- |
| 目标浓度 | 每点标题为2.000 ppm-N等 | 列标题只显示2.000等数字；空白为0 |
| 来源浓度 | 每行逐项显示2.000 ppm-N | 行内只显示2.000等数字；空白来源为— |
| 浓度单位 | 每点重复 | 各矩阵上方各标一次“浓度单位：ppm-N”，不随表格横向滚走 |
| 体积 | mL/μL | 保留；矩阵为mL，工作液仍保留原mL/μL |
| 手机阅读 | 长纵向列表 | 参数列固定，可横滑对比标准点，保留滚动提示 |

NH₃的0.125补充点仍来自0.250，保留补充参考提醒；不改变默认点、已存标曲或配制顺序。
母液/工作液及表外说明继续保留ppm-N。NH₃取样3.00mL、理论终体积6.20mL及NO₂/NO₃方法保持原样。

## 验证

初轮静态/数据/真实浏览器专项3文件20项PASS，日志归档：
`outputs/npm-logs/run-Z5HC37-E1wmDa`，manifest SHA256
`fe6126388b69649d5f10db786d64fc9765efe3cee7fad6981261fc62086b7992`。
初轮lint为0错误/1条原历史warning，typecheck通过。

视觉抽检发现初轮测试在ArrowRight的浏览器滚动动画结束前复位/截屏，首个数据列在截图中可能处于半滚动状态。
本轮只补强测试：等待连续3动画帧scrollLeft稳定，验证初始首个数据单元格不被固定参数列遮挡；等待键盘滚动停止后再检查末端，复位后断言scrollLeft为0。
没有增加timeout、固定sleep或改变产品滚动行为。
补强后专项（含原样复跑Stable交付测试）4文件66项PASS：
`outputs/npm-logs/run-FrnTAM-wPM2wo`，manifest SHA256
`e54f31ad4a53fbeae70829e998174bb932721eb82c92638f86e58ed4573134c2`。

截图与原字节hash清单位于
[run-dGOLbe](../outputs/test-evidence/reference-dilution/run-dGOLbe/MANIFEST.json)：
48份截图含18份初始状态、18份滑至末端及12份全页图；另有几何JSON。
已抽检375px浅色初始视图与320px深色末端视图，均能正常对照数字与单位。
本轮每次截图使用唯一运行目录，不覆盖任何旧图。

第一次完整回归：103文件中102通过/1失败，1305项通过/1失败。
失败为 `stableDeliveryAuthority.test.ts` 中
`preserves explicitly pinned accepted Stable metadata after owner-authorized binary retirement, without granting current authority`，
隔离fixture内CATALOG临时文件rename返回EPERM，并非本次UI断言失败。
原始日志保留于 `outputs/audits/calibration-matrix-20261031/FULL.log` 与
`outputs/npm-logs/run-PMaQ0G-lcPW9J`，manifest SHA256
`5de1fd1ed302a8e5da5b0161fdca33ddaec23215cd45672669fd3d323e5777a4`。
同一测试原样专项复跑PASS，不能据此宣称EPERM根因已解决；未改发布代码、权限/安全策略或断言。

最终全量仍未全PASS：103文件中102通过/1失败，1304项通过/2失败，无skip。
失败均为 `deliveryPublication.test.ts` 原有发布事务场景：staged故障回滚及真正中断发布者恢复。
Windows分别在隔离fixture内替换LATEST_DEBUG.json及.delivery.lock时返回EPERM；没有触碰真实Stable交付入口。
原始日志 [FULL_FINAL.log](../outputs/audits/calibration-matrix-20261031/FULL_FINAL.log)，
归档 `outputs/npm-logs/run-tJ91TL-z867MO`，manifest SHA256
`fa65bda2c633ac82d39aa7564009beddf94a7a2df998e837e418ffb1278fe8e3`。
该文件随后单独原样复跑18项PASS，归档 `run-AzDJEz-oOgboE`，manifest
`895d08f4f4e299bb4bf385650a97df3578b229eb0bf1430bc67de2f9fdb2fcfb`。
不能用专项PASS替代全量FAIL，也未确定EPERM的具体占用方/根因；此环境/发布测试问题保留待独立调查，没有修改发布代码、增加重试或放宽断言。

最终typecheck PASS（`run-H0WG6v-9wORsS`）；lint 0错误/1条旧warning（`run-3qPTuE-zF8zh2`）。
旧warning仍为历史证据脚本 `outputs/audits/cleanup-review-20261025/check-evidence.mjs:5` 的unused root。
git diff --check通过，保留Git已有CRLF规范化提示。
本次是显示层及测试变更，未重新执行构建/生成APK；前轮Debug包不包含本次矩阵。

本轮工程source SHA256：
`be64ebddf4a5e6c16be422ea4d2add32f73c378edbe61ee97e826a68470107c7`。
上述专项48份截图manifest SHA256：
`94b6d7f6fa08f20ed49b01497a78787a07c130d3fdd4ec91b36c958d875ee373`；
[UI_VERIFICATION.json](../outputs/audits/calibration-matrix-20261031/UI_VERIFICATION.json)核对原字节清单。
开发预览 `http://127.0.0.1:41960/mobile/index.html` 通过热更新使用当前源码，Owner UI验收待执行。

## 保护边界

本轮开始HEAD为 `0c61ac57d76a2959a40c20b1007cc14d9a0fd8e8`，工作区已有前轮修改，暂存区为空；本轮没有覆盖或提交前轮修改。
保护基线为 `outputs/audits/calibration-matrix-20261031/BEFORE.json`，逐文件保护9954个既有输出和非本轮文件及102项发布保护文件。
最终复核9954个既有文件、配方数据源、102保护项及此前非本轮修改全部原字节不变；
[AFTER.json](../outputs/audits/calibration-matrix-20261031/AFTER.json)记录实际dirty工作区和无暂存差异。HEAD未变，未提交任何文件。

Current Local Stable实际为1.0.63/vc64：
`6daecec8a0f4cc2ee0b341caf6d683017ba3e37f7a3fe008b706fc18fde38130`；
文档中1.0.62/vc63为上一版。两版APK/authority/manifest/provenance保持原样。
无版本、科学计算、schema、数据库、备份、签名、依赖/安全政策修改，无Release构建、晋升、commit/tag/push或公开分发。
原日志/截图RETENTION FAIL不追改；Offline Recovery仍PENDING / NOT VERIFIED。
当前源码未继承旧Stable的真机验收，Owner UI/内容验收仍待执行。

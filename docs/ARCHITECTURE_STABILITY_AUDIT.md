# Overall

- 审计阶段：Phase 5H
- 审计日期：2026-08-27
- 应用版本：1.0.47（versionCode 48）
- 审计范围：数据完整性、标曲隔离、记录生命周期、Insights、导出与备份、安全、重复/遗留逻辑、性能、Web/Android 壳层。
- 总体结论：核心历史数据链路为 `PASS`；已确认的重复保存与 CSV 注入问题已修复。Web/移动端构建和响应式回归通过，但因没有连接 Android 设备，真机冷启动、前后台恢复及连续保存压力场景为 `NOT VERIFIED`。
- 发布判断：`PHASE 5H NOT COMPLETE`。代码级 P0 为 0，确认的 P1 已清零；完成真机稳定性回归后可重新评估为 Complete。

# P0

- 当前未发现未解决的 P0。
- `PASS`：记录、修订和实验编号在同一个 Dexie 事务内创建；事务失败不会留下半条记录。
- `PASS`：替换式恢复先完成整包校验，再在单个 Dexie 事务中清空和写入；数据库写入失败可回滚。

# P1

- `FIXED` 重复保存：原保存入口没有同步的 in-flight 防线，快速重复点击可能启动两次业务保存。`useElectroLab` 现使用 `useRef` 单飞锁，并在 `finally` 中释放。
- `FIXED` CSV 公式注入：用户可控文本以 `= + - @` 或前导控制/空白字符开头时，Excel 类软件可能把它解释为公式。所有 CSV 导出统一通过 `quoteCsvCell` 转义并添加文本前缀。
- `FIXED` Insights 单记录导出文件名：催化剂名称现在通过 `sanitizeFilenamePart`，避免 Windows 非法文件名字符。
- 已确认 P1 剩余数量：0。

# P2

- `RISK` 多处分别实现均值/样本标准差，长期存在边界语义漂移风险；本轮不做大范围计算重构。
- `RISK` 备份恢复的 Dexie 数据是事务性的，但主题、R² 阈值和电解液母版等 localStorage 设置在数据库事务提交后写入，整包恢复并非跨存储介质原子操作。
- `RISK` Web/移动端单一主 JavaScript chunk 约 993.41 KB（gzip 290.54 KB），构建器报告超过 500 KB。
- `RISK` Android Manifest 保留 `INTERNET` 权限；当前应用业务为离线优先，未发现主动网络请求，但 Capacitor/WebView 基础设施可能使用该权限。本轮不在缺少真机回归的情况下删除。
- `PARTIAL` 被实验引用的标曲编辑强制创建新版本；未被引用的标曲允许原位编辑。后者不会改写历史记录，但不符合“所有编辑都新建版本”的最严格策略。

# P3

- `RISK` 三个 ViewModel 各自包含相同的 `meanSd` 展示格式函数，属于显示层重复代码。
- `RISK` Insights 底层仍生成 `monthly`、`scatterPoints`、`dailyCounts`，当前 ViewModel/UI 不再全部消费；仍有测试和旧接口依赖，不能认定为可安全删除的死代码。
- `RISK` 静态移动端预览会尝试注册根路径 `/sw.js`，本地测试服务器返回 404 并产生警告；页面和 Capacitor 资源不受影响。
- `RISK` Gradle 报告 flatDir 和 Gradle 9 兼容性弃用警告；当前 Gradle 8.14.3 构建成功。

# Data Integrity

- `PASS` 新记录保存 `inputSnapshot`、完整 `parameterSnapshot`、`calculationSnapshot`/`resultSnapshot` 和结果摘要；后续模板或标曲变化不会重算、覆盖历史结果。
- `PASS` 快照构建对当前模板、标曲和结果执行深拷贝/冻结，避免保存后被引用对象修改。
- `PASS` 肟实验保存实际电解液文本到实验条件，而非仅保存电解液母版 ID；母版后续编辑不会改写历史记录。
- `PASS` 实验编号由日期和序号生成，数据库 v6 使用唯一 `&experimentId` 索引；编号与初始修订在同一事务内落库。
- `PASS` 更新、修订恢复均按内部记录 ID 定位；恢复修订时保持当前记录 ID、实验编号和创建时间，并新增修订。
- `PASS` 软删除使用精确记录 ID 和 `deletedAt`；默认查询及 Insights 排除回收站记录。
- `PASS` 继续实验只继承反应、材料、电解液及用户选择的时间或电荷，清除电位、检测值和计算结果。
- `PASS` 数据库升级版本 1 至 6 顺序明确；旧记录归一化与 v4 参数快照补全有测试覆盖。

# Calibration

- `PASS` 记录保存标曲 ID、版本、斜率、截距、R²、适用范围、类型和肟峰位快照。
- `PASS` 被记录引用的标曲不可永久删除；编辑会创建新 ID/新版本并归档父版本。
- `PASS` 默认标曲选择按类型隔离；肟 1.35 ppm 与 1.95 ppm 的当前标曲选择按峰位进一步隔离。
- `PASS` 记录详情读取保存时标曲快照，不读取当前标曲重新计算。
- `PARTIAL` 肟两峰的“当前曲线”隔离，但版本号在 `oxime` 类型内统一递增，而不是每个峰位独立编号；不影响计算隔离。
- `PARTIAL` 未引用标曲的编辑仍可覆盖同一 ID，历史数据安全但版本策略不是全量不可变。

# Insights

- `PASS` Insights 统一读取 `normalizeLegacyRecord(record).resultSummary`，使用已保存结果，不依赖当前模板/标曲重算。
- `PASS` 回收站记录在入口过滤；缺失结果的记录按不可比较数据处理。
- `PASS` 电解液规范化只有一个实现 `normalizeElectrolyteKey`，筛选、去重和比较共用。
- `PASS` 电解液比较基于记录中的实际电解液文本；同一母版后续修改不会回写历史分类。
- `PASS` 500/1000 条记录的材料聚合、排序、映射和 CSV 导出测试均通过，无崩溃或超时。

# Export / Backup

- `PASS` 记录 CSV/XLSX、长表 CSV、标曲 CSV 和备份 JSON 使用保存时记录/快照数据。
- `PASS` CSV 对逗号、双引号、换行和中文正确加引号，并带 UTF-8 BOM。
- `PASS` 所有 CSV 字符串单元格统一防护 `= + - @` 公式前缀；数字保持数值语义。
- `PASS` 推荐文件名过滤 Windows 非法字符 `\\ / : * ? \" < > |`、首尾点/空格和重复分隔符。
- `PASS` 备份验证检查应用/格式/版本、日期、数组、ID、重复 ID、有限数值和模板/标曲/修订引用关系。
- `PASS` 不兼容或不完整备份在任何清空操作之前拒绝；数据库替换位于一个事务中。
- `PARTIAL` 恢复 UI 设置使用 localStorage，无法与 IndexedDB 形成跨介质原子事务；数据库本体仍可回滚。
- `PASS` 旧版备份格式有明确兼容入口；未来 schemaVersion 会被拒绝。

# Security

- `PASS` 未发现 `dangerouslySetInnerHTML`、`.innerHTML =`、`document.write`、`eval` 或 `new Function`。
- `PASS` React 文本渲染保持默认转义；用户输入未直接拼入 HTML。
- `PASS` CSV 注入已集中修复并添加回归测试。
- `PASS` Android 只声明 `INTERNET`，未申请存储、相机、位置或通知等敏感权限；文件分享使用应用缓存目录和 FileProvider。
- `RISK` `INTERNET` 对当前离线业务可能是冗余权限，但移除前需完成真机 Capacitor 回归。

# Duplicate Logic

- `P2` 样本标准差/均值分别存在于 `calculations/replicates.ts`、`calculations/nitriteByproduct.ts`、`features/insights/parallel.ts`、`features/insights/material.ts` 和 `calculations/standardCurve.ts`。
- `P3` `calculateViewModel.ts`、`recordsViewModel.ts`、`recordDetailViewModel.ts` 分别实现 `meanSd` 格式化。
- `PASS` 电解液规范化、实验文件名清理、CSV 单元格转义已各自收敛为单一 helper。
- `PASS` 核心反应电子数、产物、信号类型和默认参数由反应模板集中定义；UI 中保留的标签映射仅用于展示。

# Dead / Legacy Code

- `PARTIAL` `monthly`、`scatterPoints`、`dailyCounts` 仍由 Insights 底层返回，但当前页面未全部消费；因存在测试/接口依赖，标记为 legacy path，不在本轮机械删除。
- `PASS` `src/utils/export.ts` 仍被 Insights 与 Settings 生产代码引用，不属于死文件。
- `PASS` 数据库 v1-v6 迁移、旧备份归一化、旧肟标曲归档均属于显式兼容层。
- 未发现可以在不影响兼容性的前提下确定删除的生产文件。

# Performance

- `PASS` 自动测试用 500 和 1000 条保存记录执行 Insights 聚合、排序、记录映射和 CSV 导出，均在 5 秒阈值内完成；包含该测试的目标测试组总耗时约 1.11 秒。
- `PASS` 1000 条记录输出 1001 行 CSV，材料排名、过滤记录数量均与预期一致。
- `RISK` `dist-mobile/assets/index.js` 为 993.41 KB（gzip 290.54 KB），需要后续以路由/功能动态加载做拆包评估。
- `NOT VERIFIED` 低端 Android 设备的首次 WebView 解压、长列表滚动帧率和内存占用。

# Android

- `PASS` `npm run build:mobile`。
- `PASS` `npx cap sync android`，识别 Filesystem 与 Share 两个插件。
- `PASS` JDK 21 + Gradle 8.14.3 执行 `assembleDebug`，154 个任务完成，BUILD SUCCESSFUL。
- `PASS` Debug APK：`android/app/build/outputs/apk/debug/app-debug.apk`，4,955,366 bytes，SHA-256 `AB4BDA273C362ACBE6DD5E7539E850033D1EEA71BC70810BEACFDD854C26C467`。
- `NOT VERIFIED` ADB 设备列表为空，无法执行真机冷启动、后台恢复、连续新建/保存 20 条记录、系统分享与文件恢复闭环。

# Tests

- `PASS` `npm test`：28 个测试文件，238 项测试全部通过。
- `PASS` `npm run lint`。
- `PASS` `npm run build`。
- `PASS` `npm run build:mobile`。
- `PASS` `npx cap sync android`。
- `PASS` `git diff --check`；仅报告现有 LF/CRLF 转换提示，无空白错误。
- `PASS` Android `assembleDebug`。
- `PASS` 浏览器响应式矩阵：计算、记录、记录详情、洞察、设置、标准曲线、电解液母版在 360/393/412 px 均满足 `scrollWidth <= innerWidth`。
- `PASS` 隔离浏览器完成新建保存、列表显示、详情打开和快照追溯；控制台无运行时 error。
- `NOT VERIFIED` Android 真机运行测试。

# Code Changes

- `src/hooks/useElectroLab.ts`：增加保存单飞锁，阻止快速重复保存。
- `src/features/export/spreadsheetSafety.ts`：新增统一的 spreadsheet formula 防护与 CSV 引号处理。
- `src/features/export/recordsExport.ts`、`src/utils/export.ts`：所有 CSV 路径接入统一安全 helper。
- `src/ui/pages/InsightsPage.tsx`：单记录导出文件名接入统一清理 helper。
- `src/tests/recordsExport.test.ts`：新增恶意公式前缀回归。
- `src/tests/stabilityAudit.test.ts`：新增保存单飞契约、安全字符和 500/1000 条记录压力测试。
- 本轮未修改任何电化学计算公式、模板默认参数或 UI 信息架构。

# Docs

- 本文档为 Phase 5H 的稳定性审计主文档。
- 架构基线参考 `docs/ARCHITECTURE.md`、`docs/DATA_FLOW.md`、`docs/DATABASE_SCHEMA.md`。
- 数据契约参考 `docs/data/DATA_TRACEABILITY_SPEC.md`、`docs/data/EXPORT_AND_BACKUP_SPEC.md`。
- UI 回归参考 `docs/ui/REGRESSION_CHECKLIST.md`。

# Remaining Risks

1. 必须在已连接 Android 设备上完成冷启动、后台恢复、连续保存 20 条记录、导出分享、备份恢复及覆盖安装回归。
2. 评估并拆分约 993 KB 的移动端主 JS chunk，重点观察首屏解析和低端设备内存。
3. 后续独立阶段统一统计函数；重构前需以现有公式测试锁定 `n=1`、空数组、样本 SD 和缺失值语义。
4. 若要求恢复操作具备“整包原子性”，需要把设置迁入 IndexedDB 或实现数据库失败后的 localStorage 补偿事务。
5. 明确标曲产品策略：仅保护被引用版本，还是所有编辑都强制新版本；当前实现保证历史安全，但不是最严格不可变模型。
6. Android 真机回归后再决定是否移除 `INTERNET` 权限，以及是否抑制移动端静态预览的 service worker 404 警告。

# Final Recommendation

- 当前代码可进入“真机发布前回归”，不建议在真机结果出来前标记为最终发布稳定版。
- 已确认的 P1 已修复，核心数据完整性、标曲快照、Insights 数据源、备份数据库事务和导出安全均达到发布前要求。
- 完成 Remaining Risks 第 1 项且无新增 P0/P1 后，可将结论更新为 `PHASE 5H COMPLETE`。
- 当前结论：`PHASE 5H NOT COMPLETE`。

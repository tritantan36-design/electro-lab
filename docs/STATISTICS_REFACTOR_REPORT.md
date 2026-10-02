# Statistics Refactor Report — 1.0.48

## 1. 修改文件

### 新增

- `src/statistics/validation.ts`
- `src/statistics/descriptive.ts`
- `src/statistics/regression.ts`
- `src/statistics/index.ts`
- `src/tests/statistics.test.ts`
- `docs/STATISTICS_ARCHITECTURE.md`
- `docs/STATISTICS_REFACTOR_REPORT.md`

### 修改

- `src/calculations/replicates.ts`
- `src/calculations/nitriteByproduct.ts`
- `src/calculations/standardCurve.ts`
- `src/features/insights/material.ts`
- `src/features/insights/parallel.ts`
- `src/config/appMeta.ts`
- `android/app/build.gradle`
- `src/tests/records.test.ts`
- `docs/ARCHITECTURE.md`

### 删除

- 无。旧的局部数学实现已由调用共享层替换；业务聚合、曲线质量判断和展示适配仍留在原模块。

## 2. 原有重复实现审计

重构前有四套均值和样本标准差实现：

1. `calculations/replicates.ts`：检测平行、结果摘要和 RSD。
2. `calculations/nitriteByproduct.ts`：NO₂⁻ 平行结果摘要。
3. `features/insights/material.ts`：同电位、月度和材料汇总。
4. `features/insights/parallel.ts`：独立电解实验平行分组。

标曲 OLS 回归只有一个实际算法，位于 `calculations/standardCurve.ts`，但它与曲线点清洗、残差呈现及质量旗标耦合。本轮将其数学内核迁入 statistics，而保留上述业务适配。

未发现总体标准差的业务需求，因此未新增 population SD API。

RSD 的既有科研定义为 `sample SD / |mean| × 100`，单位为百分比；本轮保持不变。

原先空/单值行为：检测统计和材料 Insights 使用 `null` 表示无 SD；独立电解实验平行分组的数值型字段对 `n = 1` 使用 `0`；标曲少于两点时返回业务错误对象；NO₂⁻ 摘要仅在已有 replicate 时调用。以上外层行为均保持。

## 3. 最终单一事实来源

- `src/statistics/descriptive.ts`
  - `mean(values)`
  - `sampleStandardDeviation(values)`
  - `relativeStandardDeviationPercent(values)`
- `src/statistics/regression.ts`
  - `linearRegression(points)`
- `src/statistics/validation.ts`
  - `isFiniteNumber(value)`

statistics 公共函数接受 readonly 输入、不修改数组、不依赖 React、Dexie、features 或 UI。

`calculations/replicates.ts` 保留了 `sampleMean` / `sampleStandardDeviation` 的兼容出口，但它们只把 statistics 的 `undefined` 映射为原有 `null`，不再实现数学公式。`calculations/standardCurve.ts` 保留 `linearRegression` 的曲线质量 API，但斜率、截距、R²、SSE、残差方差和标准误均委托给 statistics。

## 4. 兼容性确认

- DB schema：未修改；仍为 Dexie v6。
- `ExperimentRecord` / `ExperimentInput` / 快照：未修改。
- Backup payload 与恢复流程：未修改。
- UI、页面布局、导航与全局状态：未修改。
- NH₃、Oxime、NO₂⁻、标曲拟合和 Insights 聚合：保留原有业务算法与外层空值语义。
- 应用版本：升级为 `1.0.48`（Android `versionCode 49`）。唯一相应测试断言已同步更新。

## 5. 测试结果

通过：

- `npm test -- --run src/tests/statistics.test.ts src/tests/replicates.test.ts src/tests/standardCurve.test.ts src/tests/insights.test.ts src/tests/insightsViewModel.test.ts src/tests/electrolyteComparison.test.ts src/tests/nitriteByproduct.test.ts src/tests/calculations.test.ts`
  - 8 文件、86 测试通过。
- `npm test`
  - 29 文件、243 测试通过。
- `npm run lint`
  - 通过。
- `npm run build`
  - 通过。
- `npm run build:mobile`
  - 通过。
- `npx cap sync android`
  - 通过。
- `git diff --check`
  - 通过；仅有 Git CRLF 转换提示。

未通过但与本轮无关：

- `npx tsc --noEmit`：现有根级 Cloudflare worker 类型（`cloudflare:workers`、`Fetcher`、`D1Database`）以及旧测试 fixture 的严格类型问题会使全项目 tsc 失败；本轮新增 statistics 或替换调用没有 TypeScript 报错。
- Android `assembleDebug`：本机 SDK `build-tools/35.0.0/aapt.exe` 缺失，Gradle 报 SDK 安装损坏。Capacitor 资源同步和移动端 Web 构建已完成；未修改 Android 业务源码。

## 6. 未处理事项

以下事项有意不在本轮处理：

- 拆分 `useElectroLab.ts` 到 Application Services。
- 拆分 `SettingsPage.tsx`。
- 引入 Repository 层、Zustand、Redux 或统计第三方依赖。
- 修改 Dexie、数据迁移、备份格式或快照版本。
- 修改任何科研公式、标曲参数、记录格式或 Insights 历史数据来源。
- 统一 ViewModel 的 `mean ± SD` 文本格式函数；它们是展示格式化，不是数学实现。
- 修复根级 Cloudflare/worker TypeScript 配置与损坏的 Android SDK；两者应在独立的环境维护任务中处理。

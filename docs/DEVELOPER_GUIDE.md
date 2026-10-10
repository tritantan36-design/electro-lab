# 开发者指南

> HISTORICAL onboarding snapshot：下方测试数量、旧源码路线与“本轮”保留当时含义，不认证当前覆盖或边界。当前开发先读 [README](../README.md)、[当前工程基线](CURRENT_ENGINEERING_BASELINE.md)和[A10 收尾](A10_ARCHITECTURE_REFACTOR_CLOSEOUT_REVIEW.md)。

## 1. 先理解再修改

推荐顺序：

1. 判断入口：Web 看 `app/page.tsx`，移动端看 `mobile/index.html` 和 `src/mobile/main.tsx`。
2. 看 `src/hooks/useElectroLab.ts`，确认状态、读写和页面命令。
3. 涉及科学结果时先看 `src/calculations` 和 `docs/formulas.md`。
4. 涉及保存时看 `src/features/experiments/records.ts`、`snapshots.ts` 和 `src/database/db.ts`。
5. 涉及标曲时同时看 `curves.ts`、`lifecycle.ts` 和 `standardCurve.ts`。
6. 涉及洞察时只从 `InsightsPage` 和 `features/insights/material.ts` 的统一数据流入手。

## 2. 环境和命令

`package.json` 要求 Node `>=22.13.0`。安装依赖后常用命令：

```powershell
npm test
npm run lint
npm run build
npm run build:mobile
npx cap sync android
```

Android debug构建通常是：

```powershell
cd android
gradlew.bat assembleDebug --no-problems-report
```

本轮只做架构文档，没有运行会生成构建产物的命令。

## 3. 测试地图

| 测试 | 保护内容 |
| --- | --- |
| `calculations.test.ts` | 主计算和边界 |
| `calculationGolden.test.ts` | 金标准结果 |
| `replicates.test.ts` | 平行均值、样本SD、RSD |
| `nitriteByproduct.test.ts` | NO2-副产物和总FE |
| `standardCurve.test.ts` | 线性拟合和标曲反算 |
| `records.test.ts` | 记录构建、复制、修订辅助 |
| `indexeddb-revisions.test.ts` | fake-indexeddb下的真实Dexie事务、迁移、恢复、备份 |
| `backup.test.ts` | JSON验证、导入导出规则 |
| `insights.test.ts` | 统一筛选、比较范围、聚合和排除 |
| `recordFilters.test.ts` | 记录筛选 |
| `appStartup.test.tsx` | App初始化/入口渲染 |
| `nativeCacheMigration.test.ts` | 原生缓存迁移不碰业务数据 |

`src/tests` 当前12个文件；最近稳定版本报告为103项测试，具体数量应以本机实际 `npm test` 输出为准。根目录 `tests/rendered-html.test.mjs` 是额外的渲染HTML测试，不在Vitest配置的 `src/tests` 范围内。

## 4. 安全修改规则

- 改公式：先增加或更新金标准测试，检查单位、电子数、稀释和n=1。
- 改数据库：提高Dexie版本并添加upgrade迁移；不要改数据库名，不要删除旧数据。
- 改记录保存：保证 `experimentRecords` 与 `experimentRevisions` 同一事务。
- 改标曲：不要覆盖已被实验快照引用的旧版本；不要让当前默认值重算历史记录。
- 改洞察：聚合函数接收同一个 `filteredRecords`，不要在图表内部重新查询全库。
- 改备份：先验证，再事务写入；新增字段必须考虑旧备份。
- 改Android资源：先确认 `dist-mobile` 已复制到 `android/app/src/main/assets/public`，再同步。

## 5. 常见排查

### 启动错误

先看 `useElectroLab` 的 `startupError` 和错误栈，再看 `src/mobile/main.tsx` 是否在挂载前失败。不要用清除数据掩盖问题。

### 显示旧前端

检查移动端是否误注册 Service Worker、`android/app/src/main/assets/public` 是否是本次 `build:mobile` 产物，以及 `buildId` 是否变化。原生入口使用 `nativeCacheMigration.ts`，不要全局关闭 Web PWA 缓存策略。

### 旧记录计算变化

检查 `parameterSnapshot` 和 `standardCurveSnapshot`，不要只看当前默认标曲。历史结果应由保存时快照解释。

### 洞察数字不一致

检查外层筛选是否完整、`filteredRecords` 是否唯一、软删除和草稿是否被排除、FE/产率缺失是否被错误当作0。

### 签名冲突

不要重新生成keystore。先运行 `gradlew.bat signingReport`，比较旧APK和新APK证书SHA-256；确认签名来源后再构建。

## 6. 不能只靠自动测试的事项

真机仍需验证：覆盖安装、WebView资源缓存、键盘和安全区、底部导航、深色模式、离线启动、Android返回键、状态栏、签名和APK安装。单元测试无法证明这些设备行为。

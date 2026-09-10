# 给非专业程序员的项目导览

## 1. 先用一句话理解

把这个项目想成一间小型实验室：React是操作台，计算模块是实验公式，Dexie是本地实验档案柜，标准曲线是测量尺，Vite是打包机，Capacitor是把网页装进Android外壳的盒子。

## 2. 我打开App时发生什么

网页版本从 `app/page.tsx` 进入；Android版本从 `mobile/index.html` 进入 `src/mobile/main.tsx`。两条入口最后都放上同一个 `ElectroCatalysisApp`，所以核心功能不需要写两份。

App启动时，`useElectroLab` 打开本地数据库，准备四种反应模板和默认标曲，再恢复未完成草稿和已有记录。若初始化失败，错误边界显示可读的错误页。

## 3. 我输入一次实验后发生什么

输入框里的内容先放在内存状态中，不会立刻成为正式实验。输入完整后，计算模块用标准曲线把吸光度或NMR积分换成浓度，再计算产物量、理论电荷、FE和产率。多个检测值会分别计算，最后报告平均值和样本SD。

生活化地说：你拿三次尺子测同一杯溶液，每次读数都先单独换算，最后再报告“三次测量的平均结果”，而不是只保留一个读数。

## 4. 我点击保存后数据去哪了

正式数据进入浏览器的 IndexedDB。Dexie只是让程序更容易读写 IndexedDB 的工具。实验记录放在 `experimentRecords`，编辑历史放在独立的 `experimentRevisions`，未保存输入放在 `experimentDrafts`。

数据库像本机档案柜：没有网络也能工作。卸载应用通常会把档案柜一起清空；正常覆盖安装不会由本项目主动清空它。

## 5. 标准曲线为什么像一把尺

标曲告诉程序“检测信号和实际浓度之间的关系”。程序统一使用：

```text
signal = slope × concentration + intercept
```

实验计算时反过来求浓度。标曲可以手动填写斜率和截距，也可以输入标准点让程序拟合。实验保存时会把当时这把尺的参数拍照存进 `parameterSnapshot`，所以以后换默认标曲，旧实验仍然按旧参数解释。

## 6. React、Vite、Capacitor和Gradle是什么

- React：负责把数据画成页面，并响应按钮、输入和页面切换。
- Vite/Vinext：把很多源文件整理成浏览器可加载的文件。
- PWA：让Web版可以安装到主屏幕；Web端可以使用 Service Worker 缓存。
- Capacitor：把移动端网页资源放进原生Android项目。
- Gradle：在Android项目中编译这些资源和原生壳，生成APK。

实际顺序是：

```text
npm run build:mobile
→ dist-mobile
→ android/app/src/main/assets/public
→ npx cap sync android
→ gradlew.bat assembleDebug
→ app-debug.apk
```

## 7. 修订历史为什么有用

它像实验日志，而不是覆盖原文件。实验A创建产生revision 1；改总电荷产生revision 2；恢复旧版本也不删除中间记录，而是产生revision 3。这样能知道每次改了什么、何时改的、修改前后数据是什么。洞察只统计当前 `experimentRecords`，所以这些历史不会被算成多条实验。

## 8. 数据洞察怎么来的

洞察先要求时间、材料和反应类型都明确，再得到唯一的 `filteredRecords`。实验数量、FE、产率和详情都从这一份数据生成。缺失FE不是0，缺失产率也不是0；不具备可比性的记录会在诊断中说明原因。

## 9. 以后从哪里改

- 改页面文字或布局：先看 `src/app/ElectroCatalysisApp.tsx`。
- 改计算：先看 `src/calculations` 和 `docs/formulas.md`，同时看金标准测试。
- 改保存或编辑：看 `src/features/experiments/records.ts`、`src/hooks/useElectroLab.ts`。
- 改标曲：看 `src/features/standardCurves/curves.ts`、`lifecycle.ts`。
- 改图表：看 `src/features/insights/material.ts`，保证使用统一筛选数据。
- 改数据结构：先看 `src/database/db.ts` 和 `docs/DATABASE_SCHEMA.md`，不要直接删除字段。
- 改Android构建：先看 `vite.mobile.config.ts`、`scripts/prepare-mobile-build.mjs`、`capacitor.config.json` 和 `android`。

最重要的原则是：先写一个能失败的测试，再改最小范围；不要同时改公式、数据库和页面。

## 10. 相关文档

- 总体架构：`docs/ARCHITECTURE.md`
- 数据流：`docs/DATA_FLOW.md`
- 数据库：`docs/DATABASE_SCHEMA.md`
- 开发操作：`docs/DEVELOPER_GUIDE.md`
- 公式：`docs/formulas.md`

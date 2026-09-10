# 电催化实验记录与计算 App

> 后续所有 UI 新增或修改必须遵循 [设计规范](docs/DESIGN.md)。

手机端优先、离线可用的电催化实验记录和计算 PWA。应用启动后直接进入“实验计算”，用于快速输入实验数据、实时计算法拉第效率和产率，并将正式记录保存到 IndexedDB。

## 已实现范围

- 四种固定反应模板：
  - NO₃⁻ → NH₃，n = 8
  - NO₂⁻ → NH₃，n = 6
  - NO₃⁻ → 环己酮肟，n = 6
  - NO₂⁻ → 环己酮肟，n = 4
- 计算页：
  - 催化剂名称、电压、时间、总电荷量、检测信号
  - 输入完整后实时计算
  - 异常提示
  - 折叠式高级参数和计算公式示意
  - 检测平行数据底部弹窗，支持 1-6 个检测信号、平均值、SD 和 RSD
  - NO₃⁻ → NH₃ 可选 NO₂⁻副产物计算，默认隐藏，支持 NO₂⁻检测平行和临时标曲/稀释倍数
  - 草稿自动保存与恢复
  - 保存实验记录
  - 保留催化剂和时间快速进入下一电位
  - 清空当前输入
- 记录页：
  - 搜索、反应筛选、排序
  - 异常和已修改记录快捷筛选
  - 记录详情页，查看原始数据、计算结果和参数快照
  - 记录详情页展示每个检测平行样及其独立 FE/产率
  - 编辑原记录并保存修订历史
  - 复制记录为新实验
  - 删除到回收站与恢复
- 洞察页：
  - 总数、平均 FE、最高 FE、平均产率、异常数
  - 月度实验数量趋势
  - FE 随电位变化
  - 实验日历和异常日期标记
  - 平行实验自动分组，显示平均 FE、标准差和重复次数
- 设置页：
  - 模板参数概览与轻量编辑
  - 标准曲线管理：氨、亚硝酸根、肟三类标曲，多版本、默认值、标准点录入、线性拟合、残差详情和拟合图
  - 标曲 CSV 导出
  - 模板稀释倍数、NO₂⁻默认稀释倍数、体积、面积、电压参比和平行 RSD 阈值设置
  - 电子转移数锁定展示
  - PWA 安装状态与离线状态提示
  - CSV 导出
  - Excel 兼容 `.xls` 导出
  - JSON 完整备份与恢复，包含记录、草稿、模板、标曲、修订历史和回收站
  - 浅色、深色、跟随系统主题
- PWA：
  - manifest
  - service worker
  - 离线缓存基础壳

## 计算公式

### 制氨

```text
C0 = (Abs - b) / k
Cm = C0 × D
Cn = Cm / 14
molesN = (Cn / 1000) × (V / 1000)
Q_theory = molesN × n × 96485
FE = Q_theory / Q × 100%
massN = Cm × V / 1000
yield = massN / ((t / 3600) × area)
```

默认产率单位为 `mg-N·h⁻¹·cm⁻²`。

### 制肟

```text
C = (A - B) / K
Q_theory = C × V × n × 0.096485
FE = Q_theory / Q × 100%
massMg = C × V × MW / 1000
yield = massMg / ((t / 3600) × area)
```

默认产率单位为 `mg·h⁻¹·cm⁻²`。

## 数据存储

正式实验记录、模板、标准曲线、草稿和备份数据均使用 IndexedDB。`localStorage` 只用于主题偏好。

主要表：

- `reactionTemplates`
- `standardCurves`
- `experimentRecords`
- `experimentDrafts`
- `experimentRevisions`

每条实验记录保存：

- 原始输入
- 原始检测信号数组 `signalValues`
- 检测信号统计 `signalStatistics`
- 每个平行样的独立计算结果 `replicateResults`
- 平均计算结果 `resultSummary`
- 参数快照
- 实际使用的标准曲线快照
- 可选 NO₂⁻副产物嵌套结果、平行数据、标曲快照和已检测产物总 FE
- 计算结果快照
- 异常标记
- 创建和修改时间

## 开发命令

```bash
npm run dev
npm test
npm run lint
npm run build
npm run build:mobile
npm run android:sync
npm run android:debug
```

## 交付文档

- `DEVELOPMENT_STATUS.md`：当前暂停状态、验证结果、阻塞点、恢复条件和待办
- `docs/formulas.md`：公式、单位和异常提示说明
- `docs/database.md`：IndexedDB 表结构、快照和备份说明
- `docs/android.md`：Capacitor Android 打包准备与后续步骤

当前已加入 `capacitor.config.json`，并已生成 Android 原生工程。
当前已生成 `android/` 工程，并新增：

```bash
npm run build:mobile
npm run android:sync
npm run android:debug
```

当前已生成 Android debug APK：

```text
C:\Users\minc\Documents\Codex\2026-07-21\yo\android\app\build\outputs\apk\debug\app-debug.apk
```

## 旧网页差异说明

- 旧电催化网页中的 NO₂⁻ 默认 `n=2` 是“NO₂⁻ 作为检测产物”时的参数；本 App 中 `NO₂⁻ → NH₃` 使用 `n=6`。
- 旧网页使用 `localStorage` 保存历史；本 App 使用 IndexedDB 保存正式记录。
- 旧网页可在空输入时套默认值；本 App 必填字段为空时不进行正式保存。
- 本 App 保存参数快照，后续修改模板不会改变旧记录。

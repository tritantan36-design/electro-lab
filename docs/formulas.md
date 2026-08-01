# 计算公式说明

本文档记录当前 App 的计算逻辑、单位约定和公式边界。所有正式计算实现位于 `src/calculations/`，React 组件不直接写公式。

## 反应模板电子数

| 模板 | 检测方式 | 电子转移数 |
| --- | --- | ---: |
| NO3- -> NH3 | 吸光度 | 8 |
| NO2- -> NH3 | 吸光度 | 6 |
| NO3- -> 环己酮肟 | NMR 相对积分面积 | 6 |
| NO2- -> 环己酮肟 | NMR 相对积分面积 | 4 |

注意：旧网页中 NO2- 对应的 `n = 2` 是把 NO2- 作为检测产物时的参数。本 App 面向 NO2- 还原生成 NH3 时使用 `n = 6`。

## NO3- -> NH3 中的可选 NO2- 副产物

NO2- 副产物只在 `NO3- -> NH3` 模板中按需启用，默认关闭。

```text
Abs_NO2 = k_NO2 * C0_NO2 + b_NO2
C0_NO2 = (Abs_NO2 - b_NO2) / k_NO2
C_NO2 = C0_NO2 * dilutionFactor_NO2
```

支持的 NO2- 标曲浓度单位：

- `mg-N/L`：`molNO2 = (C_NO2 * V_mL / 1000) / 1000 / 14`
- `mg-NO2/L` 或 `mg-NO₂⁻/L`：`molNO2 = (C_NO2 * V_mL / 1000) / 1000 / 46.0055`
- `mmol/L`：`molNO2 = C_NO2 * V_mL / 1,000,000`

NO3- 还原为 NO2- 时，氮元素由 +5 价变为 +3 价，因此按 `n = 2` 计算：

```text
Q_NO2,theory = molNO2 * 2 * F
FE_NO2 = Q_NO2,theory / Q_total * 100%
FE_total_detected = FE_NH3 + FE_NO2
```

若 `FE_total_detected > 100%`，记录 `TOTAL_FE_ABOVE_100` 异常，但不自动归一化或修改任何 FE。

## 制氨

标准曲线：

```text
C0 = (Abs - b) / k
```

其中 `Abs` 为吸光度，`k` 为标曲斜率，`b` 为截距，`C0` 为标曲读数浓度。

考虑稀释倍数：

```text
Cm = C0 * D
```

`Cm` 默认按 `mg-N/L` 计。氮浓度换算：

```text
Cn = Cm / 14
```

`Cn` 单位为 `mmol-N/L`。

物质的量和理论电荷：

```text
molesN = (Cn / 1000) * (V / 1000)
Q_theory = molesN * n * F
```

其中 `V` 为电解液体积 `mL`，`F = 96485 C/mol`。

法拉第效率：

```text
FE = Q_theory / Q * 100%
```

总氮质量与产率：

```text
massN = Cm * V / 1000
yield = massN / ((t / 3600) * area)
```

默认产率单位：`mg-N·h^-1·cm^-2`。

## 制肟

NMR 标曲：

```text
C = (A - B) / K
```

其中 `A` 为目标峰积分面积与 DMSO 内标峰积分面积的比值，`C` 单位为 `mmol/L`。

理论电荷：

```text
Q_theory = C * V * n * 0.096485
```

这里 `V` 使用 `mL`，`0.096485` 已合并 `mmol`、`mL` 与法拉第常数的换算。

法拉第效率、质量和产率：

```text
FE = Q_theory / Q * 100%
massMg = C * V * MW / 1000
yield = massMg / ((t / 3600) * area)
```

环己酮肟默认分子量：`113.1576 g/mol`。默认产率单位：`mg·h^-1·cm^-2`。

## 异常提示

硬性校验：

- 总电荷量 `Q > 0`
- 测试时间 `t > 0`
- 电极面积 `area > 0`
- 标曲斜率不能为 0
- 输入必须是有限数值

软提示：

- FE 超过 100%
- FE 小于 0
- 浓度小于 0
- 检测信号超出标曲范围
- 产率异常偏高

软提示不会阻止保存，记录会标记为“需检查”。

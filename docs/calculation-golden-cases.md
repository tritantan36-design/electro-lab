# 核心计算金标准

本基准固定电化学计算方向，防止界面、单位或数据结构调整改变科研结果。

## 统一公式

- 标准曲线：`signal = slope × concentration + intercept`
- 反算浓度：`concentration = (signal - intercept) / slope`
- 稀释后浓度：`C = C_curve × dilutionFactor`
- 氨：`n_N = C_(mmol-N/L) × V_(mL) / 1,000,000` mol；`Q_theory = n × F × n_e`
- 肟：`n_product = C_(mmol/L) × V_(mL) / 1,000,000` mol；`m_(mg) = C × V × M / 1000`
- 法拉第效率：`FE = Q_theory / Q × 100%`
- 面积归一化产率：`rate = mass / (time_h × area)`
- 平行样 SD 使用样本标准差：`sqrt(sum((x - mean)^2) / (n - 1))`
- `n = 1` 时 SD/RSD 为不可用；均值为 0 时 RSD 为不可用。

## 固定样例

测试使用 `F = 96485 C/mol`、体积 `1000 mL`、时间 `3600 s`、面积 `1 cm²`，并使用 `slope = 1, intercept = 0` 的人工标曲。

| 方向 | n_e | 输入信号 | 稀释倍数 | 预期浓度 | 预期物质的量 | 预期理论电荷 | 预期 FE | 预期产率 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| NO₃⁻ → NH₃ | 8 | 1 Abs | 14 | 1 mmol-N/L | 0.001 mol N | 771.88 C | 100% | 14 mg-N·h⁻¹·cm⁻² |
| NO₂⁻ → NH₃ | 6 | 1 Abs | 14 | 1 mmol-N/L | 0.001 mol N | 578.91 C | 100% | 14 mg-N·h⁻¹·cm⁻² |
| NO₃⁻ → NO₂⁻ | 2 | 14 Abs | 1 | 14 mg-N/L | 0.001 mol NO₂⁻ | 192.97 C | 100% | 由副产物结果单独报告 |
| NO₃⁻ → 肟 | 6 | 1 NMR | 1 | 1 mmol/L | 0.001 mol | 578.91 C | 100% | 113.1576 mg·h⁻¹·cm⁻² |
| NO₂⁻ → 肟 | 4 | 1 NMR | 1 | 1 mmol/L | 0.001 mol | 385.94 C | 100% | 113.1576 mg·h⁻¹·cm⁻² |

亚硝酸根单位等价性测试：`14 mg-N/L`、`46.0055 mg-NO₂⁻/L`、`46.0055 mg-NO₂/L` 和 `1 mmol/L` 在 `1000 mL` 中均应得到 `0.001 mol`。

平行样固定值 `[0.9, 1.0, 1.1]` 的均值为 `1.0`，样本 SD 为 `0.1`，RSD 为 `10%`。在 NO₃⁻ → NH₃ 样例中，FE 均值为 `100%`、SD 为 `10%`，产率均值为 `14`、SD 为 `1.4`。

## 边界与兼容

测试覆盖 Q/时间/斜率为 0、非法单位、负浓度、FE 超过 100%、NaN/Infinity、空输入、n=1 和三平行样。异常通过抛出输入错误或 `anomalyFlags` 返回，不把缺失值静默改成 0。历史实验使用保存时的参数快照，修改当前默认标曲不改变旧结果。

浮点断言使用 `toBeCloseTo`，不要求长小数完全相等。

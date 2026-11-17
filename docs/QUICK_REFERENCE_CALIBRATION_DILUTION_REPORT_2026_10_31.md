# 实验速查：标曲稀释与检测体积

2026-10-31 · 限定内容/UI优化完成，工程验证 PASS，Owner 内容/UI 验收 PENDING。

## 范围与初始核对

依据 Owner 提供的 quick_reference_calibration_dilution_and_detection_volume 文档执行。
HEAD 为 `0c61ac57d76a2959a40c20b1007cc14d9a0fd8e8`，index 初始为空；工作区已有截图隔离的5份源码/测试修改及6份未跟踪清理/隔离报告，本轮未覆盖、暂存或提交。

文档中的 Stable 1.0.62/vc63 是旧信息。实际 current 为 1.0.63/vc64，SHA256
`6daecec8a0f4cc2ee0b341caf6d683017ba3e37f7a3fe008b706fc18fde38130`；
previous 为 1.0.62/vc63，SHA256
`532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`。
保持真实 authority、原始 provenance 和两版身份不变。

初始检查：现有 NH₃ B/A/NaClO、Griess、HCl/氨基磺酸的剂量与需求一致，现有步骤未明确取样量；
本轮增加取样/理论终体积摘要，原试剂配方、检测步骤、时间、波长、水参比文字不改。

## 实施文件

本轮仅6份可执行文件及本报告：

- `src/features/experiment-reference/experimentReferenceData.ts`：静态只读工作液、标准点及体积数据单一来源；保留原有模块和配方。
- `src/ui/settings/experiment-reference/ExperimentQuickReferencePage.tsx`：母液先展示，随后每物种的工作液、各点及提醒；检测卡标题附近增加摘要。
- `app/globals.css`：仅新增 experiment-reference 局部类，复用字号、颜色、分隔线和数值右对齐，不改全局 token 或其他模块样式。
- `src/tests/experimentReference.test.tsx`：原序列化完整性检查只排除本次新增 dilution/detectionVolume 两字段，保留原 SHA 期望；原配方、常用点、步骤及NMR仍受同一完整性保护。
- `src/tests/referenceDilution.test.ts`：独立浓度/水量/库存核算、检测体积与只读展示。
- `src/tests/referenceDilutionBrowser.test.ts`：真实 App 的两模块、三宽度/双主题、数值边界、导航和数据库/偏好快照；隔离截图及原字节 manifest/hash。

没有增加第三层路由、编辑/计算控件或持久化；4模块、Back、Android 安全区、NH₃ A/B/C 分组和其间距保持原样。
窄屏使用纵向来源/取用/加水/所得体积行，避免六列宽表溢出。所有目标浓度为加检测试剂前，以 N 计的 ppm。

## 最终稀释表与独立核算

各物种分别使用对应100 ppm-N母液。原50mL母液称量保留：NH₄Cl 19.10mg、KNO₃ 36.09mg、NaNO₃ 30.34mg、KNO₂ 30.38mg、NaNO₂ 24.63mg；盐种/纯度说明不改。
下列体积除特别注明外均为mL，浓度为ppm-N。

### NH₃/NH₄⁺-N

取100 ppm母液200μL，用水定容至10.00mL，得2.00ppm工作液；理论加水9.80mL。

| 目标浓度 | 来源浓度 | 取用 | 加水 | 得到 |
| ---: | ---: | ---: | ---: | ---: |
| 2.000 | 2.00 | 3.00 | 0 | 3.00 |
| 1.500 | 2.00 | 2.25 | 0.75 | 3.00 |
| 1.000 | 2.00 | 2.00 | 2.00 | 4.00 |
| 0.500 | 2.00 | 1.00 | 3.00 | 4.00 |
| 0.250 | 2.00 | 1.00 | 7.00 | 8.00 |
| 0.125（补充参考点） | 0.250 | 2.00 | 2.00 | 4.00 |
| 0（空白） | 去离子水 | 0 | 3.00 | 3.00 |

工作液直接用量3+2.25+2+1+1=9.25mL，余0.75mL。0.250ppm的8mL扣下一级2mL后余6mL，足够取3mL检测。
补充点只存在速查数据；原正式/速查常用点仍为0、0.25、0.50、1.00、1.50、2.00，没有改拟合、默认模板或数据库曲线。

### NO₃⁻-N

取100 ppm母液0.40mL（UI等值显示400μL），用水定容至20.00mL，得2.00ppm工作液；理论加水19.60mL。

| 目标浓度 | 来源浓度 | 取用 | 加水 | 得到 |
| ---: | ---: | ---: | ---: | ---: |
| 2.00 | 2.00 | 5.00 | 0 | 5.00 |
| 1.50 | 2.00 | 4.50 | 1.50 | 6.00 |
| 1.00 | 2.00 | 3.00 | 3.00 | 6.00 |
| 0.50 | 2.00 | 1.50 | 4.50 | 6.00 |
| 0.25 | 2.00 | 1.00 | 7.00 | 8.00 |
| 0（空白） | 去离子水 | 0 | 5.00 | 5.00 |

工作液用量5+4.5+3+1.5+1=15mL，余5mL；每点取5mL检测。

### NO₂⁻-N

取100 ppm母液100μL，用水定容至5.00mL，得2.00ppm中间液（理论加水4.90mL）。
再取中间液2.00mL，用水定容至20.00mL，得0.200ppm工作液（理论加水18.00mL）。

| 目标浓度 | 来源浓度 | 取用 | 加水 | 得到 |
| ---: | ---: | ---: | ---: | ---: |
| 0.200 | 0.200 | 5.00 | 0 | 5.00 |
| 0.150 | 0.200 | 4.50 | 1.50 | 6.00 |
| 0.100 | 0.200 | 3.00 | 3.00 | 6.00 |
| 0.050 | 0.200 | 1.50 | 4.50 | 6.00 |
| 0.025 | 0.200 | 1.00 | 7.00 | 8.00 |
| 0（空白） | 去离子水 | 0 | 5.00 | 5.00 |

0.200ppm工作液消耗15mL，余5mL；2ppm中间液余3mL；每点取5mL检测。
保留原0–0.20ppm常用范围及0–0.50ppm备用范围说明，不虚构备用点位。

测试逐行独立计算 C₁V₁/V₂ 与目标浓度、取用+水量与所得体积；库存账本按实际配置/取用/检测顺序扣减，拒绝负余额和来源不足，避免用文案数字互相比较。
理论余量不含转移损耗。工作液使用定容；各点加水量属于体积稀释方案，页面提醒高精度时使用合适定容器具/校准移液器。

## 单次检测展示

| 方法 | 显色/处理前取量 | 原试剂加入量 | 理论终体积约 |
| --- | ---: | --- | ---: |
| NH₃/NH₄⁺ | 3.00mL | B 0.20mL + A 2.00mL + 0.050M NaClO 1.00mL | 6.20mL |
| NO₂⁻ | 5.00mL | Griess 0.10mL | 5.10mL |
| NO₃⁻ | 5.00mL | 1.0M HCl 0.10mL + 0.8wt% NH₂SO₃H 0.01mL | 5.11mL |

每卡均显示取量、添加剂量及近似理论终体积，不将NO₃ UV预处理称为显色剂。
标曲各点、空白及待测样品按同方法处理；空白也加对应试剂，不改原仪器水参比做法。

## 验证结果与原始证据

证据目录：[quick-reference-20261031](../outputs/audits/quick-reference-20261031/FINAL_INTEGRITY.json)。
所有npm命令经日志隔离入口执行，以下run均位于 `outputs/npm-logs/`，保存真实 stdout/stderr、结果和hash清单。

| 验证 | 结果 | 原字节日志归档 run |
| --- | --- | --- |
| 静态内容及独立核算 | 2文件18项PASS | run-crqUEa-Psw2Rp |
| 浏览器专项+现有Phase7E | 2文件30项PASS | run-7Rzmhr-K6WXKe |
| 全量测试（原并发、原断言/时限） | 103文件1305项PASS，无skip | run-2JAyng-1DKAxA |
| 最终typecheck | PASS | run-OoVKqf-VwdIx6 |
| 最终lint | 0错误，1条原有warning | run-Neuo3W-FGhz6C |
| Web生产构建 | PASS | run-BOn1C9-n8YJKz |
| Mobile生产构建/Capacitor同步 | PASS；同次后续Gradle因JDK路径失败 | run-GWvOFt-vSMiNj |
| Android Debug assemble | 正确JDK21路径下PASS，184tasks | run-cz6gPQ-bR01Ni |
| Debug原生metadata/嵌入来源 | PASS，仅本轮开发构建旁证 | DEBUG_BUILD_MANIFEST.json |
| git diff --check | PASS，保留Git既有CRLF提示 | 本轮执行 |

全量测试原日志manifest SHA256：
`6c8c3bbfc5770617643ef0e40aef08bcbd14f9bd22a61c67fb4984046f634553`。
构建保留500kB chunk、插件耗时、vinext路由静态分类和Gradle弃用提示，不修改阈值/工具链掩盖警告。
lint旧warning为历史 `outputs/audits/cleanup-review-20261025/check-evidence.mjs:5` 的未使用root。

初始浏览器在沙箱内因 `ERR_NETWORK_ACCESS_DENIED` 失败（30项均无法进入本机fixture），原归档 `run-jVARnt-MCSKoi` 和 FAILED manifest 保留。
同命令在允许访问本机服务的环境原样通过；没有修改timeout/并发或测试断言。
一次将npm script误写为npm命令的失败也保留于 `run-RFKtlV-QsfRdI`，随后改为正确的 `npm run typecheck`。
Android首次JAVA_HOME误指向JDK父目录的失败保留；修正过程环境后只续跑assemble，没有重复Mobile构建。

最终源码的12份真实截图及12份几何JSON：
[run-fk4mwo](../outputs/test-evidence/reference-dilution/run-fk4mwo/MANIFEST.json)，manifest SHA256
`fe9c02f07ec3d0c54335672a7d805f3bc4a1773415391f65922bdd90d85e693e`。
覆盖两个模块 × 320/375/430px × 深/浅色；检查标题/化学式/说明/数值单元格的边界、换行、scrollWidth及dd右对齐。
已视觉抽检320px浅色检测卡与深色稀释页；未见文字横向溢出，长公式和说明自然换行。
浏览器返回及原有Android Back回归通过，数据库/偏好快照不变。Owner 实际内容/UI验收仍PENDING，不以自动测试替代。

## 保护与最终状态

运行前9538个既有输出/非本轮输入文件的原字节SHA、全部既有归档APK、102项发布保护文件及HEAD均未变。
最终index二进制SHA与初始不同，因此不宣称index原字节未变；初始与最终均无暂存差异，最终以 git diff --cached --exit-code HEAD 确认暂存内容仍完全对应HEAD。保留初始/中间检查，最终另写FINAL_INTEGRITY记录两次index SHA，不恢复或篡改index元数据。
初始截图隔离5份未提交修改和6份报告保持原字节；本轮没有混入或撤销。
正式标曲模板、科学计算、数据库/schema、偏好、备份、导航、安全区、依赖/安全策略及签名配置均未改。
本轮source digest为 `c2e84190f6c5c677167310c0741fa823921aea827113c882342720f2853d0845`（包含工作区已有截图隔离修改），不是旧Stable原包provenance。

工作区为dirty：原5份修改+本轮4份受跟踪文件修改；原6份未跟踪文档+本轮2份测试及本报告。
index仍空，无commit/tag/push、Release构建、重签、交付收录或Stable晋升。
Android Debug只作为本轮构建验证，不授予Release或真机验收身份。
Current/previous Stable原APK、authority、manifest、验收及历史provenance不变。
原两份2107bytes日志及1份未恢复截图的RETENTION FAIL保持原状，未追改旧receipt。
Offline Recovery仍为PENDING / NOT VERIFIED；无公开分发认证。

## Owner预览跟进：同级字体统一

2026-10-31：新增稀释行的来源浓度、取用体积、加水体积及所得/定容体积标签，
改用与上方“范围、常用点”相同的 dt/strong 标记，复用同一个14px、1.5行高及加粗规则；数值仍复用同一dd样式。
仅修改展示标记，保留标题层级与所有配方/数值。浏览器开发预览自动更新。
跟进后静态+独立核算+三宽度/双主题浏览器回归3文件19项PASS，日志run-QRyrqa-hXMQun，
manifest SHA256为61be2cc8930ac2355cdc59fc9bf7cf5c3d50312eaabcd04a1cd0b78070a602d0。
上文1305项及Web/Mobile/Debug构建结果属于字体跟进前的工程验证；本次未重复全量或构建，不将旧Debug包描述为包含此后续标记改动。

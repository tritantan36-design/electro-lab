# GitHub同步：当前工程快照

2026-11-17。Owner确认同步电催化项目 `tritantan36-design/electro-lab`；campus-charging-p0为误发，不涉及本轮。

## 当前可执行行为

- NH₃/NH₄⁺-N、NO₃⁻-N、NO₂⁻-N分别展示各浓度点“稀释参数表”，浓度值带ppm、体积带mL，页首保留以N计口径。参数列固定、表内横向滚动，支持窄屏深浅主题。
- 三种工作液的制备步骤均只从UI隐藏；静态配方与独立稀释核算保留，NO₂⁻各点仍由0.200ppm工作液配制。NH₃ 0.125ppm仍仅为速查补充点，来源0.250ppm。
- “稀释参数表”字号/字重/行高与范围、常用点一致，上方保留主题分隔线。三段配制注释默认收在“配制说明”，点击/键盘展开收起；NO₂⁻底部备用范围备注隐藏。
- 检测试剂配置保持三张产物卡片及原A/B/C、试剂配方、步骤、时间、波长；移除后加的待测液/理论终体积/体积加和/一致性提示。
- 浏览器截图以独立运行目录和原字节manifest/hash保留，写入拒绝覆盖；失败/中断不伪记完成，兼容受限于项目outputs的自定义父目录。

上述行为取代下列早期报告中被后续Owner预览修改覆盖的展示描述；原报告的日期、数据、测试结果和FAIL/PASS不改写：
[初始稀释方案](QUICK_REFERENCE_CALIBRATION_DILUTION_REPORT_2026_10_31.md)、
[矩阵初版与全量失败](CALIBRATION_MATRIX_UNIT_SIMPLIFICATION_REPORT_2026_10_31.md)、
[截图隔离修复](TEST_SCREENSHOT_OUTPUT_ISOLATION_REPAIR_2026_10_26.md)。

## 本次提交前验证

本地冻结工程source digest：
`ddeb1ee9e409b352abd50abe7369b1b66d09f0b583f6bab5a1340a2e831d8f35`。
源码提交/文档提交前进不替换任何已构建APK的原commit、dirty状态、buildId或来源。

| 检查 | 实际结果 | 原日志归档（outputs/npm-logs） |
| --- | --- | --- |
| 初步单元/内容核算 | 3文件31项PASS | run-OyvfEw-IsErRR |
| 全部受影响专项，包括真实浏览器和截图保护 | 7文件105项PASS | run-Wxi9mn-LpzZ54 |
| typecheck | PASS | run-KV4W9K-MOmgay |
| lint | 0错误、1条原历史warning | run-E6sATZ-W5pmRP |
| git diff --check | PASS，保留Git原CRLF提示 | 本轮执行 |

105项归档manifest SHA256：
`5344b02052fe7daa2fac04fe59d948eebcab53442636867b5309d4146216c984`。
lint旧warning为 `outputs/audits/cleanup-review-20261025/check-evidence.mjs:5` 的unused root。
本轮不重复构建；2026-10-31后续构建的验收Debug APK SHA256为
`e7ce6a9b6ad928d973b9dbc9813446aa3c0584ae9db572a03563fa8d4455f938`，
来源为上述工程source，但原Git来源仍是0c61ac5的dirty工作区，不补写为新clean提交。

2026-10-31两次矩阵完整回归中的发布fixture文件rename EPERM失败继续保留。
受影响专项PASS不是完整回归PASS，不声称Windows文件占用根因已解决；没有修改对应发布规则、断言、并发或timeout。
原两份2107bytes日志、1份未恢复截图的RETENTION FAIL，以及17条历史二进制缺件状态均保留。

## 同步边界

仅精确暂存当前源码、测试、独立报告和当前索引。新增源码需进入Git；本机outputs原始证据、截图、APK、依赖、缓存及签名材料继续由既有ignore排除，不强制纳入。
抽查/扫描待同步历史新增1034个blob未发现私钥头或GitHub token特征；候选路径未含密钥、签名凭据或二进制安装包。
独立本机保护清单见 `outputs/audits/github-sync-20261117/BEFORE.json`，保留当前102项发布保护文件及current/previous原Stable校验。

Current Local Stable仍为1.0.63/vc64：
`6daecec8a0f4cc2ee0b341caf6d683017ba3e37f7a3fe008b706fc18fde38130`；
previous为1.0.62/vc63：
`532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`。
本次Git同步不构成版本递进、Release构建、真机验收或Stable晋升。
Offline Recovery仍PENDING / NOT VERIFIED，无public/immutable distribution认证。

GitHub连接器已在线确认远程main为
`2a0916408c491b61c56ae74da5985911d13274fb`；
本地原HEAD为 `0c61ac57d76a2959a40c20b1007cc14d9a0fd8e8`，二者为同一历史的祖先关系，原有130个未推送提交均保留。
此准备报告不宣称推送完成。最终本机收尾记录和实际远程分支SHA用于判断同步成功；连接失败不改历史、不强推、不降低TLS证书验证。

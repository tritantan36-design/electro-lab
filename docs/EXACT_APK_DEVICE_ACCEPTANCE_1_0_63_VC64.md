# Exact APK 人工真机验收：1.0.63 / vc64

记录日期：2026-10-21（不是另行提供的设备测试时间）。

**DEVICE ACCEPTANCE PASS — OWNER CONFIRMED**

- exact APK SHA256：`6daecec8a0f4cc2ee0b341caf6d683017ba3e37f7a3fe008b706fc18fde38130`。
- appVersion / versionCode：1.0.63 / 64；package `cn.minc.electrocatalysislab`；Release，非 Debug。
- 构建提交：`85c13af5b0d706107e3774c686f6718f8924daf2`。
- source：`9a937c7b4ddf37639d90f99287bdde48aa24e01071d2ab2625e6e7148fd2033b`。
- manifest SHA256：`51aff72678bb29e9fdb7aa259d47fe99c6519aa35053f5daa3b38a793f7d4ca2`。

验收依据：上一条交付消息列出上述 exact APK 下载链接及完整 SHA256，Owner 随后回复“**此包人工验收 PASS**”。指代仅绑定本包，不是旧候选 `161b9a6d…`、旧 Debug、旧 Stable 或以后任何重建包。

这是 Owner 总体人工 PASS；设备型号、操作系统版本、具体测试时间、逐项覆盖安装/数据保留/功能检查结果没有另行提供，不补写为独立逐项 PASS，也不是 agent 真机测试。前一消息给出的验收清单保留于[候选报告](RELEASE_CANDIDATE_1_0_63_VC64_LATEST_XLSX_REPORT.md)。

原字节 JSON 凭证：`outputs/releases/1.0.63-vc64-2026-10-21-local-stable-6daecec8a0f4/DEVICE_ACCEPTANCE.json`，SHA256 `c32c48e35e8894cdd920ef753beedbfef92373fcb5eba89a6a3fcb6e7a7a428a`。晋升工具使用此 hash-pinned 凭证，不回写原 RC 的 NOT CLAIMED receipt。后续见[晋升报告](STABLE_PROMOTION_1_0_63_VC64_REPORT.md)。

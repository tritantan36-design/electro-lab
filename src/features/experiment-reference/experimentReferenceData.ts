/** Owner-supplied bench reference only. Never used as calculation defaults or persisted data. */
export type ExperimentReferenceModule = "calibration-preparation" | "detection-reagents" | "nmr-sample" | "nmr-protocol";

export interface ExperimentReferenceRow {
  readonly label: string;
  readonly value: string;
  readonly unit?: string;
  readonly detail?: string;
}
export interface ExperimentReferenceSection {
  readonly title: string;
  readonly subtitle?: string;
  readonly rows?: readonly ExperimentReferenceRow[];
  readonly steps?: readonly string[];
  readonly note?: string;
}
export interface ExperimentReferenceContent {
  readonly id: ExperimentReferenceModule;
  readonly title: string;
  readonly description: string;
  readonly intro?: string;
  readonly sections: readonly ExperimentReferenceSection[];
}

export const experimentReferenceModules = [
  {
    id: "calibration-preparation", title: "标曲配置方案", description: "以 N 计的标曲范围与 100 ppm-N 母液",
    intro: "浓度均以 N 计 · ppm = mg-N·L⁻¹",
    sections: [
      { title: "NH₄⁺-N", rows: [{ label: "范围", value: "0–2.00", unit: "ppm" }, { label: "常用点", value: "0 / 0.25 / 0.50 / 1.00 / 1.50 / 2.00", unit: "ppm" }] },
      { title: "NO₃⁻-N", rows: [{ label: "范围", value: "0–2.00", unit: "ppm" }, { label: "常用点", value: "0 / 0.25 / 0.50 / 1.00 / 1.50 / 2.00", unit: "ppm" }] },
      { title: "NO₂⁻-N", rows: [{ label: "常用范围", value: "0–0.20", unit: "ppm" }, { label: "常用点", value: "0 / 0.025 / 0.050 / 0.100 / 0.150 / 0.200", unit: "ppm" }, { label: "备用范围", value: "0–0.50", unit: "ppm" }], note: "备用范围的具体点位按实际标曲设置，暂不固定。" },
      {
        title: "100 ppm-N 母液 · 配制 50 mL", subtitle: "50 mL × 100 mg-N·L⁻¹ = 5.000 mg N",
        rows: [
          { label: "NH₄Cl", value: "19.10", unit: "mg" },
          { label: "KNO₃", value: "36.09", unit: "mg" },
          { label: "NaNO₃", value: "30.34", unit: "mg" },
          { label: "KNO₂", value: "30.38", unit: "mg" },
          { label: "NaNO₂", value: "24.63", unit: "mg" },
        ],
        note: "均为 100 ppm-N、50 mL。K / Na 盐这里只表示相同 N 浓度所需称量不同，不表示其他实验条件中完全等价。以上按对应纯品理论质量计算；如试剂纯度不足 100%，按实际纯度修正称量。",
      },
    ],
  },
  {
    id: "detection-reagents", title: "显色/检测试剂配置", description: "NH₃ / NO₂⁻ / NO₃⁻",
    sections: [
      {
        title: "NH₃ / NH₄⁺ · 溶液 A", subtitle: "靛酚蓝法 · 655 nm · 碱性水杨酸体系",
        rows: [
          { label: "C₇H₆O₃", detail: "水杨酸", value: "5.00", unit: "g" },
          { label: "Na₃C₆H₅O₇", detail: "无水柠檬酸三钠", value: "5.00", unit: "g" },
          { label: "NaOH", value: "4.00", unit: "g" },
          { label: "去离子水", value: "定容至 100", unit: "mL" },
        ],
      },
      { title: "NH₃ · 溶液 B", rows: [{ label: "Na₂[Fe(CN)₅NO]·2H₂O", detail: "硝普钠二水合物", value: "1.00", unit: "g" }, { label: "去离子水", value: "定容至 100", unit: "mL" }] },
      { title: "NH₃ · 溶液 C", rows: [{ label: "NaClO", value: "0.050 M 工作液" }] },
      { title: "NH₃ · 检测步骤", steps: ["样品先稀释至标曲范围", "加入 200 μL 溶液 B", "加入 2.00 mL 溶液 A", "加入 1.00 mL 0.050 M NaClO", "室温静置 20 min", "以水为参比，655 nm 检测"] },
      {
        title: "NO₂⁻ · Griess 显色剂", subtitle: "Griess 法 · 540 nm",
        rows: [
          { label: "C₆H₈N₂O₂S", detail: "对氨基苯磺酰胺", value: "4.00", unit: "g" },
          { label: "C₁₂H₁₆Cl₂N₂", detail: "N-(1-萘基)乙二胺二盐酸盐 / NED·2HCl", value: "0.20", unit: "g" },
          { label: "H₃PO₄", detail: "浓磷酸", value: "10.0", unit: "mL" },
          { label: "去离子水", value: "定容至 50", unit: "mL" },
        ],
      },
      { title: "NO₂⁻ · 检测步骤", steps: ["取一定量样品并稀释至标曲范围", "加入 100 μL Griess 显色剂", "室温静置 20 min", "以水为参比，540 nm 检测"] },
      { title: "NO₃⁻ · 检测预处理", subtitle: "UV 法 · 220 / 275 nm", rows: [{ label: "HCl", value: "1.0 M 工作液" }, { label: "NH₂SO₃H", detail: "氨基磺酸", value: "0.8 wt% 水溶液" }], note: "若由浓盐酸稀释：按 C₁V₁=C₂V₂ 配制，酸加入水中。" },
      { title: "NO₃⁻ · 检测步骤", steps: ["样品先稀释至标曲范围", "加入 100 μL 1.0 M HCl", "加入 10 μL 0.8 wt% NH₂SO₃H", "室温静置 20 min", "以水为参比，分别测定 220 nm、275 nm"], rows: [{ label: "校正吸光度", value: "A = A₂₂₀ − 2A₂₇₅" }] },
    ],
  },
  {
    id: "nmr-sample", title: "NMR 样品配置", description: "电解液、D₂O 与 DMSO 内标液",
    sections: [
      { title: "¹H NMR 样品", rows: [{ label: "电解液", value: "200", unit: "μL" }, { label: "D₂O", value: "200", unit: "μL" }, { label: "10 mM DMSO 内标溶液", value: "200", unit: "μL" }, { label: "最终体积", value: "600", unit: "μL" }] },
      { title: "峰位速查", rows: [{ label: "DMSO 参考峰", value: "2.50", unit: "ppm" }, { label: "环己酮肟主定量峰", value: "1.35", unit: "ppm" }, { label: "环己酮肟备用定量峰", value: "1.95", unit: "ppm" }], note: "NMR 标曲范围暂不固定。" },
    ],
  },
  {
    id: "nmr-protocol", title: "NMR 测试方案", description: "参考峰、定量峰与数据处理流程",
    sections: [
      { title: "测试与峰位", rows: [{ label: "测试类型", value: "¹H NMR" }, { label: "样品", value: "按“NMR 样品配置”制样" }, { label: "参考峰", value: "DMSO 2.50", unit: "ppm" }, { label: "主定量峰", value: "1.35", unit: "ppm" }, { label: "备用定量峰", value: "1.95", unit: "ppm" }] },
      { title: "数据处理流程", steps: ["相位校正", "基线校正", "DMSO 定参考至 2.50 ppm", "预定义固定积分区间", "相对积分"] },
    ],
  },
] as const satisfies readonly ExperimentReferenceContent[];

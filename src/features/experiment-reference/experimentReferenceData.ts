/** Owner-supplied bench reference only. Never used as calculation defaults or persisted data. */
export type ExperimentReferenceModule = "calibration-preparation" | "detection-reagents" | "common-electrolytes" | "nmr-protocol";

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
  readonly dilution?: CalibrationDilutionPlan;
  readonly detectionVolume?: DetectionVolume;
  readonly groups?: readonly { readonly title: string; readonly rows: readonly ExperimentReferenceRow[] }[];
}
export interface ExperimentReferenceContent {
  readonly id: ExperimentReferenceModule;
  readonly title: string;
  readonly description: string;
  readonly intro?: string;
  readonly footer?: readonly string[];
  readonly sections: readonly ExperimentReferenceSection[];
}

export interface ReferenceDilution {
  readonly targetPpm: number;
  readonly sourcePpm: number;
  readonly takeMl: number;
  readonly waterMl: number;
  readonly totalMl: number;
  readonly supplement?: boolean;
}
export interface CalibrationDilutionPlan {
  readonly sampleMl: number;
  readonly working: readonly ReferenceDilution[];
  readonly points: readonly ReferenceDilution[];
  readonly balance: string;
}
export interface DetectionVolume {
  readonly sampleMl: number;
  readonly additions: readonly { readonly name: string; readonly volumeMl: number }[];
  readonly finalMl: number;
}
export const detectionConsistencyNote = "同一检测方法中，标曲各点、空白与待测样品按相同取液量和试剂加入量处理；目标浓度指加入检测试剂前的标准液浓度。空白也须经过对应试剂流程，仪器参比方式沿用原方法。";
export const detectionVolumes = [
  { sampleMl: 3, additions: [{ name: "溶液 B", volumeMl: 0.2 }, { name: "溶液 A", volumeMl: 2 }, { name: "0.050 M NaClO", volumeMl: 1 }], finalMl: 6.2 },
  { sampleMl: 5, additions: [{ name: "Griess 显色剂", volumeMl: 0.1 }], finalMl: 5.1 },
  { sampleMl: 5, additions: [{ name: "1.0 M HCl", volumeMl: 0.1 }, { name: "0.8 wt% NH₂SO₃H", volumeMl: 0.01 }], finalMl: 5.11 },
] as const satisfies readonly DetectionVolume[];

/** Static bench instructions only; never calibration defaults or calculation inputs. */
export const calibrationDilutionPlans = [
  {
    sampleMl: 3,
    working: [
      { targetPpm: 2, sourcePpm: 100, takeMl: 0.2, waterMl: 9.8, totalMl: 10 },
    ],
    points: [
      { targetPpm: 2, sourcePpm: 2, takeMl: 3, waterMl: 0, totalMl: 3 },
      { targetPpm: 1.5, sourcePpm: 2, takeMl: 2.25, waterMl: 0.75, totalMl: 3 },
      { targetPpm: 1, sourcePpm: 2, takeMl: 2, waterMl: 2, totalMl: 4 },
      { targetPpm: 0.5, sourcePpm: 2, takeMl: 1, waterMl: 3, totalMl: 4 },
      { targetPpm: 0.25, sourcePpm: 2, takeMl: 1, waterMl: 7, totalMl: 8 },
      { targetPpm: 0.125, sourcePpm: 0.25, takeMl: 2, waterMl: 2, totalMl: 4, supplement: true },
      { targetPpm: 0, sourcePpm: 0, takeMl: 0, waterMl: 3, totalMl: 3 },
    ],
    balance: "2.00 ppm 工作液直接消耗 9.25 / 10.00 mL，理论剩余 0.75 mL（不含转移损耗）。0.250 ppm 配得 8.00 mL，取 2.00 mL 配补充点后余 6.00 mL，仍可取 3.00 mL 检测。0.125 ppm 仅为额外参考稀释点，不改变默认标曲点或已存曲线。",
  },
  {
    sampleMl: 5,
    working: [
      { targetPpm: 2, sourcePpm: 100, takeMl: 0.4, waterMl: 19.6, totalMl: 20 },
    ],
    points: [
      { targetPpm: 2, sourcePpm: 2, takeMl: 5, waterMl: 0, totalMl: 5 },
      { targetPpm: 1.5, sourcePpm: 2, takeMl: 4.5, waterMl: 1.5, totalMl: 6 },
      { targetPpm: 1, sourcePpm: 2, takeMl: 3, waterMl: 3, totalMl: 6 },
      { targetPpm: 0.5, sourcePpm: 2, takeMl: 1.5, waterMl: 4.5, totalMl: 6 },
      { targetPpm: 0.25, sourcePpm: 2, takeMl: 1, waterMl: 7, totalMl: 8 },
      { targetPpm: 0, sourcePpm: 0, takeMl: 0, waterMl: 5, totalMl: 5 },
    ],
    balance: "2.00 ppm 工作液消耗 15.00 / 20.00 mL，理论剩余 5.00 mL（不含损耗）。各点配得体积可不同，每次检测均取 5.00 mL。",
  },
  {
    sampleMl: 5,
    working: [
      { targetPpm: 2, sourcePpm: 100, takeMl: 0.1, waterMl: 4.9, totalMl: 5 },
      { targetPpm: 0.2, sourcePpm: 2, takeMl: 2, waterMl: 18, totalMl: 20 },
    ],
    points: [
      { targetPpm: 0.2, sourcePpm: 0.2, takeMl: 5, waterMl: 0, totalMl: 5 },
      { targetPpm: 0.15, sourcePpm: 0.2, takeMl: 4.5, waterMl: 1.5, totalMl: 6 },
      { targetPpm: 0.1, sourcePpm: 0.2, takeMl: 3, waterMl: 3, totalMl: 6 },
      { targetPpm: 0.05, sourcePpm: 0.2, takeMl: 1.5, waterMl: 4.5, totalMl: 6 },
      { targetPpm: 0.025, sourcePpm: 0.2, takeMl: 1, waterMl: 7, totalMl: 8 },
      { targetPpm: 0, sourcePpm: 0, takeMl: 0, waterMl: 5, totalMl: 5 },
    ],
    balance: "0.200 ppm 工作液消耗 15.00 / 20.00 mL，理论剩余 5.00 mL；2.00 ppm 中间液余 3.00 mL（均不含损耗）。各点配得体积可不同，每次检测均取 5.00 mL。",
  },
] as const satisfies readonly CalibrationDilutionPlan[];

/** Static recipe audit metadata, not an interactive calculator or experiment default. */
export const commonElectrolyteRecipeContract = {
  volumeMl: 500,
  purity: 1,
  molarMassGPerMol: { NaOH: 40.00, KOH: 56.11, "NaNO₂": 69.00, "NaNO₃": 85.00, "KNO₂": 85.10, "KNO₃": 101.10 },
  concentrationsMolPerL: [[1, 0.5], [0.5, 0.5], [1, 0.1]],
} as const;

export const commonElectrolyteReference = {
  id: "common-electrolytes", title: "常用电解液配方", description: "Na/K · NO₂⁻/NO₃⁻ · 默认 500 mL",
  intro: "默认最终体积：500 mL · 默认试剂纯度：100%。称量质量按 m = C × V × Mᵣ 计算，V = 0.500 L；M = Na 或 K。",
  sections: [
    {
      title: "1 M MOH + 0.5 M MNO₂ / MNO₃", subtitle: "最终体积 · 500 mL",
      groups: [
        { title: "Na 体系", rows: [{ label: "NaOH", value: "20.00", unit: "g" }, { label: "NaNO₂", value: "17.25", unit: "g" }, { label: "NaNO₃", value: "21.25", unit: "g" }] },
        { title: "K 体系", rows: [{ label: "KOH", value: "28.06", unit: "g" }, { label: "KNO₂", value: "21.28", unit: "g" }, { label: "KNO₃", value: "25.28", unit: "g" }] },
      ],
    },
    {
      title: "0.5 M MOH + 0.5 M MNO₂ / MNO₃", subtitle: "最终体积 · 500 mL",
      groups: [
        { title: "Na 体系", rows: [{ label: "NaOH", value: "10.00", unit: "g" }, { label: "NaNO₂", value: "17.25", unit: "g" }, { label: "NaNO₃", value: "21.25", unit: "g" }] },
        { title: "K 体系", rows: [{ label: "KOH", value: "14.03", unit: "g" }, { label: "KNO₂", value: "21.28", unit: "g" }, { label: "KNO₃", value: "25.28", unit: "g" }] },
      ],
    },
    {
      title: "1 M MOH + 0.1 M MNO₂ / MNO₃", subtitle: "最终体积 · 500 mL",
      groups: [
        { title: "Na 体系", rows: [{ label: "NaOH", value: "20.00", unit: "g" }, { label: "NaNO₂", value: "3.45", unit: "g" }, { label: "NaNO₃", value: "4.25", unit: "g" }] },
        { title: "K 体系", rows: [{ label: "KOH", value: "28.06", unit: "g" }, { label: "KNO₂", value: "4.26", unit: "g" }, { label: "KNO₃", value: "5.06", unit: "g" }] },
      ],
    },
  ],
  footer: [
    "每个体系为氢氧化物 + 一种盐；NO₂⁻ / NO₃⁻ 盐二选一，不是同时加入。",
    "以上按试剂纯度 100% 计算。实际称量质量 = 理论称量质量 ÷ 试剂纯度；纯度用小数代入，例如 98% = 0.98。",
    "配制建议：先加入部分去离子水溶解各组分；NaOH / KOH 溶解明显放热，待溶液冷却至接近室温后，再用去离子水定容至 500 mL。",
    "Na/K 配方仅提供对应盐的称量换算；实际实验体系仍按既定 Na⁺ / K⁺ 条件选择。NO₂⁻ / NO₃⁻ 只是阴离子盐切换，不表示两种反应体系实验条件等价。",
  ],
} as const satisfies ExperimentReferenceContent;

// Shared descriptive reference, not calibrated integration limits or calculation inputs.
export const nmrPeakReferenceSection = {
  title: "峰位速查",
  subtitle: "常规找峰范围 · 非定参考后的坐标或固定积分区间",
  rows: [
    { label: "DMSO 内标", value: "约 2.6–2.8", unit: "ppm", detail: "D₂O 中，文献峰位约 2.71 ppm" },
    { label: "环己酮肟 · C=N 邻位 CH₂", value: "约 2.1–2.6", unit: "ppm", detail: "CDCl₃ 文献示例约 2.21、2.50 ppm；所供操作方案关注 2.40–2.45 ppm" },
    { label: "环己酮肟 · 其余环上 CH₂", value: "约 1.5–1.8", unit: "ppm", detail: "CDCl₃ 文献示例" },
    { label: "环己酮 · C=O 邻位 CH₂", value: "约 2.3–2.5", unit: "ppm", detail: "D₂O 文献峰位约 2.40 ppm" },
    { label: "环己酮 · 其余环上 CH₂", value: "约 1.7–2.0", unit: "ppm", detail: "D₂O 文献示例" },
  ],
  note: "仅供找峰，非通用积分边界；溶剂、pH、浓度、温度及参考方式会影响峰位，须结合本体系标准样确认，不能直接把 CDCl₃ 示例用于电解液 / D₂O 定量。来源：Fulmer 等，DOI 10.1021/om100106e；Molbank 2022, M1473。NMR 标曲范围暂不固定。",
} as const satisfies ExperimentReferenceSection;

export const experimentReferenceModules = [
  {
    id: "calibration-preparation", title: "标曲配置方案", description: "以 N 计的标曲范围与 100 ppm-N 母液",
    intro: "浓度均以 N 计 · ppm = mg-N·L⁻¹",
    sections: [
      { title: "NH₄⁺-N", dilution: calibrationDilutionPlans[0], rows: [{ label: "范围", value: "0–2.00", unit: "ppm" }, { label: "常用点", value: "0 / 0.25 / 0.50 / 1.00 / 1.50 / 2.00", unit: "ppm" }] },
      { title: "NO₃⁻-N", dilution: calibrationDilutionPlans[1], rows: [{ label: "范围", value: "0–2.00", unit: "ppm" }, { label: "常用点", value: "0 / 0.25 / 0.50 / 1.00 / 1.50 / 2.00", unit: "ppm" }] },
      { title: "NO₂⁻-N", dilution: calibrationDilutionPlans[2], rows: [{ label: "常用范围", value: "0–0.20", unit: "ppm" }, { label: "常用点", value: "0 / 0.025 / 0.050 / 0.100 / 0.150 / 0.200", unit: "ppm" }, { label: "备用范围", value: "0–0.50", unit: "ppm" }], note: "备用范围的具体点位按实际标曲设置，暂不固定。" },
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
        title: "NH₃ / NH₄⁺ · 溶液 A", subtitle: "靛酚蓝法 · 655 nm · 碱性水杨酸体系", detectionVolume: detectionVolumes[0],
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
        title: "NO₂⁻ · Griess 显色剂", subtitle: "Griess 法 · 540 nm", detectionVolume: detectionVolumes[1],
        rows: [
          { label: "C₆H₈N₂O₂S", detail: "对氨基苯磺酰胺", value: "4.00", unit: "g" },
          { label: "C₁₂H₁₆Cl₂N₂", detail: "N-(1-萘基)乙二胺二盐酸盐 / NED·2HCl", value: "0.20", unit: "g" },
          { label: "H₃PO₄", detail: "浓磷酸", value: "10.0", unit: "mL" },
          { label: "去离子水", value: "定容至 50", unit: "mL" },
        ],
      },
      { title: "NO₂⁻ · 检测步骤", steps: ["取一定量样品并稀释至标曲范围", "加入 100 μL Griess 显色剂", "室温静置 20 min", "以水为参比，540 nm 检测"] },
      { title: "NO₃⁻ · 检测预处理", subtitle: "UV 法 · 220 / 275 nm", detectionVolume: detectionVolumes[2], rows: [{ label: "HCl", value: "1.0 M 工作液" }, { label: "NH₂SO₃H", detail: "氨基磺酸", value: "0.8 wt% 水溶液" }], note: "若由浓盐酸稀释：按 C₁V₁=C₂V₂ 配制，酸加入水中。" },
      { title: "NO₃⁻ · 检测步骤", steps: ["样品先稀释至标曲范围", "加入 100 μL 1.0 M HCl", "加入 10 μL 0.8 wt% NH₂SO₃H", "室温静置 20 min", "以水为参比，分别测定 220 nm、275 nm"], rows: [{ label: "校正吸光度", value: "A = A₂₂₀ − 2A₂₇₅" }] },
    ],
  },
  commonElectrolyteReference,
  {
    id: "nmr-protocol", title: "环己酮肟NMR定量", description: "样品配置、操作命令、数据处理与峰位速查",
    sections: [
      { title: "¹H NMR 样品", rows: [{ label: "电解液", value: "200", unit: "μL" }, { label: "D₂O", value: "200", unit: "μL" }, { label: "10 mM DMSO 内标溶液", value: "200", unit: "μL" }, { label: "最终体积", value: "600", unit: "μL" }] },
      {
        title: "核磁操作命令",
        subtitle: "按所供仪器方案整理 · 采集前确认本机方法及参数",
        steps: [
          "准备 600 μL 样品，无颗粒 / 气泡、管外壁干燥；放样后等待 3–5 min。",
          "new：选择 D₂O / ¹H，填写 NAME、EXPNO、Title。",
          "lock D2O：锁场。",
          "atma：同基质首根或切换基质时调谐。",
          "topshim：匀场。",
          "pulprog：选择 zg30。",
          "getprosol：首次建方法或仪器重校准后执行。",
          "ased：核对 PULPROG=zg30、TD=65536、SW=20.025 ppm、O1P=6.175 ppm、AQ≈4.089 s、NS=16、DS=2、NUC1=1H、D1=5 s。",
          "rga：同基质首根自动增益，确认无过载后固定 RG。",
          "zg：采集并确认无 OVERFLOW。",
        ],
        note: "采集后使用下方刚更新的数据处理流程，不沿用图片中的旧处理顺序。",
      },
      {
        title: "数据处理流程",
        steps: [
          "放大至 1.1–2.9 ppm。",
          "局部三阶多项式基线校正：约 1.30137–2.87650 ppm，Filter/Smooth = 0；与显示范围分别设置。",
          "执行 Mnova 自动相位校正。",
          "将 DMSO 峰顶定参考至 2.500 ppm；积分前后检查为 2.500 ± 0.001 ppm。",
          "按定参考后的固定区间积分，不随峰移动：DMSO 2.448–2.523；2.16 ppm 附近 2.121–2.198；1.95 ppm 附近 1.903–1.982；1.35 ppm 附近 1.260–1.420 ppm。",
          "整个 DMSO 区间面积归一化为 1，其他区域相对积分 = 该区域绝对积分 ÷ DMSO 绝对积分。",
          "保存处理结果。",
        ],
        note: "使用明确的原生处理参数，不调用旧处理模板，不使用视觉、OCR 或鼠标坐标自动化。",
      },
      nmrPeakReferenceSection,
    ],
  },
] as const satisfies readonly ExperimentReferenceContent[];

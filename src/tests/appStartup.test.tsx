import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { calculateExperiment } from "@/src/calculations";
import { calculateNitriteByproduct } from "@/src/calculations/nitriteByproduct";
import { calculateExperimentReplicates } from "@/src/calculations/replicates";
import { ElectroCatalysisApp } from "@/src/app/ElectroCatalysisApp";
import { StandardCurveEditorPage } from "@/src/ui/pages/SettingsPage";
import { RecordDetailPage } from "@/src/ui/pages/RecordDetailPage";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import { defaultCurveForType } from "@/src/features/standardCurves/curves";
import type { ExperimentInput, ExperimentRecord, ReactionTemplate } from "@/src/types/domain";
import { buildRecordDetailViewModel } from "@/src/viewmodels/recordDetailViewModel";

let mockedLab: ReturnType<typeof makeLab>;

vi.mock("@/src/hooks/useElectroLab", () => ({
  useElectroLab: () => mockedLab,
}));

function makeRecord(input: ExperimentInput, template: ReactionTemplate): ExperimentRecord {
  const curve = defaultStandardCurves.find((item) => item.id === template.standardCurveId)!;
  const result = calculateExperiment({ input, template, standardCurve: curve });
  if (!result || input.potentialV === null || input.durationSeconds === null || input.chargeC === null) {
    throw new Error("invalid startup fixture");
  }
  return {
    id: "legacy-1",
    reactionTemplateId: template.id,
    reactionTemplateName: template.name,
    catalystName: input.catalystName,
    potentialV: input.potentialV,
    durationSeconds: input.durationSeconds,
    chargeC: input.chargeC,
    signalValue: input.signalValue ?? undefined,
    signalType: template.signalType,
    createdAt: "2026-07-30T08:00:00.000Z",
    updatedAt: "2026-07-30T08:00:00.000Z",
    status: "normal",
    anomalyFlags: [],
    deletedAt: null,
    inputSnapshot: input,
    parameterSnapshot: { template, standardCurve: curve },
    resultSnapshot: result,
    revisionCount: 0,
  };
}

function makeLab(patch: Partial<Record<string, unknown>> = {}) {
  const template = (patch.template as ReactionTemplate | undefined) ?? defaultTemplates[0];
  const curveType = template.product === "ammonia" ? "ammonia" : "oxime";
  const curves = (patch.curves as typeof defaultStandardCurves | undefined) ?? defaultStandardCurves;
  const curve = defaultCurveForType(curves, curveType);
  const input: ExperimentInput = {
    reactionTemplateId: template.id,
    standardCurveId: curve.id,
    catalystName: "",
    potentialV: null,
    durationSeconds: null,
    chargeC: null,
    signalValues: [null],
    signalValue: null,
    ...(patch.input as Partial<ExperimentInput> | undefined),
  };
  const replicateCalculation = input.chargeC === null || input.durationSeconds === null
    ? null
    : calculateExperimentReplicates({ input, template, standardCurve: curve });

  return {
    ready: true,
    startupError: null,
    retryStartup: vi.fn(),
    clearLocalDataAndReload: vi.fn(),
    input,
    template,
    templates: defaultTemplates,
    curve,
    nitriteCurve: patch.nitriteCurve ?? defaultStandardCurves.find((item) => item.type === "nitrite") ?? null,
    nitriteByproductCalculation: patch.nitriteByproductCalculation ?? null,
    isNitriteByproductApplicable: template.id === "no3-to-nh3",
    curves,
    result: replicateCalculation?.result ?? null,
    replicateCalculation,
    calculationError: "",
    records: patch.records ?? [],
    suggestions: [],
    theme: "system",
    curveR2WarningThreshold: 0.99,
    setCurveR2WarningThreshold: vi.fn(),
    setTheme: vi.fn(),
    updateInput: vi.fn(),
    switchTemplate: vi.fn(),
    clearInput: vi.fn(),
    resetInput: vi.fn(),
    saveRecord: vi.fn(),
    softDelete: vi.fn(),
    restoreRecord: vi.fn(),
    setExperimentParallelGroup: vi.fn(),
    clearRecordParallelGroup: vi.fn(),
    updateTemplateSettings: vi.fn(),
    saveStandardCurve: vi.fn(),
    setDefaultStandardCurve: vi.fn(),
    deactivateStandardCurve: vi.fn(),
    importBackup: vi.fn(),
    createBackup: vi.fn(),
    ...patch,
  };
}

function renderApp(patch: Partial<Record<string, unknown>> = {}) {
  mockedLab = makeLab(patch);
  return renderToString(<ElectroCatalysisApp />);
}

describe("mobile app startup rendering", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the quick calculation page from an empty database-shaped state", () => {
    const html = renderApp({ records: [] });

    expect(html).toContain("实验计算");
    expect(html).not.toContain("curveForTemplateType is not defined");
  });

  it("renders the simplified calculation homepage without unused quick controls", () => {
    const html = renderApp({ records: [], suggestions: ["Bi-CeOx"] });

    expect(html).toContain("实验计算");
    expect(html).toContain(defaultTemplates[0].shortName);
    expect(html).not.toContain("<h2>实验数据</h2>");
    expect(html).not.toContain("<h2>检测数据</h2>");
    expect(html).toContain("保存实验记录");
    expect(html).toContain("记录");
    expect(html).toContain(">清空</button>");
    expect(html.indexOf('class="product-detection-card"')).toBeLessThan(html.indexOf(">清空</button>"));
    expect(html).not.toContain("下一电位");
    expect(html).not.toContain("1 h 30 min");
    expect(html).not.toContain("quick-chips");
    expect(html).toContain('class="text-button advanced-edit-action"');
    expect(html).not.toContain("最近");
    expect(html).not.toContain("icon-button");
    expect(html).toContain('<section class="card input-card compact-input-card"><div class="form-list">');
  });

  it("renders when legacy records without signalValues are present", () => {
    const template = defaultTemplates[0];
    const record = makeRecord(
      {
        reactionTemplateId: template.id,
        catalystName: "Bi-CeOx",
        potentialV: -1.2,
        durationSeconds: 5400,
        chargeC: 320,
        signalValue: 0.426,
      },
      template,
    );

    expect(renderApp({ records: [record] })).toContain("实验计算");
  });

  it("renders all four templates as the previously selected startup template", () => {
    defaultTemplates.forEach((template) => {
      expect(renderApp({ template })).toContain(template.shortName);
    });
  });

  it("keeps NH3 startup available when nitrite byproduct is disabled", () => {
    const html = renderApp({ template: defaultTemplates[0], input: { nitriteByproduct: undefined } });

    expect(html).toContain("＋NO₂⁻ 检测");
    expect(html).not.toContain("inline-add-row");
  });

  it("does not block startup when nitrite byproduct is enabled but nitrite curve is missing", () => {
    const html = renderApp({
      template: defaultTemplates[0],
      nitriteCurve: null,
      nitriteByproductCalculation: {
        enabled: true,
        signalValues: [],
        signalStatistics: { count: 0, mean: null, sd: null, rsdPercent: null },
        dilutionFactor: 1,
        electronNumber: 2,
        anomalies: ["NO2_CURVE_MISSING"],
        errorMessage: "尚未设置默认亚硝酸根标曲",
      },
      input: {
        nitriteByproduct: {
          enabled: true,
          signalValues: [null],
          signalValue: null,
          dilutionFactor: 1,
        },
      },
    });

    expect(html).toContain("尚未设置默认亚硝酸根标曲");
    expect(html).toContain("实验计算");
  });

  it("renders nitrite-only calculation results without a fake NH3 FE result", () => {
    const template = defaultTemplates[0];
    const nitriteCurve = defaultStandardCurves.find((item) => item.type === "nitrite")!;
    const nitriteCalculation = calculateNitriteByproduct({
      signalValues: [0.095, 0.1, 0.105],
      signalStatistics: { count: 3, mean: 0.1, sd: 0.005, rsdPercent: 5 },
      chargeC: 100,
      template,
      curve: nitriteCurve,
      dilutionFactor: 1,
      nh3FaradaicEfficiencyPercent: null,
    });
    const html = renderApp({
      template,
      input: {
        reactionTemplateId: template.id,
        catalystName: "Bi-CeOx",
        potentialV: -1.2,
        durationSeconds: 3600,
        chargeC: 100,
        signalValue: null,
        signalValues: [null],
        nitriteByproduct: {
          enabled: true,
          signalValue: 0.1,
          signalValues: [0.095, 0.1, 0.105],
          dilutionFactor: 1,
          standardCurveId: nitriteCurve.id,
        },
      },
      nitriteByproductCalculation: nitriteCalculation,
    });

    expect(html).toContain('<h3>NO₂⁻</h3>');
    expect(html).not.toContain('class="analyte-section-heading"><h3>NH₃</h3>');
    expect(html.match(/class="analyte-result-section"/g)).toHaveLength(1);
    expect(html).toContain("法拉第效率");
    expect(html).toContain("产率");
    expect(html).not.toContain("已检测产物 FE 合计");
  });

  it("renders product-specific FE labels when both products are detected", () => {
    const template = defaultTemplates[0];
    const nitriteCurve = defaultStandardCurves.find((item) => item.type === "nitrite")!;
    const input: ExperimentInput = {
      reactionTemplateId: template.id,
      catalystName: "Bi-CeOx",
      potentialV: -1.2,
      durationSeconds: 3600,
      chargeC: 100,
      signalValue: 0.426,
      signalValues: [0.426],
      nitriteByproduct: {
        enabled: true,
        signalValue: 0.1,
        signalValues: [0.1],
        dilutionFactor: 1,
        standardCurveId: nitriteCurve.id,
      },
    };
    const main = calculateExperimentReplicates({ input, template, standardCurve: defaultStandardCurves[0] })!;
    const nitriteCalculation = calculateNitriteByproduct({
      signalValues: [0.1],
      signalStatistics: { count: 1, mean: 0.1, sd: null, rsdPercent: null },
      chargeC: 100,
      template,
      curve: nitriteCurve,
      dilutionFactor: 1,
      nh3FaradaicEfficiencyPercent: main.result.faradaicEfficiencyPercent,
    });
    const html = renderApp({
      template,
      input,
      result: main.result,
      replicateCalculation: main,
      nitriteByproductCalculation: nitriteCalculation,
    });

    expect(html).toContain('<h3>NH₃</h3>');
    expect(html).toContain('<h3>NO₂⁻</h3>');
    expect(html.match(/class="analyte-result-section"/g)).toHaveLength(2);
    expect(html).not.toContain("product-result-card");
  });

  it("keeps fitted curve creation separate from manual slope/intercept entry", () => {
    const html = renderToString(
      <StandardCurveEditorPage
        lab={makeLab() as never}
        type="ammonia"
        mode="new"
        sourceMode="fitted"
        onBack={vi.fn()}
        onToast={vi.fn()}
      />,
    );

    expect(html).toContain('class="page-title compact-title">标准点拟合</h1>');
    expect(html).toContain("标准点拟合");
    expect(html).toContain("标准点");
    expect(html).toContain("拟合结果");
    expect(html).not.toContain("斜率 k");
    expect(html).not.toContain("截距 b");
  });

  it("shows slope and intercept only in manual curve creation", () => {
    const html = renderToString(
      <StandardCurveEditorPage
        lab={makeLab() as never}
        type="ammonia"
        mode="new"
        sourceMode="manual"
        onBack={vi.fn()}
        onToast={vi.fn()}
      />,
    );

    expect(html).toContain('class="page-title compact-title">手动输入参数</h1>');
    expect(html).toContain("手动输入参数");
    expect(html).toContain("斜率 k");
    expect(html).toContain("截距 b");
    expect(html).toContain("标曲参数");
    expect(html).not.toContain("参数结果");
    expect(html).not.toContain("无原始标准点");
    expect(html).not.toContain("保存后自动成为当前标曲");
    expect(html).not.toContain("历史实验不变");
    expect(html.match(/<section class="card"/g)).toHaveLength(2);
  });
});

describe("frozen record-detail analyte rendering", () => {
  function renderDetail(record: ExperimentRecord) {
    const lab = makeLab({ records: [record], revisions: [] });
    return renderToString(
      <RecordDetailPage
        record={record}
        lab={lab as never}
        onBack={vi.fn()}
        onOpenSource={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onRestore={vi.fn()}
        onRestoreRevision={vi.fn(async () => ({ ok: true, message: "" }))}
        onExport={vi.fn()}
        onToast={vi.fn()}
      />,
    );
  }

  it("uses one visible analyte result section for every supported template, including NO3 with NO2", () => {
    const baseInput = { catalystName: "Bi-CeOx", potentialV: -1.2, durationSeconds: 3600, chargeC: 100, signalValue: 0.426, signalValues: [0.426] };
    const primaryRecords = defaultTemplates.map((template) => makeRecord({ ...baseInput, reactionTemplateId: template.id }, template));
    const nitrateTemplate = defaultTemplates.find((template) => template.id === "no3-to-nh3")!;
    const nitriteCurve = defaultStandardCurves.find((curve) => curve.type === "nitrite")!;
    const nitrateWithNitriteInput: ExperimentInput = {
      ...baseInput,
      reactionTemplateId: nitrateTemplate.id,
      nitriteByproduct: { enabled: true, signalValue: 0.1, signalValues: [0.1], dilutionFactor: 1, standardCurveId: nitriteCurve.id },
    };
    const nitrateWithNitrite = {
      ...makeRecord(nitrateWithNitriteInput, nitrateTemplate),
      nitriteByproduct: calculateNitriteByproduct({
        signalValues: [0.1],
        signalStatistics: { count: 1, mean: 0.1, sd: null, rsdPercent: null },
        chargeC: 100,
        durationSeconds: 3600,
        template: nitrateTemplate,
        curve: nitriteCurve,
        dilutionFactor: 1,
        nh3FaradaicEfficiencyPercent: 1,
      }),
    };

    [...primaryRecords, nitrateWithNitrite].forEach((record) => {
      const html = renderDetail(record);
      expect(html.match(/>检测与结果<\/h2>/g)).toHaveLength(1);
      expect(html.match(/class="record-analyte-section"/g)).toHaveLength(buildRecordDetailViewModel(record).analyteSections.length);
      expect(html).not.toContain('class="analyte-section-heading"');
      expect(html).toContain("单次 FE");
      expect(html).toContain("detection-result-divider");
    });
    expect(renderDetail(nitrateWithNitrite)).toContain("NO₂⁻");

    const combined = buildRecordDetailViewModel(nitrateWithNitrite, [nitrateWithNitrite]);
    expect(combined.analyteSections.map((section) => section.key)).toEqual(["nh3", "no2"]);
    expect(combined.analyteSections[0].resultRows.map((row) => row.label)).toEqual(expect.arrayContaining(["NH₃ FE", "NH₃产率"]));
    expect(combined.analyteSections[1].resultRows.map((row) => row.label)).toEqual(expect.arrayContaining(["NO₂⁻ FE", "NO₂⁻产率"]));
    expect(combined.parameterSnapshotSections.flatMap((section) => section.rows.map((row) => row.label))).toEqual(expect.arrayContaining(["NH₃ 采用电子数", "NH₃ 标曲 k", "NH₃ 稀释倍数", "NO₂⁻ 采用电子数", "NO₂⁻ 标曲", "NO₂⁻ 稀释倍数"]));

    primaryRecords.slice(1).forEach((record) => {
      const model = buildRecordDetailViewModel(record);
      expect(model.analyteSections[0].key).toBe(record.parameterSnapshot.template.product === "ammonia" ? "nh3" : "oxime");
      expect(model.analyteSections[0].resultRows.some((row) => row.label.endsWith("产率"))).toBe(true);
    });
  });

  it("renders the experiment ID and derived filename only in Record Detail", () => {
    const template = defaultTemplates.find((item) => item.id === "no3-to-oxime")!;
    const record = {
      ...makeRecord({ reactionTemplateId: template.id, catalystName: "Bi/Ce 1:1", potentialV: -0.8, durationSeconds: 3600, chargeC: 100, signalValue: 0.05, signalValues: [0.05] }, template),
      experimentId: "20260823-03",
    };
    const html = renderDetail(record);
    expect(html).toContain("实验编号");
    expect(html).toContain("20260823-03");
    expect(html).toContain("推荐文件名");
    expect(html).toContain("Bi-Ce_1-1_-0.8V_Oxime_20260823-03");
    expect(html).toContain('aria-label="复制实验编号"');
    expect(html).toContain('aria-label="复制推荐文件名"');
  });
});


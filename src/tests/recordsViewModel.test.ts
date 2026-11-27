import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { calculateExperiment } from "@/src/calculations";
import type { RecordFilterState } from "@/src/features/experiments/filters";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import type { ExperimentInput, ExperimentRecord } from "@/src/types/domain";
import { RecordCard } from "@/src/ui/pages/RecordsPage";
import { buildRecordsViewModel } from "@/src/viewmodels/recordsViewModel";

const template = defaultTemplates[0];
const curve = defaultStandardCurves[0];

const defaultFilters: RecordFilterState = {
  query: "",
  materialName: "",
  reactionTemplateId: "all",
  timeFilter: "all",
  customStart: "",
  customEnd: "",
  sort: "createdDesc",
  quickFilter: "all",
  showTrash: false,
};

function makeRecord(
  id: string,
  patch: Partial<ExperimentRecord> & { catalystName: string; createdAt: string },
): ExperimentRecord {
  const input: ExperimentInput = {
    reactionTemplateId: patch.reactionTemplateId ?? template.id,
    catalystName: patch.catalystName,
    potentialV: patch.potentialV ?? -1.2,
    durationSeconds: 5400,
    chargeC: 320,
    signalValue: 0.426,
  };
  const result = calculateExperiment({ input, template, standardCurve: curve });
  if (!result || input.potentialV === null || input.durationSeconds === null || input.chargeC === null || input.signalValue === null) {
    throw new Error("invalid fixture");
  }
  const baseRecord: ExperimentRecord = {
    id,
    reactionTemplateId: input.reactionTemplateId,
    reactionTemplateName: template.name,
    catalystName: input.catalystName,
    potentialV: input.potentialV,
    durationSeconds: input.durationSeconds,
    chargeC: input.chargeC,
    signalValue: input.signalValue,
    signalType: template.signalType,
    createdAt: patch.createdAt,
    updatedAt: patch.createdAt,
    status: "normal",
    anomalyFlags: [],
    deletedAt: null,
    inputSnapshot: input,
    parameterSnapshot: { template, standardCurve: curve },
    resultSnapshot: result,
    revisionCount: 0,
  };
  return { ...baseRecord, ...patch };
}

const records = [
  makeRecord("a", {
    catalystName: "Bi-CeOx",
    createdAt: "2026-07-29T08:00:00.000Z",
    potentialV: -1.4,
  }),
  makeRecord("b", {
    catalystName: "Cu/N-C",
    createdAt: "2026-07-30T08:00:00.000Z",
    potentialV: -1,
    status: "needsReview",
    revisionCount: 1,
  }),
  makeRecord("c", {
    catalystName: "Bi-CeOx",
    reactionTemplateId: "no2-to-nh3",
    reactionTemplateName: "亚硝酸根还原制氨",
    createdAt: "2026-07-28T08:00:00.000Z",
    potentialV: -1.2,
  }),
];

function build(filters: RecordFilterState) {
  return buildRecordsViewModel({
    records,
    filters,
    templates: defaultTemplates,
    now: new Date("2026-07-31T12:00:00.000Z"),
  });
}

describe("records view model", () => {
  it("returns the complete default list in current default order", () => {
    const model = build(defaultFilters);
    expect(model.items.map((item) => item.id)).toEqual(["b", "a", "c"]);
    expect(model.recordCount).toBe(3);
    expect(model.recordCountLabel).toBe("共 3 条记录");
    expect(model.hasActiveFilters).toBe(false);
    expect(model.emptyState).toBeNull();
    expect(model.filterSummary).toMatchObject({
      materialDisplayLabel: "全部材料",
      reactionDisplayLabel: "全部反应",
      timeDisplayLabel: "全部时间",
      sortDisplayLabel: "最新记录优先",
    });
  });

  it("filters by the exact shared material", () => {
    const model = build({ ...defaultFilters, materialName: "Bi-CeOx" });
    expect(model.items.map((item) => item.id)).toEqual(["a", "c"]);
    expect(model.materialOptions.find((item) => item.name === "Bi-CeOx")?.count).toBe(2);
  });

  it("filters by reaction", () => {
    const model = build({ ...defaultFilters, reactionTemplateId: "no2-to-nh3" });
    expect(model.items.map((item) => item.id)).toEqual(["c"]);
    expect(model.filterSummary.reactionLabel).toBe("NO₂⁻ → NH₃");
    expect(model.filterSummary.reactionDisplayLabel).toBe("NO₂⁻ → NH₃");
  });

  it("maps selected filter values to compact display labels", () => {
    const model = build({
      ...defaultFilters,
      materialName: "Bi-CeOx",
      reactionTemplateId: "no2-to-nh3",
      timeFilter: "custom",
      customStart: "2026-07-01",
      customEnd: "2026-07-22",
      sort: "feDesc",
    });

    expect(model.filterSummary).toMatchObject({
      materialDisplayLabel: "Bi-CeOx",
      reactionDisplayLabel: "NO₂⁻ → NH₃",
      timeDisplayLabel: "07/01–07/22",
      sortDisplayLabel: "FE 从高到低",
    });
  });

  it("preserves AND semantics for combined material, reaction and status filters", () => {
    const model = build({
      ...defaultFilters,
      materialName: "Cu/N-C",
      reactionTemplateId: "no3-to-nh3",
      quickFilter: "needsReview",
    });
    expect(model.items.map((item) => item.id)).toEqual(["b"]);
    expect(model.items[0]).toMatchObject({
      id: "b",
      needsReview: true,
      modified: true,
      statusLabel: "需检查",
    });
  });

  it("preserves the selected sort order", () => {
    const ascending = build({ ...defaultFilters, sort: "potentialAsc" });
    const descending = build({ ...defaultFilters, sort: "potentialDesc" });
    expect(ascending.items.map((item) => item.id)).toEqual(["a", "c", "b"]);
    expect(descending.items.map((item) => item.id)).toEqual(["b", "c", "a"]);
  });

  it("maps an active-filter empty state without losing record action identity", () => {
    const empty = build({ ...defaultFilters, materialName: "missing" });
    expect(empty).toMatchObject({
      recordCount: 0,
      emptyState: "没有符合当前条件的实验记录",
      hasActiveFilters: true,
    });

    const populated = build(defaultFilters);
    expect(populated.items[0].record).toBe(records[1]);
    expect(populated.items[0].id).toBe(records[1].id);
  });

  it("maps list display fields without exposing detail-only sections", () => {
    const item = build(defaultFilters).items.find((entry) => entry.id === "a")!;
    expect(item).toMatchObject({
      catalystName: "Bi-CeOx",
      reactionLabel: "NO₃⁻ → NH₃",
      conditionMeta: "-1.4 V · 320 C · 5400 s",
      detection: {
        label: "NH₃ 吸光度",
        value: "0.4260 · n=1",
      },
      primaryResult: {
        productLabel: "NH₃",
      },
      deleted: false,
    });
    expect(item).not.toHaveProperty("parameterSections");
    expect(item).not.toHaveProperty("revisionRows");
  });

  it("renders only the frozen collapsed summary fields", () => {
    const item = build(defaultFilters).items.find((entry) => entry.id === "a")!;
    const html = renderToStaticMarkup(
      createElement(RecordCard, {
        item,
        onOpen: () => undefined,
        onDelete: () => undefined,
        onRestore: () => undefined,
      }),
    );

    expect(html).toContain("Bi-CeOx");
    expect(html).toContain("需检查");
    expect(html).toContain("NO₃⁻ → NH₃");
    expect(html).toContain("-1.4 V · 320 C · 5400 s");
    expect(html).toContain("NH₃ 吸光度");
    expect(html).toContain("NH₃ FE");
    expect(html).toContain("NH₃ Yield");
    expect(html).toContain(item.createdAtLabel);
    expect(html).toContain("5400 s");
    expect(html).not.toContain("NO₂⁻ FE");
    expect(html).not.toContain("已检测产物 FE 合计");
    expect(html).not.toContain("已修改");
  });

  it("codes each collapsed result with its reaction template color", () => {
    const ammonia = build(defaultFilters).items.find((entry) => entry.id === "a")!;
    const oximeTemplate = defaultTemplates.find((item) => item.id === "no3-to-oxime")!;
    const oximeRecord = makeRecord("oxime-color", {
      catalystName: "Oxime color",
      createdAt: "2026-07-30T10:00:00.000Z",
      reactionTemplateId: oximeTemplate.id,
      reactionTemplateName: oximeTemplate.name,
      parameterSnapshot: { template: oximeTemplate, standardCurve: curve },
    });
    const oxime = buildRecordsViewModel({ records: [oximeRecord], filters: defaultFilters, templates: defaultTemplates }).items[0];
    const render = (item: typeof ammonia) => renderToStaticMarkup(createElement(RecordCard, {
      item,
      onOpen: () => undefined,
      onDelete: () => undefined,
      onRestore: () => undefined,
    }));

    expect(ammonia.reactionAccentColor).not.toBe(oxime.reactionAccentColor);
    expect(render(ammonia)).toContain(`--record-template-color:${ammonia.reactionAccentColor}`);
    expect(render(oxime)).toContain(`--record-template-color:${oxime.reactionAccentColor}`);
  });

  it("keeps stable FE and Yield fallbacks when primary results are missing", () => {
    const missing = makeRecord("missing-result", {
      catalystName: "Missing result",
      createdAt: "2026-07-30T10:00:00.000Z",
      resultSnapshot: undefined,
      resultSummary: undefined,
    });
    const item = buildRecordsViewModel({ records: [missing], filters: defaultFilters, templates: defaultTemplates }).items[0];

    expect(item.primaryResult).toMatchObject({ feValue: "—", yieldValue: "—", yieldUnit: "" });
  });

  it("always resolves the collapsed result from the reaction primary product", () => {
    const primary = makeRecord("multiple-products", {
      catalystName: "Multiple products",
      createdAt: "2026-07-30T10:00:00.000Z",
      nitriteByproduct: {
        resultSummary: {
          faradaicEfficiencyMean: 99,
          faradaicEfficiencySD: 1,
          detectedProductsTotalFE: 100,
        },
      } as NonNullable<ExperimentRecord["nitriteByproduct"]>,
    });
    const item = buildRecordsViewModel({ records: [primary], filters: defaultFilters, templates: defaultTemplates }).items[0];

    expect(item.primaryResult.productLabel).toBe("NH₃");
    expect(item.primaryResult.feValue).not.toContain("99.00%");
    expect(JSON.stringify(item)).not.toContain("已检测产物 FE 合计");
  });
});

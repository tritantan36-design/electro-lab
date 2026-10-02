import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { calculateExperiment } from "@/src/calculations";
import {
  DEFAULT_OXIME_ELECTROLYTE_TEMPLATES,
  DEFAULT_OXIME_ELECTROLYTES,
  ELECTROLYTE_TEMPLATE_GROUPS,
  defaultReactionElectrolyteTemplates,
  defaultOximeElectrolyte,
  electrolyteTemplatesForReaction,
  normalizeElectrolyte,
  normalizeElectrolyteTemplates,
  normalizeReactionElectrolyteTemplates,
  recordElectrolyte,
} from "@/src/features/experiments/electrolytes";
import {
  buildInsightElectrolyteOptions,
  normalizeElectrolyteKey,
  recordMatchesElectrolyteKey,
} from "@/src/features/insights/electrolyteFilter";
import { createBackupPayload, validateBackup } from "@/src/features/backup/backup";
import { buildRecordExportRows, RECORD_EXPORT_HEADERS } from "@/src/features/export/recordsExport";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import type { ExperimentInput, ExperimentRecord, ReactionTemplate } from "@/src/types/domain";
import { buildInsightsViewModel } from "@/src/viewmodels/insightsViewModel";
import { buildRecordDetailViewModel } from "@/src/viewmodels/recordDetailViewModel";
import { buildRecordsViewModel } from "@/src/viewmodels/recordsViewModel";
import { RecordCard } from "@/src/ui/pages/RecordsPage";

const oximeTemplate = defaultTemplates.find((item) => item.id === "no3-to-oxime")!;
const ammoniaTemplate = defaultTemplates.find((item) => item.id === "no3-to-nh3")!;

function recordFor(template: ReactionTemplate, id: string, electrolyte?: string): ExperimentRecord {
  const curve = defaultStandardCurves.find((item) => item.id === template.standardCurveId)!;
  const signalValue = template.product === "oxime" ? 0.08748 : 0.2;
  const input: ExperimentInput = {
    reactionTemplateId: template.id,
    catalystName: "Bi-CeOx",
    potentialV: -0.8,
    durationSeconds: 3600,
    chargeC: 120,
    signalValues: [signalValue],
    signalValue,
    experimentalConditions: template.product === "oxime" ? { electrolyte } : {},
  };
  const result = calculateExperiment({ input, template, standardCurve: curve })!;
  return {
    id,
    reactionTemplateId: template.id,
    reactionTemplateName: template.name,
    catalystName: input.catalystName,
    potentialV: input.potentialV!,
    durationSeconds: input.durationSeconds!,
    chargeC: input.chargeC!,
    signalValues: [signalValue],
    signalValue,
    signalType: template.signalType,
    createdAt: "2026-08-23T08:00:00.000Z",
    updatedAt: "2026-08-23T08:00:00.000Z",
    status: "normal",
    anomalyFlags: [],
    deletedAt: null,
    experimentalConditions: input.experimentalConditions,
    inputSnapshot: input,
    parameterSnapshot: { template, standardCurve: curve },
    resultSnapshot: result,
    revisionCount: 0,
  };
}

const filters = {
  query: "",
  materialName: "",
  reactionTemplateId: "all",
  timeFilter: "all" as const,
  customStart: "",
  customEnd: "",
  sort: "createdDesc" as const,
  quickFilter: "all" as const,
  showTrash: false,
};

describe("Phase 5B Oxime electrolyte metadata", () => {
  it("offers exactly four defaults plus free-text normalization without parsing", () => {
    expect(DEFAULT_OXIME_ELECTROLYTES).toHaveLength(4);
    expect(DEFAULT_OXIME_ELECTROLYTES).toContain("0.5 M K₂CO₃ + 0.02 M KNO₃ + 60 μL CYC");
    expect(normalizeElectrolyte("  custom Na+ / OH- condition  ")).toBe("custom Na+ / OH- condition");
    expect(normalizeElectrolyte("   ")).toBeUndefined();
  });

  it("splits editable masters by Oxime reaction while migrating legacy edits", () => {
    const edited = structuredClone(DEFAULT_OXIME_ELECTROLYTE_TEMPLATES);
    edited[1].name = "快速筛选条件";
    edited[1].text = "0.5 M NaOH + 0.3 M NaNO₂ + 60 μL CYC";
    const normalized = normalizeElectrolyteTemplates(edited);
    const migrated = normalizeReactionElectrolyteTemplates(null, edited);

    expect(normalized).toHaveLength(4);
    expect(normalized[1]).toEqual({
      id: "oxime-electrolyte-2",
      name: "快速筛选条件",
      text: "0.5 M NaOH + 0.3 M NaNO₂ + 60 μL CYC",
    });
    expect(defaultOximeElectrolyte(normalized)).toBe(normalized[1].text);
    expect(normalizeElectrolyteTemplates([{ id: "broken" }])).toEqual(DEFAULT_OXIME_ELECTROLYTE_TEMPLATES);
    expect(migrated["no2-to-oxime"][1]).toEqual(normalized[1]);
    expect(migrated["no3-to-oxime"][1]).toEqual(normalized[1]);
    expect(electrolyteTemplatesForReaction(migrated, "no2-to-nh3")).toEqual([]);
    expect(ELECTROLYTE_TEMPLATE_GROUPS.filter((group) => group.enabled).map((group) => group.reactionTemplateId)).toEqual(["no2-to-oxime", "no3-to-oxime", "no2-to-nh3", "no3-to-nh3"]);
  });

  it("keeps a saved actual condition unchanged after its source master template is edited", () => {
    const original = DEFAULT_OXIME_ELECTROLYTE_TEMPLATES[1].text;
    const saved = recordFor(oximeTemplate, "historical", original);
    const edited = structuredClone(DEFAULT_OXIME_ELECTROLYTE_TEMPLATES);
    edited[1].text = "0.5 M NaOH + 0.3 M NaNO₂ + 60 μL CYC";

    expect(normalizeElectrolyteTemplates(edited)[1].text).not.toBe(original);
    expect(recordElectrolyte(saved)).toBe(original);
  });

  it("shows saved Oxime conditions while keeping legacy ammonia without conditions blank", () => {
    const electrolyte = DEFAULT_OXIME_ELECTROLYTES[0];
    const oxime = recordFor(oximeTemplate, "oxime", electrolyte);
    const ammonia = recordFor(ammoniaTemplate, "ammonia", electrolyte);
    const model = buildRecordsViewModel({ records: [oxime, ammonia], filters, templates: defaultTemplates });
    expect(model.items.find((item) => item.id === "oxime")?.conditionMeta).toBe("-0.8 V · 120 C · 3600 s");
    expect(model.items.find((item) => item.id === "oxime")?.electrolyteMeta).toBe(electrolyte);
    expect(model.items.find((item) => item.id === "ammonia")?.conditionMeta).toBe("-0.8 V · 120 C · 3600 s");
    expect(model.items.find((item) => item.id === "ammonia")?.electrolyteMeta).toBeNull();
    const item = model.items.find((entry) => entry.id === "oxime")!;
    const html = renderToStaticMarkup(createElement(RecordCard, {
      item,
      onOpen: () => undefined,
      onDelete: () => undefined,
      onRestore: () => undefined,
    }));
    expect(html).toContain(`<div class="record-condition">-0.8 V · 120 C · 3600 s</div><div class="record-electrolyte">${electrolyte}</div>`);
    expect(buildRecordDetailViewModel(oxime).metaRows).toContainEqual({ label: "电解液", value: electrolyte });
    expect(buildRecordDetailViewModel(ammonia).metaRows.some((row) => row.label === "电解液")).toBe(false);
  });

  it("filters Oxime insights by the exact condition and reports condition count", () => {
    const first = recordFor(oximeTemplate, "first", DEFAULT_OXIME_ELECTROLYTES[0]);
    const second = { ...recordFor(oximeTemplate, "second", DEFAULT_OXIME_ELECTROLYTES[1]), createdAt: "2026-08-24T08:00:00.000Z" };
    const model = buildInsightsViewModel({
      records: [first, second],
      templates: defaultTemplates,
      filters: { catalystName: "", reactionTemplateId: oximeTemplate.id, timeRange: "all", customStart: "", customEnd: "", electrolyte: DEFAULT_OXIME_ELECTROLYTES[1] },
    });
    expect(model.filteredRecords.map((record) => record.id)).toEqual(["second"]);
    expect(model.comparisonContext.electrolyteConditionCount).toBe(1);
    expect(buildInsightElectrolyteOptions([first, second], DEFAULT_OXIME_ELECTROLYTE_TEMPLATES).map((option) => option.label)).toEqual(DEFAULT_OXIME_ELECTROLYTES);
  });

  it("exports and backs up the metadata while leaving ammonia blank", () => {
    const electrolyte = DEFAULT_OXIME_ELECTROLYTES[2];
    const oxime = recordFor(oximeTemplate, "oxime", electrolyte);
    const ammonia = recordFor(ammoniaTemplate, "ammonia");
    const electrolyteIndex = RECORD_EXPORT_HEADERS.indexOf("Electrolyte");
    const rows = buildRecordExportRows([oxime, ammonia]);
    expect(rows[0][electrolyteIndex]).toBe(electrolyte);
    expect(rows[1][electrolyteIndex]).toBe("");

    const payload = createBackupPayload({
      appVersion: "test",
      versionCode: 1,
      buildId: "phase5b",
      records: [oxime],
      curves: structuredClone(defaultStandardCurves),
      revisions: [],
      templates: structuredClone(defaultTemplates),
      settings: { reactionElectrolyteTemplates: defaultReactionElectrolyteTemplates() },
    });
    const restored = validateBackup(JSON.parse(JSON.stringify(payload)));
    expect(restored.ok).toBe(true);
    expect(recordElectrolyte(restored.payload!.data.experiments[0])).toBe(electrolyte);
    expect(restored.payload!.data.settings.reactionElectrolyteTemplates).toEqual(defaultReactionElectrolyteTemplates());
  });
});

describe("Oxime Insights electrolyte filter normalization", () => {
  it("A: treats subscript and ASCII chemical digits as one key", () => {
    expect(normalizeElectrolyteKey("0.5 M K₂CO₃ + 0.02 M KNO₃"))
      .toBe(normalizeElectrolyteKey("0.5 M K2CO3 + 0.02 M KNO3"));
  });

  it("B: treats μL, µL, and uL as one key", () => {
    const expected = normalizeElectrolyteKey("60 μL CYC");
    expect(normalizeElectrolyteKey("60 µL CYC")).toBe(expected);
    expect(normalizeElectrolyteKey("60 uL CYC")).toBe(expected);
  });

  it("C: ignores redundant whitespace and plus-sign spacing", () => {
    const expected = normalizeElectrolyteKey("1 M NaOH + 0.1 M NaNO₂ + 60 μL CYC");
    expect(normalizeElectrolyteKey("  1 M  NaOH+0.1 M NaNO2  +60 uL CYC  ")).toBe(expected);
  });

  it("D: deduplicates equivalent history and prefers the current Settings label", () => {
    const template = DEFAULT_OXIME_ELECTROLYTE_TEMPLATES[0];
    const asciiHistory = recordFor(oximeTemplate, "historical-ascii", "1 M NaOH+0.1 M NaNO2+60 uL CYC");
    const formattedHistory = recordFor(oximeTemplate, "historical-formatted", "1 M NaOH + 0.1 M NaNO₂ + 60 μL CYC");
    const options = buildInsightElectrolyteOptions([asciiHistory, formattedHistory], [template]);

    expect(options).toEqual([{ value: normalizeElectrolyteKey(template.text), label: template.text }]);
    expect(recordElectrolyte(asciiHistory)).toBe("1 M NaOH+0.1 M NaNO2+60 uL CYC");
    expect(recordElectrolyte(formattedHistory)).toBe("1 M NaOH + 0.1 M NaNO₂ + 60 μL CYC");
  });

  it("E: matches a selected normalized group against equivalent historical text", () => {
    const asciiHistory = recordFor(oximeTemplate, "matching-ascii", "0.5 M K2CO3+0.02 M KNO3+60 uL CYC");
    const formattedHistory = recordFor(oximeTemplate, "matching-formatted", "0.5 M K₂CO₃ + 0.02 M KNO₃ + 60 μL CYC");
    const selected = "0.5 M K₂CO₃ + 0.02 M KNO₃ + 60 μL CYC";

    expect(recordMatchesElectrolyteKey(asciiHistory, selected)).toBe(true);
    expect(recordMatchesElectrolyteKey(formattedHistory, selected)).toBe(true);
    const model = buildInsightsViewModel({
      records: [asciiHistory, formattedHistory],
      templates: defaultTemplates,
      filters: { catalystName: "", reactionTemplateId: oximeTemplate.id, timeRange: "all", customStart: "", customEnd: "", electrolyte: selected },
    });
    expect(model.filteredRecords.map((record) => record.id)).toEqual(["matching-ascii", "matching-formatted"]);
    expect(model.comparisonContext.electrolyteConditionCount).toBe(1);
  });

  it("F: keeps genuinely different concentrations in separate groups", () => {
    const first = recordFor(oximeTemplate, "concentration-a", "0.5 M NaOH + 0.1 M NaNO₂ + 60 μL CYC");
    const second = recordFor(oximeTemplate, "concentration-b", "0.5 M NaOH + 0.2 M NaNO₂ + 60 μL CYC");
    const options = buildInsightElectrolyteOptions([first, second]);

    expect(options).toHaveLength(2);
    expect(options[0].value).not.toBe(options[1].value);
  });
});

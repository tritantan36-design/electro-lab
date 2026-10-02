import { afterEach, describe, expect, it, vi } from "vitest";
import { createDateTimeFormatter, formatDateTime } from "@/src/utils/format";
import { createRecordNormalizer } from "@/src/utils/recordDerivation";
import { normalizeLegacyRecord } from "@/src/calculations/replicates";
import { buildMaterialInsight } from "@/src/features/insights/material";
import { insightFixtures } from "@/src/tests/fixtures/phase7eData";
import { applyRecordFilters, type RecordFilterState } from "@/src/features/experiments/filters";
import { buildRecordsViewModel } from "@/src/viewmodels/recordsViewModel";
import { defaultTemplates } from "@/src/features/templates/templates";
import * as replicates from "@/src/calculations/replicates";
import { buildInsightsViewModel } from "@/src/viewmodels/insightsViewModel";

const originalTimezone = process.env.TZ;
afterEach(() => {
  vi.restoreAllMocks();
  if (originalTimezone === undefined) delete process.env.TZ;
  else process.env.TZ = originalTimezone;
});

it("normalizes each original record at most once in Records and Insights builds", () => {
  const records = insightFixtures();
  const spy = vi.spyOn(replicates, "normalizeLegacyRecord");
  const filters: RecordFilterState = { query: "", materialName: "", reactionTemplateId: "all", timeFilter: "all",
    customStart: "", customEnd: "", sort: "feDesc", quickFilter: "all", showTrash: false };
  buildRecordsViewModel({ records, filters, templates: defaultTemplates });
  expect(spy).toHaveBeenCalledTimes(records.length);
  expect(new Set(spy.mock.calls.map(([record]) => record)).size).toBe(records.length);
  spy.mockClear();
  const before = structuredClone(records);
  buildInsightsViewModel({ records, templates: defaultTemplates, now: new Date("2026-10-01"),
    filters: { catalystName: "", reactionTemplateId: records[0].reactionTemplateId, timeRange: "all", customStart: "", customEnd: "" } });
  expect(spy).toHaveBeenCalledTimes(records.length);
  expect(new Set(spy.mock.calls.map(([record]) => record)).size).toBe(records.length);
  expect(records).toEqual(before);
});

it("Records preserves every sort, tie order and original record references", () => {
  const records = insightFixtures();
  records[1].resultSummary = undefined;
  records.push({ ...records[0], id: "tie" });
  const before = structuredClone(records);
  const filters: RecordFilterState = { query: "", materialName: "", reactionTemplateId: "all",
    timeFilter: "all", customStart: "", customEnd: "", sort: "createdDesc", quickFilter: "all", showTrash: false };
  for (const sort of ["createdDesc", "createdAsc", "potentialAsc", "potentialDesc", "feAsc", "feDesc", "yieldAsc", "yieldDesc"] as const) {
    const state = { ...filters, sort };
    const expected = applyRecordFilters(records, state, new Date(), normalizeLegacyRecord);
    const actual = buildRecordsViewModel({ records, filters: state, templates: defaultTemplates });
    expect(actual.filteredRecords).toEqual(expected);
    actual.items.forEach((item, index) => expect(item.record).toBe(expected[index]));
  }
  expect(records).toEqual(before);
});

describe("7J derivation-local compatibility reuse", () => {
  it("retains current and legacy fields without mutating records or snapshots", () => {
    const records = insightFixtures();
    const legacy = structuredClone(records[0]);
    delete legacy.resultSummary;
    delete legacy.signalValues;
    delete legacy.testMode;
    delete legacy.inputSnapshot.testMode;
    legacy.signalValue = 0.2;
    legacy.parameterSnapshot.template = { ...legacy.parameterSnapshot.template, id: "old-oxime-template" };
    records.push(legacy);
    const before = structuredClone(records);
    const freeze = (value: unknown): void => {
      if (value && typeof value === "object") {
        Object.values(value).forEach(freeze);
        Object.freeze(value);
      }
    };
    freeze(records);
    const normalize = createRecordNormalizer();
    for (const record of records) {
      expect(normalize(record)).toEqual(normalizeLegacyRecord(record));
      expect(normalize(record)).toBe(normalize(record));
      expect(normalize(normalize(record))).toBe(normalize(record));
    }
    expect(records).toEqual(before);
    const params = { records, templates: [records[0].parameterSnapshot.template], catalystName: "all",
      reactionTemplateId: "all", range: { start: new Date(0), end: new Date("2027-01-01") } };
    expect(buildMaterialInsight(params)).toEqual(buildMaterialInsight(params, normalizeLegacyRecord));
    expect(buildMaterialInsight(params).records[0]).toBe(records[0]);
  });
  it("does not reuse by ID or across save, restore, and revision derivations", () => {
    const record = insightFixtures()[0];
    const normalize = createRecordNormalizer();
    const first = normalize(record);
    const restored = structuredClone(record);
    restored.resultSummary!.faradaicEfficiencyMean = 99;
    expect(normalize(restored).resultSummary!.faradaicEfficiencyMean).toBe(99);
    expect(normalize(restored)).not.toBe(first);
    record.signalValues = [0.8];
    record.revisionCount += 1;
    expect(createRecordNormalizer()(record)).toEqual(normalizeLegacyRecord(record));
    expect(createRecordNormalizer()(record)).not.toBe(first);
  });
});
const timestamps = [
  "2026-07-01T00:00:00.000Z", "2026-01-01T00:00:00.000Z",
  "2026-02-28T23:59:59.999Z", "2026-12-31T23:59:59.999Z",
  "2026-03-08T09:59:00Z", "2026-03-08T10:01:00Z",
  "2026-11-01T08:59:00Z", "2026-11-01T09:01:00Z",
  "not-a-date", "",
];
describe("7J derivation-local date formatter", () => {
  it.each(["Asia/Shanghai", "America/Los_Angeles", "UTC"])("matches the old formatter in %s, including DST and invalid dates", (timezone) => {
    process.env.TZ = timezone;
    const format = createDateTimeFormatter();
    for (const timestamp of timestamps) {
      expect(format(timestamp)).toBe(formatDateTime(timestamp));
      expect(format(timestamp)).toBe(formatDateTime(timestamp));
    }
  });
  it("rebuilds the default timezone on the next derivation", () => {
    process.env.TZ = "Asia/Shanghai";
    const first = createDateTimeFormatter();
    const before = first(timestamps[0]);
    process.env.TZ = "America/Los_Angeles";
    const next = createDateTimeFormatter();
    expect(next(timestamps[0])).toBe(formatDateTime(timestamps[0]));
    expect(next(timestamps[0])).not.toBe(before);
  });
});

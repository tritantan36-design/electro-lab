import { createRecordNormalizer } from "@/src/utils/recordDerivation";
import type { ExperimentRecord } from "@/src/types/domain";

export type RecordTimeFilter =
  | "all"
  | "today"
  | "last7"
  | "last30"
  | "thisMonth"
  | "lastMonth"
  | "thisYear"
  | "custom";

export type RecordSortKey =
  | "createdDesc"
  | "createdAsc"
  | "potentialAsc"
  | "potentialDesc"
  | "feDesc"
  | "feAsc"
  | "yieldDesc"
  | "yieldAsc";

export interface RecordFilterState {
  query: string;
  materialName: string;
  reactionTemplateId: string;
  timeFilter: RecordTimeFilter;
  customStart: string;
  customEnd: string;
  sort: RecordSortKey;
  quickFilter: "all" | "needsReview" | "modified";
  showTrash: boolean;
}

export interface RecordDateRange {
  start: Date;
  end: Date;
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function endOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
}

export function buildRecordDateRange(
  filter: RecordTimeFilter,
  now = new Date(),
  custom?: { start?: string; end?: string },
): RecordDateRange | null {
  if (filter === "all") return null;
  if (filter === "today") return { start: startOfDay(now), end: endOfDay(now) };
  if (filter === "last7") {
    const start = startOfDay(now);
    start.setDate(start.getDate() - 6);
    return { start, end: endOfDay(now) };
  }
  if (filter === "last30") {
    const start = startOfDay(now);
    start.setDate(start.getDate() - 29);
    return { start, end: endOfDay(now) };
  }
  if (filter === "thisMonth") {
    return { start: new Date(now.getFullYear(), now.getMonth(), 1), end: endOfDay(now) };
  }
  if (filter === "lastMonth") {
    return {
      start: new Date(now.getFullYear(), now.getMonth() - 1, 1),
      end: new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999),
    };
  }
  if (filter === "thisYear") {
    return { start: new Date(now.getFullYear(), 0, 1), end: endOfDay(now) };
  }
  if (custom?.start && custom.end) {
    return {
      start: new Date(`${custom.start}T00:00:00.000`),
      end: new Date(`${custom.end}T23:59:59.999`),
    };
  }
  return null;
}

export function applyRecordFilters(
  records: ExperimentRecord[],
  state: RecordFilterState,
  now = new Date(),
  normalize = createRecordNormalizer(),
  needsReview: (record: ExperimentRecord) => boolean = (record) => record.status === "needsReview",
): ExperimentRecord[] {
  const query = state.query.trim().toLowerCase();
  const dateRange = buildRecordDateRange(state.timeFilter, now, {
    start: state.customStart,
    end: state.customEnd,
  });
  return records
    .filter((record) => (state.showTrash ? Boolean(record.deletedAt) : !record.deletedAt))
    .filter((record) => state.reactionTemplateId === "all" || record.reactionTemplateId === state.reactionTemplateId)
    .filter((record) => !state.materialName || record.catalystName === state.materialName)
    .filter((record) =>
      state.quickFilter === "all"
        ? true
        : state.quickFilter === "needsReview"
          ? needsReview(record)
          : record.revisionCount > 0,
    )
    .filter((record) => record.catalystName.toLowerCase().includes(query))
    .filter((record) => {
      if (!dateRange) return true;
      const created = new Date(record.createdAt);
      return created >= dateRange.start && created <= dateRange.end;
    })
    .sort((a, b) => {
      const resultSummary = (record: ExperimentRecord) => normalize(record).resultSummary;
      const sortableValue = (value: number | undefined, direction: "asc" | "desc") => {
        if (value === undefined || !Number.isFinite(value)) return direction === "asc" ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
        return value;
      };
      if (state.sort === "createdAsc") return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      if (state.sort === "potentialAsc") return a.potentialV - b.potentialV;
      if (state.sort === "potentialDesc") return b.potentialV - a.potentialV;
      if (state.sort === "feDesc") {
        return (
          sortableValue(resultSummary(b)?.faradaicEfficiencyMean, "desc") -
          sortableValue(resultSummary(a)?.faradaicEfficiencyMean, "desc")
        );
      }
      if (state.sort === "feAsc") {
        return (
          sortableValue(resultSummary(a)?.faradaicEfficiencyMean, "asc") -
          sortableValue(resultSummary(b)?.faradaicEfficiencyMean, "asc")
        );
      }
      if (state.sort === "yieldDesc") {
        return (
          sortableValue(resultSummary(b)?.yieldRateMean, "desc") -
          sortableValue(resultSummary(a)?.yieldRateMean, "desc")
        );
      }
      if (state.sort === "yieldAsc") {
        return (
          sortableValue(resultSummary(a)?.yieldRateMean, "asc") -
          sortableValue(resultSummary(b)?.yieldRateMean, "asc")
        );
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
}

export function hasActiveRecordFilters(state: RecordFilterState): boolean {
  return (
    state.reactionTemplateId !== "all" ||
    state.timeFilter !== "all" ||
    state.sort !== "createdDesc" ||
    state.quickFilter !== "all" ||
    state.materialName !== "" ||
    state.query.trim() !== ""
  );
}

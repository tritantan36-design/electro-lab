import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const pageSource = readFileSync("src/ui/pages/InsightsPage.tsx", "utf8");
const viewModelSource = readFileSync("src/viewmodels/insightsViewModel.ts", "utf8");
const detailsSource = readFileSync("src/ui/shared/InsightPotentialDetails.tsx", "utf8");

describe("Phase 3G Insights traceability contracts", () => {
  it("keeps the final information hierarchy without monthly or experiment-count modules", () => {
    const filters = pageSource.indexOf("insight-filter-panel");
    const comparison = pageSource.indexOf("<ComparisonContext");
    const summary = pageSource.indexOf("<InsightsSummary");
    const core = pageSource.indexOf('aria-label="核心分析"');
    expect([filters, comparison, summary, core].every((index) => index >= 0)).toBe(true);
    expect(filters).toBeLessThan(comparison);
    expect(comparison).toBeLessThan(summary);
    expect(summary).toBeLessThan(core);
    expect(pageSource).not.toContain("RawRecordsPanel");
    expect(pageSource).not.toContain("CalendarPanel");
    expect(viewModelSource).not.toContain("calendarRecordGroups");
    expect(pageSource).not.toContain("月度明细");
    expect(pageSource).not.toContain("实验数量图表");
    expect(pageSource).not.toContain("month-detail");
    expect(viewModelSource).not.toContain("formatMonthTitle");
    expect(viewModelSource).not.toContain("groupedRecords");
  });

  it("keeps raw records collapsed in Insights-only state and makes the whole row navigable", () => {
    expect(pageSource).toContain("const [expandedExperiments, setExpandedExperiments]");
    expect(detailsSource).toContain('className="insight-raw-record-row"');
    expect(detailsSource).toContain("onClick={() => onOpenRecord(record.id)}");
    expect(pageSource).toContain("navigation.openRecord(record)");
    expect(pageSource).toContain("useRecordDetailNavigation(lab.records)");
  });

  it("restores Insights after the shared multi-level source detail stack", () => {
    const hookSource = readFileSync("src/hooks/useRecordDetailNavigation.ts", "utf8");
    expect(hookSource).toContain("returnDepth: returnStack.length");
    expect(pageSource).toContain("navigation.returnDepth === 0");
    expect(pageSource).toContain("navigation.openSource");
    expect(pageSource).toContain("insightScrollY.current");
    expect(pageSource).toContain("window.scrollTo");
  });
});

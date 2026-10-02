import type { buildInsightsViewModel } from "@/src/viewmodels/insightsViewModel";

/** Presentation only: coverage and best-point values are supplied by the existing ViewModel. */
export function InsightCoreSummary({ summary }: { summary: ReturnType<typeof buildInsightsViewModel>["coreAnalysis"] }) {
  if (summary.mode === "all-materials") {
    return null;
  }
  return (
    <div className="insight-best-point-summary">
      {summary.bestPotentialLabel ? (
        <div className="insight-core-result-row">
          <p className="insight-best-potential"><span>最佳电位</span><strong>{summary.bestPotentialLabel}</strong></p>
          <p className="insight-best-fe">{summary.feLabel}</p>
        </div>
      ) : null}
      <p className="insight-core-coverage">{summary.coverageLabel}</p>
    </div>
  );
}

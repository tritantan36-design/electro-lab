import type { buildInsightsViewModel } from "@/src/viewmodels/insightsViewModel";

/** @deprecated 2026-10-20: the single-material pre-chart summary row is no longer mounted.
 *  The component stays as presentation-only legacy so its existing test can be retired separately. */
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
    </div>
  );
}

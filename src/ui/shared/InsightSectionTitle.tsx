import type { ReactNode } from "react";

/** Level B heading shared by Insights cards, not page or disclosure titles. */
export function InsightSectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="insights-section-title">{children}</h2>;
}

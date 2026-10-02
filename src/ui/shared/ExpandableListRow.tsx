import type { ReactNode } from "react";

/** A list owns sibling dividers; each row owns only its selected summary. */
export function ExpandableListRow({ open, onToggle, summary, children, className = "" }: {
  open: boolean;
  onToggle: (open: boolean) => void;
  summary: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return <details className={`expandable-list-row ${className}`} open={open}
    onToggle={(event) => { if (event.currentTarget === event.target) onToggle(event.currentTarget.open); }}>
    <summary className="selectable-list-summary">{summary}</summary>
    <div className="expandable-list-content">{children}</div>
  </details>;
}

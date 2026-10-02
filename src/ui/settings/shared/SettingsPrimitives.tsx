import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { useBackLayer } from "@/src/navigation/useBackLayer";

export function SettingsRow({ icon, title, detail, action }: { icon: ReactNode; title: string; detail?: string; action?: ReactNode }) {
  return <div className="settings-row"><span className="settings-icon">{icon}</span><span><strong>{title}</strong>{detail ? <em>{detail}</em> : null}</span>{action ?? <ChevronRight size={18} />}</div>;
}

export function SettingsSubpageHeader({ title, onBack, backKind = "secondary" }: { title: string; onBack: () => void; backKind?: "secondary" | "editor" }) {
  useBackLayer(backKind, onBack);
  return <div className="topbar page-header detail-topbar"><button className="icon-button small" onClick={onBack} aria-label="返回"><ChevronLeft size={22} /></button><h1 className="page-title compact-title">{title}</h1><span className="topbar-spacer" /></div>;
}

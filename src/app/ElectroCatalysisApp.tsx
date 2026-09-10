"use client";

import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Calculator,
  Plus,
  Settings,
} from "lucide-react";
import { Component, useEffect, useState, type ErrorInfo, type ReactNode } from "react";
import { Capacitor } from "@capacitor/core";
import { CalculatePage } from "@/src/ui/pages/CalculatePage";
import { RecordsPage } from "@/src/ui/pages/RecordsPage";
import { InsightsPage } from "@/src/ui/pages/InsightsPage";
import { SettingsPage } from "@/src/ui/pages/SettingsPage";
import { useElectroLab } from "@/src/hooks/useElectroLab";

type TabKey = "calculate" | "records" | "insights" | "settings";
interface AppInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

function BottomNav({ active, onChange }: { active: TabKey; onChange: (tab: TabKey) => void }) {
  const items: Array<{ key: TabKey; label: string; icon: ReactNode }> = [
    { key: "calculate", label: "计算", icon: <Calculator size={19} /> },
    { key: "records", label: "记录", icon: <BookOpen size={19} /> },
    { key: "insights", label: "洞察", icon: <BarChart3 size={19} /> },
    { key: "settings", label: "设置", icon: <Settings size={19} /> },
  ];
  return (
    <nav className="bottom-nav" aria-label="底部导航">
      {items.map((item) => (
        <button
          key={item.key}
          className={`nav-item ${active === item.key ? "active" : ""}`}
          onClick={() => onChange(item.key)}
        >
          {item.icon}
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  );
}

function StartupErrorPanel({
  message,
  onRetry,
  onClearData,
}: {
  message: string;
  onRetry?: () => void;
  onClearData?: () => void | Promise<void>;
}) {
  const diagnostic = [
    `error=${message}`,
    `time=${new Date().toISOString()}`,
    `userAgent=${typeof navigator === "undefined" ? "unknown" : navigator.userAgent}`,
  ].join("\n");
  async function copyDiagnostic() {
    try {
      await navigator.clipboard.writeText(diagnostic);
    } catch {
      return;
    }
  }
  return (
    <div className="app-shell">
      <section className="card startup-error-card">
        <div className="status-chip warn">
          <AlertTriangle size={14} />
          启动异常
        </div>
        <h1 className="page-title compact-title">应用未能正常启动</h1>
        <p className="muted-copy">这通常来自本地数据库迁移、缓存或旧版本覆盖安装后的残留数据。可以先重试；仍失败时再清除本机本应用数据。</p>
        <pre>{diagnostic}</pre>
        <div className="confirm-actions">
          {onRetry ? <button className="secondary-button" onClick={onRetry}>重试启动</button> : null}
          <button className="secondary-button" onClick={copyDiagnostic}>复制诊断</button>
          {onClearData ? <button className="primary-button" onClick={onClearData}>清除本地数据并重启</button> : null}
        </div>
      </section>
    </div>
  );
}

class ElectroLabErrorBoundary extends Component<{ children: ReactNode }, { message: string | null }> {
  state = { message: null };

  static getDerivedStateFromError(error: Error) {
    return { message: `${error.name}: ${error.message}\n${error.stack ?? ""}` };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("ElectroCatalysisApp render error", error, info.componentStack);
  }

  render() {
    if (this.state.message) {
      return <StartupErrorPanel message={this.state.message} />;
    }
    return this.props.children;
  }
}

function ElectroCatalysisAppInner() {
  const lab = useElectroLab();
  const [tab, setTab] = useState<TabKey>("calculate");
  const [toast, setToast] = useState("");
  const [installPrompt, setInstallPrompt] = useState<AppInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(() => {
    if (typeof window === "undefined") return false;
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true
    );
  });
  const [online, setOnline] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine));

  useEffect(() => {
    if (!Capacitor.isNativePlatform() && "serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js").catch((error) => {
        console.warn("PWA service worker registration failed", error);
      });
    }
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as AppInstallPromptEvent);
    };
    const handleInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
    };
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleInstalled);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 1900);
  }

  async function installApp() {
    if (!installPrompt) {
      showToast("请从浏览器菜单添加到主屏幕");
      return;
    }
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setInstalled(true);
      showToast("已开始安装");
    } else {
      showToast("已取消安装");
    }
    setInstallPrompt(null);
  }

  if (!lab.ready) {
    return (
      <div className="app-shell">
        <section className="card">
          <h1 className="page-title">实验计算</h1>
          <p className="empty-state">正在准备离线数据库...</p>
        </section>
      </div>
    );
  }

  if (lab.startupError) {
    return (
      <StartupErrorPanel
        message={lab.startupError}
        onRetry={lab.retryStartup}
        onClearData={lab.clearLocalDataAndReload}
      />
    );
  }

  return (
    <div className="app-shell">
      {tab === "calculate" ? (
        <CalculatePage
          lab={lab}
          onToast={showToast}
          onOpenRecords={() => setTab("records")}
        />
      ) : null}
      {tab === "records" ? (
        <RecordsPage lab={lab} onToast={showToast} onOpenCalculator={() => setTab("calculate")} />
      ) : null}
      {tab === "insights" ? (
        <InsightsPage lab={lab} onToast={showToast} onOpenCalculator={() => setTab("calculate")} />
      ) : null}
      {tab === "settings" ? (
        <SettingsPage
          lab={lab}
          onToast={showToast}
          installAvailable={Boolean(installPrompt)}
          installed={installed}
          online={online}
          onInstall={installApp}
        />
      ) : null}
      {toast ? <div className="toast">{toast}</div> : null}
      <BottomNav active={tab} onChange={setTab} />
      {tab !== "calculate" ? (
        <button className="floating-add" onClick={() => setTab("calculate")} aria-label="新建实验">
          <Plus size={30} />
        </button>
      ) : null}
    </div>
  );
}

export function ElectroCatalysisApp() {
  return (
    <ElectroLabErrorBoundary>
      <ElectroCatalysisAppInner />
    </ElectroLabErrorBoundary>
  );
}

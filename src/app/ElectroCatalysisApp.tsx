"use client";

import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Calculator,
  Settings,
} from "lucide-react";
import { Component, useEffect, useLayoutEffect, useRef, useState, type ErrorInfo, type ReactNode } from "react";
import { managementReturnTarget, type CalculateManagementContext } from "@/src/navigation/calculateManagement";
import { registerWebServiceWorker } from "@/src/platform/runtime";
import { startAndroidBackListener } from "@/src/platform/androidBack";
import { appBackController } from "@/src/navigation/backController";
import { CalculatePage } from "@/src/ui/pages/CalculatePage";
import { RecordsPage } from "@/src/ui/pages/RecordsPage";
import { InsightsPage } from "@/src/ui/pages/InsightsPage";
import { SettingsPage } from "@/src/ui/pages/SettingsPage";
import { subscribePersistenceNotice } from "@/src/platform/preferences";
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
  useEffect(() => startAndroidBackListener(appBackController.handle), []);
  const lab = useElectroLab();
  const [tab, setTab] = useState<TabKey>("calculate");
  const [management, setManagement] = useState<CalculateManagementContext | null>(null);
  const calculateRoot = useRef<HTMLDivElement>(null);
  const managementRoot = useRef<HTMLDivElement>(null);
  const previousManagement = useRef<CalculateManagementContext | null>(null);
  useLayoutEffect(() => {
    if (management) managementRoot.current?.querySelector<HTMLButtonElement>('button[aria-label="返回"]')?.focus();
    else if (previousManagement.current) {
      calculateRoot.current?.querySelector<HTMLButtonElement>(`[data-management-return="${managementReturnTarget(previousManagement.current)}"]`)?.focus();
    }
    previousManagement.current = management;
  }, [management]);

  const [toast, setToast] = useState("");
  useEffect(() => subscribePersistenceNotice(setToast), []);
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
    registerWebServiceWorker();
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

  async function returnFromManagement() {
    if (!management) return;
    try {
      await lab.refreshCalculationSource(management.kind);
      setManagement(null);
    } catch {
      showToast("数据源刷新失败，请重试返回；实验草稿仍保留");
    }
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
        <div ref={calculateRoot} hidden={Boolean(management)} inert={Boolean(management)}>
          <CalculatePage
            lab={lab}
            onToast={showToast}
            onOpenRecords={() => setTab("records")}
            onManage={setManagement}
          />
        </div>
      ) : null}
      {management ? (
        <div ref={managementRoot}>
          <SettingsPage lab={lab} onToast={showToast} installAvailable={Boolean(installPrompt)} installed={installed} online={online} onInstall={installApp}
            managementContext={management} onReturnCalculate={() => void returnFromManagement()} />
        </div>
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
      <BottomNav active={tab} onChange={(next) => {
        if (management && next === "calculate") { void returnFromManagement(); return; }
        setManagement(null);
        setTab(next);
      }} />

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

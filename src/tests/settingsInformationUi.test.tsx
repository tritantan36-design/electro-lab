import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { SettingsPageContent } from "@/src/ui/settings/SettingsPageContent";
import { defaultTemplates } from "@/src/features/templates/templates";
import { APP_VERSION, APP_VERSION_CODE } from "@/src/config/appMeta";
import type { useElectroLab } from "@/src/hooks/useElectroLab";

const ui = vi.hoisted(() => ({ section: "home", native: false }));
vi.mock("@/src/platform/runtime", () => ({
  isNativeRuntime: () => ui.native,
  getRuntimePlatform: () => ui.native ? "android" : "web",
}));
vi.mock("@/src/hooks/useSettingsPageState", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/src/hooks/useSettingsPageState")>();
  return { ...actual, useSettingsPageState: () => ({ ...actual.initialSettingsPageUiState, section: ui.section }) };
});

function render(installAvailable = false, installed = false) {
  const lab = { records: [], templates: defaultTemplates, curves: [], theme: "system" } as unknown as ReturnType<typeof useElectroLab>;
  return renderToStaticMarkup(<SettingsPageContent lab={lab} onToast={() => {}} onInstall={() => {}}
    installAvailable={installAvailable} installed={installed} online={false} />);
}

describe("settings information hierarchy and calculator shortcut", () => {
  beforeEach(() => { ui.section = "advanced"; ui.native = false; });

  it("keeps only actionable settings in three groups with reset last", () => {
    const html = render();
    expect(html).not.toContain("数据显示");
    expect(html).not.toContain("诊断信息");
    expect(html).toContain("显示</h2>");
    expect(html).toContain("默认参数</h2>");
    expect(html).toContain("界面与恢复</h2>");
    for (const template of defaultTemplates) expect(html).toContain(`<strong>${template.shortName}</strong>`);
    expect(html).not.toContain("不修改标准曲线、历史记录或当前草稿");
    expect(html.indexOf("重置界面偏好")).toBeGreaterThan(html.lastIndexOf(defaultTemplates.at(-1)!.shortName));
  });

  it("shows install only for an available, uninstalled Web PWA", () => {
    expect(render(true)).toContain("安装到手机");
    expect(render(false)).not.toContain("安装到手机");
    expect(render(true, true)).not.toContain("安装到手机");
    ui.native = true;
    expect(render(true)).not.toContain("安装到手机");
    expect(render(true)).not.toContain("就绪");
  });

  it("limits app information to four everyday rows without developer or runtime fields", () => {
    ui.section = "about";
    const html = render();
    expect((html.match(/class="settings-row"/g) ?? [])).toHaveLength(4);
    for (const text of ["版本", "数据存储", "更新说明", "开源许可", `${APP_VERSION} · ${APP_VERSION_CODE}`]) expect(html).toContain(text);
    for (const text of ["电催化实验数据 App", "版本 / Build", "构建信息", "运行状态", "计算与追溯", "当前离线", "Build ID"]) expect(html).not.toContain(text);
  });

  it("retains existing technical fields in a dedicated diagnostic subpage", () => {
    ui.section = "diagnostics";
    const html = render();
    for (const text of ["应用版本", "versionCode", "Build ID", "Git commit", "工作区状态", "构建时间", "计算版本", "记录 Schema", "数据库", "数据存储", "Web / PWA", "Offline"]) expect(html).toContain(text);
    ui.native = true;
    expect(render()).toContain("Android / Capacitor");
  });

  it("exposes diagnostics from home, not from advanced settings", () => {
    ui.section = "home";
    expect(render()).toContain("诊断信息");
  });

  it("removes deep calculator shortcuts without changing template/reset actions", () => {
    const app = readFileSync("src/app/ElectroCatalysisApp.tsx", "utf8");
    expect(app).not.toContain("showCalculatorShortcut");
    expect(app).not.toContain("floating-calculator");
    expect(app).toContain("<BottomNav");
    expect(app).toContain("<Calculator size={19}");
    const settings = readFileSync("src/ui/settings/SettingsPageContent.tsx", "utf8");
    expect(settings).toContain("lab.restoreTemplateDefaults(confirmAction.template.id)");
    expect(settings).toContain("lab.resetUiPreferences()");
    expect(settings).toContain("当前草稿和历史数据保持不变");
  });
  it("removes dead FAB CSS and redundant deep-page spacing", () => {
    const css = readFileSync("app/globals.css", "utf8");
    expect(css).not.toContain(".floating-calculator");
    expect(css).not.toContain(".settings-subpage-shell");
  });
});

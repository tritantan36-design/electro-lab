import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@/app/globals.css";
import { ElectroCatalysisApp } from "@/src/app/ElectroCatalysisApp";
import { runNativeWebCacheMigration } from "@/src/mobile/nativeCacheMigration";
import { installAndroidKeyboardHandling } from "@/src/platform/androidKeyboard";
import { getRuntimePlatform } from "@/src/platform/runtime";

// Apply before the first React paint, including startup/error shells.
document.documentElement.dataset.runtime = getRuntimePlatform();
installAndroidKeyboardHandling();

const root = document.getElementById("root");

if (!root) {
  throw new Error("Missing #root element");
}

void runNativeWebCacheMigration().then(() => {
  createRoot(root).render(
    <StrictMode>
      <ElectroCatalysisApp />
    </StrictMode>,
  );
});

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@/app/globals.css";
import { ElectroCatalysisApp } from "@/src/app/ElectroCatalysisApp";
import { runNativeWebCacheMigration } from "@/src/mobile/nativeCacheMigration";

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

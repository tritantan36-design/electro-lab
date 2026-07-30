import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@/app/globals.css";
import { ElectroCatalysisApp } from "@/src/app/ElectroCatalysisApp";

const root = document.getElementById("root");

if (!root) {
  throw new Error("Missing #root element");
}

createRoot(root).render(
  <StrictMode>
    <ElectroCatalysisApp />
  </StrictMode>,
);

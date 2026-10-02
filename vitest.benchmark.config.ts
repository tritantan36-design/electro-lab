import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { benchmarkProfilePlugin } from "./scripts/benchmark-profile-plugin.mjs";

export default defineConfig({
  plugins: process.env.PHASE_7I_PROFILE === "1" ? [benchmarkProfilePlugin()] : [],
  test: { environment: "node", include: ["src/benchmarks/**/*.benchmark.ts"], testTimeout: 600000 },
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
});

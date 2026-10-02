import { currentBuildIdentity, readSchemas } from "./scripts/release-metadata.mjs";
import { bundleInventory } from "./scripts/bundle-inventory.mjs";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const buildIdentity = { ...currentBuildIdentity(process.cwd(), "mobile"), ...readSchemas(process.cwd()) };

export default defineConfig({
  root: ".",
  define: {
    __BUILD_ID__: JSON.stringify(buildIdentity.buildId),
    __BUILD_TIME__: JSON.stringify(buildIdentity.buildTime),
    __COMMIT_SHA__: JSON.stringify(buildIdentity.gitCommit),
    __BUILD_DIRTY__: buildIdentity.gitDirty,
  },
  plugins: [react(), bundleInventory("mobile"), {
    name: "electro-build-provenance",
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "build-provenance.json", source: JSON.stringify(buildIdentity, null, 2) });
    },
  }],
  build: {
    outDir: "dist-mobile",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: fileURLToPath(new URL("./mobile/index.html", import.meta.url)),
      },
      output: {
        entryFileNames: "assets/[name].js",
        chunkFileNames: "assets/[name].js",
        assetFileNames: "assets/[name][extname]",
      },
    },
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
    },
  },
});

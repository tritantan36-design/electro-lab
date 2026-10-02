import { copyFile, mkdir, rm, stat } from "node:fs/promises";
import { resolve } from "node:path";

const dist = resolve("dist-mobile");
const nestedIndex = resolve(dist, "mobile/index.html");
const rootIndex = resolve(dist, "index.html");

await mkdir(dist, { recursive: true });
await copyFile(nestedIndex, rootIndex);
await rm(resolve(dist, "sw.js"), { force: true });

const requiredFiles = [
  "index.html",
  "build-provenance.json",
  "manifest.webmanifest",
  "favicon.svg",
  "icon-192.png",
  "icon-512.png",
];

for (const file of requiredFiles) {
  await stat(resolve(dist, file));
}

console.log(`Prepared Capacitor web assets in ${dist}`);

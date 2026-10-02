import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { inspectApk, findAapt } from './release-metadata.mjs';

const files = [];
function scan(path) {
  for (const entry of readdirSync(path, { withFileTypes: true })) {
    const full = join(path, entry.name);
    if (entry.isDirectory() && !entry.isSymbolicLink()) scan(full);
    else if (entry.isFile() && entry.name.endsWith('.apk')) files.push(full);
  }
}
for (const root of process.argv.slice(2)) scan(resolve(root));
const aapt = findAapt();
const artifacts = [...new Set(files)].sort().map((path) => { try { return inspectApk(path, aapt); } catch(error) { return {path, error:String(error)}; } });
const group = (key) => Object.values(Object.groupBy(artifacts.filter((a) => a.sha256), key));
const conflicts = group((a) => `${a.appVersion}-vc${a.versionCode}`).filter((g) => new Set(g.map((a) => a.sha256)).size > 1);
const duplicates = group((a) => a.sha256).filter((g) => g.length > 1);
console.log(JSON.stringify({ artifacts, conflicts, duplicates, deletionPerformed:false }, null, 2));

import { writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { makeManifest, validateManifest, inspectApk, findAapt } from './release-metadata.mjs';

// Verification sidecar only; never archive/upload/tag/sign a release.
const apkPath = resolve(process.argv[2] ?? 'android/app/build/outputs/apk/debug/app-debug.apk');
const output = resolve(process.argv[3] ?? '.release-work/DEBUG_MANIFEST.json');
if (existsSync(output)) throw new Error('Refusing to overwrite existing manifest; choose a new output path');
const identity = JSON.parse(execFileSync('tar', ['-xOf', apkPath, 'assets/public/build-provenance.json'], { encoding: 'utf8' }));
const apk = inspectApk(apkPath, findAapt());
if (!apk.debuggable) throw new Error('This helper only records debug verification artifacts');
const manifest = makeManifest(identity, apk, identity, 'debug');
const errors = validateManifest(manifest);
if (errors.length) throw new Error(errors.join('; '));
// Embedded snapshot is authoritative, not today's checkout or dist-mobile.
writeFileSync(output, JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(manifest, null, 2));

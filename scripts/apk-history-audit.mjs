import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadVerifiedStableArchives, verifyRetiredStableReceipt } from './stable-artifact.mjs';
import { findAapt, inspectApk, sha256 } from './release-metadata.mjs';
import { inspectReleaseSignature } from './release-rotation.mjs';
import { validateDeliveryReceipt } from './delivery-publication.mjs';
import { containedFile } from './verify-frozen-artifact.mjs';

// Promotion authenticates bytes; it does not retroactively change the original RC receipt.
export function classifyPromotedReceipt(receipt, manifest, file) {
  if (!['stable-reference', 'release-history'].includes(receipt.artifactRole)) throw Error('Unsupported promoted historical receipt role');
  const expected = Object.fromEntries(['appVersion', 'versionCode', 'applicationId', 'apkSha256', 'apkSize', 'certificateSha256', 'gitCommit', 'sourceSha256'].map(key => [key, manifest[key]]));
  validateDeliveryReceipt(receipt, { ...expected, artifactRole: receipt.artifactRole, signatureVerified: true, apkDebuggable: false,
    deviceAcceptance: receipt.artifactRole === 'stable-reference' ? 'DEVICE ACCEPTANCE PASS (original exact-artifact evidence only)' : 'NOT CLAIMED' }, file);
  return { status: receipt.artifactRole === 'stable-reference' ? 'VERIFIED CANONICAL STABLE'
    : 'ORIGINAL RELEASE-HISTORY RECEIPT / SAME VERIFIED STABLE BYTES / NOT A STABLE NOMINATION', sha256: receipt.apkSha256 };
}

export function auditDeliveryHistory(root) {
  /** @type {Array<{scope:string, ok:boolean, path?:string, error?:string, status?:string, [key:string]:unknown}>} */
  const rows = [];
  let stable;
  try { stable = loadVerifiedStableArchives(root, findAapt(root), inspectReleaseSignature); rows.push({ scope: 'critical-Stable', ok: true }); }
  catch (error) { rows.push({ scope: 'critical-Stable', ok: false, error: error.message }); }
  function walk(dir) {
    let entries;
    try { entries = readdirSync(containedFile(root, dir, true), { withFileTypes: true }); }
    catch (error) { rows.push({ scope: 'history', path: dir, ok: false, error: error.message }); return; }
    for (const entry of entries) {
      const file = join(dir, entry.name);
      if (entry.isSymbolicLink()) { rows.push({ scope: 'history', path: file, ok: false, error: 'History reparse point rejected' }); continue; }
      if (entry.isDirectory()) { if (entry.name !== '.index-generations') walk(file); continue; }
      if (entry.name !== 'DELIVERY_RECORD.json') continue;
      try {
        const bytes = readFileSync(containedFile(root, file)), receipt = JSON.parse(bytes);
        if (receipt.recordVersion !== 1 || receipt.applicationId !== 'cn.minc.electrocatalysislab' || !/^[a-f0-9]{64}$/.test(receipt.apkSha256 ?? '')) throw Error('Unsupported historical receipt');
        const promoted = stable?.archives.get(receipt.apkSha256);
        if (promoted) {
          rows.push({ scope: 'history', path: file, ok: true, ...classifyPromotedReceipt(receipt, promoted.manifest, file) }); continue;
        }
        if (receipt.artifactRole === 'stable-reference') {
          if (!stable) throw Error('Stable authority unavailable; cannot authenticate retired receipt');
          rows.push({ scope: 'history', path: file, ok: true, ...verifyRetiredStableReceipt(root, stable.authority, file, bytes, receipt) }); continue;
        }
        const apk = inspectApk(containedFile(root, receipt.apkFile), findAapt(root));
        const signature = inspectReleaseSignature(root, apk.path);
        if (sha256(readFileSync(apk.path)) !== receipt.apkSha256 || apk.size !== receipt.apkSize || apk.appVersion !== receipt.appVersion || apk.versionCode !== receipt.versionCode || apk.debuggable !== receipt.apkDebuggable || signature.certificateSha256 !== receipt.certificateSha256) throw Error('Historical artifact/receipt mismatch');
        rows.push({ scope: 'history', path: file, ok: true, status: 'PRESENT / NATIVE IDENTITY VERIFIED / NO NEW DEVICE ACCEPTANCE' });
      } catch (error) { rows.push({ scope: 'history', path: file, ok: false, error: error.message }); }
    }
  }
  walk(join(root, 'outputs/apk'));
  return { ok: rows.every(row => row.ok), readOnly: true, rows, affectsTargetedDevelopment: false };
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (process.argv.length !== 2) throw Error('History audit accepts no mutation flags');
  const result = auditDeliveryHistory(process.cwd()); console.log(JSON.stringify(result, null, 2)); process.exitCode = result.ok ? 0 : 1;
}

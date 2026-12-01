import { readFileSync, existsSync, mkdirSync, mkdtempSync } from 'node:fs';
import { spawnSync, execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { RELEASE_AUDIT_COMMANDS, checkDrizzleToolchain } from './check-drizzle-toolchain.mjs';
import { readVersions, readGit, checkVersions, checkStable, validateManifest, sourceDigest, inspectApk, findAapt, validateSourceDigestFormat } from './release-metadata.mjs';
import { runQualityGates } from './quality-gate-plan.mjs';
import { firstStableDecision, inspectReleaseSignature, validateReleaseLineage, verifyPreviousStableArtifact } from './release-rotation.mjs';
import { runSecurityAudits, checkSecurityExceptions } from './check-security-exceptions.mjs';
import { AUDIT_NAMES, validateSecurityManifest, canonical } from './security-exception-policy.mjs';
import { containedFile } from './verify-frozen-artifact.mjs';
import { preflightOutcome } from './preflight-outcome.mjs';

export function runPreflight(args = [], root = process.cwd()) {
  const stable = args.includes('--stable'), full = args.includes('--full');
  const candidate = args.includes('--candidate'), certification = stable || candidate;
  const errors = [], gates = [];
  let securityGovernance;
  const readJson = (p) => JSON.parse(readFileSync(resolve(root, p), 'utf8'));
  const option = (flag) => args.includes(flag) ? args[args.indexOf(flag)+1] : undefined;
  const versions = readVersions(root), git = readGit(root);
  const initialDigest = git.gitAvailable ? sourceDigest(root) : null;
  errors.push(...checkVersions(versions, readFileSync(join(root, 'android/app/build.gradle'), 'utf8'), readJson('package.json'), readJson('package-lock.json')));
  errors.push(...checkDrizzleToolchain(root).errors);
  const manifestPath = option('--manifest'), previousPath = option('--previous');
  const firstStable = args.includes('--first-stable');
  if (candidate && !full) errors.push('Candidate requires --full quality and security gates');
  if (stable) {
    if (firstStable && previousPath) errors.push('First Stable cannot also specify previous Stable');
    let baseline = previousPath ? readJson(previousPath) : undefined;
    if (firstStable) {
      try { baseline = firstStableDecision(root).decision.baseline; }
      catch { errors.push('Explicit owner-approved first Stable decision required'); }
    } else if (baseline) {
      try { verifyPreviousStableArtifact(root, baseline); }
      catch { errors.push('Debug/unverified previous manifest cannot be Stable lineage'); }
    }
    errors.push(...checkStable({ versions, git, previous: baseline }));
    if (!full) errors.push('Stable requires --full quality gates');
    if (!manifestPath) errors.push('Stable requires --manifest');
    if (!previousPath && !firstStable) errors.push('Stable requires verified --previous release manifest or explicit approved --first-stable');
  }
  if (manifestPath) {
    const manifest = readJson(manifestPath);
    errors.push(...validateManifest(manifest, root));
    if (stable) errors.push(...validateSecurityManifest(manifest, root, true));
    if (manifest.appVersion !== versions.appVersion || manifest.versionCode !== versions.versionCode) errors.push('Manifest/current version mismatch');
    if (manifest.gitCommit !== git.gitCommit || manifest.gitDirty !== git.gitDirty) errors.push('Manifest/current Git state mismatch');
    if (!git.gitAvailable || manifest.sourceSha256 !== sourceDigest(root)) errors.push('Manifest/source digest mismatch');
    if (stable && manifest.buildType !== 'release') errors.push('Debug artifact cannot be Stable');
    if (!existsSync(manifest.apkFile)) errors.push('Manifest APK missing');
    else try {
    containedFile(root, manifest.apkFile);
    const embedded = JSON.parse(execFileSync('tar', ['-xOf', manifest.apkFile, 'assets/public/build-provenance.json'], { encoding: 'utf8' }));
    errors.push(...validateSourceDigestFormat(manifest, stable), ...validateSourceDigestFormat(embedded, stable));
    if (manifest.sourceDigestFormat !== embedded.sourceDigestFormat) errors.push('Manifest/embedded sourceDigestFormat mismatch');
    for (const key of ['appVersion', 'versionCode', 'buildId', 'gitCommit', 'gitDirty', 'gitAvailable', 'buildTime', 'sourceSha256', 'databaseVersion', 'backupSchemaVersion', 'backupVersion', 'recordSchemaVersion', 'formulaVersion', 'calculationVersion']) {
      if (JSON.stringify(manifest[key]) !== JSON.stringify(embedded[key])) errors.push(`Manifest/embedded ${key} mismatch`);
    }
    {
      const apk = inspectApk(manifest.apkFile, findAapt(root));
      if (apk.sha256 !== manifest.apkSha256 || apk.size !== manifest.apkSize || apk.appVersion !== manifest.appVersion || apk.versionCode !== manifest.versionCode || apk.debuggable !== manifest.apkDebuggable) errors.push('Manifest/APK mismatch');
      if (manifest.buildType === 'release') {
        try {
          const signature = inspectReleaseSignature(root, manifest.apkFile);
          if (previousPath) verifyPreviousStableArtifact(root, readJson(previousPath));
          for (const key of ['signatureVerified', 'certificateSha256', 'signingMode', 'rotationStatus', 'signingSdkVersion', 'rotationMinSdkVersion', 'signingLineage']) if (JSON.stringify(manifest[key]) !== JSON.stringify(signature[key])) errors.push(`Manifest/verified ${key} mismatch`);
          errors.push(...validateReleaseLineage(manifest, root, stable ? firstStable : manifest.firstStable, previousPath ? readJson(previousPath) : null));
        } catch { errors.push('Stable APK signature/rotation/lineage verification failed'); }
      }
    }
    } catch (error) { errors.push('APK inspection failed: ' + error.message); }
  }
  // Fail-fast structural policy; do not build a knowingly dirty Stable.
  if (full && !errors.length) {
    const run = (label, command) => {
      const r = spawnSync(command, { cwd: root, shell: true, stdio: 'inherit' });
      const exitCode = r.status ?? 1;
      gates.push({ gate: label, exitCode });
      if (exitCode !== 0) errors.push(`${label}: exit ${exitCode}`);
      return exitCode;
    };
    errors.push(...runQualityGates(root, run).errors);
    run('diff-check', 'git -c core.safecrlf=false diff --check');
    // Preserve real audit exit codes/raw JSON. Only one owner-approved root-full
    // mismatch can receive CONDITIONAL PASS; production/tooling stay strict zero.
    mkdirSync(join(root, '.release-work'), { recursive: true });
    const auditEvidence = mkdtempSync(join(root, '.release-work/preflight-audits-'));
    const audits = runSecurityAudits(root, auditEvidence);
    for (const [index, command] of RELEASE_AUDIT_COMMANDS.entries()) gates.push({ gate: command, exitCode: audits[AUDIT_NAMES[index]].exitCode });
    securityGovernance = checkSecurityExceptions(root, audits);
    console.log(JSON.stringify({ auditEvidence, rootFullExitCode: audits.rootFull.exitCode, securityGovernance }, null, 2));
    if (certification && !securityGovernance.ok) errors.push(...securityGovernance.errors.map(error => `Release security governance: ${error}`));
    if (stable && manifestPath && securityGovernance.ok) {
      const m = readJson(manifestPath);
      if (canonical(m.securityAudit) !== canonical(securityGovernance.securityAudit)) errors.push('Manifest/current actual audit mapping mismatch');
      if (m.securityException.applied !== securityGovernance.securityException.applied) errors.push('Manifest/current exception applicability mismatch');
      if (m.securityException.applied) for (const key of ['governanceMode', 'versionBinding', 'projectScope', 'policySha256']) {
        if (canonical(m.securityException[key]) !== canonical(securityGovernance.securityException[key])) errors.push(`Manifest/current standing exception ${key} mismatch`);
      }
    }
  }
  if (full && gates.length) {
    const finalGit = readGit(root);
    if (JSON.stringify(finalGit) !== JSON.stringify(git)) errors.push('Git state changed during gates');
    if (!finalGit.gitAvailable || sourceDigest(root) !== initialDigest) errors.push('Executable source changed during gates');
    if (manifestPath) {
      const m = readJson(manifestPath);
      if (m.sourceSha256 !== sourceDigest(root) || inspectApk(m.apkFile, findAapt(root)).sha256 !== m.apkSha256) errors.push('Source/APK changed during gates');
    }
  }
  const engineeringOk = errors.filter(error => !error.startsWith('Release security governance:')).length === 0;
  return { mode: stable ? 'stable' : candidate ? 'candidate' : 'debug-governance', versions, git, gates, securityGovernance,
    manifest: manifestPath ?? 'not supplied; no artifact certification', errors,
    ...preflightOutcome({ certification, full, engineeringOk, securityGovernance, hasManifest: stable && Boolean(manifestPath) }) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try { const result = runPreflight(process.argv.slice(2)); console.log(JSON.stringify(result, null, 2)); process.exitCode = result.ok ? 0 : 1; }
  catch (error) { console.error(String(error)); process.exitCode = 1; }
}

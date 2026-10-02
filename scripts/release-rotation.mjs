import { readFileSync } from 'node:fs';
import { resolve, join, dirname } from 'node:path';
import { spawnSync, execFileSync } from 'node:child_process';
import { sha256, findAapt, validateManifest, inspectApk } from './release-metadata.mjs';

export function signingPolicy(root = process.cwd()) {
  return JSON.parse(readFileSync(join(root, 'scripts/release-signing-policy.json'), 'utf8'));
}

// Never accept passwords as CLI arguments; invoke the SDK jar without a shell.
export function runSigner(root, args, env = process.env) {
  const signer = join(dirname(findAapt(root)), 'lib/apksigner.jar');
  return spawnSync('java', ['-jar', signer, ...args], { cwd: root, env, encoding: 'utf8' });
}

export function parseLineage(text) {
  const blocks = text.split(/(?=Signer #\d+ in lineage certificate DN:)/).filter((block) => block.startsWith('Signer #'));
  return blocks.map((block) => ({
    certificateSha256: block.match(/certificate SHA-256 digest:\s*([a-f0-9]{64})/i)?.[1].toLowerCase(),
    installedData: /Has installed data capability:\s*true/i.test(block),
    rollback: /Has rollback capability\s*:\s*true/i.test(block),
  }));
}

export function validateRotationCertificates(certificates, policy) {
  if (certificates.length !== 2 || certificates[0].certificateSha256 !== policy.legacyCertificateSha256 || certificates[1].certificateSha256 !== policy.certificateSha256 || policy.certificateSha256 === policy.legacyCertificateSha256 || !certificates[0].installedData || certificates.some((entry) => entry.rollback)) return ['Signing rotation identity/capability mismatch'];
  return [];
}

export function inspectLineage(root, path) {
  const result = runSigner(root, ['lineage', '--in', resolve(path), '--print-certs', '-v']);
  if (result.status !== 0) throw new Error('Signing lineage validation failed');
  const certificates = parseLineage(result.stdout);
  const errors = validateRotationCertificates(certificates, signingPolicy(root));
  if (errors.length) throw new Error(errors.join('; '));
  return certificates;
}

export function inspectReleaseSignature(root, apkPath) {
  const policy = signingPolicy(root);
  const verification = runSigner(root, ['verify', '--verbose', '--print-certs', '--min-sdk-version', String(policy.validationSdkVersion), '--max-sdk-version', String(policy.validationSdkVersion), resolve(apkPath)]);
  if (verification.status !== 0) throw new Error('Release APK signature verification failed for target SDK');
  const fingerprint = verifiedTargetCertificate(verification.stdout, policy);
  const certificates = inspectLineage(root, apkPath);
  return { signatureVerified: true, certificateSha256: fingerprint, signingSdkVersion: policy.validationSdkVersion, rotationMinSdkVersion: policy.rotationMinSdkVersion, signingLineage: certificates };
}

export function verifiedTargetCertificate(text, policy) {
  if (!/^Number of signers:\s*1\s*$/m.test(text)) throw new Error('Exactly one Release signer required');
  // apksigner 36 prints each rotated SDK range, even with --min/max-sdk-version 36.
  const ranges = [...text.matchAll(/^Signer \(minSdkVersion=(\d+), maxSdkVersion=(\d+)\) certificate SHA-256 digest:\s*([a-f0-9]{64})\s*$/gmi)].map((match) => ({ min: Number(match[1]), max: Number(match[2]), fingerprint: match[3].toLowerCase() }));
  if (ranges.length) {
    const active = ranges.filter((entry) => entry.min <= policy.validationSdkVersion && entry.max >= policy.validationSdkVersion);
    const invalid = ranges.some((entry) => entry.min > entry.max || (entry.fingerprint === policy.certificateSha256 ? entry.min !== policy.rotationMinSdkVersion : entry.fingerprint !== policy.legacyCertificateSha256 || entry.max >= policy.rotationMinSdkVersion));
    if (invalid || active.length !== 1 || active[0].fingerprint !== policy.certificateSha256) throw new Error('Release SDK-range signer is not the approved new identity');
    return active[0].fingerprint;
  }
  const fingerprints = [...text.matchAll(/^Signer #\d+ certificate SHA-256 digest:\s*([a-f0-9]{64})\s*$/gmi)].map((match) => match[1].toLowerCase());
  if (fingerprints.length !== 1 || fingerprints[0] !== policy.certificateSha256) throw new Error('Release signer is not the approved new identity');
  return fingerprints[0];
}

export function validateFirstStableDecision(decision) {
  return decision?.decisionVersion === 1 && decision.status === 'FIRST STABLE RELEASE BASELINE APPROVED' && decision.firstStable === true && decision.previousStable === null && decision.applicationId === 'cn.minc.electrocatalysislab' && decision.baseline?.appVersion === '1.0.58' && decision.baseline.versionCode === 59 && decision.target?.appVersion === '1.0.59' && decision.target.versionCode === 60 && decision.approvedAt === '2026-10-02' && typeof decision.approvalEvidence === 'string' && decision.approvalEvidence.length > 0 ? [] : ['Owner-approved first Stable decision missing or changed'];
}

export function firstStableDecision(root = process.cwd()) {
  const bytes = readFileSync(join(root, 'docs/FIRST_STABLE_RELEASE_BASELINE_DECISION.json'));
  const decision = JSON.parse(bytes.toString('utf8'));
  const errors = validateFirstStableDecision(decision);
  if (errors.length) throw new Error(errors.join('; '));
  return { decision, sha256: sha256(Buffer.from(bytes.toString('utf8').replace(/\r\n/g, '\n'))) };
}

export function validateReleaseLineage(manifest, root, firstStable, previous) {
  const errors = [];
  if (firstStable) {
    const approved = firstStableDecision(root);
    if (previous || manifest.firstStable !== true || manifest.previousStable !== null || manifest.firstStableDecisionSha256 !== approved.sha256 || manifest.appVersion !== approved.decision.target.appVersion || manifest.versionCode !== approved.decision.target.versionCode) errors.push('First Stable artifact/owner decision mismatch');
  } else {
    if (!previous || previous.buildType !== 'release' || validateManifest(previous).length || manifest.firstStable !== false || manifest.previousStable?.gitCommit !== previous.gitCommit || manifest.previousStable?.apkSha256 !== previous.apkSha256 || manifest.previousStable?.appVersion !== previous.appVersion || manifest.previousStable?.versionCode !== previous.versionCode) errors.push('Authoritative previous Stable lineage required; Debug is not Stable');
  }
  return errors;
}

export function verifyPreviousStableArtifact(root, previous) {
  if (!previous || previous.buildType !== 'release' || validateManifest(previous).length) throw new Error('Verified previous Stable required');
  const apk = inspectApk(previous.apkFile, findAapt(root));
  if (apk.debuggable || apk.applicationId !== 'cn.minc.electrocatalysislab' || apk.applicationId !== previous.applicationId || apk.sha256 !== previous.apkSha256 || apk.size !== previous.apkSize || apk.appVersion !== previous.appVersion || apk.versionCode !== previous.versionCode) throw new Error('Previous Stable artifact mismatch');
  const embedded = JSON.parse(execFileSync('tar', ['-xOf', previous.apkFile, 'assets/public/build-provenance.json'], { encoding: 'utf8' }));
  for (const key of ['appVersion', 'versionCode', 'buildId', 'gitCommit', 'gitDirty', 'gitAvailable', 'buildTime', 'sourceSha256', 'databaseVersion', 'backupSchemaVersion', 'backupVersion', 'recordSchemaVersion', 'formulaVersion', 'calculationVersion']) {
    if (JSON.stringify(previous[key]) !== JSON.stringify(embedded[key])) throw new Error('Previous Stable embedded provenance mismatch');
  }
  const signature = inspectReleaseSignature(root, previous.apkFile);
  for (const key of ['signatureVerified', 'certificateSha256', 'signingSdkVersion', 'rotationMinSdkVersion', 'signingLineage']) {
    if (JSON.stringify(signature[key]) !== JSON.stringify(previous[key])) throw new Error('Previous Stable verified signature mismatch');
  }
}

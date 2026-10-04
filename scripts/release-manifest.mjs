import { writeFileSync, existsSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { makeManifest, validateManifest, inspectApk, findAapt, readGit, readVersions, sourceDigest, checkStable, validateSourceDigestFormat } from './release-metadata.mjs';
import { inspectReleaseSignature, firstStableDecision, validateReleaseLineage, verifyPreviousStableArtifact } from './release-rotation.mjs';
import { checkSecurityExceptions } from './check-security-exceptions.mjs';
import { validateSecurityManifest } from './security-exception-policy.mjs';

// Verification sidecar only; never archive/upload/tag/sign a release.
const apkPath = resolve(process.argv[2] ?? 'android/app/build/outputs/apk/debug/app-debug.apk');
const output = resolve(process.argv[3] ?? '.release-work/DEBUG_MANIFEST.json');
if (existsSync(output)) throw new Error('Refusing to overwrite existing manifest; choose a new output path');
const identity = JSON.parse(execFileSync('tar', ['-xOf', apkPath, 'assets/public/build-provenance.json'], { encoding: 'utf8' }));
const apk = inspectApk(apkPath, findAapt());
const root = process.cwd(), args = process.argv.slice(4);
let release = {};
if (!apk.debuggable) {
  const formatErrors = validateSourceDigestFormat(identity, true);
  if (formatErrors.length) throw new Error(formatErrors.join('; '));
  const firstStable = args.includes('--first-stable');
  const previousIndex = args.indexOf('--previous');
  const previous = previousIndex >= 0 ? JSON.parse(readFileSync(resolve(args[previousIndex + 1]), 'utf8')) : null;
  if (previous) verifyPreviousStableArtifact(root, previous);
  const git = readGit(root), versions = readVersions(root);
  if (!git.gitAvailable || git.gitDirty || identity.gitDirty || identity.gitCommit !== git.gitCommit || identity.sourceSha256 !== sourceDigest(root) || identity.appVersion !== versions.appVersion || identity.versionCode !== versions.versionCode) throw new Error('Clean current Release source/provenance required');
  const approved = firstStable ? firstStableDecision(root) : null;
  const baseline = approved?.decision.baseline ?? previous;
  const versionErrors = checkStable({ versions, git, previous: baseline });
  if (!baseline || versionErrors.length) throw new Error('Stable version/lineage baseline missing or not increased');
  release = { ...inspectReleaseSignature(root, apkPath), firstStable, previousStable: previous ? { appVersion: previous.appVersion, versionCode: previous.versionCode, gitCommit: previous.gitCommit, apkSha256: previous.apkSha256 } : null, ...(approved ? { ownerApproved: true, firstStableDecisionSha256: approved.sha256 } : {}) };
  const lineageErrors = validateReleaseLineage({ ...identity, ...release }, root, firstStable, previous);
  if (lineageErrors.length) throw new Error(lineageErrors.join('; '));
  const security = checkSecurityExceptions(root);
  if (!security.ok) throw new Error('Release security governance failed: ' + security.errors.join('; '));
  release.securityAudit = security.securityAudit;
  release.securityException = security.securityException;
} else if (args.length) throw new Error('Debug manifest cannot declare Stable lineage');
const manifest = { ...makeManifest(identity, apk, identity, apk.debuggable ? 'debug' : 'release'), ...release };
const errors = validateManifest(manifest, root);
if (!apk.debuggable) errors.push(...validateSecurityManifest(manifest, root, true));
if (errors.length) throw new Error(errors.join('; '));
// Embedded snapshot is authoritative, not today's checkout or dist-mobile.
writeFileSync(output, JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(manifest, null, 2));

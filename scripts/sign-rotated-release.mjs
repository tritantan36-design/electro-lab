import { readFileSync, existsSync, mkdtempSync, copyFileSync, rmSync, constants } from 'node:fs';
import { resolve, join, relative, isAbsolute } from 'node:path';
import { execFileSync } from 'node:child_process';
import { readGit, sourceDigest, readVersions, inspectApk, findAapt, sha256 } from './release-metadata.mjs';
import { signingPolicy, runSigner, inspectLineage, inspectReleaseSignature } from './release-rotation.mjs';
import { checkReleaseSigningReadiness } from './check-release-signing-readiness.mjs';

const root = process.cwd(), input = resolve(process.argv[2] || ''), output = resolve(process.argv[3] || '');
let scratch;
try {
  if (signingPolicy(root).rotationStatus === 'deferred') throw new Error('New-key rotation is deferred; current Release uses legacy continuity');
  if (!process.argv[2] || !process.argv[3] || input === output || existsSync(output)) throw new Error('Require existing input and distinct new output; no overwrite');
  const outputRelative = relative(resolve(root, '.release-work'), output);
  if (!outputRelative || isAbsolute(outputRelative) || outputRelative === '..' || outputRelative.startsWith('../') || outputRelative.startsWith('..\\')) throw new Error('Signing output must stay in ignored .release-work; archive separately');
  const readiness = checkReleaseSigningReadiness(root);
  if (!readiness.ok) throw new Error('Release signing references not ready');
  const git = readGit(root), policy = signingPolicy(root), versions = readVersions(root);
  if (git.gitDirty || !git.gitAvailable) throw new Error('Clean known committed source required');
  const apk = inspectApk(input, findAapt(root));
  if (apk.debuggable || apk.applicationId !== 'cn.minc.electrocatalysislab' || apk.appVersion !== versions.appVersion || apk.versionCode !== versions.versionCode) throw new Error('Input must be current non-debuggable Release build');
  const embedded = JSON.parse(execFileSync('tar', ['-xOf', input, 'assets/public/build-provenance.json'], { encoding: 'utf8' }));
  if (embedded.gitDirty || embedded.gitCommit !== git.gitCommit || embedded.sourceSha256 !== sourceDigest(root) || embedded.appVersion !== versions.appVersion || embedded.versionCode !== versions.versionCode) throw new Error('Release input/source provenance mismatch');
  const env = process.env, lineage = env.ELECTRO_RELEASE_LINEAGE_FILE;
  if (!lineage || sha256(readFileSync(lineage)) !== policy.lineageSha256 || !env.ELECTRO_LEGACY_STORE_FILE || !env.ELECTRO_LEGACY_PASSWORD) throw new Error('Approved legacy/lineage references missing');
  inspectLineage(root, lineage);
  scratch = mkdtempSync(join(root, '.release-work/rotation-sign-'));
  const staged = join(scratch, 'rotated.apk');
  const result = runSigner(root, ['sign', '--ks', env.ELECTRO_LEGACY_STORE_FILE, '--ks-key-alias', 'AndroidDebugKey', '--ks-pass', 'env:ELECTRO_LEGACY_PASSWORD', '--key-pass', 'env:ELECTRO_LEGACY_PASSWORD', '--next-signer', '--ks', env.ELECTRO_RELEASE_STORE_FILE, '--ks-key-alias', env.ELECTRO_RELEASE_KEY_ALIAS, '--ks-pass', 'env:ELECTRO_RELEASE_STORE_PASSWORD', '--key-pass', 'env:ELECTRO_RELEASE_KEY_PASSWORD', '--lineage', lineage, '--rotation-min-sdk-version', String(policy.rotationMinSdkVersion), '--v4-signing-enabled', 'false', '--debuggable-apk-permitted', 'false', '--in', input, '--out', staged]);
  if (result.status !== 0) throw new Error('Rotated Release signing failed');
  const signature = inspectReleaseSignature(root, staged);
  copyFileSync(staged, output, constants.COPYFILE_EXCL);
  console.log(JSON.stringify({ output, ...signature, deviceInstallVerified: false }, null, 2));
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Release signing failed');
  process.exitCode = 1;
} finally {
  if (scratch) rmSync(scratch, { recursive: true, force: true });
}

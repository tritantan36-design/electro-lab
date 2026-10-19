// Test-only native/network adapters, shared with the terminated child process.
// Does not implement planning, authorization, publication or recovery logic.
import { readFileSync, realpathSync } from 'node:fs';
import { join, resolve, relative, sep, isAbsolute } from 'node:path';
import { createHash } from 'node:crypto';
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
export const fixtureReadGit = () => ({ gitCommit: 'e'.repeat(40), gitDirty: false, gitAvailable: true });
export const fixtureSourceDigest = () => 'f'.repeat(64);
export const fixtureAapt = () => 'fixture-aapt';
export const fixtureSignature = () => ({ certificateSha256: 'a'.repeat(64) });
export const fixtureSecurityManifest = m => m.rejectSecurity ? ['policy rejected'] : [];
export const fixtureLiveSecurity = () => ({ ok: true, errors: [] });
export const fixturePromotionSecurity = (_root, manifest) => { if (manifest.rejectSecurity) throw Error('policy rejected'); return { covered: true }; };
function contained(base, path) {
  base = realpathSync(base); path = realpathSync(resolve(base, path)); const part = relative(base, path);
  if (!part || part === '..' || part.startsWith('..' + sep) || isAbsolute(part)) throw Error('Fixture material escaped');
  return path;
}
export function fixtureLoadStable(root) {
  const bytes = readFileSync(join(root, 'docs/LOCAL_STABLE_AUTHORITY.json')), authority = JSON.parse(bytes.toString()), archives = new Map();
  for (const ref of [authority, authority.historicalStable].filter(Boolean)) {
    const directory = contained(join(root, 'outputs/releases'), ref.archivePath);
    const manifestBytes = readFileSync(join(directory, 'RELEASE_MANIFEST.json')), m = JSON.parse(manifestBytes.toString()), indexBytes = readFileSync(join(directory, 'ARCHIVE_INDEX.json'));
    if (sha256(readFileSync(ref.apkFile)) !== ref.apkSha256 || sha256(manifestBytes) !== ref.manifestSha256 || sha256(indexBytes) !== ref.archiveIndexSha256 || m.badSignature) throw Error('Critical Stable native/hash identity failed');
    archives.set(ref.apkSha256, { directory, manifest: m, archive: JSON.parse(indexBytes.toString()), apk: { path: ref.apkFile, sha256: ref.apkSha256 } });
  }
  return { authority, bytes, current: archives.get(authority.apkSha256), archives };
}
export function fixtureFrozen(root, material) {
  try {
    const directory = contained(root, material.directory), m = JSON.parse(readFileSync(join(directory, 'RELEASE_MANIFEST.json'), 'utf8')), bytes = readFileSync(join(directory, 'exact.apk'));
    return { ok: !m.badSignature && m.apkSha256 === material.apkSha256 && bytes.toString() === m.appVersion, errors: ['fixture native signature/source/hash'] };
  } catch { return { ok: false, errors: ['missing native material'] }; }
}

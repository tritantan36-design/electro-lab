import { readFileSync, readdirSync, lstatSync } from 'node:fs';
import { join } from 'node:path';
import { readGit, readVersions, sourceDigest, sha256, QUALITY_GATES } from './release-metadata.mjs';

export function qualityInput(root) {
  return { git: readGit(root), versions: readVersions(root), sourceSha256: sourceDigest(root) };
}
export function mobileOutput(root) {
  const base = join(root, 'dist-mobile');
  function files(dir, prefix = '') {
    return readdirSync(dir).sort().flatMap(name => {
      const path = join(dir, name), info = lstatSync(path), relative = prefix + name;
      if (info.isSymbolicLink()) throw Error('Mobile output symlink is not reusable');
      return info.isDirectory() ? files(path, relative + '/') : [[relative, sha256(readFileSync(path))]];
    });
  }
  const entries = files(base);
  if (!entries.some(([path]) => path === 'index.html')) throw Error('Prepared mobile index missing');
  return { treeSha256: sha256(JSON.stringify(entries)), identity: JSON.parse(readFileSync(join(base, 'build-provenance.json'), 'utf8')) };
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Single invocation only; no persisted receipt can authorize reuse. Fresh runs stay independent. */
export function runQualityGates(root, run, input = () => qualityInput(root), output = () => mobileOutput(root)) {
  const baseline = input(), commands = [], errors = [];
  let built;
  function command(gate, command) {
    commands.push({ gate, command });
    const exit = run(gate, command);
    if (exit !== 0) throw Error(`${gate}: exit ${exit}`);
    if (!same(input(), baseline)) throw Error('Quality gate source/Git/version drift');
  }
  try {
    for (const gate of QUALITY_GATES) {
      if (gate !== 'android:debug') {
        command(gate, `npm run ${gate}`);
        if (gate === 'build:mobile') built = output();
        continue;
      }
      // Dirty/unknown development source cannot reuse a previously built tree.
      if (!baseline.git.gitAvailable || baseline.git.gitDirty) {
        command(gate, 'npm run android:debug');
        continue;
      }
      if (!built || !same(output(), built)) throw Error('Mobile output changed before Android sync');
      const identity = built.identity;
      const expected = { ...baseline.versions, ...baseline.git, sourceSha256: baseline.sourceSha256, platform: 'mobile' };
      for (const [key, value] of Object.entries(expected)) if (!same(identity[key], value)) throw Error(`Mobile build input mismatch: ${key}`);
      command('android:sync-built', 'node scripts/run-project-command.mjs android:sync');
      if (!same(output(), built)) throw Error('Mobile output changed during Android sync');
      command('android:debug', 'node scripts/run-project-command.mjs android:assemble-debug');
      if (!same(output(), built)) throw Error('Mobile output changed during Android build');
    }
  } catch (error) { errors.push(error.message); }
  return { ok: errors.length === 0, errors, commands, baseline, mobileTreeSha256: built?.treeSha256 ?? null, reuseScope: 'same-invocation-only', artifactCertified: false };
}

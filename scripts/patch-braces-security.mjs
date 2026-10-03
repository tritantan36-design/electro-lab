import { createHash } from 'node:crypto';
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const spec = JSON.parse(readFileSync(new URL('../vendor/security/braces/patch.json', import.meta.url), 'utf8'));
export const baseIntegrity = 'sha512-yQbXgO/OSZVD2IsiLlro+7Hf6Q18EJrKSEsdoMzKePKXct3gvD8oLcOQdIzGupr5Fj+EDe8gO/lxc1BzfMpxvA==';
export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

export function transform(source, file, reverse = false) {
  let output = source;
  const replacements = reverse ? [...file.replacements].reverse() : file.replacements;
  for (const replacement of replacements) {
    const from = reverse ? replacement.after : replacement.before;
    const to = reverse ? replacement.before : replacement.after;
    if (output.split(from).length !== 2) throw new Error(`Non-unique preimage: ${file.path}`);
    output = output.replace(from, to);
  }
  const expected = reverse ? file.beforeSha256 : file.afterSha256;
  if (sha256(output) !== expected) throw new Error(`Transformation hash mismatch: ${file.path}`);
  return output;
}

// Validate every target before writing any file. Unknown/partial patches never silently pass.
export function patchBraces(root = process.cwd(), { check = false } = {}) {
  root = realpathSync(root);
  const lock = JSON.parse(readFileSync(resolve(root, 'package-lock.json'), 'utf8'));
  const targets = Object.entries(lock.packages).filter(([name]) => /(^|\/)node_modules\/braces$/.test(name));
  if (!targets.length) throw new Error('No locked braces package; review/remove the temporary patch explicitly');
  const planned = [];
  const confined = path => {
    const absolute = resolve(root, path);
    if (!absolute.startsWith(root + sep) || realpathSync(absolute) !== absolute) {
      throw new Error('Patch target outside workspace or reached through symlink');
    }
    return absolute;
  };
  for (const [target, entry] of targets) {
    if (entry.version !== spec.packageVersion || entry.integrity !== baseIntegrity ||
        entry.resolved !== 'https://registry.npmjs.org/braces/-/braces-3.0.3.tgz') {
      throw new Error('Unknown braces lock identity; dependency update requires review');
    }
    const installed = JSON.parse(readFileSync(confined(`${target}/package.json`), 'utf8'));
    if (installed.name !== spec.packageName || installed.version !== spec.packageVersion) {
      throw new Error('Installed braces identity mismatch');
    }
    const files = spec.files.map(file => {
      const path = confined(`${target}/${file.path}`);
      const bytes = readFileSync(path);
      const hash = sha256(bytes);
      if (hash !== file.beforeSha256 && hash !== file.afterSha256) throw new Error(`Unknown source hash: ${file.path}`);
      return { path, file, hash, output: hash === file.beforeSha256 ? transform(bytes.toString('utf8'), file) : bytes };
    });
    const original = files.every(item => item.hash === item.file.beforeSha256);
    const patched = files.every(item => item.hash === item.file.afterSha256);
    if (!original && !patched) throw new Error('Partial braces patch; reinstall clean dependencies');
    if (check && !patched) throw new Error('Braces security patch missing; run node scripts/patch-braces-security.mjs');
    planned.push({ target, files, original });
  }
  for (const plan of planned) {
    if (plan.original) {
      for (const item of plan.files) writeFileSync(item.path, item.output);
    }
    for (const item of plan.files) {
      if (sha256(readFileSync(item.path)) !== item.file.afterSha256) throw new Error(`Postimage mismatch: ${item.file.path}`);
    }
  }
  return { revision: spec.revision, check, packages: planned.map(plan => ({
    target: plan.target, applied: plan.original,
    files: plan.files.map(item => ({ path: item.file.path, sha256: item.file.afterSha256 })),
  })) };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.slice(2).some(arg => arg !== '--check')) throw new Error('Only --check is supported');
    console.log(JSON.stringify(patchBraces(process.cwd(), { check: process.argv.includes('--check') }), null, 2));
  } catch (error) {
    console.error(`BRACES PATCH FAIL CLOSED: ${error.message}`);
    process.exitCode = 1;
  }
}

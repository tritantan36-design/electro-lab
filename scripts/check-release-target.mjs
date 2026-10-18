import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { checkStable, readVersions } from './release-metadata.mjs';

// The expected values are supplied explicitly by the owner/workflow, not
// inferred from appMeta. This validates intent; it does not authorize a build.
export function validateReleaseTarget(actual, expected, previous, candidate = false) {
  const errors = [];
  if (!/^\d+\.\d+\.\d+$/.test(expected?.appVersion ?? '')
      || !Number.isSafeInteger(expected?.versionCode) || expected.versionCode <= 0 || expected.versionCode > 2100000000)
    return ['Explicit valid expected version and versionCode required'];
  if (actual.appVersion !== expected.appVersion || actual.versionCode !== expected.versionCode) errors.push('Canonical version differs from explicit expected target');
  if (candidate) {
    if (!previous || !/^\d+\.\d+\.\d+$/.test(previous.appVersion ?? '') || !Number.isSafeInteger(previous.versionCode) || previous.versionCode <= 0)
      errors.push('Candidate requires a valid previous Stable version baseline');
    else errors.push(...checkStable({ versions: actual, previous, git: { gitAvailable: true, gitDirty: false } }));
  }
  return errors;
}

export function checkReleaseTarget(root, args) {
  const allowed = new Set(['--version', '--version-code', '--candidate']);
  const values = {};
  for (let i = 0; i < args.length; i++) {
    const flag = args[i];
    if (!allowed.has(flag) || Object.hasOwn(values, flag)) throw Error('Unknown or duplicate target option: ' + flag);
    if (flag === '--candidate') values[flag] = true;
    else {
      const value = args[++i];
      if (!value || value.startsWith('--')) throw Error('Missing target option value: ' + flag);
      values[flag] = value;
    }
  }
  const actual = readVersions(root);
  const expected = { appVersion: values['--version'], versionCode: /^\d+$/.test(values['--version-code'] ?? '') ? Number(values['--version-code']) : NaN };
  const candidate = values['--candidate'] === true;
  const previous = candidate ? JSON.parse(readFileSync(join(root, 'docs/LOCAL_STABLE_AUTHORITY.json'), 'utf8')) : undefined;
  const errors = validateReleaseTarget(actual, expected, previous, candidate);
  return { ok: errors.length === 0, actual, expected, candidate, errors, authorizationGranted: false, artifactCertified: false };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const result = checkReleaseTarget(process.cwd(), process.argv.slice(2));
    console.log(JSON.stringify(result, null, 2)); process.exitCode = result.ok ? 0 : 1;
  } catch (error) { console.error(String(error)); process.exitCode = 1; }
}

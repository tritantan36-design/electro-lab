import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { resolve, relative, isAbsolute, basename } from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

// Restricted properties contract: UTF-8, single-line key=value, forward-slash paths.
// Reject escapes/continuations so Java Properties and this checker cannot disagree.
/** @param {string} root @param {Record<string, string | undefined>} env */
export function checkReleaseSigningReadiness(root = process.cwd(), env = process.env) {
  const errors = [];
  const git = (args) => spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  const safeLocal = (path) => {
    const rel = relative(root, path);
    if (isAbsolute(rel) || rel === '..' || rel.startsWith('../') || rel.startsWith('..\\')) return true;
    return git(['ls-files', '--error-unmatch', '--', rel]).status !== 0 && git(['check-ignore', '--quiet', '--', rel]).status === 0;
  };
  if (git(['rev-parse', '--is-inside-work-tree']).status !== 0) errors.push('Git safety checks unavailable');
  const propsFile = resolve(root, 'android/signing.properties');
  const props = {};
  try {
    if (existsSync(propsFile)) {
      if (!safeLocal(propsFile)) errors.push('Local signing properties must be ignored and untracked');
      for (const line of readFileSync(propsFile, 'utf8').split(/\r?\n/)) {
        if (!line.trim() || /^\s*[#!]/.test(line)) continue;
        const match = /^([A-Za-z]+)=(.*)$/.exec(line);
        if (!match || /[\\\u0080-\uffff]/.test(line) || /^\s/.test(match[2]) || Object.hasOwn(props, match[1])) errors.push('Unsupported signing properties syntax');
        else props[match[1]] = match[2];
      }
    }
    const fields = ['storeFile', 'storePassword', 'keyAlias', 'keyPassword'];
    const names = ['STORE_FILE', 'STORE_PASSWORD', 'KEY_ALIAS', 'KEY_PASSWORD'];
    const values = fields.map((key, i) => env[`ELECTRO_RELEASE_${names[i]}`] || props[key]);
    if (values.some((v) => typeof v !== 'string' || !v.trim())) errors.push('Owner-provided signing references or credentials missing');
    if (values[0]) {
      const keyFile = resolve(root, 'android', values[0]);
      if (!existsSync(keyFile) || !statSync(keyFile).isFile()) errors.push('Keystore reference is not a readable file');
      else {
        readFileSync(keyFile); // Permission check only; never print bytes.
        if (!safeLocal(keyFile) || !safeLocal(realpathSync(keyFile))) errors.push('Keystore must be external or ignored and untracked');
        if (/^debug\.keystore$/i.test(basename(realpathSync(keyFile)))) errors.push('Debug signing identity forbidden');
      }
    }
    if (/^androiddebugkey$/i.test(values[2] || '')) errors.push('Debug signing identity forbidden');
    const gradle = readFileSync(resolve(root, 'android/app/build.gradle'), 'utf8');
    if (!/release\s*\{\s*signingConfig signingConfigs\.release/.test(gradle) || names.some((name) => !gradle.includes(`ELECTRO_RELEASE_${name}`))) errors.push('Release signing wiring missing');
  } catch {
    errors.push('Signing configuration could not be checked');
  }
  return { ok: errors.length === 0, status: errors.length ? 'WAITING FOR OWNER-PROVIDED KEY MATERIAL OR CONFIGURATION REPAIR' : 'REFERENCES READY; CRYPTOGRAPHIC IDENTITY VERIFICATION STILL REQUIRED', errors };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const result = checkReleaseSigningReadiness();
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = result.ok ? 0 : 1;
}

import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { resolve, relative, isAbsolute } from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { signingPolicy, validateSigningPolicy } from './release-signing-policy.mjs';

// Restricted properties contract: UTF-8, single-line key=value, forward-slash paths.
// Reject escapes/continuations so Java Properties and this checker cannot disagree.
/** @param {string} root @param {Record<string, string | undefined>} env */
export function checkReleaseSigningReadiness(root = process.cwd(), env = process.env, run = spawnSync) {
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
      }
    }
    const gradle = readFileSync(resolve(root, 'android/app/build.gradle'), 'utf8');
    if (!/release\s*\{\s*signingConfig signingConfigs\.release\s+debuggable false/.test(gradle) || names.some((name) => !gradle.includes(`ELECTRO_RELEASE_${name}`))) errors.push('Release signing wiring missing');
    const policy = signingPolicy(root);
    errors.push(...validateSigningPolicy(policy));
    if (!errors.length) {
      // Capture child output. Never print keytool errors, certificate request bytes or credentials.
      const keyEnv = { ...env, ELECTRO_RELEASE_STORE_PASSWORD: values[1], ELECTRO_RELEASE_KEY_PASSWORD: values[3] };
      const keyFile = resolve(root, 'android', values[0]);
      const listing = run('keytool', ['-list', '-v', '-keystore', keyFile, '-alias', values[2], '-storepass:env', 'ELECTRO_RELEASE_STORE_PASSWORD'], { env: keyEnv, encoding: 'utf8' });
      const fingerprint = listing.stdout?.match(/SHA256:\s*([0-9a-f:]+)/i)?.[1].replaceAll(':', '').toLowerCase();
      if (listing.status !== 0 || !listing.stdout?.includes('PrivateKeyEntry') || fingerprint !== policy.approvedLegacyCertificateSha256) errors.push('Configured certificate is not the approved legacy private-key identity');
      else {
        const request = run('keytool', ['-certreq', '-keystore', keyFile, '-alias', values[2], '-storepass:env', 'ELECTRO_RELEASE_STORE_PASSWORD', '-keypass:env', 'ELECTRO_RELEASE_KEY_PASSWORD'], { env: keyEnv, encoding: 'utf8' });
        if (request.status !== 0) errors.push('Legacy private-key credentials could not be verified');
      }
    }
  } catch {
    errors.push('Signing configuration could not be checked');
  }
  return { ok: errors.length === 0, status: errors.length ? 'SIGNING CONTINUITY NOT VERIFIED' : 'LEGACY SIGNING CONTINUITY VERIFIED', errors };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const result = checkReleaseSigningReadiness();
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = result.ok ? 0 : 1;
}

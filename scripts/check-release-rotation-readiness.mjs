import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { validateSigningPolicy } from './release-signing-policy.mjs';
import { signingPolicy, inspectLineage } from './release-rotation.mjs';
import { sha256 } from './release-metadata.mjs';

const root = process.cwd();
try {
  const policy = signingPolicy(root), env = process.env;
  if (validateSigningPolicy(policy).length) throw new Error('Approved inactive candidate policy required');
  if (!env.ELECTRO_RELEASE_LINEAGE_FILE || sha256(readFileSync(env.ELECTRO_RELEASE_LINEAGE_FILE)) !== policy.lineageSha256) throw new Error('Approved lineage file missing or changed');
  const keys = [
    { file: env.ELECTRO_RELEASE_STORE_FILE, alias: env.ELECTRO_RELEASE_KEY_ALIAS, password: 'ELECTRO_RELEASE_STORE_PASSWORD', fingerprint: policy.newRotationCertificateSha256 },
    { file: env.ELECTRO_LEGACY_STORE_FILE, alias: 'AndroidDebugKey', password: 'ELECTRO_LEGACY_PASSWORD', fingerprint: policy.legacyCertificateSha256 },
  ];
  for (const key of keys) {
    if (!key.file || !key.alias || !env[key.password]) throw new Error('Signing key reference missing');
    const result = spawnSync('keytool', ['-list', '-v', '-keystore', resolve(key.file), '-alias', key.alias, '-storepass:env', key.password], { env, encoding: 'utf8' });
    const fingerprint = result.stdout?.match(/SHA256:\s*([0-9a-f:]+)/i)?.[1].replaceAll(':', '').toLowerCase();
    if (result.status !== 0 || fingerprint !== key.fingerprint || !result.stdout.includes('PrivateKeyEntry')) throw new Error('Signing key or certificate verification failed');
  }
  const certificates = inspectLineage(root, env.ELECTRO_RELEASE_LINEAGE_FILE);
  console.log(JSON.stringify({ ok: true, status: 'CANDIDATE PROOF PRESERVED; INACTIVE, ROTATION DEFERRED; NOT RELEASE AUTHORIZATION', rotationStatus: 'deferred', newRotationKeyStatus: 'inactive', newRotationCertificateSha256: policy.newRotationCertificateSha256, signingLineage: certificates }, null, 2));
} catch {
  console.error('Signing rotation readiness failed; check protected local references, credentials and approved public identities');
  process.exitCode = 1;
}

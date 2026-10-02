import { afterEach, describe, expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { checkReleaseSigningReadiness as check } from '../../scripts/check-release-signing-readiness.mjs';
import { signingPolicy, validateSigningPolicy } from '../../scripts/release-signing-policy.mjs';

const policy = signingPolicy();
// Unit fixtures are not keystores. Real keytool verification is a separate local gate.
const mockKeytool = ((command: string, args: string[], options: { env: Record<string, string> }) => {
  const valid = command === 'keytool' && args[args.indexOf('-alias') + 1] === 'test-only-alias'
    && options.env.ELECTRO_RELEASE_STORE_PASSWORD === 'test-secret' && options.env.ELECTRO_RELEASE_KEY_PASSWORD === 'test-secret';
  return { status: valid ? 0 : 1, stdout: valid ? `PrivateKeyEntry\nSHA256: ${policy.approvedLegacyCertificateSha256}` : 'test-secret must never be echoed', stderr: '' };
}) as typeof spawnSync;
const checkReleaseSigningReadiness = (root: string, env: Record<string, string | undefined>) => check(root, env, mockKeytool);

const fixtures: string[] = [];
afterEach(() => { for (const path of fixtures.splice(0)) rmSync(path, { recursive: true, force: true }); });
function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'electro-signing-test-'));
  fixtures.push(root);
  mkdirSync(join(root, 'android/app'), { recursive: true });
  mkdirSync(join(root, 'scripts'));
  writeFileSync(join(root, 'scripts/release-signing-policy.json'), JSON.stringify(policy));
  writeFileSync(join(root, 'android/app/build.gradle'), readFileSync('android/app/build.gradle'));
  writeFileSync(join(root, '.gitignore'), 'android/signing.properties\n*.jks\n');
  execFileSync('git', ['init', '--quiet'], { cwd: root });
  writeFileSync(join(root, 'test.jks'), 'TEST FIXTURE ONLY - NOT A KEYSTORE');
  const env = { ELECTRO_RELEASE_STORE_FILE: '../test.jks', ELECTRO_RELEASE_STORE_PASSWORD: 'test-secret', ELECTRO_RELEASE_KEY_ALIAS: 'test-only-alias', ELECTRO_RELEASE_KEY_PASSWORD: 'test-secret' };
  return { root, env };
}
describe('Release legacy signing contract (mocked cryptography; real local gate required)', () => {
  it('accepts ignored untracked references without echoing secrets', () => {
    const { root, env } = fixture();
    const result = checkReleaseSigningReadiness(root, env);
    expect(result.ok).toBe(true);
    expect(JSON.stringify(result)).not.toContain('test-secret');
    expect(JSON.stringify(result)).not.toContain('test-only-alias');
  });
  it('loads local properties but prefers each nonempty environment field', () => {
    const { root, env } = fixture();
    writeFileSync(join(root, 'android/signing.properties'), 'storeFile=../test.jks\nstorePassword=test-secret\nkeyAlias=test-only-alias\nkeyPassword=test-secret\n');
    expect(checkReleaseSigningReadiness(root, {}).ok).toBe(true);
    expect(checkReleaseSigningReadiness(root, { ...env, ELECTRO_RELEASE_KEY_ALIAS: 'AndroidDebugKey' }).ok).toBe(false);
  });
  it('fails missing credentials, missing files and ambiguous escaped properties', () => {
    const { root, env } = fixture();
    expect(checkReleaseSigningReadiness(root, {}).ok).toBe(false);
    expect(checkReleaseSigningReadiness(root, { ...env, ELECTRO_RELEASE_STORE_FILE: '../missing.jks' }).ok).toBe(false);
    writeFileSync(join(root, 'android/signing.properties'), 'storeFile=C:\\test.jks');
    expect(checkReleaseSigningReadiness(root, env).ok).toBe(false);
  });
  it('rejects staged keys and staged local properties despite ignore rules', () => {
    const { root, env } = fixture();
    execFileSync('git', ['add', '-f', 'test.jks'], { cwd: root });
    expect(checkReleaseSigningReadiness(root, env).ok).toBe(false);
    writeFileSync(join(root, 'android/signing.properties'), 'keyAlias=test-only-alias');
    execFileSync('git', ['add', '-f', 'android/signing.properties'], { cwd: root });
    expect(checkReleaseSigningReadiness(root, env).errors).toContain('Local signing properties must be ignored and untracked');
  });
  it('rejects internal unignored keys but permits external owner references', () => {
    const { root, env } = fixture();
    writeFileSync(join(root, 'unsafe.bin'), 'TEST ONLY');
    expect(checkReleaseSigningReadiness(root, { ...env, ELECTRO_RELEASE_STORE_FILE: '../unsafe.bin' }).ok).toBe(false);
    const external = mkdtempSync(join(tmpdir(), 'electro-external-test-'));
    fixtures.push(external);
    writeFileSync(join(external, 'owner.jks'), 'TEST ONLY');
    expect(checkReleaseSigningReadiness(root, { ...env, ELECTRO_RELEASE_STORE_FILE: join(external, 'owner.jks') }).ok).toBe(true);
  });
  it('rejects missing Release wiring and never provides Debug fallback', () => {
    const { root, env } = fixture();
    const gradle = readFileSync(join(root, 'android/app/build.gradle'), 'utf8');
    expect(gradle).toContain("contains('release')");
    expect(gradle).toContain('scripts/check-release-signing-readiness.mjs');
    expect(gradle).toContain('debuggable false');
    writeFileSync(join(root, 'android/app/build.gradle'), gradle.replace('signingConfig signingConfigs.release', 'signingConfig signingConfigs.debug'));
    expect(checkReleaseSigningReadiness(root, env).ok).toBe(false);
  });
  it('rejects wrong or inactive certificates and certificate-only entries', () => {
    const { root, env } = fixture();
    for (const stdout of [`PrivateKeyEntry\nSHA256: ${policy.newRotationCertificateSha256}`, `PrivateKeyEntry\nSHA256: ${'f'.repeat(64)}`, `trustedCertEntry\nSHA256: ${policy.approvedLegacyCertificateSha256}`]) {
      const run = ((command: string, args: string[]) => ({ status: command === 'keytool' && args.includes('-list') ? 0 : 1, stdout, stderr: '' })) as typeof spawnSync;
      expect(check(root, env, run).ok).toBe(false);
    }
  });
  it('rejects invalid private-key credentials without leaking child output', () => {
    const { root, env } = fixture();
    const run = ((_command: string, args: string[]) => ({ status: args.includes('-certreq') ? 1 : 0, stdout: `PrivateKeyEntry\nSHA256: ${policy.approvedLegacyCertificateSha256}`, stderr: 'test-secret' })) as typeof spawnSync;
    const result = check(root, env, run);
    expect(result.ok).toBe(false);
    expect(JSON.stringify(result)).not.toContain('test-secret');
    expect(checkReleaseSigningReadiness(root, { ...env, ELECTRO_RELEASE_STORE_PASSWORD: 'wrong' }).ok).toBe(false);
  });
  it('requires explicit owner-approved legacy continuity with inactive preserved rotation', () => {
    expect(validateSigningPolicy(policy)).toEqual([]);
    for (const changed of [{ ...policy, rotationStatus: 'active' }, { ...policy, newRotationKeyStatus: 'deleted' }, { ...policy, ownerApproved: false }, { ...policy, certificateSha256: policy.newRotationCertificateSha256 }, null]) expect(validateSigningPolicy(changed).length).toBeGreaterThan(0);
    const wrapper = readFileSync('scripts/with-release-signing.ps1', 'utf8');
    expect(wrapper).toContain('RotationCandidate');
    expect(wrapper).toContain('legacy-debug.keystore');
  });
});

import { afterEach, describe, expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { checkReleaseSigningReadiness } from '../../scripts/check-release-signing-readiness.mjs';

const fixtures: string[] = [];
afterEach(() => { for (const path of fixtures.splice(0)) rmSync(path, { recursive: true, force: true }); });
function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'electro-signing-test-'));
  fixtures.push(root);
  mkdirSync(join(root, 'android/app'), { recursive: true });
  writeFileSync(join(root, 'android/app/build.gradle'), readFileSync('android/app/build.gradle'));
  writeFileSync(join(root, '.gitignore'), 'android/signing.properties\n*.jks\n');
  execFileSync('git', ['init', '--quiet'], { cwd: root });
  writeFileSync(join(root, 'test.jks'), 'TEST FIXTURE ONLY - NOT A KEYSTORE');
  const env = { ELECTRO_RELEASE_STORE_FILE: '../test.jks', ELECTRO_RELEASE_STORE_PASSWORD: 'test-secret', ELECTRO_RELEASE_KEY_ALIAS: 'test-only-alias', ELECTRO_RELEASE_KEY_PASSWORD: 'test-secret' };
  return { root, env };
}
describe('Release signing reference contract (not cryptographic certification)', () => {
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
    expect(gradle).toContain('scripts/check-release-rotation-readiness.mjs');
    writeFileSync(join(root, 'android/app/build.gradle'), gradle.replace('signingConfig signingConfigs.release', 'signingConfig signingConfigs.debug'));
    expect(checkReleaseSigningReadiness(root, env).ok).toBe(false);
  });
});

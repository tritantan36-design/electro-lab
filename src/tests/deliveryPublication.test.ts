import { afterEach, describe, expect, it } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { publishDelivery, readDeliveryGeneration, recoverDeliveryPublication, validateDeliveryReceipt } from '../../scripts/delivery-publication.mjs';

const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) {
    expect(root.startsWith(resolve('.release-work') + '\\') || root.startsWith(resolve('.release-work') + '/')).toBe(true);
    rmSync(root, { recursive: true, force: true });
  }
});
function fixture() {
  mkdirSync(resolve('.release-work'), { recursive: true });
  const root = mkdtempSync(join(resolve('.release-work'), 'publish-')); roots.push(root);
  const indexes = (text: string) => new Map(['CATALOG.json', 'LATEST_DEBUG.json', 'LATEST_STABLE.json', 'INDEX.md'].map(name => [name, Buffer.from(text + name)]));
  publishDelivery(root, [], indexes('old-'));
  const snapshot = () => ['CURRENT_DELIVERY.json', 'CATALOG.json', 'LATEST_DEBUG.json', 'LATEST_STABLE.json', 'INDEX.md'].map(name => readFileSync(join(root, 'outputs/apk', name)));
  return { root, indexes, snapshot };
}

describe('delivery publication consistency and fault injection', () => {
  it.each(['staged', 'artifacts', 'mirror:CATALOG.json', 'mirror:LATEST_DEBUG.json', 'mirror:LATEST_STABLE.json', 'mirror:INDEX.md'])('rolls back exact prior bytes at %s without touching old evidence', (step) => {
    const f = fixture(), before = f.snapshot();
    const artifact = { path: join(f.root, 'outputs/apk/release-history/new/receipt.json'), bytes: Buffer.from('new evidence') };
    expect(() => publishDelivery(f.root, [artifact], f.indexes('new-'), (at: string) => {
      if (at === step) throw Error('injected I/O failure');
    })).toThrow('injected I/O failure');
    expect(f.snapshot()).toEqual(before);
    expect(existsSync(artifact.path)).toBe(false);
    expect(existsSync(join(f.root, 'outputs/apk/.delivery.lock'))).toBe(false);
    expect(readDeliveryGeneration(f.root).files).toEqual(f.indexes('old-'));
    // Only a small failed generation journal/snapshots remain, no APK copies.
    expect(readdirSync(join(f.root, 'outputs/apk/.index-generations')).length).toBe(2);
  });
  it('keeps old canonical generation coherent while compatibility mirrors are changing', () => {
    const f = fixture();
    publishDelivery(f.root, [], f.indexes('new-'), (at: string) => {
      if (at.startsWith('mirror:')) expect(readDeliveryGeneration(f.root).files).toEqual(f.indexes('old-'));
    });
    expect(readDeliveryGeneration(f.root).files).toEqual(f.indexes('new-'));
  });
  it('rejects overwritten artifact evidence before any publication', () => {
    const f = fixture(), before = f.snapshot(), file = join(f.root, 'existing.json');
    writeFileSync(file, 'frozen');
    expect(() => publishDelivery(f.root, [{ path: file, bytes: Buffer.from('different') }], f.indexes('new-'))).toThrow('overwrite');
    expect(readFileSync(file, 'utf8')).toBe('frozen');
    expect(f.snapshot()).toEqual(before);
  });
  it('recovers a genuinely terminated publisher, restoring mirrors but preserving uncommitted evidence', () => {
    const f = fixture(), before = f.snapshot();
    const moduleUrl = pathToFileURL(resolve('scripts/delivery-publication.mjs')).href;
    const code = `import { publishDelivery } from ${JSON.stringify(moduleUrl)};
      const names = ['CATALOG.json','LATEST_DEBUG.json','LATEST_STABLE.json','INDEX.md'];
      publishDelivery(${JSON.stringify(f.root)}, [], new Map(names.map(n => [n, Buffer.from('new-' + n)])),
        step => { if (step === 'mirror:LATEST_DEBUG.json') process.exit(71); });`;
    const child = spawnSync(process.execPath, ['--input-type=module', '-e', code], { cwd: f.root, encoding: 'utf8' });
    expect(child.status, child.stderr).toBe(71);
    expect(readDeliveryGeneration(f.root).files).toEqual(f.indexes('old-'));
    expect(recoverDeliveryPublication(f.root)).toMatchObject({ recovered: true, committed: false });
    expect(f.snapshot()).toEqual(before);
    expect(recoverDeliveryPublication(f.root)).toEqual({ recovered: false });
  });
  it('never recovers over a live publisher, nor accepts a corrupt committed generation', () => {
    const f = fixture();
    const lock = join(f.root, 'outputs/apk/.delivery.lock');
    writeFileSync(lock, JSON.stringify({ pid: process.pid, generation: 'g-example' }));
    expect(() => recoverDeliveryPublication(f.root)).toThrow('still running');
    const { pointer } = readDeliveryGeneration(f.root);
    writeFileSync(join(f.root, 'outputs/apk/.index-generations', pointer.generation, 'CATALOG.json'), 'tampered');
    expect(() => readDeliveryGeneration(f.root)).toThrow('hash mismatch');
  });
  it.each(['apkSha256', 'apkSize', 'certificateSha256', 'applicationId', 'sourceSha256', 'buildId', 'appVersion', 'versionCode'])('never normalizes immutable identity field %s', (field) => {
    const expected = { artifactRole: 'debug', deviceAcceptance: 'NOT CLAIMED', [field]: 'expected' };
    expect(() => validateDeliveryReceipt({ ...expected, [field]: 'wrong', deviceAcceptance: 'PENDING / NOT VERIFIED' }, expected, 'frozen-record')).toThrow(field);
  });
});

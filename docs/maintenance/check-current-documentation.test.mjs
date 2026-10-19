import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateSections, section, markdownLinks, checkSnapshot, checkLocalLink, snapshotText } from './check-current-documentation.mjs';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createProjectScratch, removeProjectScratch } from '../../scripts/project-workspace.mjs';

const authority = { appVersion: '7.8.9', versionCode: 79, apkSha256: 'a'.repeat(64), buildCommit: 'b'.repeat(40), sourceSha256: 'c'.repeat(64), offlineRecovery: 'PENDING / NOT VERIFIED', historicalStable: { appVersion: '7.8.8', versionCode: 78, apkSha256: 'd'.repeat(64) } };
const evidence = { ok: true, sourceSha256: 'e'.repeat(64), engineeringBaseline: { sourceSha256: 'e'.repeat(64), git: { gitCommit: 'f'.repeat(40) } }, git: { gitCommit: '0'.repeat(40) } };
const block = (name, text) => `<!-- ${name}:start -->\n${text}\n<!-- ${name}:end -->\n`;
function fixture() {
  return block('engineering', `Verified engineering commit: \`${evidence.engineeringBaseline.git.gitCommit}\`\nVerified engineering source: \`${evidence.sourceSha256}\`\nEngineering closeout commit: \`${evidence.git.gitCommit}\``) +
    block('stable-current', `Current Local Stable: **${authority.appVersion} / vc${authority.versionCode}**\nAPK SHA256: \`${authority.apkSha256}\`\nOriginal build commit: \`${authority.buildCommit}\`\nOriginal build source: \`${authority.sourceSha256}\``) +
    block('stable-previous', `Previous Local Stable: **${authority.historicalStable.appVersion} / vc${authority.historicalStable.versionCode}**\nAPK SHA256: \`${authority.historicalStable.apkSha256}\``) +
    'Offline recovery: **PENDING / NOT VERIFIED**';
}
test('compares independently supplied authority and evidence, with no real current-version literal', () => { assert.doesNotThrow(() => validateSections(fixture(), authority, evidence)); });
test('legitimate same source at a different docs-only commit is not an artificial blocker', () => {
  const same = structuredClone(evidence); same.sourceSha256 = authority.sourceSha256; same.engineeringBaseline.sourceSha256 = authority.sourceSha256;
  assert.doesNotThrow(() => validateSections(fixture().replace(evidence.sourceSha256, authority.sourceSha256), authority, same));
});
test('rejects old current version', () => { assert.throws(() => validateSections(fixture().replace('7.8.9 / vc79', '7.8.8 / vc78'), authority, evidence), /identity mismatch/); });
test('rejects current/previous hash role swap', () => { assert.throws(() => validateSections(fixture().replace(authority.apkSha256, authority.historicalStable.apkSha256), authority, evidence), /identity mismatch/); });
test('rejects frozen build source presented as current engineering source', () => { assert.throws(() => validateSections(fixture().replace(evidence.sourceSha256, authority.sourceSha256), authority, evidence), /identity mismatch/); });
test('rejects false offline recovery PASS', () => { assert.throws(() => validateSections(fixture().replace('Offline recovery: **PENDING / NOT VERIFIED**', 'Offline recovery: **PASS**'), authority, evidence), /identity mismatch/); });
test('requires single ordered sections and unique identity lines', () => {
  assert.throws(() => section('', 'engineering'), /Missing/);
  assert.throws(() => section(block('engineering', '') + block('engineering', ''), 'engineering'), /duplicate/);
  assert.throws(() => section('<!-- engineering:end --><!-- engineering:start -->', 'engineering'), /Reversed/);
  assert.throws(() => validateSections(fixture().replace('<!-- stable-current:end -->', 'APK SHA256: wrong\n<!-- stable-current:end -->'), authority, evidence), /identity mismatch/);
});
test('keeps original historical text including whitespace, accepts only platform line-ending equivalence', () => {
  assert.equal(snapshotText('# Historical snapshot — NOT CURRENT AUTHORITY\n<!-- original:start -->\nold FAIL\n<!-- original:end -->\n'), 'old FAIL\n');
  assert.throws(() => snapshotText('old FAIL\n'), /framing/);
  assert.equal(checkSnapshot('old FAIL\r\n', 'old FAIL\n').length, 64);
  assert.throws(() => checkSnapshot('old PASS\n', 'old FAIL\n'), /changed/);
  assert.throws(() => checkSnapshot('old FAIL\n\n', 'old FAIL\n'), /changed/);
});
test('extracts active prose links, ignoring fenced examples', () => { assert.deepEqual(markdownLinks('[a](a.md)\n```text\n[x](not-real.md)\n```\n[b](<path with spaces.md>)'), ['a.md', 'path with spaces.md']); });
test('real local-link checks reject missing files, anchors, and project escape; external URLs are not fetched', () => {
  const root = createProjectScratch('documentation-links');
  try {
    writeFileSync(join(root, 'ok.md'), '# Real heading\n');
    assert.doesNotThrow(() => checkLocalLink(root, 'index.md', 'ok.md#real-heading'));
    assert.doesNotThrow(() => checkLocalLink(root, 'index.md', 'https://not-fetched.invalid/page'));
    assert.throws(() => checkLocalLink(root, 'index.md', 'missing.md'), /ENOENT/);
    assert.throws(() => checkLocalLink(root, 'index.md', 'ok.md#missing'), /Missing documentation anchor/);
    assert.throws(() => checkLocalLink(root, 'index.md', '../escape.md'), /escapes project/);
  } finally { removeProjectScratch(root); }
});

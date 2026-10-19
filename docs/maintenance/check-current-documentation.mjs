import { readFileSync, lstatSync } from 'node:fs';
import { resolve, relative, dirname, sep, isAbsolute } from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const canonical = text => text.replaceAll('\r\n', '\n');
function contained(root, path) {
  const target = resolve(root, path), part = relative(root, target);
  if (part === '..' || part.startsWith('..' + sep) || isAbsolute(part)) throw Error('Documentation link escapes project');
  let cursor = root;
  for (const name of part.split(sep).filter(Boolean)) {
    cursor = resolve(cursor, name);
    if (lstatSync(cursor).isSymbolicLink()) throw Error('Documentation reparse target rejected');
  }
  return target;
}
export function section(text, key) {
  const start = `<!-- ${key}:start -->`, end = `<!-- ${key}:end -->`;
  if (text.split(start).length !== 2 || text.split(end).length !== 2) throw Error(`Missing/duplicate section: ${key}`);
  const a = text.indexOf(start), b = text.indexOf(end);
  if (b < a) throw Error(`Reversed section: ${key}`);
  return text.slice(a + start.length, b);
}
function exactLine(text, key, value) {
  const lines = text.split('\n').map(line => line.trim()).filter(line => line.startsWith(key + ':'));
  if (lines.length !== 1 || lines[0] !== `${key}: ${value}`) throw Error(`Documentation identity mismatch: ${key}`);
}
export function validateSections(text, authority, evidence) {
  if (!evidence.ok || !evidence.engineeringBaseline?.git?.gitCommit || !evidence.sourceSha256 || evidence.sourceSha256 !== evidence.engineeringBaseline.sourceSha256) throw Error('Verified engineering evidence required');
  const engineering = section(text, 'engineering');
  exactLine(engineering, 'Verified engineering commit', '`' + evidence.engineeringBaseline.git.gitCommit + '`');
  exactLine(engineering, 'Verified engineering source', '`' + evidence.sourceSha256 + '`');
  exactLine(engineering, 'Engineering closeout commit', '`' + evidence.git.gitCommit + '`');
  const current = section(text, 'stable-current'), previous = section(text, 'stable-previous');
  exactLine(current, 'Current Local Stable', `**${authority.appVersion} / vc${authority.versionCode}**`);
  exactLine(current, 'APK SHA256', '`' + authority.apkSha256 + '`');
  exactLine(current, 'Original build commit', '`' + authority.buildCommit + '`');
  exactLine(current, 'Original build source', '`' + authority.sourceSha256 + '`');
  exactLine(previous, 'Previous Local Stable', `**${authority.historicalStable.appVersion} / vc${authority.historicalStable.versionCode}**`);
  exactLine(previous, 'APK SHA256', '`' + authority.historicalStable.apkSha256 + '`');
  exactLine(text, 'Offline recovery', '**' + authority.offlineRecovery + '**');
}
export function markdownLinks(text) {
  const prose = text.replace(/```[^\n]*\n[\s\S]*?```/g, '');
  return [...prose.matchAll(/\[[^\]\n]*\]\((<[^>]+>|[^)\n]+)\)/g)].map(match => match[1].replace(/^<|>$/g, ''));
}
export function checkSnapshot(actual, original) {
  if (canonical(actual) !== canonical(original)) throw Error('Historical snapshot text changed');
  return hash(canonical(original));
}
export function snapshotText(text) {
  text = canonical(text);
  const start = '<!-- original:start -->\n', end = '<!-- original:end -->';
  if (!text.startsWith('# Historical snapshot — NOT CURRENT AUTHORITY') || text.split(start).length !== 2 || text.split(end).length !== 2) throw Error('Historical snapshot framing missing/duplicated');
  const a = text.indexOf(start) + start.length, b = text.indexOf(end);
  if (b < a) throw Error('Historical snapshot framing reversed');
  return text.slice(a, b);
}
export function checkLocalLink(root, file, href) {
  if (/^(?:https?:|mailto:|codex:|plugin:)/i.test(href)) return;
  const [path, fragment] = href.split('#');
  const target = contained(root, path ? resolve(root, dirname(file), decodeURIComponent(path)) : file);
  if (fragment) {
    const contents = readFileSync(target, 'utf8');
    const slug = s => s.trim().toLowerCase().replace(/[^\p{L}\p{N}_\s-]/gu, '').replace(/\s/g, '-');
    const anchors = new Set([...contents.matchAll(/^#{1,6}\s+(.+)$/gm)].map(match => slug(match[1])));
    if (!anchors.has(decodeURIComponent(fragment))) throw Error(`Missing documentation anchor: ${href}`);
  }
}
export function checkCurrentDocumentation(root = process.cwd()) {
  root = resolve(root);
  const read = path => readFileSync(contained(root, path), 'utf8');
  const config = JSON.parse(read('docs/maintenance/active-documentation.json'));
  if (config.format !== 'documentation-navigation-v1') throw Error('Unknown documentation navigation format');
  const authority = JSON.parse(read('docs/LOCAL_STABLE_AUTHORITY.json'));
  const evidence = JSON.parse(read(config.engineeringEvidence));
  const checks = [], errors = [];
  for (const file of config.activeDocuments) {
    try {
      const text = read(file);
      if (file === 'docs/CURRENT_ENGINEERING_BASELINE.md') validateSections(text, authority, evidence);
      const links = markdownLinks(text);
      for (const href of links) checkLocalLink(root, file, href);
      checks.push({ file, links: links.length, ok: true });
    } catch (error) { errors.push({ file, error: error.message }); }
  }
  const snapshots = [];
  for (const entry of config.historicalSnapshots) {
    try {
      if (!/^[a-f0-9]{40}$/.test(entry.originalCommit) || !/^docs\/[A-Z_]+\.md$/.test(entry.originalPath)) throw Error('Invalid historical Git reference');
      const original = execFileSync('git', ['show', entry.originalCommit + ':' + entry.originalPath], { cwd: root, encoding: 'utf8', env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' } });
      snapshots.push({ file: entry.file, originalCommit: entry.originalCommit, canonicalSha256: checkSnapshot(snapshotText(read(entry.file)), original), ok: true });
    } catch (error) { errors.push({ file: entry.file, error: error.message }); }
  }
  return { ok: errors.length === 0, checks, snapshots, errors, scope: 'Explicit active navigation links + identity sections + historical Git text; not all historical links or artifact certification', releaseCertified: false };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    if (process.argv.length !== 2) throw Error('Documentation checker accepts no bypass or root override');
    const result = checkCurrentDocumentation(); console.log(JSON.stringify(result, null, 2)); process.exitCode = result.ok ? 0 : 1;
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}

import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {projectDirectory} from './project-workspace.mjs';

const project = fs.realpathSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
const owned = new WeakMap();
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const json = value => Buffer.from(JSON.stringify(value, null, 2) + '\n');
function identity(directory) {
  const stat = fs.lstatSync(directory, {bigint:true});
  if (!stat.isDirectory() || stat.isSymbolicLink() || fs.realpathSync(directory) !== path.resolve(directory)) throw Error('Unsafe evidence directory');
  return `${stat.dev}:${stat.ino}`;
}
function projectRoot(root) {
  root = path.resolve(root); const relative = path.relative(project, root);
  if (relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) throw Error('Evidence root outside project');
  identity(root); return root;
}
function outputBase(root, outputParent) {
  const base = path.resolve(root, outputParent ?? 'outputs/test-evidence');
  const part = path.relative(path.join(root, 'outputs'), base);
  if (part === '..' || part.startsWith('..' + path.sep) || path.isAbsolute(part)) throw Error('Evidence parent outside project outputs');
  return base;
}
function directoryIdentities(root, directory) {
  const entries = [[root, identity(root)]];
  let cursor = root;
  for (const name of path.relative(root, directory).split(path.sep)) {
    cursor = path.join(cursor, name); entries.push([cursor, identity(cursor)]);
  }
  return entries;
}
function owner(run) {
  const state = owned.get(run);
  if (!state || state.sealed) throw Error('Evidence run not owned or already sealed');
  for (const [directory,id] of state.identities) if (identity(directory) !== id) throw Error('Evidence directory replaced');
  return state;
}
function files(directory) {
  return fs.readdirSync(directory).sort().filter(name => name !== 'MANIFEST.json').map(name => {
    const file = path.join(directory, name), stat = fs.lstatSync(file);
    if (!stat.isFile() || stat.isSymbolicLink()) throw Error('Unexpected evidence file/directory');
    const bytes = fs.readFileSync(file); return {path:name,bytes:bytes.length,sha256:hash(bytes)};
  });
}
/** @param {string} label @param {string} [root] @param {string} [outputParent] */
export function createBrowserEvidenceRun(label, root = project, outputParent = undefined) {
  if (!/^[a-z][a-z0-9-]{0,60}$/.test(label)) throw Error('Unsafe evidence label');
  root = projectRoot(root);
  const base = outputBase(root, outputParent);
  const parent = projectDirectory(root, path.relative(root, path.join(base, label)));
  const directory = fs.mkdtempSync(path.join(parent, 'run-'));
  const run = Object.freeze({root,directory,runId:path.basename(directory),label,outputParent:base});
  owned.set(run,{sealed:false,identities:directoryIdentities(root,directory)});
  fs.writeFileSync(path.join(directory,'RUN.json'),json({format:1,runId:run.runId,label,status:'IN_PROGRESS',createdAt:new Date().toISOString()}),{flag:'wx'});
  return run;
}
export function browserEvidencePath(run, name) {
  owner(run);
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(name) || name === 'MANIFEST.json' || name === 'RUN.json') throw Error('Unsafe evidence filename');
  const target = path.join(run.directory,name);
  if (fs.existsSync(target)) throw Error('Refusing evidence overwrite');
  return target;
}
export function writeBrowserEvidence(run, name, bytes) {
  fs.writeFileSync(browserEvidencePath(run,name),bytes,{flag:'wx'});
}
export async function captureBrowserEvidence(run, name, capture) {
  browserEvidencePath(run, name);
  const bytes = await capture();
  writeBrowserEvidence(run, name, bytes);
}
export function finishBrowserEvidenceRun(run, status = 'COMPLETED') {
  const state = owner(run);
  if (!['COMPLETED','FAILED','INTERRUPTED'].includes(status)) throw Error('Invalid evidence status');
  const manifest = {format:1,runId:run.runId,label:run.label,status,finishedAt:new Date().toISOString(),rawBytes:true,
    releaseCertified:false,files:files(run.directory)};
  const bytes = json(manifest);fs.writeFileSync(path.join(run.directory,'MANIFEST.json'),bytes,{flag:'wx'});state.sealed=true;
  return {directory:run.directory,manifestSha256:hash(bytes),status};
}
/** @param {string} directory @param {string} [root] @param {string} [outputParent] */
export function verifyBrowserEvidenceRun(directory, root = project, outputParent = undefined) {
  root = projectRoot(root);directory = path.resolve(directory);
  const base = outputBase(root, outputParent);
  const part = path.relative(base,directory);
  if (part.startsWith('..') || path.isAbsolute(part) || part.split(path.sep).length !== 2) throw Error('Evidence path outside retained runs');
  directoryIdentities(root,directory);
  const manifestStat = fs.lstatSync(path.join(directory,'MANIFEST.json'));
  if (!manifestStat.isFile() || manifestStat.isSymbolicLink()) throw Error('Unsafe evidence manifest');
  const bytes = fs.readFileSync(path.join(directory,'MANIFEST.json')), manifest = JSON.parse(bytes);
  if (manifest.format !== 1 || manifest.runId !== path.basename(directory) || manifest.label !== path.basename(path.dirname(directory)) || !['COMPLETED','FAILED','INTERRUPTED'].includes(manifest.status)
    || manifest.rawBytes !== true || manifest.releaseCertified !== false || JSON.stringify(manifest.files) !== JSON.stringify(files(directory))) throw Error('Evidence manifest/file mismatch');
  return {directory,manifestSha256:hash(bytes),status:manifest.status};
}

import { afterAll, describe, expect, it } from 'vitest';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { baseIntegrity, patchBraces, sha256, spec, transform } from '../../scripts/patch-braces-security.mjs';

const root = process.cwd();
mkdirSync(resolve(root, '.release-work'), { recursive: true });
const scratch = mkdtempSync(resolve(root, '.release-work/braces-security-'));
const receipts: unknown[] = [];
const record = (receipt: unknown) => {
  receipts.push(receipt);
  writeFileSync(scratch + '.json', JSON.stringify({ revision: spec.revision, node: process.version, receipts }, null, 2));
};
const require = createRequire(import.meta.url);
type API = Record<string, (input: unknown, options?: Record<string, unknown>) => unknown>;
function fixture(name: string) {
  const directory = join(scratch, name);
  const target = join(directory, 'node_modules/braces');
  mkdirSync(target, { recursive: true });
  cpSync(resolve(root, 'node_modules/braces'), target, { recursive: true });
  for (const file of spec.files) {
    const path = join(target, file.path), source = readFileSync(path, 'utf8');
    if (sha256(source) === file.afterSha256) writeFileSync(path, transform(source, file, true));
    expect(sha256(readFileSync(path))).toBe(file.beforeSha256);
  }
  writeFileSync(join(directory, 'package-lock.json'), JSON.stringify({ packages: { 'node_modules/braces': {
    version: '3.0.3', integrity: baseIntegrity, resolved: 'https://registry.npmjs.org/braces/-/braces-3.0.3.tgz',
  } } }));
  return { directory, target };
}
function inventory(path: string): Record<string, string> {
  return Object.fromEntries(readdirSync(path, { withFileTypes: true }).flatMap(entry => {
    const full = join(path, entry.name);
    return entry.isDirectory() ? Object.entries(inventory(full)).map(([key, hash]) => [entry.name + '/' + key, hash]) : [[entry.name, sha256(readFileSync(full))]];
  }));
}
const baseline = fixture('baseline'), patched = fixture('patched');
const before = inventory(patched.target);
patchBraces(patched.directory);
const original = require(baseline.target) as API, secured = require(patched.target) as API;
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

// Boundary/deep AST intent derives from upstream PR72, pinned d0d575e.
// Differential fixtures and bounded child receipts are project adaptations.
describe('Project-maintained braces security backport', () => {
  it('requires actual installed postimages and preserves unrelated package bytes/identity', () => {
    expect(patchBraces(root, { check: true }).packages.length).toBeGreaterThan(0);
    const after = inventory(patched.target);
    expect(Object.keys(after).sort()).toEqual(Object.keys(before).sort());
    expect(Object.keys(after).filter(key => after[key] !== before[key]).sort()).toEqual(spec.files.map((file: { path: string }) => file.path).sort());
    expect(readFileSync(join(patched.target, 'LICENSE'), 'utf8')).toBe(readFileSync('vendor/security/braces/LICENSE', 'utf8'));
    expect(JSON.parse(readFileSync('package.json', 'utf8')).scripts.postinstall).toContain('node scripts/patch-braces-security.mjs &&');
  });
  it('is idempotent and validates each exact postimage', () => {
    const state = inventory(patched.target);
    expect(patchBraces(patched.directory).packages.every((item: { applied: boolean }) => !item.applied)).toBe(true);
    expect(inventory(patched.target)).toEqual(state);
    for (const file of spec.files) expect(state[file.path]).toBe(file.afterSha256);
  });
  it.each(['compile', 'expand', 'stringify'])('bounded baseline/patched depth-20000 AST receipt: %s', operation => {
    const probe = (target: string) => {
      const script = `const braces=require(${JSON.stringify(target)}); let ast={type:'root',nodes:[{type:'text',value:'x'}]};
        for(let i=0;i<20000;i++)ast={type:'root',nodes:[ast]};
        try{braces[${JSON.stringify(operation)}](ast);console.log(JSON.stringify({ok:true}))}
        catch(error){console.log(JSON.stringify({name:error.name,message:error.message}))}`;
      const result = spawnSync(process.execPath, ['--max-old-space-size=128', '-e', script], { encoding: 'utf8', timeout: 5000, maxBuffer: 16384 });
      expect(result.error).toBeUndefined(); expect(result.status, result.stderr).toBe(0);
      record({ operation, target, payload: 'acyclic AST depth 20000', status: result.status, stdout: result.stdout, stderr: result.stderr });
      return JSON.parse(result.stdout.trim());
    };
    const old = probe(baseline.target), fixed = probe(patched.target);
    expect(old.name).toBe('RangeError'); expect(old.message).toMatch(/Maximum call stack size exceeded/);
    expect(fixed.name).toBe('RangeError'); expect(fixed.message).toBe('AST depth (101), exceeds max depth (100)');
  });
  it('records runtime-dependent original depth-4000 string and bounded patched rejection', () => {
    for (const operation of ['compile', 'expand']) {
      for (const [target, isPatched] of [[baseline.target, false], [patched.target, true]] as const) {
        const script = `const b=require(${JSON.stringify(target)}), s='{'.repeat(4000)+'a,b'+'}'.repeat(4000);
          try{b[${JSON.stringify(operation)}](s);console.log('completed')}catch(e){console.log(e.name+': '+e.message)}`;
        const result = spawnSync(process.execPath, ['--max-old-space-size=128', '-e', script], { encoding: 'utf8', timeout: 5000, maxBuffer: 16384 });
        expect(result.error).toBeUndefined(); expect(result.status, result.stderr).toBe(0);
        record({ operation, target, payload: 'brace string depth 4000', status: result.status, stdout: result.stdout, stderr: result.stderr });
        if (isPatched) expect(result.stdout.trim()).toBe('SyntaxError: Input depth (101), exceeds max depth (100)');
        else expect(result.stdout.trim()).toMatch(/^(completed|RangeError: Maximum call stack size exceeded)$/);
      }
    }
  });
  it.each([99, 100, 101])('parser and direct AST boundary depth %i', depth => {
    const bracePattern = '{'.repeat(depth) + 'x' + '}'.repeat(depth);
    if (depth <= 100) expect(secured.stringify(secured.parse(bracePattern))).toBe(bracePattern);
    else expect(() => secured.parse(bracePattern)).toThrow('Input depth (101), exceeds max depth (100)');
    const pattern = '('.repeat(depth) + 'x' + ')'.repeat(depth);
    if (depth <= 100) {
      expect(secured.stringify(secured.parse(pattern))).toBe(pattern);
      expect(secured.compile(pattern)).toBe(original.compile(pattern));
      expect(secured.expand(pattern)).toEqual(original.expand(pattern));
    } else expect(() => secured.parse(pattern)).toThrow('Input depth (101), exceeds max depth (100)');
    for (const operation of ['compile', 'expand', 'stringify']) {
      let ast: { type: string; nodes: unknown[] } = { type: 'root', nodes: [{ type: 'text', value: 'x' }] };
      for (let i = 0; i < depth; i++) ast = { type: 'root', nodes: [ast] };
      if (depth <= 100) expect(() => secured[operation](ast)).not.toThrow();
      else expect(() => secured[operation](ast)).toThrow('AST depth (101), exceeds max depth (100)');
    }
  });
  it('counts combined braces/parentheses, resets siblings, and enforces smaller/capped limits', () => {
    expect(() => secured.parse('{(x)}', { maxDepth: 1 })).toThrow('Input depth (2)');
    expect(() => secured.parse('{x}{y}', { maxDepth: 1 })).not.toThrow();
    expect(() => secured.parse('(((x)))', { maxDepth: 2 })).toThrow('Input depth (3)');
    for (const maxDepth of [Infinity, NaN, 'unlimited', 10000]) {
      expect(() => secured.parse('('.repeat(101) + 'x' + ')'.repeat(101), { maxDepth })).toThrow('Input depth (101)');
      let ast: { type: string; nodes: unknown[] } = { type: 'root', nodes: [] };
      for (let i = 0; i < 101; i++) ast = { type: 'root', nodes: [ast] };
      for (const op of ['compile', 'expand', 'stringify']) expect(() => secured[op](ast, { maxDepth })).toThrow('AST depth (101)');
    }
    expect(() => secured.parse('(x)', { maxDepth: 0 })).toThrow('Input depth (1)');
    const cycle: { type: string; nodes: unknown[] } = { type: 'root', nodes: [] }; cycle.nodes.push(cycle);
    for (const op of ['compile', 'expand', 'stringify']) expect(() => secured[op](cycle)).toThrow('AST depth (101)');
  });
  it.each(['{a,b}', 'a{1..3}', 'foo/{bar,baz}', '{a,{b,c}}', '{01..05..2}', '{a..e}', '\\{a,b\\}', '{}', '{a}', '{a,b', '(a{b,c})', '${a,b}', '{1..x}', 'x'])('normal public APIs and direct AST stay compatible: %s', pattern => {
    for (const options of [{}, { escapeInvalid: true }, { keepEscaping: true, keepQuotes: true }, { rangeLimit: 2 }]) {
      for (const op of ['compile', 'expand', 'stringify']) {
        const run = (api: API, ast: boolean) => {
          try { return { value: api[op](ast ? api.parse(pattern, options) : pattern, options) }; }
          catch (error) { return { error: (error as Error).name + ': ' + (error as Error).message }; }
        };
        // stringify accepts AST only; compile/expand accept both string and AST publicly.
        if (op !== 'stringify') expect(run(secured, false)).toEqual(run(original, false));
        expect(run(secured, true)).toEqual(run(original, true));
      }
    }
  });
  it.each(['missing-check', 'partial', 'tampered', 'version', 'integrity', 'no-target', 'installed-identity', 'symlink'])('fails closed without further writes: %s', kind => {
    const fresh = fixture('failure-' + kind);
    const lockPath = join(fresh.directory, 'package-lock.json');
    const lock = JSON.parse(readFileSync(lockPath, 'utf8'));
    const file = spec.files[0], path = join(fresh.target, file.path);
    if (kind === 'partial') writeFileSync(path, transform(readFileSync(path, 'utf8'), file));
    if (kind === 'tampered') writeFileSync(path, readFileSync(path, 'utf8') + '\n// unknown change\n');
    if (kind === 'version') lock.packages['node_modules/braces'].version = '3.0.4';
    if (kind === 'integrity') lock.packages['node_modules/braces'].integrity = 'unknown';
    if (kind === 'no-target') lock.packages = {};
    if (kind === 'installed-identity') {
      const installed = JSON.parse(readFileSync(join(fresh.target, 'package.json'), 'utf8'));
      installed.name = 'renamed'; writeFileSync(join(fresh.target, 'package.json'), JSON.stringify(installed));
    }
    if (kind === 'symlink') {
      const other = fixture('symlink-external');
      rmSync(fresh.target, { recursive: true, force: true });
      symlinkSync(other.target, fresh.target, 'junction');
    }
    writeFileSync(lockPath, JSON.stringify(lock));
    const state = inventory(fresh.target);
    expect(() => patchBraces(fresh.directory, { check: kind === 'missing-check' })).toThrow();
    expect(inventory(fresh.target)).toEqual(state);
  });
});

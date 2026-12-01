import { describe, expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, writeFileSync, rmSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { checkDrizzleToolchain, RELEASE_AUDIT_COMMANDS } from '../../scripts/check-drizzle-toolchain.mjs';

const root = process.cwd();
const cli = resolve(root, 'tools/drizzle/node_modules/drizzle-kit/bin.cjs');
function sqlFiles(path: string): string[] {
  return readdirSync(path, { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? sqlFiles(join(path, entry.name)) : entry.name.endsWith('.sql') ? [join(path, entry.name)] : []);
}

describe('Isolated D1 development tooling; runtime ORM remains unchanged', () => {
  it('keeps app ORM pinned and checks both locked installations without the deprecated chain', () => {
    expect(checkDrizzleToolchain(root)).toEqual({ ok: true, errors: [] });
    const app = JSON.parse(readFileSync('package.json', 'utf8'));
    expect(app.dependencies['drizzle-orm']).toBe('0.45.2');
    expect(app.devDependencies['drizzle-kit']).toBeUndefined();
    expect(app.scripts.postinstall).toContain('npm ci --prefix tools/drizzle');
    expect(readFileSync('db/schema.ts', 'utf8').trim()).toMatch(/export \{\};$/);
  });
  it('fails closed when the isolated toolchain is missing', () => {
    const fixture = mkdtempSync(resolve(root, '.release-work/missing-drizzle-'));
    try { expect(checkDrizzleToolchain(fixture).ok).toBe(false); }
    finally { rmSync(fixture, { recursive: true, force: true }); }
  });
  it('does not hide separate tooling from full and production audit gates', () => {
    expect(RELEASE_AUDIT_COMMANDS).toEqual([
      'npm audit', 'npm audit --omit=dev',
      'npm audit --prefix tools/drizzle', 'npm audit --omit=dev --prefix tools/drizzle',
    ]);
    const preflight = readFileSync('scripts/release-preflight.mjs', 'utf8');
    expect(preflight).toContain('runSecurityAudits(root, auditEvidence)');
    expect(preflight).toContain('certification = stable || candidate');
    expect(preflight).toContain('certification && !securityGovernance.ok');
    expect(preflight).toContain('exitCode: audits[AUDIT_NAMES[index]].exitCode');
    expect(preflight).toContain('checkDrizzleToolchain(root).errors');
  });
  it('refuses to convert nonempty legacy migration history and leaves it byte-identical', () => {
    const fixture = mkdtempSync(resolve(root, '.release-work/legacy-drizzle-'));
    try {
      mkdirSync(join(fixture, 'meta'));
      const journal = join(fixture, 'meta/_journal.json');
      const original = '{"version":"7","dialect":"sqlite","entries":[{"tag":"0000_historical"}]}';
      writeFileSync(journal, original);
      const result = spawnSync(process.execPath, ['scripts/generate-d1-schema.mjs', `--out=${fixture}`], { cwd: root, encoding: 'utf8', timeout: 10000 });
      expect(result.status).toBe(1);
      expect(result.stderr).toContain('no automatic conversion');
      expect(readFileSync(journal, 'utf8')).toBe(original);
      expect(sqlFiles(fixture)).toEqual([]);
    } finally { rmSync(fixture, { recursive: true, force: true }); }
  });
  it('generates compatible SQLite semantics from unchanged app ORM definitions, in disposable memory only', () => {
    const fixture = mkdtempSync(resolve(root, '.release-work/drizzle-sql-regression-'));
    const legacy = new DatabaseSync(':memory:'), current = new DatabaseSync(':memory:');
    try {
      const modulePath = resolve(root, 'node_modules/drizzle-orm/sqlite-core/index.js').replaceAll('\\', '/');
      writeFileSync(join(fixture, 'schema.ts'), `import { sqliteTable, integer, text, real } from '${modulePath}';
export const testOnly = sqliteTable('test_only_compatibility', { id: integer('id').primaryKey(), name: text('name').notNull(), value: real('value') });`);
      const out = join(fixture, 'generated').replaceAll('\\', '/');
      writeFileSync(join(fixture, 'config.ts'), `export default ${JSON.stringify({ dialect: 'sqlite', schema: join(fixture, 'schema.ts').replaceAll('\\', '/'), out })};`);
      const result = spawnSync(process.execPath, [cli, 'generate', `--config=${join(fixture, 'config.ts')}`], { cwd: root, encoding: 'utf8', timeout: 30000 });
      expect(result.status, result.stdout + result.stderr).toBe(0);
      const files = sqlFiles(out);
      expect(files.length).toBe(1);
      const generated = readFileSync(files[0], 'utf8');
      // Captured before migration with CLI 0.31.10 / ORM 0.45.2.
      legacy.exec('CREATE TABLE `test_only_compatibility` (`id` integer PRIMARY KEY NOT NULL, `name` text NOT NULL, `value` real);');
      current.exec(generated);
      for (const database of [legacy, current]) {
        database.exec("INSERT INTO test_only_compatibility VALUES (NULL, 'first', 1.5);");
        database.exec("INSERT INTO test_only_compatibility VALUES (2, 'second', NULL);");
        expect(() => database.exec('INSERT INTO test_only_compatibility VALUES (3, NULL, 0);')).toThrow();
        expect(() => database.exec("INSERT INTO test_only_compatibility VALUES (2, 'duplicate', 0);")).toThrow();
      }
      expect(current.prepare('SELECT * FROM test_only_compatibility ORDER BY id').all()).toEqual(legacy.prepare('SELECT * FROM test_only_compatibility ORDER BY id').all());
      expect(current.prepare('SELECT name, type, pk FROM pragma_table_info(?)').all('test_only_compatibility')).toEqual(legacy.prepare('SELECT name, type, pk FROM pragma_table_info(?)').all('test_only_compatibility'));
    } finally {
      legacy.close(); current.close(); rmSync(fixture, { recursive: true, force: true });
    }
  }, 40000);
});

import { expect, it } from 'vitest';
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DATABASE_VERSION } from '@/src/features/backup/backup';
import { readSchemas } from '../../scripts/release-metadata.mjs';
import { createProjectScratch, removeProjectScratch } from '../../scripts/project-workspace.mjs';

it('manifest reader independently checks Dexie against backup version and refuses drift in either direction', () => {
  const root = process.cwd(), scratch = createProjectScratch('schema-boundary');
  expect(readSchemas(root).databaseVersion).toBe(DATABASE_VERSION);
  try {
    for (const dir of ['src/database', 'src/features/backup', 'src/versioning']) mkdirSync(join(scratch, dir), { recursive: true });
    for (const file of ['src/database/db.ts', 'src/features/backup/backup.ts', 'src/versioning/provenance.ts']) cpSync(join(root, file), join(scratch, file));
    const path = join(scratch, 'src/features/backup/backup.ts'), original = readFileSync(path, 'utf8');
    expect(readSchemas(scratch)).toEqual(readSchemas(root));
    for (const version of [DATABASE_VERSION - 1, DATABASE_VERSION + 1]) {
      writeFileSync(path, original.replace(/DATABASE_VERSION = \d+/, `DATABASE_VERSION = ${version}`));
      expect(() => readSchemas(scratch)).toThrow('Dexie/backup database version mismatch');
    }
  } finally { removeProjectScratch(scratch); }
});

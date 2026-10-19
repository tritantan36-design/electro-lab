import { describe, expect, it } from 'vitest';
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capabilityPlan, checkCapability } from '../../scripts/project-capabilities.mjs';
import { checkDrizzleToolchain } from '../../scripts/check-drizzle-toolchain.mjs';
import { createProjectScratch, removeProjectScratch } from '../../scripts/project-workspace.mjs';

describe('explicit capabilities do not exempt the release toolchain', () => {
  it('rejects unknown capabilities and never grants release authority', () => {
    expect(() => capabilityPlan('unknown')).toThrow('Unknown capability');
    expect(capabilityPlan('local')).toMatchObject({ d1Install: false, releaseCertified: false });
    expect(capabilityPlan('d1')).toMatchObject({ d1Install: true, releaseCertified: false });
    expect(checkCapability(process.cwd(), 'd1')).toMatchObject({ ok: true, d1BindingConfigured: false, r2BindingConfigured: false });
  });
  it('local metadata validation works without an installed D1 CLI, but full release validation fails closed', () => {
    const root = process.cwd(), scratch = createProjectScratch('capability');
    try {
      mkdirSync(join(scratch, 'tools/drizzle'), { recursive: true }); mkdirSync(join(scratch, '.openai'));
      for (const file of ['package.json', 'package-lock.json', 'tools/drizzle/package.json', 'tools/drizzle/package-lock.json', '.openai/hosting.json']) cpSync(join(root, file), join(scratch, file));
      expect(checkCapability(scratch, 'local')).toMatchObject({ ok: true, releaseCertified: false });
      expect(checkDrizzleToolchain(scratch).ok).toBe(false);
      const path = join(scratch, 'tools/drizzle/package-lock.json');
      const lock = JSON.parse(readFileSync(path, 'utf8')); lock.packages['node_modules/drizzle-kit'].version = 'forged';
      writeFileSync(path, JSON.stringify(lock));
      expect(checkCapability(scratch, 'local').ok).toBe(false);
    } finally { removeProjectScratch(scratch); }
  });
});

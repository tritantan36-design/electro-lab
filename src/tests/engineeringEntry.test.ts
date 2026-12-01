import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { ESLint } from 'eslint';

describe('Current engineering entry and maintenance scope', () => {
  it('keeps both current entries connected to distinct source, RC and Stable roles', () => {
    for (const file of ['docs/CURRENT_ENGINEERING_BASELINE.md', 'docs/CURRENT_DOCUMENTATION_INDEX.md']) {
      const text = readFileSync(file, 'utf8');
      expect(text).toContain('(CONTROLLED_REMEDIATION_2026_12_01.md)');
    }
    const entry = readFileSync('docs/CONTROLLED_REMEDIATION_2026_12_01.md', 'utf8');
    expect(entry).toContain('REMOTE_CI_PENDING');
    expect(entry).toContain('RETENTION FAIL');
    expect(entry).toContain('136911db6b98089d81b785e9b86d3f77a7139700e86c6052b244fa6a8df9d5ca');
    expect(entry).toContain('6daecec8a0f4cc2ee0b341caf6d683017ba3e37f7a3fe008b706fc18fde38130');
    for (const file of ['docs/WORKER_PREVIEW_AND_CI.md', 'docs/PROJECT_CODE_TEST_RELEASE_AUDIT_2026_12_01.md', 'docs/HISTORICAL_CURRENT_ENGINEERING_BASELINE_THROUGH_PHASE_5.md']) expect(existsSync(file)).toBe(true);
  });
  it('excludes historical evidence while keeping maintained build and release scripts visible', async () => {
    const lint = new ESLint();
    expect(await lint.isPathIgnored('outputs/audits/historical.js')).toBe(true);
    for (const file of ['scripts/release-doctor.mjs', 'src/tests/engineeringEntry.test.ts', 'build/sites-vite-plugin.ts', 'vite.config.ts']) {
      expect(await lint.isPathIgnored(file), file).toBe(false);
    }
  });
});

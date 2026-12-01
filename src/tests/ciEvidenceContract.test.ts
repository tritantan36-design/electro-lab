import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { load } = createRequire(import.meta.url)('js-yaml');
describe('CI evidence scope and independent security results', () => {
  it('parses the workflow and restricts evidence to explicit diagnostic paths', () => {
    const workflow = load(readFileSync('.github/workflows/quality.yml', 'utf8'));
    expect(workflow.permissions).toEqual({ contents: 'read' });
    const steps = workflow.jobs.quality.steps as Array<{ name: string; run?: string; uses?: string; if?: string; with?: Record<string, unknown> }>;
    const security = steps.find(step => step.name === 'Independent live security audits');
    expect(security?.run).toContain('node scripts/check-security-exceptions.mjs');
    expect(security?.if).toContain("steps.install.outcome == 'success'");
    const upload = steps.find(step => step.uses?.startsWith('actions/upload-artifact@'));
    expect(upload?.if).toBe('always()');
    expect(String(upload?.with?.path).trim().split('\n').sort()).toEqual(['outputs/ci-evidence/', 'outputs/npm-logs/']);
    expect(upload?.with?.['if-no-files-found']).toBe('error');
    expect(steps.find(step => step.name === 'Install dependencies')?.run).toBe('node scripts/npm-run.mjs -- ci');
  });
});

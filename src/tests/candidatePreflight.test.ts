import { afterEach, describe, expect, it, vi } from 'vitest';

const scenario = vi.hoisted(() => ({ audit: '', engineeringFailure: false }));
vi.mock('../../scripts/quality-gate-plan.mjs', async importOriginal => ({
  ...await importOriginal<typeof import('../../scripts/quality-gate-plan.mjs')>(),
  runQualityGates: () => ({ errors: scenario.engineeringFailure ? ['test: fixture failure'] : [] }),
}));
vi.mock('../../scripts/check-security-exceptions.mjs', async importOriginal => ({
  ...await importOriginal<typeof import('../../scripts/check-security-exceptions.mjs')>(),
  runSecurityAudits: () => Object.fromEntries(['rootFull', 'rootOmitDev', 'toolingFull', 'toolingOmitDev'].map(name => {
    const fail = scenario.audit === name || scenario.audit === 'network';
    return [name, { exitCode: fail ? 1 : 0, error: fail ? 'fixture registry failure' : null,
      audit: fail ? null : { auditReportVersion: 2, vulnerabilities: {}, metadata: { vulnerabilities: { info: 0, low: 0, moderate: 0, high: 0, critical: 0, total: 0 } } } }];
  })),
}));
import { runPreflight } from '../../scripts/release-preflight.mjs';

afterEach(() => { scenario.audit = ''; scenario.engineeringFailure = false; });
describe('Candidate entry propagates actual validator failures', () => {
  it.each(['rootFull', 'rootOmitDev', 'toolingFull', 'toolingOmitDev', 'network'])('fails candidate certification on %s', audit => {
    scenario.audit = audit;
    const result = runPreflight(['--candidate', '--full']);
    expect(result).toMatchObject({ engineeringOk: true, securityOk: false, artifactCertified: false, ok: false });
    expect(result.securityGovernance?.ok).toBe(false);
  });
  it('keeps a clean security result distinct from engineering failure', () => {
    scenario.engineeringFailure = true;
    expect(runPreflight(['--candidate', '--full'])).toMatchObject({ engineeringOk: false, securityOk: true, artifactCertified: false, ok: false });
  });
  it('permits a clean engineering candidate without certifying an absent artifact', () => {
    expect(runPreflight(['--candidate', '--full'])).toMatchObject({ engineeringOk: true, securityOk: true, artifactCertified: false, ok: true });
  });
  it('does not turn missing full execution into a certification result', () => {
    expect(runPreflight(['--candidate'])).toMatchObject({ securityOk: null, artifactCertified: false, ok: false });
  });
});

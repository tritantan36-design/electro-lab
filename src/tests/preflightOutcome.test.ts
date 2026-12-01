import { describe, expect, it } from 'vitest';
import { preflightOutcome } from '../../scripts/preflight-outcome.mjs';
import { runPreflight } from '../../scripts/release-preflight.mjs';

describe('Explicit engineering, security and artifact outcomes', () => {
  it.each(['root audit', 'Drizzle audit', 'network error'])('refuses certification on %s failure', () => {
    expect(preflightOutcome({ certification: true, full: true, engineeringOk: true, securityGovernance: { ok: false }, hasManifest: true }))
      .toEqual({ engineeringOk: true, securityOk: false, artifactCertified: false, ok: false });
  });
  it('distinguishes unrun security from a clean audit', () => {
    expect(preflightOutcome({ certification: true, full: true, engineeringOk: true, hasManifest: true, securityGovernance: undefined }))
      .toMatchObject({ securityOk: null, artifactCertified: false, ok: false });
  });
  it('requires engineering and manifest checks as well as clean security', () => {
    for (const engineeringOk of [true, false]) for (const hasManifest of [true, false]) {
      const result = preflightOutcome({ certification: true, full: true, engineeringOk, securityGovernance: { ok: true }, hasManifest });
      expect(result.artifactCertified).toBe(engineeringOk && hasManifest);
      expect(result.ok).toBe(engineeringOk);
    }
  });
  it('keeps development diagnostics explicit about unverified security', () => {
    expect(runPreflight()).toMatchObject({ mode: 'debug-governance', securityOk: null, artifactCertified: false });
    expect(runPreflight(['--candidate'])).toMatchObject({ mode: 'candidate', ok: false, artifactCertified: false });
  });
});

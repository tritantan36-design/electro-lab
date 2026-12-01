import { describe, expect, it } from 'vitest';
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { diagnoseSecurityIdentity } from '../../scripts/diagnose-security-identity.mjs';
import { releaseDoctor } from '../../scripts/release-doctor.mjs';
import { readVersions } from '../../scripts/release-metadata.mjs';
import { createProjectScratch, removeProjectScratch } from '../../scripts/project-workspace.mjs';
import { registerApprovedExceptionFixture } from './helpers/approvedExceptionFixture';

const root = process.cwd();
const approved = registerApprovedExceptionFixture(root);

describe('Offline security diagnosis at the doctor boundary', () => {
  it('permits the current new graph without certifying an audit or lending the old exception', () => {
    const result = releaseDoctor(root, { profile: 'new-candidate', expected: readVersions(root) });
    const check = result.checks?.find(item => item.name === 'current-security-identity');
    expect(check).toMatchObject({ ok: true, detail: { exceptionApplicable: false, liveAudit: 'NOT RUN', securityCertified: false } });
    expect(result.errors.some(error => error.startsWith('current-security-identity:'))).toBe(false);
    expect(result.releaseCertified).toBe(false);
  });

  it('recognizes the original approved fixture only as eligible for live verification', () => {
    expect(diagnoseSecurityIdentity(approved())).toMatchObject({ exceptionApplicable: true, securityCertified: false, liveAudit: 'NOT RUN' });
  });

  it.each(['revoked', 'damaged-policy', 'patch-source', 'installed-manifest', 'missing-tree', 'patch-bytes'])('fails closed for %s', mode => {
    const scratch = createProjectScratch('doctor-security');
    try {
      cpSync(approved(), scratch, { recursive: true });
      const policyPath = join(scratch, 'scripts/security-exceptions.json');
      if (mode === 'revoked') {
        const policy = JSON.parse(readFileSync(policyPath, 'utf8'));
        policy.exceptions[0].ownerApproved = false;
        writeFileSync(policyPath, JSON.stringify(policy));
      }
      if (mode === 'damaged-policy') writeFileSync(policyPath, '{');
      if (mode === 'patch-source') writeFileSync(join(scratch, 'scripts/patch-braces-security.mjs'), 'changed');
      if (mode === 'installed-manifest') writeFileSync(join(scratch, 'node_modules/braces/package.json'), '{}');
      if (mode === 'missing-tree') rmSync(join(scratch, 'node_modules/braces/package.json'));
      if (mode === 'patch-bytes') writeFileSync(join(scratch, 'node_modules/braces/lib/parse.js'), 'changed');
      expect(() => diagnoseSecurityIdentity(scratch)).toThrow();
    } finally { removeProjectScratch(scratch); }
  });
});

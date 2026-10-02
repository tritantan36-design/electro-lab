import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export function signingPolicy(root = process.cwd()) {
  return JSON.parse(readFileSync(join(root, 'scripts/release-signing-policy.json'), 'utf8'));
}

export function validateSigningPolicy(policy) {
  const fingerprint = (value) => /^[a-f0-9]{64}$/.test(value ?? '');
  return policy?.policyVersion === 1 && policy.package === 'cn.minc.electrocatalysislab'
    && policy.activeSigningMode === 'legacy-continuity' && policy.rotationStatus === 'deferred'
    && policy.newRotationKeyStatus === 'inactive' && policy.ownerApproved === true
    && policy.validationSdkVersion === 36 && policy.rotationMinSdkVersion === 33 && fingerprint(policy.lineageSha256)
    && typeof policy.ownerDecision === 'string' && policy.ownerDecision.trim()
    && /^\d{4}-\d{2}-\d{2}$/.test(policy.decisionDate ?? '')
    && fingerprint(policy.approvedLegacyCertificateSha256) && fingerprint(policy.newRotationCertificateSha256)
    && policy.certificateSha256 === policy.approvedLegacyCertificateSha256
    && policy.legacyCertificateSha256 === policy.approvedLegacyCertificateSha256
    && policy.newRotationCertificateSha256 !== policy.approvedLegacyCertificateSha256
    ? [] : ['Approved legacy signing policy missing, ambiguous or changed'];
}

export function validateLegacySignatureMetadata(value, policy) {
  const errors = validateSigningPolicy(policy);
  if (value.signingMode !== 'legacy-continuity' || value.rotationStatus !== 'deferred'
      || value.signatureVerified !== true || value.signingSdkVersion !== 36
      || value.certificateSha256 !== policy?.approvedLegacyCertificateSha256
      || value.rotationMinSdkVersion !== null || !Array.isArray(value.signingLineage) || value.signingLineage.length !== 0) {
    errors.push('Verified approved legacy certificate required; rotation is deferred');
  }
  return errors;
}

export function preflightOutcome({ certification, full, engineeringOk, securityGovernance, hasManifest }) {
  const securityOk = securityGovernance === undefined ? null : securityGovernance.ok === true;
  const ok = engineeringOk && (!certification || full && securityOk === true);
  return { engineeringOk, securityOk, artifactCertified: Boolean(certification && full && hasManifest && ok), ok };
}

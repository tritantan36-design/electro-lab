import { createHash } from 'node:crypto';
import { readFileSync, realpathSync } from 'node:fs';
import { resolve, join } from 'node:path';

export const ADVISORY = 'GHSA-vfj7-8cjw-p6xm';
export const AUDIT_NAMES = ['rootFull', 'rootOmitDev', 'toolingFull', 'toolingOmitDev'];
export const digest = bytes => createHash('sha256').update(bytes).digest('hex');
export function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object') return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}';
  return JSON.stringify(value);
}
export const objectDigest = value => digest(canonical(value));
export const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
export const readSecurityPolicy = (root = process.cwd()) => readJson(join(root, 'scripts/security-exceptions.json'));
export function approvedException(policy) {
  const e = policy?.exceptions?.[0];
  if (policy?.policyVersion !== 2 || policy.exceptions.length !== 1 || e.id !== ADVISORY || e.cve !== 'CVE-2026-93687' ||
      e.package !== 'braces' || e.version !== '3.0.3' || e.scope !== 'root-full-audit-only' || e.type !== 'verified-local-backport' ||
      e.temporary !== true || e.ownerApproved !== true || Object.hasOwn(e, 'releaseLine') ||
      e.governanceMode !== 'standing-security-identity' || e.versionBinding !== 'security-identity-only' ||
      canonical(e.projectScope) !== canonical({ project: 'electrocatalysis-lab', packageName: 'electrocatalysis-lab-pwa', applicationId: 'cn.minc.electrocatalysislab', majorVersion: 1 }) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(e.approvedAt ?? '') ||
      canonical(e.review) !== canonical(['every-dependency-update', 'before-every-stable-release', 'advisory-metadata-change']) ||
      ['patchSpecSha256', 'patchScriptSha256', 'installedPostimageSetSha256', 'securitySuiteSha256', 'advisorySha256', 'dependencyGraphSha256', 'auditMappingSha256'].some(key => !/^[a-f0-9]{64}$/.test(e[key] ?? ''))) {
    throw new Error('Exact single-advisory owner policy missing/revoked/changed');
  }
  return e;
}
export function projectIdentity(root = process.cwd()) {
  return { project: 'electrocatalysis-lab', packageName: readJson(join(root, 'package.json')).name,
    applicationId: readJson(join(root, 'capacitor.config.json')).appId };
}
export function validateStandingScope(e, versions, project) {
  if (canonical(project) !== canonical({ project: e.projectScope.project, packageName: e.projectScope.packageName, applicationId: e.projectScope.applicationId })) throw new Error('Standing exception project scope mismatch; review required');
  const match = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(versions?.appVersion ?? '');
  if (!match || Number(match[1]) !== e.projectScope.majorVersion || !Number.isSafeInteger(versions?.versionCode) || versions.versionCode <= 0 || versions.versionCode > 2100000000) throw new Error('Standing exception major/version context unsupported; review required');
}
export function advisoryProjection(a) {
  return Object.fromEntries(['ghsa_id', 'cve_id', 'summary', 'description', 'type', 'severity', 'source_code_location', 'identifiers', 'references', 'published_at', 'updated_at', 'withdrawn_at', 'vulnerabilities', 'cvss_severities', 'cwes'].map(key => [key, a[key]]));
}
export function auditMapping(audit) {
  return Object.fromEntries(Object.entries(audit.vulnerabilities).map(([name, value]) => [name, Object.fromEntries(Object.entries(value).filter(([key]) => key !== 'fixAvailable'))]));
}
export function dependencyGraph(root) {
  return dependencyGraphFrom(readJson(join(root, 'package.json')), readJson(join(root, 'package-lock.json')));
}
export function dependencyGraphFrom(pkg, lock) {
  const names = ['@next/eslint-plugin-next', 'eslint-config-next', 'braces', 'fast-glob', 'micromatch', 'vinext', 'vite-plugin-commonjs', 'vite-plugin-dynamic-import'];
  return {
    roots: Object.fromEntries(names.filter(name => pkg.devDependencies[name]).map(name => [name, pkg.devDependencies[name]])),
    entries: Object.fromEntries(Object.entries(lock.packages).filter(([path]) => names.some(name => path.endsWith('node_modules/' + name)))),
  };
}
export function patchIdentity(root, policy = readSecurityPolicy(root)) {
  const e = approvedException(policy);
  const specPath = join(root, 'vendor/security/braces/patch.json');
  if (digest(readFileSync(specPath)) !== e.patchSpecSha256 || digest(readFileSync(join(root, 'scripts/patch-braces-security.mjs'))) !== e.patchScriptSha256 ||
      digest(readFileSync(join(root, 'src/tests/bracesSecurityPatch.test.ts'))) !== e.securitySuiteSha256) throw new Error('Approved patch/spec/security-suite hash mismatch');
  const spec = readJson(specPath), graph = dependencyGraph(root);
  if (spec.packageName !== 'braces' || spec.packageVersion !== '3.0.3' || spec.files.length !== 5 || objectDigest(graph) !== e.dependencyGraphSha256) throw new Error('Patch identity/dependency graph changed');
  const expectedFiles = ['lib/compile.js', 'lib/constants.js', 'lib/expand.js', 'lib/parse.js', 'lib/stringify.js'];
  if (canonical(spec.files.map(file => file.path).sort()) !== canonical(expectedFiles)) throw new Error('Unexpected patch file set');
  for (const [path, entry] of Object.entries(graph.entries)) {
    const installed = readJson(join(root, path, 'package.json'));
    if (installed.name !== path.split('node_modules/').at(-1) || installed.version !== entry.version ||
        canonical(installed.dependencies ?? {}) !== canonical(entry.dependencies ?? {})) throw new Error('Installed dependency graph mismatch');
  }
  const bracesPaths = Object.keys(graph.entries).filter(path => path.endsWith('node_modules/braces'));
  if (bracesPaths.length !== 1) throw new Error('Unexpected braces installation set');
  const files = spec.files.map(file => {
    const path = resolve(root, bracesPaths[0], file.path);
    if (realpathSync(path) !== path || digest(readFileSync(path)) !== file.afterSha256) throw new Error('Installed postimage missing/tampered/unpatched');
    return { path: file.path, sha256: file.afterSha256 };
  }).sort((a,b) => a.path.localeCompare(b.path));
  if (objectDigest(files) !== e.installedPostimageSetSha256) throw new Error('Approved installed postimage aggregate mismatch');
  if (graph.entries[bracesPaths[0]].integrity !== 'sha512-yQbXgO/OSZVD2IsiLlro+7Hf6Q18EJrKSEsdoMzKePKXct3gvD8oLcOQdIzGupr5Fj+EDe8gO/lxc1BzfMpxvA==') throw new Error('Approved base package integrity changed');
  return { basePackage: 'braces@3.0.3', baseIntegrity: graph.entries[bracesPaths[0]].integrity,
    patchSpecSha256: e.patchSpecSha256, patchScriptSha256: e.patchScriptSha256,
    installedPostimageSetSha256: objectDigest(files), securitySuiteSha256: e.securitySuiteSha256,
    advisorySha256: e.advisorySha256, dependencyGraphSha256: e.dependencyGraphSha256, policySha256: objectDigest(policy) };
}
export function auditSummary(receipt) {
  const audit = receipt?.audit, counts = audit?.metadata?.vulnerabilities;
  if (!audit || audit.auditReportVersion !== 2 || !counts || !audit.vulnerabilities || typeof audit.vulnerabilities !== 'object' || Array.isArray(audit.vulnerabilities) || audit.error || receipt.error ||
      ![0, 1].includes(receipt.exitCode) || ['info','low','moderate','high','critical','total'].some(key => !Number.isSafeInteger(counts[key]) || counts[key] < 0) ||
      counts.total !== Object.keys(audit.vulnerabilities).length || counts.total !== counts.info + counts.low + counts.moderate + counts.high + counts.critical) throw new Error('Malformed/error audit; findings cannot be waived');
  const advisories = [...new Set(Object.values(audit.vulnerabilities).flatMap(v => v.via.filter(via => typeof via === 'object').map(via => {
    const match = /^https:\/\/github\.com\/advisories\/(GHSA-[a-z0-9-]+)$/.exec(via.url ?? '');
    if (!match) throw new Error('Unknown advisory identity');
    return match[1];
  })))].sort();
  return { exitCode: receipt.exitCode, advisories, highAffectedEntries: counts.high, counts, affectedPackages: Object.keys(audit.vulnerabilities).sort() };
}
export function evaluateSecurityException(context) {
  const errors = [];
  /** @type {Record<string, {exitCode: number, advisories: string[], highAffectedEntries: number, counts: Record<string, number>, affectedPackages: string[]}>} */
  const summaries = {};
  try {
    for (const name of AUDIT_NAMES) summaries[name] = auditSummary(context.audits[name]);
    for (const name of AUDIT_NAMES.slice(1)) if (summaries[name].exitCode !== 0 || summaries[name].counts.total !== 0) throw new Error(`${name} must remain exit 0 / zero findings`);
    const full = summaries.rootFull;
    if (full.exitCode === 0) {
      if (full.counts.total !== 0) throw new Error('Exit 0 with findings is not clean');
      return { ok: true, governanceResult: 'NORMAL PASS', securityAudit: summaries, securityException: { applied: false }, errors };
    }
    const e = approvedException(context.policy);
    if (full.counts.total !== 8 || full.counts.high !== 8 || full.advisories.length !== 1 || full.advisories[0] !== ADVISORY ||
        Object.values(context.audits.rootFull.audit.vulnerabilities).some(v => v.severity !== 'high') ||
        objectDigest(auditMapping(context.audits.rootFull.audit)) !== e.auditMappingSha256) throw new Error('Findings are not exactly the approved advisory/propagation graph');
    validateStandingScope(e, context.versions, context.project);
    if (context.latestVersion !== '3.0.3' || context.advisory?.vulnerabilities?.some(v => v.first_patched_version)) throw new Error('Official newer/patched version detected; exception expired pending review');
    if (objectDigest(advisoryProjection(context.advisory)) !== e.advisorySha256) throw new Error('Advisory content/range/severity changed; exception expired');
    if (!context.patch || context.patch.basePackage !== 'braces@3.0.3' || context.patch.baseIntegrity !== 'sha512-yQbXgO/OSZVD2IsiLlro+7Hf6Q18EJrKSEsdoMzKePKXct3gvD8oLcOQdIzGupr5Fj+EDe8gO/lxc1BzfMpxvA==' || context.patch.policySha256 !== objectDigest(context.policy) ||
        ['patchSpecSha256', 'patchScriptSha256', 'installedPostimageSetSha256', 'securitySuiteSha256', 'advisorySha256', 'dependencyGraphSha256'].some(key => context.patch[key] !== e[key])) throw new Error('Approved patch identity mismatch');
    if (context.security?.exitCode !== 0 || context.security?.testsPassed !== 32 || context.security?.suiteSha256 !== e.securitySuiteSha256) throw new Error('Current security regressions failed/missing');
    if (context.fresh?.ok !== true || context.fresh?.gitCommit !== context.git.gitCommit || context.fresh?.sourceSha256 !== context.sourceSha256 ||
        context.fresh?.installedPostimageSetSha256 !== context.patch.installedPostimageSetSha256 || context.fresh?.testsPassed !== 32 || context.fresh?.installExitCode !== 0 || !Number.isFinite(Date.parse(context.fresh?.verifiedAt))) throw new Error('Current clean fresh install integrity failed/missing');
    return { ok: true, governanceResult: 'CONDITIONAL PASS', securityAudit: summaries,
      securityException: { applied: true, id: ADVISORY, type: e.type, ownerApproved: true, temporary: true,
        governanceMode: e.governanceMode, versionBinding: e.versionBinding, projectScope: e.projectScope,
        ...context.patch, verifiedAt: new Date().toISOString(), freshInstall: context.fresh }, errors };
  } catch (error) { errors.push(error.message); }
  return { ok: false, governanceResult: 'FAIL CLOSED', securityAudit: summaries, securityException: { applied: false }, errors };
}

// Structural validation only. Current Stable preflight additionally reruns live verification.
export function validateSecurityManifest(manifest, root = process.cwd(), required = false) {
  return validateSecuritySnapshot(manifest, () => {
    const policy = readSecurityPolicy(root);
    return { approved: approvedException(policy), expected: patchIdentity(root, policy),
      baseline: readJson(join(root, 'vendor/security/braces/audit-mapping-baseline.json')), project: projectIdentity(root), historicalProof: false };
  }, required);
}

// Shared truthful metadata checks. Only the historical resolver supplies a
// Git-anchored context; new Release callers still use the live wrapper above.
export function validateSecuritySnapshot(manifest, loadContext, required = false) {
  if (!manifest.securityAudit && !manifest.securityException && !required) return []; // historical manifests remain historical
  try {
    const a = manifest.securityAudit, e = manifest.securityException;
    if (!a || !e || typeof e.applied !== 'boolean') throw new Error('Required security audit/exception metadata missing');
    for (const name of AUDIT_NAMES) {
      const s = a[name];
      if (!s || !Array.isArray(s.advisories) || !s.counts || !Array.isArray(s.affectedPackages) ||
          s.highAffectedEntries !== s.counts.high || s.counts.total !== s.affectedPackages.length ||
          ['info','low','moderate','high','critical','total'].some(key => !Number.isSafeInteger(s.counts[key]) || s.counts[key] < 0) ||
          s.counts.total !== s.counts.info + s.counts.low + s.counts.moderate + s.counts.high + s.counts.critical) throw new Error('Invalid truthful audit summary');
      if (name !== 'rootFull' && (s.exitCode !== 0 || s.counts.total !== 0 || s.advisories.length)) throw new Error('Production/tooling manifest audit must be zero');
    }
    if (a.rootFull.exitCode === 0) {
      if (a.rootFull.counts.total || a.rootFull.advisories.length || e.applied) throw new Error('False clean/exception manifest');
      return [];
    }
    const { approved, expected, baseline, project, historicalProof } = loadContext();
    if (a.rootFull.exitCode !== 1 || a.rootFull.counts.total !== 8 || a.rootFull.counts.high !== 8 ||
        canonical(a.rootFull.advisories) !== canonical([ADVISORY]) ||
        canonical(a.rootFull.affectedPackages) !== canonical(Object.keys(baseline).sort()) ||
        e.applied !== true || e.id !== ADVISORY || e.type !== approved.type || e.ownerApproved !== true || e.temporary !== true ||
        !Number.isFinite(Date.parse(e.verifiedAt))) throw new Error('Invalid exact exception manifest');
    const historical = !required && e.governanceMode === undefined && e.releaseLine?.appVersion === '1.0.59' && e.releaseLine?.versionCode === 60 && manifest.appVersion === '1.0.59' && manifest.versionCode === 60;
    if (historical) {
      if (!/^[a-f0-9]{64}$/.test(e.policySha256 ?? '')) throw new Error('Historical policy identity missing');
    } else {
      validateStandingScope(approved, manifest, project);
      if (e.governanceMode !== approved.governanceMode || e.versionBinding !== approved.versionBinding || canonical(e.projectScope) !== canonical(approved.projectScope) || Object.hasOwn(e, 'releaseLine')) throw new Error('Standing manifest policy scope mismatch');
    }
    // Legacy metadata remains readable, never eligible for current required/live certification.
    for (const [key,value] of Object.entries(expected)) if (!(historical && !historicalProof && key === 'policySha256') && e[key] !== value) throw new Error(`Manifest patch identity ${key} mismatch`);
    if (e.freshInstall?.ok !== true || e.freshInstall?.testsPassed !== 32 || e.freshInstall?.installExitCode !== 0 || !Number.isFinite(Date.parse(e.freshInstall?.verifiedAt)) || e.freshInstall?.gitCommit !== manifest.gitCommit ||
        e.freshInstall?.sourceSha256 !== manifest.sourceSha256 || e.freshInstall?.installedPostimageSetSha256 !== expected.installedPostimageSetSha256) throw new Error('Manifest fresh identity mismatch');
    return [];
  } catch (error) { return [error.message]; }
}

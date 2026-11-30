import { afterAll, beforeAll, expect } from 'vitest';
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { approvedException, objectDigest, patchIdentity, readJson, readSecurityPolicy } from '../../../scripts/security-exception-policy.mjs';
import { createProjectScratch, removeProjectScratch } from '../../../scripts/project-workspace.mjs';

// Unit tests for an approved past dependency graph use its original digest.
// Live release checks always verify the actual installed dependency graph.
export function registerApprovedExceptionFixture(root: string) {
  const policy = readSecurityPolicy(root), e = approvedException(policy);
  let approvedFixture: string;

  beforeAll(() => {
    approvedFixture = createProjectScratch('approved-exception', root);
    const graph = readJson(join(root, 'vendor/security/braces/dependency-graph-baseline.json'));
    expect(objectDigest(graph)).toBe(e.dependencyGraphSha256);
    const pkg = readJson(join(root, 'package.json'));
    writeFileSync(join(approvedFixture, 'package.json'), JSON.stringify({ name: pkg.name, devDependencies: graph.roots }));
    writeFileSync(join(approvedFixture, 'package-lock.json'), JSON.stringify({ packages: graph.entries }));
    for (const file of ['capacitor.config.json', 'scripts/security-exceptions.json', 'scripts/patch-braces-security.mjs', 'src/tests/bracesSecurityPatch.test.ts', 'vendor/security/braces/patch.json', 'vendor/security/braces/audit-mapping-baseline.json']) {
      mkdirSync(dirname(join(approvedFixture, file)), { recursive: true });
      cpSync(join(root, file), join(approvedFixture, file));
    }
    // The approval binds these package manifest fields. Patch bytes still come from the real install.
    for (const [path, entry] of Object.entries<{ version: string; dependencies?: Record<string, string> }>(graph.entries)) {
      mkdirSync(join(approvedFixture, path), { recursive: true });
      const name = path.split('node_modules/').at(-1);
      const manifest = name === 'braces'
        ? readJson(join(root, path, 'package.json'))
        : { name, version: entry.version, dependencies: entry.dependencies };
      writeFileSync(join(approvedFixture, path, 'package.json'), JSON.stringify(manifest));
    }
    cpSync(join(root, 'node_modules/braces/lib'), join(approvedFixture, 'node_modules/braces/lib'), { recursive: true });
    expect(patchIdentity(approvedFixture, policy).dependencyGraphSha256).toBe(e.dependencyGraphSha256);
  });

  afterAll(() => {
    if (approvedFixture) removeProjectScratch(approvedFixture);
  });
  return () => approvedFixture;
}

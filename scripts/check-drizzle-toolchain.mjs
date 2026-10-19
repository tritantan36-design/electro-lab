import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// Both lockfiles are release inputs; the isolated CLI is not exempt from audit.
export const RELEASE_AUDIT_COMMANDS = [
  'npm audit', 'npm audit --omit=dev',
  'npm audit --prefix tools/drizzle', 'npm audit --omit=dev --prefix tools/drizzle',
];

export function checkDrizzleToolchain(root = process.cwd(), { metadataOnly = false } = {}) {
  const read = (path) => JSON.parse(readFileSync(resolve(root, path), 'utf8'));
  const errors = [];
  try {
    const pkg = read('package.json'), lock = read('package-lock.json');
    const tools = read('tools/drizzle/package.json'), toolsLock = read('tools/drizzle/package-lock.json');
    if (pkg.dependencies['drizzle-orm'] !== '0.45.2' || lock.packages['node_modules/drizzle-orm']?.version !== '0.45.2' || !metadataOnly && read('node_modules/drizzle-orm/package.json').version !== '0.45.2') errors.push('Runtime ORM version changed');
    if (!tools.private || tools.dependencies && Object.keys(tools.dependencies).length) errors.push('CLI packages must be private development dependencies');
    if (pkg.devDependencies['drizzle-kit'] || pkg.dependencies['drizzle-kit']) errors.push('CLI must remain isolated');
    if (pkg.scripts['db:generate'] !== 'node scripts/generate-d1-schema.mjs') errors.push('Generation command must use guarded isolated CLI');
    for (const name of ['drizzle-kit', 'drizzle-orm']) {
      const expected = tools.devDependencies[name];
      if (expected !== '1.0.0-rc.4' || toolsLock.packages['']?.devDependencies?.[name] !== expected || toolsLock.packages[`node_modules/${name}`]?.version !== expected || !metadataOnly && read(`tools/drizzle/node_modules/${name}/package.json`).version !== expected) errors.push('Development tool package/lock/install mismatch');
    }
    for (const tree of [lock.packages, toolsLock.packages]) {
      if (Object.keys(tree).some((key) => key.includes('node_modules/@esbuild-kit/'))) errors.push('Deprecated loader chain remains');
    }
  } catch {
    errors.push('Toolchain unavailable; run npm run db:tooling:install');
  }
  return { ok: errors.length === 0, errors };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const result = checkDrizzleToolchain();
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = result.ok ? 0 : 1;
}

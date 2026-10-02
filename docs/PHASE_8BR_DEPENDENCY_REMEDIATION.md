# Phase 8B-R targeted dependency remediation

Date: 2026-10-02. Status: PARTIAL — STABLE AUDIT STILL BLOCKED.

## Actual lockfile changes

| Chain / owner | Before → after | Exposure and decision |
|---|---|---|
| @babel/core through workbox-build and eslint-plugin-react-hooks | 7.29.0 → 7.29.6 | Transitive build/lint tooling. Global patch override fits every installed parent/peer Babel 7 range. No Babel 8 upgrade. |
| Direct vitest + seven @vitest packages | 4.1.10 → 4.1.11 | Test tooling; exact coordinated patch. Full suite includes performanceHarness and releaseGovernance tests. |
| vinext → @vercel/og → satori → @shuding/opentype.js | fflate 0.7.4 → 0.7.5 | Transitive server/image tooling dependency; scoped override fits parent's ^0.7.3. Potential server reachability must not be dismissed merely because vinext is a devDependency. |
| write-excel-file → fflate | 0.8.3 → unchanged | Separate production export instance, not replaced or conflated with 0.7.x. |
| drizzle-kit → esm-loader → core-utils → esbuild | 0.31.10 → 2.6.5 → 3.3.2 → 0.18.20, unchanged | Direct database generation tooling with transitive advisory chain; no safe compatible repair identified. |

The targeted npm install also refreshed Vitest's compatible test-only dependencies chai 6.2.2 → 6.3.0 (^6.2.2) and tinyrainbow 3.1.1 → 3.2.0 (^3.1.0). Complete lock diff contains only these twelve package entries plus root Vitest declaration metadata. No general npm update/audit fix/force was run. Installation used the ignored project npm cache and `--ignore-scripts`; subsequent builds and tests succeeded.

Primary advisory evidence: [Babel](https://github.com/advisories/GHSA-4x5r-pxfx-6jf8), [Vitest](https://github.com/advisories/GHSA-82fw-gwwq-j7x9), [fflate](https://github.com/advisories/GHSA-px8p-9vwx-vf98), [esbuild](https://github.com/advisories/GHSA-67mh-4wv8-2f99). Chosen patch versions were additionally verified against npm registry package metadata.

## Remaining chain: STOP, not override

esbuild's advisory fix starts at 0.25.0, outside core-utils' `~0.18.20` range. Registry inspection found latest core-utils 3.3.2 still has that range, latest esm-loader 2.6.5 still depends on core-utils, and drizzle-kit patch 0.31.11 still depends on esm-loader ^2.5.5. Upgrading Drizzle to that patch would not close the chain. npm audit proposes drizzle-kit 0.18.1 as `isSemVerMajor=true`: it is a breaking downgrade, not an approved remediation. None was applied.

BLOCKED — MAJOR TOOLCHAIN REMEDIATION REQUIRES AUTHORIZATION. A separately scoped toolchain replacement/migration or reviewed incompatible transition is needed. This report does not assert that every possible upstream migration has been exhausted, nor authorize any breaking change.

The advisory concerns esbuild development-server CORS. No affected Drizzle/core-utils module was found in the emitted Web/mobile package inventories; inspected build inventories also contain no Babel, Vitest, fflate, satori or @vercel/og entries. This is evidence about emitted modules only, not proof of absence in dynamically externalized Worker/SSR code. Production audit is independently zero; tooling exposure remains and Stable's full-audit exit-zero policy is unchanged.

## Audit evidence and gates

Before: full audit exit 1, 1 Low / 7 Moderate / 0 High / 0 Critical (8 package entries).

After: full audit exit 1, 0 Low / 4 Moderate / 0 High / 0 Critical. The four entries are esbuild, core-utils, esm-loader and drizzle-kit propagated from one underlying advisory, not four independent advisories. Production audit exit 0, zero vulnerabilities.

Raw local evidence: ignored `.release-work/PHASE8BR_AUDIT_BEFORE.json`, `PHASE8BR_AUDIT_AFTER.json`, `PHASE8BR_AUDIT_PROD_AFTER.json`. Network audit snapshots are time-dependent; they are not immutable release certification.

Dependency-change verification: npm ls, 59 files / 617 tests, lint, typecheck, Web RSC/SSR/client build, mobile build, actual Worker image handler with PNG/JPEG/WebP/AVIF and invalid-width checks, and diff-check all exit 0. After R2, full Debug governance also passes test/lint/typecheck/Web/mobile/Android Debug/diff gates, records audit exit 1 honestly, and production audit exit 0. Debug governance success does NOT meet Stable readiness.

Commit R2: `a82dd70e9c229937eeb18a66e5292eea23aa511d`.

## Authorized follow-up (2026-10-02)

The owner subsequently authorized targeted toolchain migration. The old dependency blocker was remediated using separately locked development tooling, with runtime ORM and actual data structures unchanged. Both lockfiles are fully audited; all four audit modes are now zero. The earlier findings above remain the original historical snapshot. See [follow-up implementation, compatibility limitations and remaining signing/lineage blockers](PHASE_8BR_TOOLCHAIN_MIGRATION_AND_APK_LINEAGE_FOLLOWUP.md).

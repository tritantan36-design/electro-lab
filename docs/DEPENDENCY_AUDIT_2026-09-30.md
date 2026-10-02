# Dependency Audit — 2026-09-30

Commands run: `npm audit --json` and `npm audit --omit=dev --json`. The audit completed against the current lockfile; npm returns exit code 1 because advisories are present. No `npm audit fix`, force fix, or dependency upgrade was run.

## Findings

| Scope | Low | Moderate | High | Critical | Total affected package entries |
|---|---:|---:|---:|---:|---:|
| Full dependency tree | 68 | 19 | 53 | 1 | 141 |
| Production-only (`--omit=dev`) | 0 | 1 | 3 | 1 | 5 |

The full audit reports 15 directly declared vulnerable packages and 126 transitive affected package entries. The direct affected packages have no fix available at the currently resolved dependency ranges according to this audit result. Most findings are in build/tooling dependencies; the production-only result still includes a **critical direct `next` finding with no fix available** at the current range, plus four transitive findings (`baseline-browser-mapping`, `nanoid`, `postcss`, `sharp`).

## Release implication

The Phase 6 APK is explicitly a locally Debug-signed verification artifact. The dependency findings remain open and should be assessed before any store-ready production release. They were not silently treated as fixed by the passing tests/builds.

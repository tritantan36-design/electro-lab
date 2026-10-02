# Code Quality Closeout — Phase 1–6

Date: 2026-09-30 (Asia/Shanghai)

## Findings closeout

| Finding | Phase | Status | Evidence |
|---|---|---|---|
| F01 — backup/restore safety | 1 | CLOSED | Backup/restore and IndexedDB rollback tests pass in full suite. |
| F02 — malformed backup validation | 1 | CLOSED | Backup validation tests pass; invalid payloads are covered. |
| F03 — standard-curve transaction consistency | 2 | CLOSED | Standard-curve command and repository transaction tests pass. |
| F04 — TypeScript quality gate | 3 | CLOSED | `npm run typecheck`: 0 errors. |
| F05 — consistent backup snapshot | 2 | CLOSED | Snapshot/restore regression tests pass across the database tables. |
| F06 — retryable native cache migration | 4 | CLOSED | Native cache migration retry/failure tests pass. |
| F07 — provenance lifecycle | 4 | CLOSED | Provenance creation and lifecycle tests pass. |
| F08 — architecture convergence | 5 | CLOSED | Shared interaction primitives have real consumers; Hook table access uses repositories; platform entry points are consolidated; architecture boundary contracts pass. |
| F09 — release/repository traceability | 6 | CLOSED (governance) | Dirty-source/version record, full gates, Debug APK, independent archive, APK metadata/signature checks, SHA-256, manifest, build report and this closeout exist. Device/upgrade testing and production signing remain outstanding. |

## Test-count evolution

| Checkpoint | Test count |
|---|---:|
| Initial audit | 247 |
| Phase 1 | 258 |
| Phase 2 | 266 |
| Phase 3 | 266 |
| Phase 4 | 275 |
| Phase 5 | 280 |
| Phase 6 current run | 280 (35 files) |

## Final quality and Android status

- `npm test`: PASS, 35 files / 280 tests.
- `npm run lint`: PASS.
- `npm run typecheck`: PASS, 0 errors.
- `npm run build`: PASS.
- `npm run build:mobile`: PASS.
- `git diff --check`: PASS.
- `npm run android:debug`: PASS; APK static metadata and Debug signature verified.
- The archived APK is `1.0.56` / versionCode `57`, Debug-signed, SHA-256 `a5c51e32cc76e12d5b9dce5aed08ce5ed003925221f23a1120cc6988622603f9`.

## Architecture baseline

- Application commands own experiment save/revision and standard-curve lifecycle rules.
- Database repositories own Dexie table operations and transaction boundaries.
- ViewModels map records, calculations, and insight data for pages.
- Backup snapshot/restore logic owns consistent database reads and replacement transactions.
- Compatibility and calculation-versioning modules normalize legacy records and preserve provenance.
- Platform runtime owns environment-specific file delivery and the single Service Worker registration point.
- Shared UI interaction primitives are consumed by Settings, Calculate, Insights, and Records.
- Creation/calculation provenance is persisted with experiment history.

## Remaining limitations

- Real-device install: **NOT VERIFIED**. Upgrade install: **NOT VERIFIED**; no uninstall or data-clearing test was performed.
- Vite reports a non-fatal bundle chunk larger than 500 KB.
- `npm audit` reports 141 affected package entries, including 1 critical; the production-only audit has 5, including critical `next`. No dependency updates were made.
- A minimal GitHub Actions workflow now runs `npm ci`, test, lint, typecheck, and web build; its first remote run awaits a push.
- Working tree remains **DIRTY**. No commit, push, or tag was created.
- Release signing was not configured; the archived package is Debug-only and is not a store-ready release.

## Git and suggested commit boundary

At build time the source was `main` at HEAD `2a0916408c491b61c56ae74da5985911d13274fb`, with 36 tracked modifications, 44 untracked files, 1 deletion and no staged changes. The APK's embedded dirty flag is true. This HEAD is not the complete source version represented by the APK.

After adding the Phase 6 reports, the final workspace status is still dirty: 36 tracked paths changed (35 modified and 1 deleted), 50 untracked files, and 0 staged paths. The additional six untracked files relative to build time are the Phase 6 audit/manifest/build-report/closeout documents and checksum list.

Because Phases 1–6 touch cross-cutting files and several tests cover multiple phases, prefer one reviewed stabilization commit after the owner reviews the complete diff. Do not split commits solely for presentation if a split cannot be validated independently.

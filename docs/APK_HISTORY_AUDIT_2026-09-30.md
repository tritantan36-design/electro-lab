# APK History Audit — 2026-09-30

Read-only scan after Phase 6 packaging covered `outputs/**/*.apk` and `android/app/build/**/*.apk`:

- 55 APK files; total `253,111,988` bytes (about `241.36 MiB`).
- Filename versions in the legacy `outputs` collection run from `1.0.1` through `1.0.47`, with generic names and multiple phase builds; a prior `1.0.56` debug-copy is also present under Gradle build output.
- Exact duplicate candidate (legacy; retain both pending owner review):
  - `outputs/app-debug-1.0.8.apk` — `4,426,137` bytes, version `1.0.8`, versionCode `9`.
  - `outputs/app-debug.apk` — same size/version/versionCode.
  - SHA-256 for both: `5de29e6b8e18863a0fc9c8b0cc7ca235e303f82ae365b9879b977704bde59d0b`.
- Expected build/archive byte-identical pair (not a cleanup candidate):
  - `outputs/releases/1.0.56-vc57-2026-09-30/electrocatalysis-lab-1.0.56-vc57-debug.apk`
  - `android/app/build/outputs/apk/debug/app-debug.apk`
  - Both are `4,959,783` bytes with SHA-256 `a5c51e32cc76e12d5b9dce5aed08ce5ed003925221f23a1120cc6988622603f9`.
- All other scanned APKs were byte-unique in this scan. Singletons are classified **KEEP / UNKNOWN** until the owner confirms they are no longer needed. The pre-existing `electrocatalysis-lab-1.0.56-debug-copy.apk` remains untouched.

No historical APK was deleted or moved. `outputs/` is ignored by Git; the independent archive is local and survives `android clean` because it is outside `android/app/build/`.

# Phase 8B-R follow-up: toolchain migration and APK lineage

Date: 2026-10-02. Owner authorized investigation and implementation of a targeted Drizzle toolchain migration, with scientific calculations/data structures unchanged, no forced incompatible overrides and no audit-policy relaxation. Owner confirmed no Release key exists; key generation and first Stable baseline approval were NOT authorized.

Result: dependency blocker remediated; signing and owner-approved lineage still pending. NOT READY TO RESUME PHASE 8B. Earlier 8B-R reports remain historical snapshots, not rewritten as if their audit findings never existed.

## Historical APK inspection

- Entire application project: 58 APK files, all actually inspected as `debuggable=true`; zero non-debuggable artifacts, zero inspection errors.
- `outputs/releases`: five archived APKs, covering 1.0.56/vc57, 1.0.57/vc58 and three 1.0.58/vc59 variants. All five pass apksigner verification but use the same Android Debug certificate, SHA256 `3660dfb189306e49d973a7f91c9cbc1cb35cc93921f0292e8db28b3fa10b4094`, subject `C=US, O=Android, CN=Android Debug`.
- Additional scoped roots `D:/GPT/outputs`, `D:/GPT/phase8ac-fresh-20261002-0315/android/app/build/outputs`, and `D:/GPT/phase8ac-fresh-fixed-20261002-0405/android/app/build/outputs`: two additional Debug APK files, zero non-debuggable artifacts/errors. Other project APK names were encountered during directory discovery but were not classified as this app's releases.
- Historical manifest 1.0.56 explicitly records dirty Debug output and Debug certificate. Folder/file names containing “releases” do not change that identity.
- Six historical version/hash conflict groups and one exact duplicate group in the project inventory were preserved; no deletion, overwrite, source reconstruction or reclassification.

This establishes that the inspected local copies cannot be authoritative previous Stable releases under current governance. It does not prove no Stable was ever distributed elsewhere. The owner must explicitly approve the first Stable decision or supply real previous Stable evidence.

Local ignored evidence: `.release-work/PHASE8BR_HISTORICAL_APK_AUDIT.json`, `PHASE8BR_EXTRA_APK_AUDIT.json`, `PHASE8BR_RELEASE_FOLDER_CERTIFICATES.json`.

## Toolchain decision and implementation

The current stable CLI patch 0.31.11 still declares the vulnerable deprecated loader. Official [Drizzle v1.0.0-rc.4](https://github.com/drizzle-team/drizzle-orm/releases/tag/v1.0.0-rc.4) is explicitly a prerelease. Its registry metadata uses jiti/esbuild instead of @esbuild-kit. It is pinned exactly here, not described as a stable library or a broad runtime upgrade.

An isolated probe proved that putting CLI 1.0.0-rc.4 directly beside app ORM 0.45.2 fails with `ERR_PACKAGE_PATH_NOT_EXPORTED` for `drizzle-orm/_relations`. Therefore a direct root CLI replacement was rejected. No app ORM upgrade was made to bypass this failure.

Implemented separate private development-only package and committed lockfile in `tools/drizzle`: CLI and its own ORM both exactly 1.0.0-rc.4. Root runtime ORM remains exactly 0.45.2. Root postinstall installs the isolated lock with `npm ci --include=dev --ignore-scripts`; if root lifecycle scripts are disabled, explicitly run `npm run db:tooling:install`. CI cache keys cover both locks. Only development SQL generation invokes the isolated CLI. Browser/mobile/Worker application modules do not import it.

Root `db:generate` now uses `scripts/generate-d1-schema.mjs`: it checks installed/locked tooling, uses the original schema and config paths, rejects alternative config and ambiguous output flags, and refuses nonempty legacy migration histories rather than upgrading them automatically. There is no `push`, `migrate`, remote database access or automatic schema application. Existing root `drizzle/meta/_journal.json` is an empty SQLite journal and was preserved byte-for-byte. No actual D1 SQL or snapshot was generated in the application migration directory.

`drizzle.config.ts` retains sqlite, `./db/schema.ts`, and `./drizzle`; only the CLI-specific defineConfig import became a plain const config. `db/schema.ts`, `db/index.ts`, all experiment/Dexie schemas, calculation implementations and formula/version identities are unchanged.

Both root and tooling full audits AND omit-dev audits are now mandatory in full preflight. Stable still fails any nonzero audit exit. Missing/mismatched tooling also fails preflight. Moving tooling out of the root dependency tree is NOT an audit exclusion.

## Compatibility and limits

New tests cover pinned runtime/tooling isolation, fail-closed missing tooling, all four mandatory audit commands, untouched nonempty legacy history, and generation of a representative SQLite table from app ORM 0.45.2 definitions using the new CLI. SQL is applied only to disposable in-memory SQLite databases and compared with SQL captured from the old CLI: automatic IDs, text NOT NULL, duplicate primary-key rejection, column names/types/PK and row results agree.

Generated text is not byte-identical: RC omits redundant NOT NULL on the INTEGER PRIMARY KEY, and uses a different migration-folder/snapshot organization. These differences were observed, not concealed. The sample's SQLite behavior agrees, but this is not a proof of arbitrary future schema compatibility. Nonempty historical migration metadata requires a separately reviewed transition; no automatic conversion is permitted. The active D1 schema is empty, and this migration changes no existing database/data structure. App experiment storage continues to use Dexie unchanged.

Root lockfile comparison shows only the removed old CLI/loader chain and unused descendants, plus root install-script metadata; retained package-entry objects/versions are unchanged. npm reorganized lockfile ordering, so textual diff is larger than the actual dependency change. Tooling's separate lock contains ten installed packages and platform-specific optional esbuild entries.

## Verification

Four fresh audit snapshots all exit 0 with zero vulnerabilities: root full, root omit-dev, tooling full, tooling omit-dev. Ignored evidence: `.release-work/PHASE8BR_FOLLOWUP_AUDIT_root-full.json`, `root-prod.json`, `tools-full.json`, `tools-prod.json` with the same filename prefix.

Pre-clean-install engineering run: 60 test files / 621 tests, lint, typecheck, Web/mobile, local Worker/image harness, both npm ls trees, diff-check all passed. One temporary scratch-file lint warning was subsequently fixed; production source was not affected. A fifth regression test was then added for legacy-history protection, bringing the suite to 622 tests. Root `npm ci` succeeded and invoked the locked tooling postinstall successfully; `.release-work/PHASE8BR_FOLLOWUP_CLEAN_INSTALL.log` records the result. npm reported unapproved native install-script warnings for existing root packages; no broad script approval was performed. Subsequent actual build/image gates must validate their installed binaries.

Post-commit full clean verification is recorded in `.release-work/PHASE8BR_FOLLOWUP_FULL_PREFLIGHT.log`, with all six engineering gates, diff-check and all four audit exit codes; read-only version/Git/source identity is recorded in `PHASE8BR_FOLLOWUP_FINAL_IDENTITY.json`. This final response must report actual results, not assume successful gates from installation alone. No CI run or real-device check is claimed.

## Remaining owner approvals

1. Explicit authorization to create a long-term Release keystore, with secure local credential entry and owner backup. “No key exists” alone is not that authorization. No key/password/alias was generated or exposed here.
2. Explicit `FIRST STABLE RELEASE BASELINE APPROVED` after confirming no previous formal Stable exists elsewhere; the current decision remains pending. Otherwise provide the authoritative prior Stable manifest/artifact.

Signed Release manifest/firstStable tooling (R3) remains deferred until signing/lineage direction is authorized. Version remains 1.0.58 / vc59; database v6, backup/schema v1, record v1, ammonia-v1/oxime-v1 calculations unchanged. No Release build, version bump, archive/copy, tag, push or distribution occurred.

Changing from the historical Debug certificate to a newly created Release identity is not an ordinary same-key overwrite upgrade. Before any installation transition, preserve/export experiment data and explicitly plan signing/installation compatibility. See [Android signing and update identity rules](https://developer.android.com/studio/publish/app-signing). No application uninstall or data removal was performed.

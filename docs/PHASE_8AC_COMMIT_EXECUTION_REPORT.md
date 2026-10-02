# Phase 8A-C clean source baseline verification

2026-10-02 · **CLEAN SOURCE BASELINE VERIFIED / READY FOR PHASE 8B**。

This is source-baseline readiness, not a Stable release, dependency-risk waiver or Android real-device acceptance. App remains **1.0.58 / vc59**. Previous failures are recorded below, not retroactively relabeled PASS.

## Commit chain and exact scope

| Commit | Actual hash / parent / scope |
| --- | --- |
| Initial HEAD | `2a0916408c491b61c56ae74da5985911d13274fb` |
| Commit 1 | `9606ba173a378f8e116b1251c2142fc304868974`; parent initial HEAD; 169 approved paths, 14605 insertions / 7402 deletions |
| Commit 2 | `3732b668400b35985622c05705c799131d3462a4`; parent Commit 1; 77 approved docs, 10514 insertions / 113 deletions |
| Separately authorized reproducibility fix | `c4468fb2186f001381a0411b297962f40b88f608`; parent Commit 2; exactly 5 files, 113 insertions / 1 deletion |
| Commit 3 closeout / final HEAD | The documentation-only commit containing this report; exact post-commit hash and final clean proof in local `.release-work/PHASE8AC_FINAL_VERIFICATION.json` |

Commit 3's own hash cannot be embedded literally in its contents without changing that hash. Its portable exact resolver is:

```text
git log -1 --format=%H -- docs/PHASE_8AC_COMMIT_EXECUTION_REPORT.md
```

The actual hash is also delivered in the final response and post-commit receipt; no amend, fabricated hash or self-reference loop. Commit 3 parent is the fix commit above. Only this report and `docs/STABLE_PREPARATION_CHECKLIST.md` are allowed in closeout.

Commit titles:

```text
feat: consolidate application integrity, interaction and verified source baseline
docs: add stable preparation evidence and historical governance records
fix: make source identity reproducible across text checkouts
docs: record clean baseline commit verification
```

Paths were parsed from the approved Commit 1 table / Documentation YES inventory, compared exactly against staged paths, then added explicitly. No git add-dot/add-all or hunk reconstruction. No APK/generated/cache/secrets/signing material staged. Existing `src/utils/fileDelivery.ts` deletion was retained, not recreated. Initial index empty and old HEAD/digest matched the 8A snapshot before mutation. Commit 1 tests/lint/typecheck/npm ls/cached-check passed before committing.

## Authorized whitespace and historical evidence preservation

First cached check found EOF whitespace in two previously untracked tests; stopped and obtained explicit authority. Removed only 3 EOF blank lines in `src/tests/fixtures/frozenRecordCard.css` and `src/tests/phase7eWorkflow.test.ts`.

The next cached check found 15 whitespace diagnostics in 12 documents; stopped again and obtained explicit authority. Only line-end spaces/tabs and surplus EOF blank lines were removed in:

```text
docs/PHASE_7A_DATA_TRANSACTION_HARDENING_REPORT.md
docs/PHASE_7B_SCIENTIFIC_SEMANTICS_CALIBRATION_REPORT.md
docs/PHASE_7D_ANDROID_INTERACTION_RELIABILITY_REPORT.md
docs/PHASE_7G_PERFORMANCE_BASELINE.md
docs/PHASE_7J_OPTIMIZATION_EVIDENCE.md
docs/PHASE_7J_TARGETED_PERFORMANCE_REMEDIATION_REPORT.md
docs/PHASE_8A_BASELINE_EXCLUDE_LIST.md
docs/PHASE_8A_BASELINE_INCLUDE_LIST.md
docs/PHASE_8A_COMMIT_PLAN.md
docs/PHASE_8A_STABLE_SOURCE_BASELINE_REPORT.md
docs/PHASE_8A_WORKTREE_INVENTORY.md
docs/WHOLE_APP_AUDIT_2026-09-30.md
```

Original newline convention was preserved for this formatting operation; all before/after non-whitespace content comparisons matched. Body, old states/version/SHA/FAIL/PASS and F7H-01 original historical corruption remain unchanged. Cached check then exit0; exact 77 docs committed. No historical report was edited into a current PASS.

## Scratch and digest checkpoints

`scripts/analyze_steps.mjs` retained in place and precisely ignored by root `/scripts/analyze_steps.mjs`; no scripts-wide ignore, deletion or relocation. Its unchanged SHA256 is `a52e9d118c4aa0feb18a0c5f94242addb1e059419a345ede16b79b2cb781b9c0`.

| Checkpoint | Actual source SHA256 |
| --- | --- |
| 7J / 8A original raw-byte digest | `938c1cdeca5a9c6cc3285822cdaf87e0e8957d04dee16c5baea6e7006cbe5369` |
| scratch exclusion + ignore text | `3d62a37002bb5234e6ab15ceca6d7effb3269d133d201534af18fbee6878643b` |
| approved deletion staged, tombstone removed | `44e2c7d26b0190a647c0255710bbad8928cd5df17392918cbc0d011f65aa65dc` |
| two authorized test EOF fixes / Commit 1/2 main | `db1ba45b85a34e9497c36af829ac99c12d85e26470bb9242e3cecbd92dd2e0bd` |
| first fresh checkout, failed legacy digest | `94525f1e641b75277948f1eeacd78da29485a649a999b67029e9e99169b392a2` |
| fix commit main / new fresh / final docs-only closeout | **`88163f1a13a44acbb4ffc772724095dcb415a22b1cf96aa2c90209a2086826bd`** |

Old/new digests are not interchangeable. Scratch normalization changes the input set and `.gitignore` content; staging the known deletion removes the old helper's `<deleted>` tombstone. EOF fixes change only test bytes. The final digest changes explicitly because of the authorized tooling/attribute/test inputs and versioned v2 digest semantics. Docs-only commits do not change it. Historical APK/manifest/SHA remain historical; no old artifact receives reconstructed provenance.

## First fresh failure and narrow authorized fix

First detached checkout `D:/GPT/phase8ac-fresh-20261002-0315` independently installed dependencies and passed 604 tests and all engineering builds, but FAILED full identity verification: 215 non-doc tracked byte hashes differed from main, all identical after CRLF→LF comparison, zero other content differences. `core.autocrlf=true` expanded checkout text; Capacitor rewrote two tracked Gradle integration files to LF, fresh status dirty and APK Build ID dirty. Full preflight also overlapped the tail of the first Android build with transient Kotlin session output, so its within-gates drift was not attributed uniquely to persistent source changes. That result was not called PASS; STOP and explicit follow-up authority were obtained.

Fix scope was exactly:

- `.gitattributes`: auto-detect text and checkout LF; `.bat`/`.cmd` retain CRLF. No global Git configuration changes or broad source rewriting.
- `android/.gitignore`: only `.kotlin/` build-session output added; no product paths hidden.
- `scripts/release-metadata.mjs`: domain-separated `electrocatalysis-source-v2-lf` SHA256; only valid UTF-8 CRLF normalized to LF. NUL-containing/invalid UTF-8 binary bytes remain exact; whitespace/lone CR preserved; hashes actual working files including nonignored untracked inputs and deletions, not HEAD blobs.
- `src/tests/sourceIdentityReproducibility.test.ts`: 7 new tests; actual Git clone under autocrlf=true, clean LF sync rewrite, real edit/add/delete dirty detection, binary/invalid UTF-8 integrity, whitespace/lone CR preservation, ignored scratch/session output and dirty-document visibility.
- `docs/RELEASE_GOVERNANCE.md`: document new digest semantics and old-manifest boundary.

Git dirty/unknown checks, Stable requirements, quality/audit thresholds and APK binary SHA256 are unchanged. No preflight downgrade. Main/fresh actual `readGit` clean, not mocked for certification. All 100 protected production/application/dependency inputs compared to 8A hashes unchanged; no scientific calculation, UI, storage/schema, version or package/lock edit. Performance-related source unchanged and phase7jPerformance ran in full suites; no unnecessary five-run benchmark rerun.

## Final independent fresh checkout and serial gates

Created `D:/GPT/phase8ac-fresh-fixed-20261002-0405` with detached worktree from actual fix commit. Initial status empty, scratch/node_modules absent, fresh/main v2 digest equal **before installation**. Independently ran `npm ci --cache D:/GPT/projects/electrocatalysis-lab/.npm-cache` (829 packages); no shared/symlinked/copied node_modules or lock re-resolution/upgrade/audit fix.

Local ignored `android/local.properties` points to `D:/GPT/tools/android-sdk`; Java21.0.12.101 / Node24.18.0 / npm11.16.0. Standard external Debug signing material remained outside Git and was not read/printed. Install deprecation/allow-scripts warnings, Web large-chunk/route-classification warnings and existing Gradle/Kotlin warnings are retained, not hidden or promoted to production/phone certification.

All individual engineering gates ran serially; full preflight started only after the first Android build completed. During Android sync/build and after both build rounds, fresh Git state remained clean and source digest unchanged.

| Command | Exit / actual result |
| --- | --- |
| npm ci | 0 |
| npm test | 0; **611 tests / 58 files** |
| npm run lint | 0 |
| npm run typecheck | 0 |
| npm run build | 0 |
| npm run build:mobile | 0 |
| npm run android:debug | 0; initial new checkout build 184 tasks executed |
| git diff --check | 0 |
| npm ls --depth=0 | 0 |
| npm audit --json | 1; 1 Low / 7 Moderate / 0 High / 0 Critical |
| npm audit --omit=dev --json | 0; 0 vulnerabilities |
| node scripts/check-local-images.mjs | 0; PNG/JPEG/WebP/AVIF + actual Worker/Vinext handler; bad width400, malformed image undecodable/status200 |
| npm run release:check -- --full | **0, ok=true, errors=[]**; six engineering gates and diff-check all0; audits separately1/0; another 611/58 suite |
| release:manifest and release:check --manifest | 0 / 0; actual embedded/current source, Git and APK hash match |

Full audit exit1 remains an explicit Debug governance result, **not zero vulnerabilities**; Stable still requires its separate risk/gates. A15/A18 accepted boundaries and F7H-01 historical pollution remain disclosed. No new true-phone or production Cloudflare certification.

## Verified fresh Debug APK identity

Path: `D:/GPT/phase8ac-fresh-fixed-20261002-0405/android/app/build/outputs/apk/debug/app-debug.apk`.

| Field | Actual embedded/aapt/byte inspection |
| --- | --- |
| Package / version / vc | cn.minc.electrocatalysislab / 1.0.58 / 59 |
| gitCommit | `c4468fb2186f001381a0411b297962f40b88f608` |
| gitAvailable / gitDirty / debuggable | true / **false** / true |
| sourceSha256 | `88163f1a13a44acbb4ffc772724095dcb415a22b1cf96aa2c90209a2086826bd` |
| Build ID | `1.0.58-vc59-c4468fb2186f-clean-88163f1a13a44acb-mobile-20261002040821707` |
| Build time | 2026-10-02T04:08:21.707Z |
| APK bytes / SHA256 | 5006263 / `2348d554f746dfe941737f78216a6e108684b38d2c82ed5936d9b36573a4709c` |
| Database / backup schema / backup / record | 6 / 1 / 1 / 1 |
| Formula / calculations | electrocatalysis-core-v1 / ammonia-v1 / oxime-v1 |

Manifest created only after all rebuilds, then verified separately without rebuilding: ignored `.release-work/PHASE8AC_FIXED_DEBUG_MANIFEST.json`. This artifact belongs to **fix commit c4468fb**, not the later documentation-only final HEAD; executable digest remains identical. It is Debug verification only, no Stable promotion or copied/archive artifact.

## Closeout and retained evidence

Main and verified fresh status were empty after all gates; both known fix commit / gitDirty=false / same v2 digest. Closeout changes only this report and Stable preparation checklist. Final post-commit HEAD, clean status, staged paths, unchanged digest and actual Commit 3 hash are recorded in `.release-work/PHASE8AC_FINAL_VERIFICATION.json` and final reply. This avoids pretending the report can embed its own hash or that the earlier APK belongs to a later commit.

Fresh worktrees intentionally retained for inspection/reproduction: failed first checkout is not force-discarded; successful new checkout retains the verification APK and independently installed dependencies. No unknown-user files or historical APKs deleted. Worktree removal was permitted, not required; none performed. Previous blocked evidence remains in ignored `.release-work/phase8ac-blocked-history.md` and `.release-work/phase8ac-identity-failure-history.md`.

**SOURCE BASELINE COMMITTED AND VERIFIED / READY FOR PHASE 8B.** Subsequent version bump, signed release, artifact archive or distribution still requires explicit authorization and unchanged governance.

**No push. No tag. No version bump. No signed release. No archive. No GitHub Release.** No reset/restore/clean/stash/rebase/amend, dependency upgrade/audit fix or product/scientific behavior change.

# Development friction remediation — Phase 1

Scope: F04 version contract, F05 project browser runtime and F06 workspace/bootstrap.
No Phase 2 release lifecycle/security-policy migration, version bump or Stable
artifact change is authorized by this work.

## Version contract

The real-project test no longer assumes a particular current SemVer/vc. Existing
real Gradle/package/lock checks remain. Two independent temporary version fixtures
verify successive valid candidates, wrong owner intent, Android mismatch,
non-increasing candidate versions and unchanged development versions.

`node scripts/check-release-target.mjs --version <owner-target> --version-code <owner-vc>`
checks explicitly supplied intent against canonical AppMeta. `--candidate` also
requires strictly increasing version/vc against the current Stable version
baseline. This is read-only intent validation, not authorization, artifact
certification or a substitute for the existing full Release gates. It does not
change release-preflight rules. Phase 2 will integrate the separate lifecycle
entry points; no current-version literal is introduced as a second authority.

## Browser and bootstrap implementation

Playwright 1.62.1 is now a locked project development dependency (not an implicit
Codex runtime); Chromium is installed/checked by explicit managed commands under
this checkout's `.release-work/browsers`. Five real browser suites share loader,
server startup, root-anchored watcher exclusions and failure-safe cleanup. Their
existing page/error instrumentation, timeout values and functional assertions
remain. The A11 runner uses the same locked loader; no new benchmark claim is made.

Project launcher/setup manages process-local tmp/npm/browser/Gradle/Android cache
locations. Native/source/signing fixtures use owned project scratch with realpath,
reparse, root/parent/directory identity and cleanup ownership checks. External-key
unit fixtures remain outside their test repo but inside the actual project. No
signing material or security policy is changed. Existing SDK/JDK installs are
read-only references, supplied by standard environment/local configuration.

CI explicitly sets Java 21, caches browser binaries by OS/architecture/lock hash,
and always runs Chromium install/system-dependency/check steps even on a cache
hit; no test skip or timeout
extension is introduced. The canonical two-worker default is explicit. This
repository change does not itself prove a remote Linux Actions run; fresh local
checkout verification and final engineering/security results are recorded below
only once actually completed.

Targeted version/native/source/signing/runtime/watch regressions: 7 files / 93
PASS. One initial Windows file-symlink fixture hit EPERM; it was replaced with a
directory junction testing the same reparse rejection without requiring an admin
account. No guard was removed. Formal browser types also exposed old nullable/
unknown test values; types/null failure handling were corrected, not assertions.

## Final result — 2026-10-18

**PHASE 1 IMPLEMENTATION AND LOCAL VERIFICATION PASS.**

- Version-contract commit: `3982f84` (3 precise files).
- Runtime/bootstrap implementation commit: `4833cf569337451244d66aa5dfff5a48d25c4af5` (23 precise files).
- Clean implementation source SHA256: `240704c1023ee0db094046ce8906339b3002dbec336d0cf41b4bf80c443cc981`.
- Main full: **77 files / 1005 PASS / 0 skipped**, default canonical two workers; lint/typecheck/diff/Web/Mobile/Android Debug all exit 0.
- Independent fresh checkout: real `npm ci`, project browser install and actual launch, **77 files / 1005 PASS / 0 skipped**, lint/typecheck/Web/Mobile all exit 0. Module, node_modules and Chromium executable were inside that fresh checkout; no personal runtime fallback. Clean Git/source identity matched the implementation baseline. Git safely removed the temporary checkout after verification.
- Fresh live security: **CONDITIONAL PASS**, unchanged approved braces policy; actual root-full exit 1 / one `GHSA-vfj7-8cjw-p6xm` / 8 High affected entries, other three audits exit 0 / zero. Independent fresh patch install and 32 security tests PASS, bound to 4833cf5 / 240704c1. Not audit clean.
- Legacy signing continuity readiness PASS. No private key, active signer, policy fingerprint or security-suite file change.
- Lock delta only adds project Playwright/core and its macOS optional fsevents entry; every pre-existing dependency entry is unchanged. No new production dependency.
- **102 protected files: zero SHA changes**, covering current/previous/retired archive evidence, Stable APKs, authority, delivery pointers/indexes, AppMeta and security/signing governance. No product source changes.

Main Android Debug was built to verify engineering compatibility. It is not a
new Release/Stable and was not collected into delivery indexes. No Release
rebuild/re-sign, App version bump, new RSA activation, tag, push or publication.
Current Stable remains 1.0.62/vc63, SHA
`532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`,
with original 033a9fc/8bd564c5 embedded provenance. Stage 1's source is not
relabeled as the source of that frozen APK. The previous Stable 1.0.61 remains.

Evidence: `outputs/audits/development-friction-phase1-20261018/BASELINE.json`,
`GATES.json`, per-gate logs, `SUMMARY.json`, `FRESH_CHECKOUT_PROOF.json`,
`PROTECTED_BEFORE.json`, copied `security-evidence/`, and final
`FINAL_VERIFICATION.json`. The last exact docs-only commit and clean status are
recorded in that final receipt rather than self-referencing this document.

The Linux Actions workflow now provisions Java/browser/cache, but **remote Linux
CI was not executed**: no push/remote run was authorized. Local independent
Windows checkout verification is complete; it is not called a Linux CI PASS.
No A11 performance measurement or new device acceptance is claimed. Original
older worktrees/caches are not cleaned up in this phase.

## Next implementation plan — Phase 2, not started

1. **2A:** distinguish development/new-candidate/frozen-artifact verification and add read-only doctor; integrate explicit owner target at candidate planning, without restoring a real-project literal.
2. **2B:** implement the frozen-artifact verifier using trusted paths/hashes, original embedded provenance and signature; preserve original manifest bytes and separate build/verifier identities. Check file existence before invoking native tools.
3. **2C:** separate historical frozen security evidence from current new-Release live/fresh approval. Inventory actual archived snapshots first; missing material must be reported, not fabricated or fixed by editing the old archive.
4. **2D:** add relocation, missing-path, wrong-SHA, policy-evolution and forged-receipt negative regressions, then full engineering/security/signing validation. No actual promotion/retirement operation; those apply/recovery mechanics remain Phase 3.

Detailed plan: `outputs/audits/development-friction-phase1-20261018/NEXT_PHASE_PLAN.md`.
Phase 2 requires separate owner authorization. Offline recovery remains
PENDING / NOT VERIFIED; public/immutable distribution readiness is not claimed.

References: [Playwright browsers](https://playwright.dev/docs/browsers),
[setup-java](https://github.com/actions/setup-java).

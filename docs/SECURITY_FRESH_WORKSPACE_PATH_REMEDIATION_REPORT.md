# Fresh Security Workspace Path Remediation

2026-10-17 · Owner authorized narrow repair of RC62-PATH-01.

## Scope and implementation

Starting HEAD: `53e3d24a2ceaccbdb4dc50250c959f3aea5becd0`, clean; starting source: `21878eaa1a00f8b816c169715f899a0feddfaa6c218bc8b4aff516706001586a`.

Fresh checkouts now live only at `<project>/.release-work/sf-*/checkout`. A small workspace helper validates the canonical project/scratch/base paths, rejects symlinks/junctions/non-directories and changed directory identities before use and cleanup, and refuses recursive deletion while any checkout remains. Git retains exclusive responsibility for removing the verified clean registered checkout. Unexpected worktrees/reparse changes are preserved for review. Short sf-* names limit Windows path growth.

Evidence directories also validate the scratch parent before writing. Fresh install, security tests and audit subprocesses use project-local process TEMP/TMP/npm caches; global user/system environment is unchanged. Independent npm ci, postinstall, installed-byte identity, 32 security regressions, clean Git/current source equality, live advisory/registry, all four audits and fail-closed evaluation remain required; no receipt/CLI bypass was introduced.

AGENTS.md's historical dirname(root) warning is replaced by the now-operative path rule. Original blocked report remains dated evidence. No version, dependency/lock, patch/spec/postimage/security-suite hash, exception policy, signer or product code/schema/UI changes.

## Verification

- Before change: securityExceptions/bracesSecurityPatch/releaseSigning, 3 files / 109 tests PASS.
- Final targeted: new14 path tests plus existing suites, 4 files / 123 tests PASS.
- Path tests cover containment, escaping evidence/scratch junction, non-directory scratch, dirty source before allocation, existing checkout preservation, junction/base replacement, forged targets, actual detached Git worktree add/remove/no leftover registration, and mandatory gate/CLI preservation.
- First fixture run found Windows auto-CRLF in the miniature Git repo; only fixture commands now use process-scoped `-c core.autocrlf=false`, preserving exact assertions and global Git settings.
- Another negative case exposed precision loss in Number-valued Windows file IDs. Directory comparisons now use bigint lstat identities; no assertion was removed or weakened.
- Full canonical lint, typecheck and diff-check PASS. Installed patchIdentity check PASS with all existing fingerprints intact; the pre-release protected snapshot's106 files unchanged.
- These are repair tests, not a new live security exception receipt or a Release/RC PASS. Fresh validation is run only after this repair is committed clean. No APK was built during repair.

## Identity / next boundary

The precise repair commit is discoverable with `git log -1 --format=%H -- scripts/security-workspace.mjs`; do not prefill a future SHA. After clean commit, resume the RC pre-audit from actual new HEAD/source and perform live/fresh verification. Any new audit/advisory/install/security failure still stops the release workflow; do not silently widen this repair into policy/dependency remediation.

Current Local Stable remains1.0.61/vc62 / `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`, offline recovery PENDING/NOT VERIFIED. No promotion/tag/push.

## Post-commit execution — 2026-10-17

Repair commit: `28af8eda49a35fb752a71a667f028191ad03d1d9`; clean source digest `6ce4690bb049de4bb4305bd3d6a004eca6d3ef5f16156bad8b896cece2d64d74`.

Actual `node scripts/check-security-exceptions.mjs` exit0, governance **CONDITIONAL PASS**, evidence `.release-work/security-exception-wV8PxU/RESULT.json`. Root full audit exit1 retains eight High affected entries from the single permitted advisory `GHSA-vfj7-8cjw-p6xm`; root omit-dev and both tooling audits exit0/zero. Live advisory/registry, independent fresh npm ci, installed patch identity and both current/fresh32-test security suites passed. Fresh checkout `.release-work/sf-Pj62z9/checkout` was removed by Git and its private scratch cleaned; no new registration remained. This is not audit clean or zero vulnerabilities.

Existing legacy signing readiness also returned `LEGACY SIGNING CONTINUITY VERIFIED` (exit0); no key/signing change. Subsequent canonical full product test run failed: 939 PASS / 4 FAIL, 74 files, 253.12s. The four failures and release STOP are recorded in the pre-release audit's section16. Path remediation and its live/fresh execution are complete; overall RC preparation is **BLOCKED**, not PASS. No further fixes or build were attempted after this failure.

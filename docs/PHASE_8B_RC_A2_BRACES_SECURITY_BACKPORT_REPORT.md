# Phase 8B-RC-A2 — Braces security backport verification

2026-10-03. **PARTIAL — TECHNICAL BACKPORT VERIFIED; REGISTRY AUDIT STILL BLOCKED; PHASE 8B-RC NOT READY. No Release candidate built.**

## Scope and commits

Entry HEAD `5547f031911e73ca0c0c07e0f3372daf67c66401`; only three documentation paths were dirty: blocked RC report, dependency investigation and Stable checklist. Preserved and precisely staged as docs-only commit `501435b93a56f399923dba85a19efaa3fe2f0bc9` (`docs: record braces audit blocker investigation`); cached diff-check passed. No discard/stash/reset or broad staging.

Plan was written before dependency modification. Owner-authorized minimal project-maintained security backport is committed separately as `6b78d73d4e766adb877a6520235c31e24d3deb67` (`fix: backport braces depth guards for build tooling`). No Stable/tag/push/distribution authorization inferred.

## Patch and provenance

See [plan](BRACES_SECURITY_BACKPORT_PLAN.md), [full provenance/preimage/postimage hashes](BRACES_SECURITY_BACKPORT_PROVENANCE.md) and [reachability context](BRACES_SECURITY_BACKPORT_REACHABILITY.md).

Reference: [GHSA-vfj7-8cjw-p6xm / CVE-2026-93687](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm), [micromatch/braces issue 70](https://github.com/micromatch/braces/issues/70), [open/unmerged PR 72](https://github.com/micromatch/braces/pull/72), reference head `d0d575e55e74a4e0218e5248fafb79efc3e54ebb`, base `e53730e6f935498326c72d768889ac194eedc0e0`. Not an official released fix.

Own deterministic postinstall script selected over adding patch-package's dependency stack. Package identity remains braces 3.0.3; root and isolated lockfiles unchanged. Exact npm tarball integrity and five before/after SHA256 values are pinned. Patch specification SHA256 `d689e75ee5bd16a09229d5b7defd9936479f9aa447e83fc090ac8b28bf9410eb`; script SHA256 `212ca41965a5f878c090f399c85148d0024a87e34fe76822c82be6ecce9779bd`. MIT copyright/permission notice retained byte-for-byte; copied license verified by tests.

Only constants/parse/compile/expand/stringify library files change: maximum depth 100, finite configured limits capped at 100, combined brace/parenthesis parser protection and recursive child-node AST guards. stringify deliberately preserves original parent semantics rather than importing the PR's unrelated escapeInvalid change. Length/range logic and all application functions are unchanged. Script validates all locked targets before writing, verifies preimages and postimages, rejects unknown identity/hash, partial patches and symlink escapes, and is idempotent. Interrupted writes require clean reinstall; no silent skip.

| File | Preimage SHA256 | Verified installed postimage SHA256 |
| --- | --- | --- |
| lib/constants.js | c18ac5adb57308f1ce42a28552da3a31f5d83709743ebd9a636336813a744d4b | f9fb688959232eee3e6ad7906a5b0e3234815db49ee857ef86983d65b917dc7c |
| lib/compile.js | dc98f22eee3d511785d92a00758d5f0d48efed5f5813bdecc2de430c529b5c9f | 3db6bbc26d3c62b640f58a5a6708cf6793c4c343199923a19023858274d91b2e |
| lib/expand.js | 41ccc196ebfa7b7781a634e721eb744e4e7bcb54cba427a7e3d6806a1b9e58f7 | 228fffe2e78bbe884000cb72fb8fe4b46e9a641f95f39e8920c57aa0a4bbd24e |
| lib/stringify.js | 379f22d77bfa1478341ccd49c5e4267464aabcbba03558bab332aac23fc6f23a | 0b4179f5c608baa48e135a1ecfbffee74faff5fbe8aba4a50301792e256a65c2 |
| lib/parse.js | e572166565f15fa6ad9865ae49d678218e32aabfd1b3720f6d0d43d39800d310 | e5d81fde60c0540af55ed6ae55d97704d5fa805f48636d000a3ef8256bb51a51 |

## Security and compatibility

32 security tests PASS. Depth-20000 acyclic AST in original copied source produces `RangeError: Maximum call stack size exceeded` for compile/expand/stringify; patched copies safely reject with `RangeError: AST depth (101), exceeds max depth (100)`. Child processes are bounded to five seconds, 16 KiB output and 128 MiB heap. They catch errors rather than crash CI. Raw receipts retain actual baseline and patched outputs.

Original depth-4000 brace-string behavior is runtime-dependent: initial diagnostics completed; a repeated test run reported stack overflow. Regression therefore records either bounded original outcome, not a mandatory crash or fabricated non-crash. Patched compile/expand always reject at parser depth 101. Boundaries 99/100/101, braces/parentheses/mixed nesting, lower limits, capped/nonfinite/string limits, sibling reset, direct AST cycles and tamper/idempotence checks pass. This is scoped traversal protection, not a complete sandbox for arbitrary object accessors/parent graphs/expansion cardinality.

Differential original-versus-patched public compile/expand/parse/stringify and AST cases cover alternatives, nested alternatives, numeric/alphabetic/stepped ranges, escaped/empty/invalid braces, parentheses/dollar forms and options escapeInvalid/keepEscaping/keepQuotes/rangeLimit. Upstream boundary/AST test intent is credited to PR72; bounded fixtures and install validation are project adaptations. Full package inventory comparison allows exactly five changed files and no other package bytes.

Transient validation failures retained: an initially missing test helper closing brace was corrected; a too-specific original-string non-crash assertion was replaced by truthful bounded baseline recording after an observed stack overflow. Patched safe-rejection assertions were not weakened. Main final targeted and full runs passed after these corrections.

## Main project gates

Executed serially on implementation working source; Git was honestly dirty before the implementation commit. Source digest remained `dbba6d6c197078d6e4fe0758dafb64c654b84bc0409a1715774f789eb30a9531`, format electrocatalysis-source-v2-lf. This is A2 engineering evidence, not clean-source RC certification.

| Gate | Actual result |
| --- | --- |
| Security suite / actual installed hash check | exit 0; 32 tests / five exact postimages |
| npm test | exit 0; 687 tests / 63 files |
| lint / typecheck | each exit 0 |
| Web / mobile builds | each exit 0 |
| Android Debug | exit 0; verification Debug only |
| git diff --check | exit 0 |
| npm ls --depth=0 | exit 0 |
| local image harness | exit 0 |

Receipts/logs: `.release-work/phase8b-a2-20261003/main-gates-final/`; preceding initial security failure retained under `main-gates/`. Existing bundle-size/Gradle warnings were not broadened into unrelated fixes. No ignored Debug output is promoted to Release.

## Fresh install reproducibility

Two independent detached worktrees at implementation commit; no copied/symlinked node_modules. Shared npm tarball cache is allowed, not inherited installed dependencies. Actual command: `npm ci --include=dev --cache D:/GPT/.npm-cache --no-fund --audit=false`. Installation's automatic audit output is disabled only to keep installation separate from the independently executed four mandatory audits; it does not replace/exclude/modify any audit gate. Existing nested tooling postinstall also runs its normal audit.

First path: `D:/GPT/phase8ba2-fresh-1-20261003` — install canceled after the nested Drizzle download stalled; recorded npm ci exit 1, never counted as PASS. Initial process-termination attempt was denied by the sandbox; a reviewed elevated command verified the exact install PID/start time and terminated only that task's installation subtree. No other app processes were stopped.

Two successful independent paths: `D:/GPT/phase8ba2-fresh-2-20261003` and `D:/GPT/phase8ba2-fresh-3-20261003`, both detached at implementation commit `6b78d73d4e766adb877a6520235c31e24d3deb67`. Run 2 interval 03:07:29–03:08:36 UTC; run 3 03:14:06–03:14:37 UTC. Each npm ci exit 0, postinstall applied five guards, postimage check exit 0, security 32 tests exit 0, npm ls exit 0. Git clean before/after; both source digests equal main. Explicit comparison verified identical patch output (all five hashes), lock SHA256 `7b8b847f4a84abc3ffd3e249aaad9b2aeefe58184716d2c0476b582185122e9c`, source digest and successful test outcomes. Independent node_modules were installed, not reused; failed run 1 was not reused for run 3.

Fresh logs/receipts, including failed run 1, are retained in `.release-work/phase8b-a2-20261003/fresh-1`, `fresh-2`, `fresh-3`; bounded AST/string receipts are copied into the main phase evidence directory. npm install warnings about existing glob deprecation/pending script review were preserved, not automatically approved or resolved through unrelated upgrades. These two fresh runs verify installation/security/normal compatibility, not a fresh Release or full fresh Android build.

## Four actual audit gates

Main audits were newly run after the patch, with raw output and counts retained. Both successful fresh checkouts independently reproduced the same four results; raw logs/receipts are in `fresh-2-audits` and `fresh-3-audits`. Empty advisory/affected lists in the three zero audits are recorded, not merely labeled PASS.

| Audit | Exit | Info / Low / Moderate / High / Critical | Affected entries |
| --- | --- | --- | --- |
| Root full | 1 | 0 / 0 / 0 / 8 / 0 | 8 |
| Root omit-dev | 0 | 0 / 0 / 0 / 0 / 0 | 0 |
| Isolated tooling full | 0 | 0 / 0 / 0 / 0 / 0 | 0 |
| Isolated tooling omit-dev | 0 | 0 / 0 / 0 / 0 / 0 | 0 |

One direct advisory, GHSA-vfj7-8cjw-p6xm, propagates to braces, micromatch, fast-glob, @next/eslint-plugin-next, eslint-config-next, vite-plugin-dynamic-import, vite-plugin-commonjs and vinext. Eight affected package entries are not eight independent advisories. Registry sees unchanged braces 3.0.3 metadata, not locally patched bytes. No audit JSON/output editing, name/version deception, fix/force, override or severity/omission waiver. Reachability and production-only zero do not close full audit.

## Frozen identities and maintenance

Read-only sanity PASS: app 1.0.59 / vc60; package cn.minc.electrocatalysislab; formula electrocatalysis-core-v1; database 6, backupSchema/backup/record 1, ammonia-v1/oxime-v1. Active legacy-continuity certificate SHA256 `3660dfb189306e49d973a7f91c9cbc1cb35cc93921f0292e8db28b3fa10b4094`; new RSA candidate inactive, rotation deferred. Version/signing/first-Stable files unchanged. No private-key/credential/ACL modification or output. Scientific calculations, storage/schema/backup/UI/navigation/templates/curves unchanged.

Temporary bridge only: **REVIEW REQUIRED ON EVERY DEPENDENCY UPDATE; REMOVE WHEN OFFICIAL FIX AVAILABLE.** Owner/project must track PR72, official releases and advisory updates, revalidate source identity after dependency changes and replace/remove patch with an evaluated official fix, then rerun all regressions/project gates/four audits. No automated monitor created.

Registry High still blocks RC. No Release build/candidate/copy/manifest/Stable archive/tag/push/public distribution in A2. Even audit-zero would only permit restarting Phase 8B-RC from a new clean baseline, never resuming old intermediate state. Current path requires upstream release or a separately authorized owner governance decision, without any waiver inferred here.

## Disposition and verdict

After preserving logs/receipts in the main ignored evidence directory, all three worktrees created by this phase were removed (verified exact paths, expected implementation HEAD and clean Git before removal). This removes only disposable test installations/checkouts; source commits and retained evidence allow recreation via fresh npm ci. Historical worktrees, APK archives and signing files remain unchanged.

Report/reachability and current index/checklist pointers are closed in a separate precisely staged docs-only commit; no executable change after the verified implementation commit. Final installed-hash and diff checks pass; final clean Git/source identity is checked after this documentation commit. Prior report FAIL/PASS/SHA/version statements remain historical snapshots, not rewritten.

**PARTIAL: TECHNICAL BACKPORT VERIFIED / REGISTRY AUDIT STILL BLOCKED / PHASE 8B-RC NOT READY. NO RELEASE CANDIDATE BUILT.**

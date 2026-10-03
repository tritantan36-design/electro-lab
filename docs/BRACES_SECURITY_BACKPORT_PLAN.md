# Braces security backport plan

2026-10-03. Owner-authorized Phase 8B-RC-A2; temporary release-unblocking bridge only, not an audit waiver. Entry HEAD: `5547f031911e73ca0c0c07e0f3372daf67c66401`; only blocked RC report, investigation and checklist were dirty. Those historical documents are independently committed before implementation.

## Evidence and strategy

- Advisory: [GHSA-vfj7-8cjw-p6xm / CVE-2026-93687](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm).
- Upstream: [micromatch/braces](https://github.com/micromatch/braces), [issue 70](https://github.com/micromatch/braces/issues/70), [PR 72](https://github.com/micromatch/braces/pull/72).
- Reference head: `d0d575e55e74a4e0218e5248fafb79efc3e54ebb`; PR base: `e53730e6f935498326c72d768889ac194eedc0e0`. Open/unmerged, NOT an official released fix.
- Installed base: npm `braces@3.0.3`, locked registry integrity; exact five original-file hashes will be pinned in the patch specification before applying it.
- Bounded baseline: depth-4000 string did not crash Node 24.18.0; depth-20000 acyclic AST compile/expand exhausted the stack. Convert both into timeout/buffer-bounded child-process receipts.

Select a project-owned deterministic npm postinstall script. patch-package is not currently installed; adding its dependency stack is unnecessary for five exact-hash, single-occurrence transformations. No dependency/lock resolution change or fake package identity is needed. Keep the existing isolated Drizzle install after the patch. Script-disabled installs must explicitly apply/check the patch; tests fail if installed hashes are not patched.

## Minimal scope and acceptance

Only `lib/constants.js`, `lib/parse.js`, `lib/compile.js`, `lib/expand.js`, `lib/stringify.js`: maximum depth 100; finite caller limits capped at 100; parser tracks combined brace/parenthesis nesting; recursive walkers reject excessive direct AST depth. Preserve existing stringify parent semantics (PR's extra parent propagation is unrelated to depth protection and may alter escapeInvalid behavior).

Validate package version, locked registry integrity, exact preimages/postimages and every target before any write. Unknown inputs, absent target, symlink escapes and partial/foreign patches fail closed. Verify all outputs; repeated application is a no-op. Preserve every other package file and original package identity. MIT permits modification with retained copyright/permission notice; include the original license.

Test pristine and patched copies, normal public API compatibility, parser/walker boundaries, invalid limit bypasses, direct AST and bounded cycles, idempotence and tamper rejection. Two independent detached worktrees must actually run npm ci, hash checks and security regressions without reused node_modules. Run all project gates and all four actual audits. A remaining High means PARTIAL / RC NOT READY, even if technical regressions pass. No Release APK in A2, even on audit success.

## Maintenance and exit

REVIEW REQUIRED ON EVERY DEPENDENCY UPDATE. Track PR 72, official releases and advisory updates; these are owner/project maintenance responsibilities, not a scheduled automation. REMOVE WHEN OFFICIAL FIX AVAILABLE: evaluate official upgrade, remove local hook/spec/script, retain regressions, rerun all gates/four audits. Unexpected source drift requires explicit review, never silently rebase. Rollback the isolated implementation commit if necessary, but do not certify the unpatched install or waive audits.

No scientific calculation, data/schema/backup, UI/navigation/template/curve, app version (1.0.59/vc60), package id, signing/first-Stable decision change. Reachability is risk context only; depth guards do not claim general resource limits or remote APK exploitation prevention.

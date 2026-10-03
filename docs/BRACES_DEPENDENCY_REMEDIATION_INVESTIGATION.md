# Braces dependency remediation investigation

2026-10-03 · Owner authorized targeted investigation and verifiable remediation after the RC audit stop. **Investigation completed; no published compatible security fix identified; RC remains AUDIT BLOCKED.**

## Scope and unchanged inputs

HEAD remains `5547f031911e73ca0c0c07e0f3372daf67c66401`. At entry, only the preceding blocked RC report/checklist documentation was pending. This investigation did not alter application code, scientific contracts, UI, package/lock files, overrides, signing material, version 1.0.59/vc60 or audit policy. No update, install, audit fix/force, package replacement or key rotation was performed.

The goal was a real compatible remediation, not suppressing findings by renaming a dependency, claiming an unpublished safe version or omitting development dependencies from the full audit.

## Published-version checks

Actual npm registry metadata was queried, not inferred from previous reports:

| Package | Current published latest | Relevant dependency |
| --- | --- | --- |
| braces | 3.0.3 | Still within advisory affected range |
| micromatch | 4.0.8 | braces `^3.0.3` |
| fast-glob | 3.3.3 | micromatch `^4.0.8` |
| eslint-config-next | 16.3.8 | @next/eslint-plugin-next 16.3.8 |
| @next/eslint-plugin-next | 16.3.8 | fast-glob 3.3.1 |
| vinext | 1.0.1 | vite-plugin-commonjs `^0.10.4` |
| vite-plugin-commonjs | 0.10.4 | vite-plugin-dynamic-import `^1.6.0` |
| vite-plugin-dynamic-import | 1.6.0 | fast-glob `^3.3.2` |

These newer parent versions do not remove the same vulnerable leaf. Upgrading Vinext from 0.0.50 to 1.0.1 would be a broader transition without resolving this dependency chain, so it was not attempted. Downgrading braces is not a remedy for an advisory covering `<=3.0.3`. No speculative or incompatible override was introduced.

[GitHub reviewed advisory GHSA-vfj7-8cjw-p6xm](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm) still lists no patched version. [Upstream issue #70](https://github.com/micromatch/braces/issues/70) describes missing depth limits. The proposed [PR #72](https://github.com/micromatch/braces/pull/72), short commit `d0d575e`, is still OPEN/unmerged; it proposes depth limits across parser and AST walkers plus boundary/AST regressions. Its claimed tests are upstream-author claims, not a verification performed on a project-installed patched dependency. It is not a released, maintainer-approved package that can simply be pinned as a routine compatible upgrade.

## Current audit evidence

Under the new investigation authorization, all four audits were run read-only to characterize the blocker. This is separate evidence after the initial RC workflow's mandatory stop; it does not retroactively mark that stopped workflow as completed.

| Audit | Exit | Findings |
| --- | --- | --- |
| Root full | 1 | 8 High affected-package entries, 0 Critical |
| Root omit-dev | 0 | 0 |
| Isolated tooling full | 0 | 0 |
| Isolated tooling omit-dev | 0 | 0 |

All eight entries still trace to one braces advisory through the ESLint/Vinext chains documented in the [blocked RC report](PHASE_8B_RC_CLEAN_RELEASE_CANDIDATE_REPORT.md). Production-only zero is not a waiver of the failing full gate, nor proof that every development dependency is absent from server execution. Runtime reachability is not established by these package inventory checks.

Raw registry metadata, audit JSON, installed dependency tree, timestamps and command exits are retained in `.release-work/phase8b-rc-20261003/DEPENDENCY_INVESTIGATION.json`. Queries use workspace-owned npm cache `D:/GPT/.npm-cache`; an initial default-cache permission error was resolved by explicitly selecting this cache, without privilege escalation or dependency changes.

## Bounded local diagnostics

The existing installed braces source was inspected read-only, including public compile/expand acceptance of AST input. Separate child processes on Node v24.18.0 used five-second timeouts and limited stdout buffers. No private app input was used.

The tested depth-4000 brace **string** completed for both compile and expand in this environment; the advisory's string crash was not reproduced by that particular payload/runtime, and no universal string-exploitation claim is made. Directly supplied depth-20000 acyclic **AST** input produced `RangeError: Maximum call stack size exceeded` in both compile and expand; errors were caught so no long-running process was left behind. This confirms unbounded public AST traversal in the current installed implementation, not remote exploitation through the app. Receipts: `BRACES_REPRO.json` (initial string probe) and `BRACES_REPRO_V2.json` (string/AST results) in the same ignored directory.

Neither a mitigation prototype nor a patched package was installed. A local guard or unmerged backport would need normal-input/API compatibility, parser/stringifier/compiler/expander and direct-AST regressions, immutable source/integrity and license review, clean install and all project gates. It does not automatically close registry findings. Merely changing package name/version to obtain a zero count would not meet the release policy.

## Remaining decision

There is no verified published compatible upgrade to implement today. The existing authorization covered targeted investigation and verifiable dependency remediation; it does not establish acceptance of an unmerged third-party branch, a project-maintained fork or a new dependency-maintenance/security-review responsibility.

Next choices require owner direction: wait for a published upstream fix, or authorize a dedicated project-maintained security patch/fork investigation with explicit provenance, compatibility and security acceptance. Replacing the broader build/lint toolchain is also materially broader than a leaf-package patch and is not performed automatically. None of these choices permits hiding advisories, lowering the four audit gates or declaring an unbuilt RC verified.

RC remains unbuilt. No fresh checkout/npm ci, Release APK/snapshot/copy, new RC manifest or final candidate preflight has been executed. No report commit, push, tag, immutable archive or distribution was performed. Existing pending RC documentation is preserved; this investigation document and its status pointer are additional documentation changes only.

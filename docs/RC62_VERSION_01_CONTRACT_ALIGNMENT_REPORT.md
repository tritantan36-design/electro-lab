# RC62-VERSION-01 — Contract Alignment / RESOLVED

2026-10-18 closeout; implementation and Release build2026-10-17. This is the owner-authorized one-test repair, not a Release governance redesign.

## Scope and independent expectation

The owner explicitly authorized1.0.62/vc63. Actual canonical src/config/appMeta.ts already contained exactly that pair; scripts/release-metadata.mjs readVersions reads it, Android Gradle reads the same file, and package/lock remain private tooling0.1.0. None of those implementations or rules needed changing.

Only src/tests/releaseGovernance.test.ts:42 changed, preserving the original toMatchObject assertion and both exact field matches: old1.0.61/62 → authorized1.0.62/63. Precise one-file commit `033a9fc77dc34a979d02df072bb95fde47977590`. No product/scientific/UI/data/schema/signing/dependency/policy change, test deletion, weaker assertion, timeout/concurrency change, rollback or gate skip.

Owner additionally requested checking whether a canonical-source expectation could avoid future manual edits without losing independence. History shows the initial test at9606ba1 was named `canonical appMeta, real Android source reference and package/lock metadata align without bump`, with an explicit1.0.58/59 expected pair. Later authorized version commits manually advanced it. It therefore also acts as an independent approved-target/no-accidental-bump sentinel, not only a reader/Gradle consistency check. Replacing that sentinel with another reading/import of the same appMeta would retain a parser comparison but lose the independent target pin. Per owner's fallback, this round keeps the minimal explicit approved expectation. The test is not a second runtime version authority and cannot itself authenticate human authorization; the owner instruction supplies the approved pair. No readVersions-versus-itself assertion was introduced.

## Verification and exact source

Frozen clean HEAD `033a9fc77dc34a979d02df072bb95fde47977590`; source SHA256 `8bd564c5a0902d83a26b561d1de79977265b3acc7f856fa1fbaa5bc01dcfde66`, electrocatalysis-source-v2-lf. All raw outputs retained under outputs/rc62-version-01; prior browser/literal FAIL logs remain outputs/rc62-test-01 and dated audit reports.

- targeted.log: original releaseGovernance suite27/27 PASS.
- full-tests.log: 75 files/945 tests PASS,89.58s, original maxWorkers=2. lint/typecheck/diff/Web/Mobile/Capacitor sync/Android Debug all exit0; initial Debug17s.
- security.log / `.release-work/security-exception-kBBxK2`: new live/fresh CONDITIONAL PASS on exact033a9fc/source8bd564c5; signing-readiness.log legacy continuity PASS.
- clean Release:252 tasks, BUILD SUCCESSFUL in1m7s, approved legacy signer; release-build-invocation-corrected.log. A prior -p PowerShell parameter-binding error occurred before Gradle ran; release-build.log retained, no code/rule changed to resolve invocation.
- Manifest generation: existing canonical script, new live/fresh `.release-work/security-exception-rklAUf`,2026-10-18. No manually assembled sidecar.
- exact-artifact-full-preflight.log: official `release:check -- --stable --full --manifest ... --previous ...` exit0, ok=true/errors=[]; all six engineering gates plus diff-check exit0, full75 files/945 PASS again93.17s, Android Debug32s. The installed Vitest-supported process VITEST_MAX_WORKERS=2 preserves original concurrency when official preflight invokes npm run test without CLI arguments; no config changes. This command checks strict Release eligibility; it does not perform promotion.
- Final real audits: rootFull exit1, onlyGHSA-vfj7-8cjw-p6xm /8High affected entries; root omit-dev/tooling full/tooling omit-dev exit0/zero. Standing policy unchanged and independently revalidated with fresh install/current+fresh32 security tests. Evidence `.release-work/preflight-audits-IpdcKd` and `.release-work/security-exception-uRCwJw`. **CONDITIONAL PASS**, not audit clean/zero vulnerabilities.

## Exact verified artifact

APK `532e754db47d371028a6d844f9ef6daa5c1beafb0edefac285e424f8ea13c590`,3605247bytes; canonical manifest SHA256 `7fdee4d9a73a096ba64e40272fca27a6bc5947cce53bdba88514c1a629a0e6cf`. Package cn.minc.electrocatalysislab,1.0.62/vc63, debuggable=false. API36 signer `3660dfb189306e49d973a7f91c9cbc1cb35cc93921f0292e8db28b3fa10b4094`, same as current Stable. Full paths, receipt and remaining delivery issue: [RC preparation journal section15 onward](1_0_62_VC63_RELEASE_CANDIDATE_PREPARATION.md#15-2026-10-18-current-result--exact-rc-verified).

Manifest's existing previous-Stable path referred to a historically cleaned temporary duplicate. The canonical Stable archive remained verified and unchanged. Only its exact original bytes were temporarily copied to the old path for the unmodified verifier, then the created alias alone was hash-checked and removed. Old manifest/authority were not rewritten; no verification skipped or loosened. Restoration/removal receipts retained. The2026-10-17 approval-service interruption executed no action;2026-10-18 resumed the same APK without rebuild/resign.

## Separate delivery index issue — RC62-DELIVERY-01

Canonical collector generated the new RC's DELIVERY_RECORD.json but then rejected an existing73d65153 Debug record: stored deviceAcceptance `PENDING / NOT VERIFIED` versus computed `NOT CLAIMED`. Its strict immutable-record comparison stops the aggregate index/catalog update. The old record is intact (protected hash unchanged), no artifact tampering inferred, no normalization/rewrite/forced override applied. Collector stderr retained in delivery-collection.log. This is separate from the resolved version test and from the successful official exact-artifact Release verification. Do not claim aggregate delivery collection PASS or silently treat the old index as current. A compatibility repair needs separate authorization, preserving frozen evidence and all identity/negative checks.

**RC62-VERSION-01 RESOLVED / EXACT SIGNED RC VERIFIED / READY FOR OWNER EXACT-ARTIFACT DEVICE ACCEPTANCE / AGGREGATE INDEX BLOCKED.** Current Stable remains1.0.61/vc62 SHA37936e2d… unchanged. New RC device acceptance PENDING; no Stable promotion/tag/push/public release. Offline recovery PENDING/NOT VERIFIED.

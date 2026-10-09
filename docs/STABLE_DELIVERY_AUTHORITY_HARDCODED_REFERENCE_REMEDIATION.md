# Stable Delivery Authority Hardcoded Reference Remediation — 2026-10-09

## 1. Executive Summary

STABLE DELIVERY AUTHORITY HARDCODED REFERENCE REMEDIATION PASS.
Current authority is DYNAMIC / CANONICAL. Current Local Stable remains 1.0.61 / vc62, exact APK SHA256 `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`.
Only delivery tooling, related tests and current maintenance documentation changed. No APK build/signing, manifest generation, promotion, dependency/version/scientific/UI/schema/security changes or public distribution.

## 2. Original Finding

The closeout audit identified a P3 integration risk, not an existing identity mismatch: production `apk-delivery.mjs` owned the old 1.0.59 SHA and archive path. Both `--collect` and `--debug` flowed through `collectApks`, so later index refresh could replace the correct current presentation with historical 1.0.59. The historical audit remains byte-identical and is not rewritten to conceal this finding.

## 3. Git / Starting State

Initial HEAD `bbc43750b023cbc8e21bce9f761f2239758fdac4`; only the completed closeout report was untracked. HEAD/log/status/working and cached diffs/diff-check were inspected. The exact report alone was staged and committed as `ed15a05` (`docs: record 1.0.61 stable closeout audit`); baseline then clean, index empty.

The remediation is a separate exact-file commit named `fix: derive delivery stable authority dynamically`; its resulting HEAD is recorded in the final Git handoff, rather than inventing a self-referential commit hash here. New executable source digest is `8bfb1556151e1db75c8881d56bef97fb93d901b21ede24f5e95ca144ad3d8316`, `electrocatalysis-source-v2-lf`, including scripts/tests. This legitimate tooling identity change does NOT change the accepted binary's provenance: frozen executable commit remains `5b26010ceef4f13f4dc0297c3230c26a59533d3d`, source `985b0b3805f724a2e1f6b2a7ef17674efa1731578f7e4f35e3bd9501340355dc`.

## 4. Hardcoded Reference Inventory

Search covered scripts, tests and docs for 1.0.59, vc60, the actual legacy SHA, STABLE_SHA, stable authority and both authority pointers. The SHA printed in the supplied search example differs from the real historical SHA; the actual canonical/history files were used, not that typo.

| Class | References and action |
| --- | --- |
| A — historical record | Phase 8B/8C reports, release/promotion/device reports, cleanup/organization/version preparation records, FIRST_STABLE decision JSON/MD, historical sections in current docs, immutable archive/RC manifests: preserved. |
| B — fixture | apkDelivery, stableDeliveryAuthority, releaseRotation and securityExceptions tests: keep historical cases; category test now explicitly supplies a verified hash set instead of importing a production constant. New legacy sentinel is a mock-only RED fixture, not production authority. |
| C — historical verification baseline | release-rotation `validateFirstStableDecision` checks the original owner-approved first release; security-exception-policy legacy manifest branch accepts historical security metadata. These are not current authority selectors and remain unchanged. |
| D — current production hardcode | apk-delivery STABLE_SHA, stableRelative, fixed APK filename, category selection, archive validation, CATALOG/INDEX and returned authority SHA: replaced with validated canonical identity. No other production current-Stable selector found. |
| E — comments/current maintenance | Only current delivery rules, documentation index and checklist updated. Historical snapshots below them and closeout report unchanged. |

Old chain: constants → collectApks/categoryFor → fixed archive → CATALOG.stableAuthoritySha256 / INDEX / returned SHA; Debug used the same chain. LATEST_STABLE existed separately and was not read by that collector. New chain: `docs/LOCAL_STABLE_AUTHORITY.json` → loadCanonicalStableAuthority → validated archives → collector classification/current status → INDEX/CATALOG and byte-identical LATEST_STABLE mirror. LATEST_DEBUG remains a separate mutable-Debug output; LATEST_RELEASE_CANDIDATE is not written.

## 5. Canonical Authority Design

Single current authority owner is the existing tracked authorityVersion=1 JSON. No new schema or Stable constant. Validate version/package/non-Debug/owner acceptance, hash syntax, archive boundary, actual APK identity/size/hash, manifest hash/structure/release role, approved legacy cryptographic signer, frozen source/commit fields and archive index/inventory hashes. Reuse sha256, inspectApk, validateManifest and inspectReleaseSignature. Realpath containment rejects traversal/symlink escapes.

Historical Stable archives are discovered from actual outputs/releases ARCHIVE_INDEX metadata and independently verified, never from newest version/mtime/filename. History does not supply a missing current authority fallback. Archive failures also fail closed. No authoritative file is rewritten by validation.

## 6. Red Reproduction

Before changing production script, the new isolated regression suite ran against the real old collector with real temporary filesystem writes; only native tools/large APK bytes were mocked. Result: **15 failed / exit 1**. The current-Stable assertion expected the fixture's 1.0.61 hash but received the exact historical `18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc`. All 14 damaged-authority cases incorrectly continued without throwing. This reproduced actual index/catalog regression, not a text-search assertion.

Evidence: `.release-work/stable-delivery-remediation-20261009/RED.txt`. Initial sandbox-restricted Vitest EPERM was infrastructure failure, not counted as RED; tests were rerun outside that Windows restriction to obtain the real assertions.

## 7. Minimal Implementation

Changes restricted to existing delivery script plus its tests. Canonical loader runs before destination creation or any output writes. Category receives the verified archive set; no input means no Stable classification. Current vs historical vs superseded RC vs Debug status is derived separately, so a historical stable-reference never becomes current. Mirror copies canonical bytes, not a second policy or manually created promotion.

Existing delivery evidence remains immutable. During relocation into a sandbox, original absolute paths inside DELIVERY_RECORD stay unchanged; the collector validates all other generated identity fields and rejects mismatches. CATALOG uses actual current filesystem locations. Original manifest/index/provenance copies are hash-protected. No mode for promotion, Release build or destructive production testing was added.

## 8. Regression Tests

New suite: `src/tests/stableDeliveryAuthority.test.ts`, **22 cases**. Both collect and Debug modes preserve 1.0.61 against historical 1.0.59, version9/vc900 future-dated Debug and future-dated same-version superseded RC; repeated refresh preserves immutable evidence. Historical remains discoverable, RC NOT PROMOTED, Debug NOT STABLE, mirror byte-identical.

Failures covered in both modes with all four prior outputs preserved: missing/malformed/unsupported authority, missing/tampered APK, missing/tampered manifest, missing/tampered archive index, Debug authority, missing owner PASS, wrong package/version, path escape, unsupported manifest version, non-Release manifest role, signer mismatch, source-provenance mismatch, inventory mismatch and archive acceptance mismatch.

Native Android executables and expensive fixture validation are mocked only in unit isolation; the real SDK/manifest/security/archive checks were separately exercised on copied actual artifacts below. Existing release/security/source identity suites still pass.

## 9. Sandbox Collector Verification

Real outputs and necessary release/security metadata were copied to `D:/GPT/.sd-y3Y7XU`. Only sandbox authority filesystem paths were relocated; original APK, manifest, archive index and provenance bytes unchanged. Actual aapt/apksigner, existing manifest/security validator and production collectApks ran twice without mocks. **19 unique APK artifacts / 32 input paths**, current Stable exact37936e2db212…, historical1.0.59, old07ee RC NOT PROMOTED, all Debug NOT STABLE. LATEST_STABLE equals sandbox canonical bytes. After corrupting sandbox authority, collector stopped with all prior index/pointer hashes unchanged. **108 pre-existing archive/Debug/RC files** remained unchanged.

Evidence runner and JSON: `.release-work/stable-delivery-remediation-20261009/sandbox.mjs`, `SANDBOX_PASS.json`. The first longer sandbox path exceeded aapt's Windows path limit; a shorter sandbox root resolved it without any production change. Real production collector was never run. Only one additional Stable mirror copy was made in the sandbox, no APK generation.

## 10. Stable Artifact Non-Modification Proof

Before/after hash snapshot covers **125 actual production files**: all outputs/releases and outputs/apk files, canonical authority, main package/lock, security/signing helper/policy files and historical closeout report. Every hash matches; production INDEX/CATALOG/LATEST_STABLE/LATEST_DEBUG/LATEST_RELEASE_CANDIDATE byte-identical. Authority raw hash `12a3aa71dd5f2e7856eb09aed9681b4182df03e3715c630d0846dd493468b043`; mirror byte-identical.

Current archive: `outputs/releases/1.0.61-vc62-2026-10-09-local-stable-37936e2db212/`, all **14 files** unchanged, including:

- APK SHA `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a`.
- Manifest SHA `0a89829f2d6f62acb21e758050aa5e630c6da7d190383c4c89081942dce03362`.
- ARCHIVE_INDEX SHA `4a5c4cf84d25e92c42477021f3c730adf58f498ca94f88a59269d655801598a1`.

Snapshot: `.release-work/stable-delivery-remediation-20261009/IMMUTABLE_BEFORE.json`. Root lock remains `1ae97eacb4d118710113dc0dda52cad0060506f01babde0d177c7a91e2f1dcab`; tools/drizzle lock `d2d4f632c58ff2a72a93cd22b43051881ad61ae2de822e3f6aa18bf6f90e952c`. Protected version/authority/policy/dependency files also have no Git diff.

## 11. Historical Stable / RC / Debug Preservation

Old Stable APK `18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc`, manifest `4e2b9ea6887b53dcef5ad1fe9ffa6f55e05dde44ff72dcd79e61fe40770d9dd0`: original bytes retained, historical only.
Accepted RC directory for 37936e… and old07ee RC directory: all original files unchanged; no deletion/reclassification of immutable RC evidence. Old RC SHA `07ee5c75217949009166e507697d886794bf5a9eb693bedb90ebbf7e281590bf`, manifest `c6bcf0228fa7cc61a5f19e7c8a62cf8bc54860fe43b17a268c7fbc214b21834b` remain original. Debug093cd5262fd3… stays debuggable and non-Stable; other historical Debug also isolated.

## 12. Engineering Gates

| Gate | Actual result |
| --- | --- |
| Final targeted delivery/governance/signing/rotation/security/source identity | 7 files / 163 tests PASS |
| Full `npm test -- --maxWorkers=2` | 71 files / 885 tests PASS |
| `npm run lint` | exit0 PASS |
| `npm run typecheck` | exit0 PASS |
| `git diff --check` and exact cached check | PASS |
| Real sandbox collector/repeated refresh/fail closed | PASS |
| Production file identity snapshot | 125 / 125 unchanged |

No dependency change or fresh live security advisory claim. Existing standing backport exception remains conditional, not audit-clean. Web/mobile builds optional for tooling-only scope and not rerun; assembleRelease never run.

## 13. Remaining Boundaries

Only the hardcoded delivery-authority P3 finding is RESOLVED. A08 broader documentation debt, A09–A11 remain OPEN / NON-BLOCKING P3. Offline recovery remains PENDING / NOT VERIFIED; public/immutable Stable readiness is not certified. No rebuild/resign/manifest regeneration/promotion/version/key/security/schema/UI/science changes, tag/push/GitHub Release or distribution. Sandbox and ignored evidence retained for audit, not a new release.

## 14. Final Verdict

REMEDIATION PASS. Current Stable is canonical-authority-driven, never chosen from a hardcoded historical hash, newest Debug or newest RC. Invalid authority FAIL CLOSED. Current Local Stable 1.0.61 / vc62 exact37936e2db212… and its frozen provenance unchanged; old1.0.59 preserved as historical, old07ee preserved / NOT PROMOTED, Debug NOT STABLE. Production artifacts and derived outputs unchanged. Next separate stage: Offline Recovery Verification; not performed here.

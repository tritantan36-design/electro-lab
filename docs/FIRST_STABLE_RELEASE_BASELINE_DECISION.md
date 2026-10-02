# First Stable Release Baseline Decision

Current status (2026-10-02): FIRST STABLE RELEASE BASELINE APPROVED. Owner explicitly confirmed the request to create a new Release key, configure signing rotation and approve the first Stable baseline. Machine-readable decision: FIRST_STABLE_RELEASE_BASELINE_DECISION.json. No version bump or Release build is performed by approval alone.

## Historical draft before owner approval

The following records the earlier pending state, preserved as history.

Scoped inspection found only Debug evidence in `docs/PHASE_7F_DEBUG_BUILD_MANIFEST.json`, `docs/releases/1.0.56-vc57-2026-09-30-MANIFEST.md` and the matching ignored output manifest. A file named Release Manifest is not proof of a Stable release: the 1.0.56 document explicitly identifies a dirty Debug artifact and Debug certificate. No authoritative owner-reviewed previous Stable manifest has been identified. This does not establish that none exists elsewhere.

Proposal, conditional on owner confirmation that no previous Stable exists:

- Historical Debug artifacts are never previous Stable lineage and are not reclassified.
- Current candidate would become the first Stable release.
- Application lineage baseline remains 1.0.58 / vc59; proposed first Stable target is 1.0.59 / vc60.
- `previousStable=NONE` and `firstStable=true` become allowable only after explicit `FIRST STABLE RELEASE BASELINE APPROVED` approval.
- Clean known Git, increasing both version identities, genuine signed non-debuggable Release, certificate verification, complete provenance and both audit exit-zero gates still apply.

If an actual historical Stable exists instead, the owner must provide its authoritative manifest and artifact for validation; do not approve this proposal.

Owner approval: NOT RECEIVED. Generic authorization to execute Phase 8B-R is not approval of this decision. Release/firstStable tooling changes (R3) remain deferred, and existing Stable preflight still requires a verified previous manifest. No bump, signing, archive, tag or publication is authorized by this draft.

Follow-up inspection on 2026-10-02: all 58 APKs in the project and two additional APK copies in the scoped prior verification roots are Debug. All five APKs in outputs/releases additionally verify with an Android Debug certificate. No authoritative previous Stable was found. The owner's request to search those paths is not first Stable approval; this document remains DRAFT / PENDING OWNER APPROVAL. Details: [APK and toolchain follow-up](PHASE_8BR_TOOLCHAIN_MIGRATION_AND_APK_LINEAGE_FOLLOWUP.md).

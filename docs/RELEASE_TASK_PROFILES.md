# Release task profiles and frozen material verification

Development tools and tests may advance while a signed artifact remains frozen.
The verifier's commit/source is not the artifact's original build commit/source.
None of the commands below authorize a version, rebuild, signing, promotion,
retirement, publication, or public/immutable distribution.

## Read-only doctor

`npm run release:doctor -- --profile development` inventories the development
environment. Development may equal current Stable and may contain working edits.
Release-specific warnings do not prevent unrelated development.

`npm run release:doctor -- --profile new-candidate --version X.Y.Z --version-code N`
requires explicit independently supplied owner intent, matching canonical appMeta,
clean known source, both version increments, trusted previous Stable archives and
local tool/signing/security references. It is a **plan**, not certification. Full
canonical gates, actual browser launch, private-key readiness, current four audits,
live advisory review and independent fresh install/security tests remain required.

Profiles `frozen-artifact` and `promotion-preparation` take the same explicit
material options as the verifier below. Preparation only verifies material; it
does not establish owner device acceptance, apply a promotion, or publish indexes.
Current installation/revocation review is separate from historical verification.

## Exact frozen verifier

```text
npm run release:verify-frozen -- --directory outputs/releases/EXACT-DIRECTORY \
  --sha256 OWNER-PINNED-APK-SHA256 \
  --manifest-sha256 ORIGINAL-MANIFEST-SHA256 \
  --inventory-sha256 ORIGINAL-ARCHIVE-INDEX-SHA256
```

All three hashes must come from independently trusted owner/authority evidence,
not from an arbitrary file found by version. For an RC, use
`--inventory-file RC_ARCHIVE_INVENTORY.json` with that file's original hash;
`--apk-file EXACT-BASENAME.apk` can specify the relocated, inventoried binary.
No version-folder scan or same-version fallback occurs.

For a project-local fresh checkout, explicitly copy the **unchanged** exact
artifact, original manifest and full inventory/material into its `.release-work/`.
Also import the original authority and referenced previous Stable metadata. Pass
`--authority-file PROJECT-LOCAL-FILE --authority-sha256 ORIGINAL-AUTHORITY-HASH
--previous-directory PROJECT-LOCAL-PREVIOUS-ARCHIVE`. The original authority's
manifest/index hashes still apply. Old absolute locations inside original metadata
are provenance, not permission to read outside the checkout. Never edit original
manifests or inventories to make relocation pass.

The verifier checks containment/existence/hash/inventory **before** native tools,
then validates native APK metadata, embedded provenance, approved legacy signature
and original lineage. Results contain native exit/stdout/stderr, original build
identity and separate verifier identity. Errors retain their failing stage.
The CLI writes JSON to stdout; the invoking workflow retains it in project outputs.

## Historical security versus a new Release

Historical validation reads data only from Git blobs at the hash-anchored original
build commit, checking original policy/patch/spec/suite/graph identities and the
original manifest's audit/fresh-install metadata. It does not execute historical
code, install historical dependencies or claim to have rerun original tests.
Missing Git blobs fail closed; this is **not** offline recovery certification.
The original first-Stable v1 exception is recognized only for its frozen release
scope, not reused to authorize later candidates.

Historical policy changes, present-day installed dependencies or later tool/docs
commits do not rewrite the old proof. Conversely, an old PASS cannot substitute
for current live/fresh security checks. Current policy revocation/new advisories
may make installation inadvisable even when original evidence remains readable.
The default manifest validator, new Release generator and strict current-build
preflight retain current security validation. No bypass flag is introduced.

Offline recovery: **PENDING / NOT VERIFIED**. Promotion apply/recovery and targeted
collection/retirement are implemented by the separate [lifecycle tooling](RELEASE_LIFECYCLE.md),
not by these read-only profiles. Their existence does not authorize a new operation.
For current installation and single-run build boundaries see [capabilities](PROJECT_CAPABILITY_BOUNDARIES.md).

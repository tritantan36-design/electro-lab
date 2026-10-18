# Retired Stable metadata compatibility — 2026-10-18

Owner authorized the narrow tool repair before retiring the 1.0.59 APK and
promoting the already accepted exact 1.0.62 RC. No product, calculation, schema,
version, signing or security-policy change is included.

Root cause: unavailable-history collection accepted only unverified receipt
labels. A genuine accepted Stable receipt therefore failed after binary-only
retention cleanup. Changing its PASS text or discarding its evidence is invalid.

The optional `retiredStable` array in canonical authority explicitly anchors each
retired artifact with `apkSha256`, `archivePath`, `archiveIndexSha256`,
`manifestSha256`, `deliveryRecord` and `receiptSha256`. The collector checks real
path containment, exact hashes, original acceptance bound to the same SHA,
manifest/receipt provenance and signing identity, and all remaining inventory.
Only the exact originally inventoried APK may be absent. Current and immediate
previous Stable still require full native APK/signature/archive verification;
retired references cannot replace either. Unanchored PASS receipts fail closed.

Catalog output records historical acceptance separately from availability:
`RETIRED HISTORICAL STABLE / BINARY ABSENT / NOT REVERIFIED`. It grants no current
Stable identity, new device PASS, signature revalidation or installation link.
Frozen receipts, manifests and archive indexes are never rewritten.

Targeted regression: 3 files / 86 tests PASS, including repeated collection after
retirement and negative unanchored, receipt/index/manifest hash, identity,
acceptance, inventory, duplicate, current/previous and escaping-path cases.
Full clean-baseline engineering/security/signing results and actual retirement
will be recorded separately in the Stable promotion report; they are not yet
claimed here. No Release APK rebuild or re-sign is required.

Offline recovery remains PENDING / NOT VERIFIED. No tag, push, public Release or
public/immutable readiness certification is authorized.

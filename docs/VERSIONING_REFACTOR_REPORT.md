# 1.0.53 Versioning Report

Existing calculation snapshots already preserve input, template/curve parameter snapshots, saved outputs, formula version and app version. This release adds one top-level provenance source for new records: `appVersion`, `recordSchemaVersion`, `snapshotVersion`, `calculationVersion`, and `formulaVersion`.

Revision snapshots automatically retain provenance because revisions store full record snapshots. Restore preserves the selected historical provenance; it does not replace it with the current app version. Dexie stays v6 and backup remains direct record serialization.

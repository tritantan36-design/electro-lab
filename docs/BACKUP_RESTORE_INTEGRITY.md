# Backup / Restore Integrity

Backup validation runs before any database write. It checks format/version, arrays and IDs, finite numeric values, duplicate IDs/experiment IDs/revision numbers, and required template/record/revision relations. Missing provenance on legacy records remains valid.

Restore is a single Dexie v6 transaction across templates, curves, records, drafts and revisions. It clears and writes only inside that transaction, then verifies every table count before commit; a mismatch or write error rolls back the whole replacement. No current calculator, template or curve is used to reinterpret historical results.

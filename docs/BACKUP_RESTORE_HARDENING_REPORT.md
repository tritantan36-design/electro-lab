# 1.0.54 Backup / Restore Hardening Report

The existing backup format and preview validation were retained. This release adds preflight detection of duplicate revision numbers within an experiment and transaction-internal table-count verification after Restore writes. The Restore operation remains one cross-table transaction, so a failed verification rolls back rather than leaving partial data.

No checksum or manifest was added because the existing format already has format/schema/version metadata and table counts can be verified directly from the payload. Legacy backups without provenance remain accepted; provenance is preserved verbatim when present.

# 1.0.51 Repository Boundary Report

## Audit

Before the refactor, direct Dexie imports were concentrated in six runtime files: `useElectroLab`, experiment commands, standard-curve commands, experiment persistence, backup restore and `db.ts`. Application commands contained the record/revision restore transaction and all standard-curve Dexie syntax. The new-record transaction was already concentrated in `database/experimentRecords.ts`.

## Result

- Added `database/repositories/experimentRepository.ts` for record/revision persistence, restore source reads and atomic restoration.
- Added `database/repositories/standardCurveRepository.ts` for curve reads, mutations and coordinated writes.
- Experiment and standard-curve application commands no longer import Dexie or use Dexie query syntax.
- The compatibility export in `database/experimentRecords.ts` preserves existing callers and tests.

## Deliberately not migrated

Backup replacement remains an atomic backup feature operation; seeds/query helpers remain in `db.ts`; Hook startup, draft autosave, parallel-group actions and backup export remain unchanged. Extracting them now would create forwarding-only repositories without reducing an established boundary.

## Compatibility

Dexie remains v6. No store/index/model, record/revision, snapshot or backup format changed. The two existing experiment transaction paths remain atomic.

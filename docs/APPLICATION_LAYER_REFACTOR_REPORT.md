# 1.0.49 Application Layer Refactor Report

## Scope and safety contract

This refactor introduces an application-command boundary only. It does not change UI layout, route/navigation structure, Dexie schema (still v6), backup format, calculation formulas, record model, Insights behavior, or the public `useElectroLab` API.

## Hook responsibility audit

| Original `useElectroLab` responsibility | New owner | Hook responsibility after refactor |
| --- | --- | --- |
| Validate and save an experiment | `application/experiments/saveExperiment` | Prevent duplicate clicks, reset visible draft, refresh records |
| Restore an experiment revision | `application/experiments/restoreExperimentRevision` | Refresh records and expose the unchanged method signature |
| Create derived/continuation drafts | `application/experiments` commands | Put returned draft into React state |
| Standard curve save/default/archive/reactivate/delete | `application/standardCurves` commands | Reload curves for Settings UI |
| Startup, seed data, draft autosave, state/effects, localStorage | `useElectroLab` | Unchanged |
| Backup restore/export and template/default settings | `useElectroLab` + existing feature modules | Unchanged; intentionally retained because they coordinate browser settings/UI state |

## Behavioral preservation checks

- Save still captures the selected standard curve and all calculation/parameter snapshots before record persistence.
- New record plus revision 1 continues to use `persistNewExperimentRecord` and its existing Dexie transaction.
- Revision restore still validates revision ownership and writes the restored record plus its new revision in one transaction.
- Curve lifecycle checks remain the existing `features/standardCurves/lifecycle.ts` rules.
- Existing Pages continue to call the same `useElectroLab` methods.

## Validation

Run `npm test`, `npm run lint`, `npm run build`, `npm run build:mobile`, `npx cap sync android`, and `git diff --check`. TypeScript repository-wide checking may still report the documented, unrelated Cloudflare worker typings and legacy test-fixture strictness errors; new application-layer modules must not add errors.

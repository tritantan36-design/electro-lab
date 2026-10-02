# Phase 7G consumer inventory

2026-10-01; recorded before any production cleanup. Search scope: src, app, worker, db, scripts, tests, configs and current documentation. Existing dirty changes are not Phase 7G removals.

| Symbol/path | Definition | Runtime/test consumers | Dynamic/string/public | Compatibility/backup/Web | Decision and evidence |
| --- | --- | --- | --- | --- | --- |
| calculateParallelGroups | features/insights/parallel.ts | insights.test.ts; no current VM call | exported API | legacy numeric SD contract | RETAIN public/test contract; not current displayed parallel count |
| insightHeadline | viewmodels/insightsViewModel.ts | insightsBestCondition/insightsViewModel/phase7bSemantics tests | public VM result property | read-only derived API | RETAIN; not current page headline |
| monthly / scatterPoints | features/insights/material.ts | buildMaterialInsight called by Insights VM; insights tests | public return shape | legacy read model, no persistence | RETAIN; hidden UI does not imply dead computation |
| legacy / compat / compatibility / deprecated | compatibility/experimentRecord; domain; backup; templates | repositories, Hook, restore and migrations; compatibility tests | provenance alias public | old records, shared Oxime mother templates and single-peak curves | RETAIN all import/migration fields |
| src/pages | empty directory | none | no files/exports | none identified | No source deletion needed |
| utils/fileDelivery | already absent | uiContracts asserts absence | static contract only | fileExport is active replacement | Previous-phase removal, not new cleanup |
| SettingsPageContent | ui/settings | SettingsPage composition facade | static imports | current UI owner | RETAIN; size alone is not a defect |
| useElectroLab | hooks | App and all four pages | public Hook API | drafts/settings/commands/read refresh | RETAIN orchestration; no line-count split |
| NumericRow / ConfirmSheet / SingleSelectSheet | ui/shared/InteractionPrimitives | Settings/Calculate/Records/Insights | shared exported components | frozen interaction contract | One definition each; no duplicate implementation to remove |
| worker/index.ts / db | Cloudflare entry / D1 adapter | configured Web SSR/RSC and typed worker imports | platform entry/bindings | Worker image optimization and D1 | RETAIN; not Android code does not mean unused |
| TODO / FIXME / unused / temporary / old | repository keyword search | test descriptions, comments and legacy imports | keywords are not consumers | migrations must remain | No proven private dead implementation identified |
| duplicate cursor: grab | app/globals.css two electrolyte-drag-handle blocks | same selector specificity, later identical cursor overrides earlier | no dynamic value | active drag handle retains later cursor / pressed grabbing | REMOVE earlier cursor declaration only; no visual or hitbox change |
| CSS / deep-page FAB | app/globals.css / UI search | current specs/tests protect navigation | selectors can be dynamic | no new UI authorization | No speculative selector deletion; docs corrected separately |

Reproduce: `rg -n 'calculateParallelGroups|insightHeadline|monthly|scatterPoints|legacy|deprecated|compat|compatibility|old|temporary|TODO|FIXME|unused|fileDelivery|SettingsPageContent|useElectroLab' src app worker db scripts`; `rg --files src/pages`; search definitions and imports of shared primitives. Public exports were not removed based on lack of page imports. Backup schemas, version identifiers, migrations, Worker and D1 stay unchanged. A15: ACCEPTED MAINTENANCE DEBT (retained public legacy outputs; no unsafe deletion).

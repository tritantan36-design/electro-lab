# Application Layer

> CURRENT · 源码核对：2026-10-01（Phase 7G）。文档索引见 [CURRENT_DOCUMENTATION_INDEX](CURRENT_DOCUMENTATION_INDEX.md)，发布规则唯一入口为 [RELEASE_GOVERNANCE](RELEASE_GOVERNANCE.md)。

`src/application` is the command boundary between React orchestration and domain rules. Commands delegate persistence to `src/database/repositories`; they do not introduce a global store, new database schema, or alternate calculation path.

## Rules

- Application services must not import React, JSX, navigation, Toast, browser UI state, or page components.
- Commands accept explicit data and return explicit result objects. The Hook owns loading state, refreshes, draft screen transitions and user feedback.
- Existing domain modules remain authoritative for calculations, snapshot creation, validation, standard-curve lifecycle rules and revision construction.
- Transaction boundaries are implemented by the repository used by the corresponding application command.

## Commands

| Module | Commands | Owns | Does not own |
| --- | --- | --- | --- |
| `experiments/experimentCommands.ts` | save, restore revision, create derived draft, create continuation draft | Save validation, immutable snapshot assembly, initial revision write, restore revision transaction | React state, UI refresh, navigation, notifications |
| `standardCurves/standardCurveCommands.ts` | save/default/archive/reactivate/delete curve | Curve lifecycle validation and Dexie mutations | Settings UI state and reloading curve lists |

## Save flow

```text
CalculatePage → useElectroLab.saveRecord
→ application.saveExperiment(command)
→ domain validation + snapshots
→ persistNewExperimentRecord (record + revision 1 transaction)
→ Hook clears visible input and refreshes records
```

The command receives the already-selected template/curves and computed results from the Hook. It therefore saves precisely the live calculation that the user reviewed, without re-reading a mutable default curve or changing any scientific calculation formula.

## Retained in `useElectroLab`

Seed loading and read-model refreshes, `useState`/`useEffect`, theme and localStorage state, UI list refreshes, in-flight save protection, settings UI coordination, backup import/export UI coordination, and all public Hook API names remain in the Hook. Dexie table access for drafts, records, revisions and template writes is routed through repositories. Web Service Worker startup belongs to `ElectroCatalysisApp` and `platform/runtime`, not this Hook.

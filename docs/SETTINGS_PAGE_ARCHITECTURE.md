# Settings Page Architecture

> CURRENT · 源码核对：2026-10-01（Phase 7G）。文档索引见 [CURRENT_DOCUMENTATION_INDEX](CURRENT_DOCUMENTATION_INDEX.md)，发布规则唯一入口为 [RELEASE_GOVERNANCE](RELEASE_GOVERNANCE.md)。

The public page entry remains `src/ui/pages/SettingsPage.tsx`. It is intentionally a stable composition/export boundary for the App Shell. `SettingsPageContent.tsx` composes the major Settings sections; the electrolyte template manager is a separate business page module with its own editor state, save and restore actions.

## Settings domains

| Domain | UI owner | State ownership | Business dependency |
| --- | --- | --- | --- |
| Reaction templates | `TemplateDetailPage` | editor fields local; section/edit selection in `useSettingsPageState` | `lab.updateTemplateSettings`, template feature |
| Standard curves | `StandardCurveManagerPage` and editor pages | curve editor state local; manager visibility in `useSettingsPageState` | `lab` standard-curve commands, curve features |
| Electrolytes | `ElectrolyteTemplatesPage.tsx` | selection/editor/restore confirmation local | narrow update/restore callbacks supplied by `SettingsPageContent` |
| Backup/restore | Settings data section | file ref and confirmation local; preview/validation in `useSettingsPageState` | backup feature and `lab.createBackup`/`lab.importBackup` |
| App/about | Settings advanced/about sections | no new persistent UI state | existing theme, install and build metadata APIs |

`useSettingsPageState` remains deliberately small: it owns page section navigation plus cross-render backup preview state. It does not implement domain business rules. `NumericRow`, `ConfirmSheet`, and `SingleSelectSheet` live in `src/ui/shared/InteractionPrimitives.tsx` and are consumed by Settings, Calculate, Insights, and Records; the selector's optional style/indicator props cover Insights' existing variant. `SettingsRow` and `SettingsSubpageHeader` remain settings-specific in `src/ui/settings/shared/SettingsPrimitives.tsx`. Equivalent local copies were removed.

No settings component reads Dexie directly. The composition page passes only the electrolyte template data and update/restore callbacks to its child; persistence remains behind `useElectroLab` and repository boundaries.

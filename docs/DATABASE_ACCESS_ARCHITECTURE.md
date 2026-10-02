# Database Access Architecture

> CURRENT · 源码核对：2026-10-01（Phase 7G）。文档索引见 [CURRENT_DOCUMENTATION_INDEX](CURRENT_DOCUMENTATION_INDEX.md)，发布规则唯一入口为 [RELEASE_GOVERNANCE](RELEASE_GOVERNANCE.md)。

Dexie remains the v6 schema/initialization adapter in `database/db.ts`. Repository modules own only Dexie queries, mutations and transaction boundaries; they do not implement scientific calculations, lifecycle policy, UI state or formatting.

| Repository | Tables | Transaction boundary | Callers |
| --- | --- | --- | --- |
| `experimentRepository` | records, revisions, drafts | new record + revision 1; restored record + new revision; focused CRUD/read operations | experiment application commands and `useElectroLab` |
| `standardCurveRepository` | standard curves | coordinated curve/default/parent writes | standard-curve application commands |
| `reactionTemplateRepository` | reaction templates | single-template persistence | `useElectroLab` after template-default validation |

The application layer validates business commands, builds snapshots and applies lifecycle rules. Repositories own Dexie reads and writes; the Hook coordinates visible state and calls those boundaries. Database initialization/seeding and the shared list-query helpers remain in `database/db.ts`. Backup snapshot/restore retain their dedicated feature transactions. Template default calculation/validation remains in the Hook/feature path, while its Dexie write goes through `reactionTemplateRepository`.

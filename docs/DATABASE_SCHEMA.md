# Dexie 数据库结构

## 1. 基本信息

- 数据库名：`electrocatalysis_lab_db`
- 当前版本：Dexie v6
- 实现：`src/database/db.ts`
- 数据库引擎：浏览器/Android WebView 的 IndexedDB
- 设置：主题和标曲R²阈值使用 `localStorage`，不是Dexie表；因此关系图不虚构 `settings` 表。

## 2. 实际表

```mermaid
erDiagram
  reactionTemplates {
    string id PK
    string product
    string signalType
    string standardCurveId
    datetime updatedAt
  }
  standardCurves {
    string id PK
    string type
    string analyte
    number slope
    number intercept
    boolean isDefault
    boolean isActive
    string status
    number version
  }
  experimentRecords {
    string id PK
    string experimentId UK
    string reactionTemplateId
    string catalystName
    number potentialV
    datetime createdAt
    datetime updatedAt
    string status
    string parallelGroupId
  }
  experimentDrafts {
    string id PK
    string reactionTemplateId
    string standardCurveId
    datetime updatedAt
  }
  experimentRevisions {
    string id PK
    string experimentId
    number revisionNumber
    string actionType
    datetime changedAt
  }
  reactionTemplates }o--|| standardCurves : selects
  experimentRecords }o--|| reactionTemplates : uses
  experimentDrafts }o--|| reactionTemplates : edits
  experimentRevisions }o--|| experimentRecords : history_of
```

这是逻辑关系，不是所有关系都由 IndexedDB 外键强制。实验记录真正使用的标曲在 `parameterSnapshot` 中以快照保存；`standardCurveId` 是逻辑引用而非Dexie外键。

## 3. 索引

版本1的表定义包含：

- `reactionTemplates`: `id, product, signalType, updatedAt`
- `standardCurves`: `id, analyte, signalType, isActive, updatedAt`
- `experimentRecords`: `id, reactionTemplateId, catalystName, potentialV, createdAt, updatedAt, status, deletedAt`
- `experimentDrafts`: `id, reactionTemplateId, updatedAt`
- `experimentRevisions`: `id, experimentId, changedAt`

版本3给 `standardCurves` 增加 `type` 和 `isDefault` 索引；版本4给 `experimentRecords` 增加 `parallelGroupId`。版本5不新增索引，只建立 Phase 4A 可选计算快照的非破坏性版本边界。版本6为可选 `experimentId` 增加唯一索引 `&experimentId`；旧记录不补写该字段。`experimentRevisions` 当前仍按 `id, experimentId, changedAt` 索引。

Phase 5B 不新增索引或数据库版本：Oxime 可选实验条件保存在 Record、Draft 和 Input Snapshot 的 `experimentalConditions.electrolyte` 字符串中。旧记录允许缺失，NH₃ 使用空条件；恢复和迁移不得推测或解析该文本。

## 4. 迁移历史

### v1

建立五张表。

### v2

规范化旧实验记录和草稿，把旧的单值 `signalValue` 转换为 `signalValues=[signalValue]`。

### v3

增加标曲类型和默认标记，并通过 `normalizeStandardCurve` 兼容旧标曲。

### v4

增加检测平行实验组索引；补齐记录的平行字段和完整参数快照。迁移在Dexie打开旧库时自动执行，不需要用户清除数据。

### v5

引入可选 `calculationSnapshot` 与 `sourceSnapshot` 类型契约。迁移不遍历、不重算、不补写旧 Record；缺少完整快照的记录继续作为 Legacy Record 读取，因此不会把当前参数伪装成历史参数。

### v6

新增可选且唯一的 `experimentId` 索引。新记录在同一个读写事务中按用户本地日期读取当天最大序号、生成 `YYYYMMDD-XX`、写入 Record 和 revision 1；旧 Record 保持无编号，不在迁移中伪造。

当前没有单独的“settings”迁移，因为设置不在Dexie中。读取兼容层 `normalizeLegacyRecord`、`normalizeStandardCurve` 和 `completeParameterSnapshot` 负责保留旧数据可读性。

## 5. 事务

新建、编辑、恢复实验都使用 `db.transaction("rw", db.experimentRecords, db.experimentRevisions, ...)`，把当前记录和revision放在一次原子操作中。新建事务还负责分配唯一实验编号。任一写入失败，事务整体回滚，避免只有记录没有历史，或只有历史没有当前记录。

备份替换导入也使用事务，先校验JSON，再执行清表和写入；失败不应破坏原库。

## 6. 覆盖安装与数据

Android APK 使用固定 `applicationId` 更新同一个应用。正常覆盖安装不会主动删除应用沙盒中的 IndexedDB；卸载应用通常会清除应用数据。前端资源缓存迁移只删除 Service Worker/Cache Storage，明确不删除 IndexedDB、Dexie数据库或业务localStorage。

这解释了“覆盖安装保留数据”的代码意图，但最终是否保留仍受 Android 安装器、签名和系统行为影响，必须由真机验证。

## 7. 备份结构

`src/features/backup/backup.ts` 定义 `BackupPayload`：顶层含 `app = "electro-lab"`、`backupVersion = 1`、`format`、`schemaVersion`、App/构建信息、数据库名/版本和时间；`data` 含 `experiments`、`experimentRevisions`、`standardCurves`、`reactionTemplates`、`settings`，可选 `drafts`。

恢复只接受本应用能够验证的备份。系统先在事务外完成结构、应用标识和版本校验，再在一个 Dexie 事务中 Replace 五张表；设置仅在数据库事务成功后恢复。无效 JSON、不支持的备份版本或事务失败均不得造成部分导入。

修订记录中的 `beforeSnapshot`、`afterSnapshot`、`changeReason`、`changedFields`、`revisionNumber` 和来源关系随revision一起恢复。

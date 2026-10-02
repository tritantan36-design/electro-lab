import { BackupRestoreError } from "./restore";

/** Application-local lock; explicitly NOT multi-tab or crash atomic. */
export class RestoreCoordinator {
  busy = false;
  async run<S, R>(operations: {
    pause: () => Promise<void>; snapshot: () => Promise<S>;
    replace: () => Promise<R>; settings: () => void;
    synchronize: () => Promise<void>;
    rollbackDatabase: (snapshot: S) => Promise<unknown>;
    rollbackSettings: (snapshot: S) => void;
    rollbackUi: (snapshot: S) => Promise<void>;
    finish: (safeToResume: boolean) => void;
  }): Promise<R> {
    if (this.busy) throw new BackupRestoreError("正在恢复，请稍候", "post-restore");
    this.busy = true;
    let snapshot: S | undefined;
    let replaced = false;
    let safe = true;
    try {
      await operations.pause();
      snapshot = await operations.snapshot();
      const result = await operations.replace();
      replaced = true;
      operations.settings();
      await operations.synchronize();
      return result;
    } catch (error) {
      if (!replaced || snapshot === undefined) {
        throw new BackupRestoreError("恢复失败，原数据未修改，当前输入已保留。", "post-restore", error);
      }
      const failures: unknown[] = [];
      for (const compensate of [operations.rollbackDatabase, operations.rollbackSettings, operations.rollbackUi]) {
        try { await compensate(snapshot); } catch (failure) { failures.push(failure); }
      }
      safe = failures.length === 0;
      if (!safe) throw new BackupRestoreError("恢复失败，自动回退未完全完成；草稿自动保存已暂停，请检查数据并重新恢复或重启应用。", "post-restore", failures);
      throw new BackupRestoreError("恢复失败，数据库与设置已自动回退，当前输入已保留。", "post-restore", error);
    } finally {
      this.busy = false;
      operations.finish(safe);
    }
  }
}

export async function deliverBackup<T>(read: () => Promise<T>, serialize: (value: T) => string, deliver: (value: T, content: string) => Promise<unknown>): Promise<T> {
  const backup = await read();
  const content = serialize(backup);
  await deliver(backup, content);
  return backup;
}

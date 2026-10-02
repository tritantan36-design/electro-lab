/** Preferences are best effort, never a prerequisite for editing experiments. */
let locked = false;
let notice: string | null = null;
let notificationPending = false;
const listeners = new Set<(message: string) => void>();
export function reportPersistenceFailure(message: string, error?: unknown) {
  console.warn(message, error);
  notice = message;
  // Reads may run in lazy React initializers: notify outside the render stack.
  if (!notificationPending) {
    notificationPending = true;
    queueMicrotask(() => {
      notificationPending = false;
      if (notice) listeners.forEach((listener) => listener(notice!));
    });
  }
}
export function subscribePersistenceNotice(listener: (message: string) => void) {
  listeners.add(listener);
  if (notice) listener(notice);
  return () => { listeners.delete(listener); };
}
export function lockPreferenceWrites(value: boolean) { locked = value; }
export function readPreference(key: string): string | null {
  try { return typeof window === "undefined" ? null : window.localStorage.getItem(key); }
  catch (error) { reportPersistenceFailure("设置读取失败，已使用默认值", error); return null; }
}
export function readJsonPreference<T>(key: string, fallback: T): T {
  try { const raw = readPreference(key); return raw === null ? fallback : JSON.parse(raw) ?? fallback; }
  catch (error) { reportPersistenceFailure("设置内容无效，已使用默认值", error); return fallback; }
}
export function writePreference(key: string, value: string): boolean {
  if (locked) return false;
  try { window.localStorage.setItem(key, value); return true; }
  catch (error) { reportPersistenceFailure("设置未能保存，当前页面修改仍保留", error); return false; }
}
export function writeJsonPreference(key: string, value: unknown): boolean {
  try { return writePreference(key, JSON.stringify(value)); }
  catch (error) { reportPersistenceFailure("设置未能保存，当前页面修改仍保留", error); return false; }
}
export function removePreference(key: string): boolean {
  if (locked) return false;
  try { window.localStorage.removeItem(key); return true; }
  catch (error) { reportPersistenceFailure("设置未能保存", error); return false; }
}

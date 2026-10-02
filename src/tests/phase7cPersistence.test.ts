import "fake-indexeddb/auto";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db, ensureSeedData } from "@/src/database/db";
import { getExperimentDraft, persistExperimentDraft } from "@/src/database/repositories/experimentRepository";
import { DraftPersistence } from "@/src/application/draftPersistence";
import { inputFromDraft, inputAfterRestore } from "@/src/application/draftInput";
import { RestoreCoordinator, deliverBackup } from "@/src/features/backup/orchestration";
import { createBackupPayload } from "@/src/features/backup/backup";
import { readDatabaseSnapshot } from "@/src/features/backup/databaseSnapshot";
import { replaceDatabaseFromBackup } from "@/src/features/backup/restore";
import { restoreBackupSettings, restoreSettingsSnapshot, snapshotBackupSettings } from "@/src/features/backup/settingsRestore";
import { lockPreferenceWrites, readPreference, readJsonPreference, writePreference, writeJsonPreference, removePreference, subscribePersistenceNotice } from "@/src/platform/preferences";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import type { ExperimentDraft } from "@/src/types/domain";

function draft(name: string, id = "active"): ExperimentDraft {
  return { id, catalystName: name, reactionTemplateId: "no3-to-nh3", testMode: "constant_time", signalValues: [0.4, null], signalValue: 0.4, potentialV: -1, durationSeconds: 3600, chargeC: 100, updatedAt: "2026-10-01T00:00:00.000Z" };
}
function backup(includeDrafts = true, drafts = [draft("B")]) {
  return createBackupPayload({ appVersion: "test", versionCode: 59, buildId: "test", records: [], revisions: [], curves: structuredClone(defaultStandardCurves), templates: structuredClone(defaultTemplates), settings: { theme: "light", curveR2WarningThreshold: 0.98 }, includeDrafts, drafts });
}
function storage() {
  const data = new Map<string, string>([["electro-theme", "dark"], ["curve-r2-warning-threshold", "0.99"]]);
  return { data, getItem: vi.fn((key: string) => data.get(key) ?? null), setItem: vi.fn((key: string, value: string) => { data.set(key, value); }), removeItem: vi.fn((key: string) => { data.delete(key); }) };
}
function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => { resolve = done; });
  return { promise, resolve };
}

describe("Phase 7C real restore orchestration and persistence", () => {
  beforeAll(async () => { await db.delete(); await db.open(); });
  beforeEach(async () => {
    for (const table of db.tables) await table.clear();
    await ensureSeedData();
    await persistExperimentDraft(draft("A"));
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); lockPreferenceWrites(false); });
  afterAll(async () => { db.close(); await db.delete(); });

  function harness(value = backup()) {
    const coordinator = new RestoreCoordinator();
    const local = storage();
    let input = inputFromDraft(draft("A"));
    let safe = true;
    const error = vi.fn();
    const queue = new DraftPersistence(persistExperimentDraft, error);
    const snapshot = async () => {
        const snapshot = await readDatabaseSnapshot();
        return { input: structuredClone(input), local: snapshotBackupSettings(local), payload: createBackupPayload({ ...snapshot, appVersion: "test", versionCode: 59, buildId: "test", settings: {}, includeDrafts: true }) };
    };
    type Snapshot = Awaited<ReturnType<typeof snapshot>>;
    const operations = {
      pause: () => queue.pause(),
      snapshot,
      replace: () => replaceDatabaseFromBackup(value),
      settings: () => { restoreBackupSettings(value.data.settings, local); },
      synchronize: async () => {
        const restored = await getExperimentDraft("active");
        input = inputAfterRestore(value.includeDrafts, restored, input, inputFromDraft({ ...draft(""), signalValues: [null], signalValue: null }));
      },
      rollbackDatabase: (snapshot: Snapshot) => replaceDatabaseFromBackup(snapshot.payload),
      rollbackSettings: (snapshot: Snapshot) => restoreSettingsSnapshot(snapshot.local, local),
      rollbackUi: async (snapshot: Snapshot) => { input = snapshot.input; },
      finish: (resume: boolean) => { safe = resume; if (resume) queue.resume(); },
    };
    return { coordinator, local, queue, error, operations, run: () => coordinator.run(operations), input: () => input, safe: () => safe };
  }

  it("put rejects visibly, preserves current input, and next edit retries", async () => {
    const h = harness();
    vi.spyOn(db.experimentDrafts, "put").mockRejectedValueOnce(new Error("quota"));
    h.queue.enqueue(draft("first edit")); await h.queue.drain();
    expect(h.error).toHaveBeenCalledOnce(); expect(h.input().catalystName).toBe("A");
    expect((await getExperimentDraft("active"))?.catalystName).toBe("A");
    h.queue.enqueue(draft("next edit")); await h.queue.drain();
    expect((await getExperimentDraft("active"))?.catalystName).toBe("next edit");
  });
  it("rapid writes serialize an in-flight A before latest C, dropping queued B", async () => {
    const gate = deferred(); const entered = deferred(); const seen: string[] = [];
    const queue = new DraftPersistence(async (value: ExperimentDraft) => {
      seen.push(value.catalystName); if (value.catalystName === "slow A") { entered.resolve(); await gate.promise; }
      await persistExperimentDraft(value);
    }, vi.fn());
    queue.enqueue(draft("slow A")); await entered.promise;
    queue.enqueue(draft("B")); queue.enqueue(draft("C")); gate.resolve(); await queue.drain();
    expect(seen).toEqual(["slow A", "C"]); expect((await getExperimentDraft("active"))?.catalystName).toBe("C");
  });
  it("dispose/pause drains started write and discards pending or future writes", async () => {
    const gate = deferred(); const entered = deferred(); const write = vi.fn(async () => { entered.resolve(); await gate.promise; });
    const queue = new DraftPersistence(write, vi.fn()); queue.enqueue("A"); await entered.promise;
    queue.enqueue("B"); const done = queue.pause(); queue.enqueue("C"); gate.resolve(); await done;
    expect(write).toHaveBeenCalledTimes(1);
  });
  it("restored active B synchronizes UI and DB, immediate editing saves B-derived state", async () => {
    const h = harness(); await h.run();
    expect(h.input().catalystName).toBe("B"); expect(await getExperimentDraft("active")).toEqual(draft("B"));
    h.queue.enqueue({ ...draft("B edited"), ...h.input(), catalystName: "B edited" }); await h.queue.drain();
    expect((await getExperimentDraft("active"))?.catalystName).toBe("B edited");
  });
  it("without draft domain UI A remains, no active draft manufactured during restore", async () => {
    const h = harness(backup(false)); await h.run();
    expect(h.input().catalystName).toBe("A"); expect(await getExperimentDraft("active")).toBeUndefined();
  });
  it.each([{ drafts: [] }, { drafts: [draft("historical", "other")] }])("explicit empty/non-active domain resets UI without manufacturing active", async ({ drafts }) => {
    const h = harness(backup(true, drafts)); await h.run();
    expect(h.input().catalystName).toBe(""); expect(await getExperimentDraft("active")).toBeUndefined();
  });
  it("restore waits for old in-flight autosave and rejects writes and duplicate restore during pause", async () => {
    const h = harness(); const gate = deferred(); const entered = deferred();
    const original = h.operations.pause;
    h.operations.pause = async () => { await original(); entered.resolve(); await gate.promise; };
    const running = h.run(); await entered.promise;
    h.queue.enqueue(draft("stale A"));
    await expect(h.run()).rejects.toThrow("正在恢复"); gate.resolve(); await running;
    expect((await getExperimentDraft("active"))?.catalystName).toBe("B");
  });
  it("started old autosave finishes BEFORE replacement, never after restored B", async () => {
    const h = harness(); const entered = deferred(); const gate = deferred();
    const queue = new DraftPersistence(async (value: ExperimentDraft) => { entered.resolve(); await gate.promise; await persistExperimentDraft(value); }, vi.fn());
    h.operations.pause = () => queue.pause();
    queue.enqueue(draft("slow old A")); await entered.promise;
    const replace = vi.spyOn(h.operations, "replace"); const running = h.run();
    queue.enqueue(draft("pending old A")); await Promise.resolve(); expect(replace).not.toHaveBeenCalled();
    gate.resolve(); await running; expect((await getExperimentDraft("active"))?.catalystName).toBe("B");
  });
  it("actual BigInt serialization error stays inside export rejection boundary", async () => {
    const delivery = vi.fn(); const success = vi.fn();
    await expect(deliverBackup(async () => ({ invalid: BigInt(1) }), JSON.stringify, delivery).then(success)).rejects.toThrow();
    expect(delivery).not.toHaveBeenCalled(); expect(success).not.toHaveBeenCalled();
  });
  it("real database transaction failure leaves all five tables and UI unchanged; settings never written", async () => {
    const h = harness(); const before = await readDatabaseSnapshot();
    vi.spyOn(db.standardCurves, "bulkPut").mockRejectedValueOnce(new Error("transaction fault"));
    await expect(h.run()).rejects.toThrow("原数据未修改");
    expect(await readDatabaseSnapshot()).toEqual(before); expect(h.local.setItem).not.toHaveBeenCalled(); expect(h.input().catalystName).toBe("A");
  });
  it("snapshot read failure never reaches replace or settings", async () => {
    const h = harness(); h.operations.snapshot = async () => { throw new Error("snapshot fault"); };
    const replace = vi.spyOn(h.operations, "replace"); await expect(h.run()).rejects.toThrow("原数据未修改"); expect(replace).not.toHaveBeenCalled();
  });
  it("DB success and partial settings write failure compensate both stores and UI", async () => {
    const h = harness(); const before = await readDatabaseSnapshot(); const old = [...h.local.data];
    const raw = h.local.setItem.getMockImplementation()!;
    h.local.setItem.mockImplementationOnce(raw).mockImplementationOnce(() => { throw new Error("quota"); });
    await expect(h.run()).rejects.toThrow("已自动回退"); expect(await readDatabaseSnapshot()).toEqual(before); expect([...h.local.data]).toEqual(old); expect(h.input().catalystName).toBe("A"); expect(h.safe()).toBe(true);
  });
  it("post-restore repository/logic failure compensates before reporting failure", async () => {
    const h = harness(); h.operations.synchronize = async () => { throw new Error("refresh fault"); };
    await expect(h.run()).rejects.toThrow("已自动回退"); expect((await getExperimentDraft("active"))?.catalystName).toBe("A"); expect(h.local.getItem("electro-theme")).toBe("dark");
  });
  it.each(["rollbackDatabase", "rollbackSettings", "rollbackUi"] as const)("%s failure is explicit and blocks autosave, other compensation still attempted", async (step) => {
    const h = harness(); h.operations.synchronize = async () => { throw new Error("logic fault"); };
    h.operations[step] = () => { throw new Error("rollback fault"); };
    await expect(h.run()).rejects.toThrow("自动回退未完全完成"); expect(h.safe()).toBe(false);
    h.queue.enqueue(draft("must not overwrite")); await h.queue.drain();
    expect((await getExperimentDraft("active"))?.catalystName).not.toBe("must not overwrite");
    expect(h.coordinator.busy).toBe(false);
  });
  it("settings snapshot restoration tries every key and reports partial failure", () => {
    const local = storage(); local.setItem.mockImplementation(() => { throw new Error("denied"); });
    expect(() => restoreSettingsSnapshot(new Map([["one", "1"], ["two", "2"]]), local)).toThrow("未完全完成"); expect(local.setItem).toHaveBeenCalledTimes(2);
  });
  it("preference quota/security/remove failures do not escape; valid memory state retained", async () => {
    const local = storage(); vi.stubGlobal("window", { localStorage: local });
    const messages: string[] = []; const unsubscribe = subscribePersistenceNotice((message) => messages.push(message));
    local.setItem.mockImplementation(() => { throw new Error("quota"); }); local.removeItem.mockImplementation(() => { throw new Error("security"); });
    expect(writePreference("test", "edited")).toBe(false); expect(writeJsonPreference("test", { value: 1 })).toBe(false); expect(removePreference("test")).toBe(false);
    await Promise.resolve(); expect(messages.some((message) => message.includes("未能保存"))).toBe(true); unsubscribe();
  });
  it("read missing defaults silently, read exceptions and malformed JSON produce notices", async () => {
    const local = storage(); vi.stubGlobal("window", { localStorage: local }); const notify = vi.fn(); const unsubscribe = subscribePersistenceNotice(notify); notify.mockClear();
    expect(readJsonPreference("missing", {})).toEqual({}); expect(notify).not.toHaveBeenCalled();
    local.getItem.mockImplementationOnce(() => { throw new Error("security"); }); expect(readPreference("x")).toBeNull(); await Promise.resolve(); expect(notify).toHaveBeenCalled();
    local.data.set("bad", "{broken"); expect(readJsonPreference("bad", {})).toEqual({}); unsubscribe();
  });
  it("preference writes are suppressed by restore lock", () => {
    const local = storage(); vi.stubGlobal("window", { localStorage: local }); lockPreferenceWrites(true);
    expect(writePreference("x", "value")).toBe(false); expect(removePreference("x")).toBe(false); expect(local.setItem).not.toHaveBeenCalled();
  });
  it.each(["read", "serialize", "delivery"])("export %s failure rejects without false success or database changes", async (phase) => {
    const before = await readDatabaseSnapshot(); const success = vi.fn(); const delivery = vi.fn(async () => { if (phase === "delivery") throw new Error("delivery fault"); });
    const action = deliverBackup(async () => { if (phase === "read") throw new Error("snapshot fault"); return backup(); }, (value) => { if (phase === "serialize") throw new Error("serialization fault"); return JSON.stringify(value); }, delivery).then(success);
    await expect(action).rejects.toThrow("fault"); expect(success).not.toHaveBeenCalled(); if (phase !== "delivery") expect(delivery).not.toHaveBeenCalled(); expect(await readDatabaseSnapshot()).toEqual(before);
  });
  it("successful backup export reports success only after delivery resolves", async () => {
    const gate = deferred(); const success = vi.fn(); const action = deliverBackup(async () => backup(), JSON.stringify, async () => gate.promise).then(success);
    await Promise.resolve(); expect(success).not.toHaveBeenCalled(); gate.resolve(); await action; expect(success).toHaveBeenCalledOnce();
  });
});

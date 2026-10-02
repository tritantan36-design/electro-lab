import "fake-indexeddb/auto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  activateStandardCurveCommand,
  deactivateStandardCurveCommand,
  deleteStandardCurveCommand,
  saveStandardCurveCommand,
  setDefaultStandardCurveCommand,
} from "@/src/application/standardCurves/standardCurveCommands";
import { db } from "@/src/database/db";
import { defaultStandardCurves } from "@/src/features/templates/templates";
import type { StandardCurve } from "@/src/types/domain";

const base = defaultStandardCurves.find((curve) => curve.type === "ammonia")!;

function makeCurve(id: string, overrides: Partial<StandardCurve> = {}): StandardCurve {
  return {
    ...base,
    id,
    name: `test ${id}`,
    version: 2,
    status: "active",
    isDefault: false,
    isActive: true,
    createdAt: "2026-09-01T00:00:00.000Z",
    updatedAt: "2026-09-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("standard curve lifecycle transactions", () => {
  beforeAll(async () => {
    await db.delete();
    await db.open();
  });

  beforeEach(async () => {
    await db.transaction("rw", db.standardCurves, db.experimentRecords, async () => {
      await db.standardCurves.clear();
      await db.experimentRecords.clear();
      await db.standardCurves.put(base);
    });
  });

  afterAll(async () => {
    db.close();
    await db.delete();
  });

  it("serializes concurrent save-and-set-current commands", async () => {
    const first = makeCurve("curve-concurrent-save-a");
    const second = makeCurve("curve-concurrent-save-b");
    const results = await Promise.all([
      saveStandardCurveCommand(first, true),
      saveStandardCurveCommand(second, true),
    ]);

    expect(results.every((result) => result.ok)).toBe(true);
    const curves = await db.standardCurves.toArray();
    expect(curves.filter((curve) => curve.type === "ammonia" && curve.isDefault)).toHaveLength(1);
    expect(curves.some((curve) => curve.id === first.id)).toBe(true);
    expect(curves.some((curve) => curve.id === second.id)).toBe(true);
  });

  it("serializes two concurrent current-curve selections", async () => {
    const first = makeCurve("curve-concurrent-current-a");
    const second = makeCurve("curve-concurrent-current-b");
    await db.standardCurves.bulkPut([first, second]);

    const results = await Promise.all([
      setDefaultStandardCurveCommand(first.id),
      setDefaultStandardCurveCommand(second.id),
    ]);

    expect(results.every((result) => result.ok)).toBe(true);
    const curves = await db.standardCurves.toArray();
    expect(curves.filter((curve) => curve.type === "ammonia" && curve.isDefault).map((curve) => curve.id)).toHaveLength(1);
  });

  it("keeps concurrent activations historical without changing the current curve", async () => {
    const first = makeCurve("curve-concurrent-activate-a", { status: "archived", isActive: false });
    const second = makeCurve("curve-concurrent-activate-b", { status: "archived", isActive: false });
    await db.standardCurves.bulkPut([first, second]);

    const results = await Promise.all([
      activateStandardCurveCommand(first.id),
      activateStandardCurveCommand(second.id),
    ]);

    expect(results.every((result) => result.ok)).toBe(true);
    expect(await db.standardCurves.get(first.id)).toMatchObject({ status: "active", isActive: true, isDefault: false });
    expect(await db.standardCurves.get(second.id)).toMatchObject({ status: "active", isActive: true, isDefault: false });
    expect((await db.standardCurves.get(base.id))?.isDefault).toBe(true);
  });

  it("serializes activate, deactivate, and delete races without resurrecting a deleted curve", async () => {
    const historical = makeCurve("curve-lifecycle-race", { status: "archived", isActive: false });
    await db.standardCurves.put(historical);

    const results = await Promise.all([
      activateStandardCurveCommand(historical.id),
      deactivateStandardCurveCommand(historical.id),
      deleteStandardCurveCommand(historical.id),
    ]);

    expect(results.every((result) => result.ok || result.message === "标曲不存在")).toBe(true);
    expect(await db.standardCurves.get(historical.id)).toBeUndefined();
    expect((await db.standardCurves.get(base.id))?.isDefault).toBe(true);
  });

  it("rolls back a current-curve change when a mid-transaction write fails", async () => {
    const candidate = makeCurve("curve-failed-current-change");
    await db.standardCurves.put(candidate);
    const before = await db.standardCurves.toArray();
    const failCurrentUpdate = (_changes: Partial<StandardCurve>, primaryKey: string | number) => {
      if (primaryKey === base.id) throw new Error("injected curve write failure");
    };
    db.standardCurves.hook("updating").subscribe(failCurrentUpdate);

    try {
      await expect(setDefaultStandardCurveCommand(candidate.id)).rejects.toThrow("injected curve write failure");
    } finally {
      db.standardCurves.hook("updating").unsubscribe(failCurrentUpdate);
    }

    expect(await db.standardCurves.toArray()).toEqual(before);
  });
});

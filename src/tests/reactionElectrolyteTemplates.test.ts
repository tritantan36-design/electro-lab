import { describe, expect, it } from "vitest";
import {
  copyElectrolyteTemplate, deleteElectrolyteTemplate, reorderElectrolyteTemplate,
  restoreReactionElectrolyteDefaults, saveElectrolyteTemplate,
} from "@/src/application/electrolyteTemplates/electrolyteTemplateCommands";
import { defaultReactionElectrolyteTemplates, electrolyteConditionsForReaction, electrolyteTemplatesForReaction, normalizeReactionElectrolyteTemplates, seedAmmoniaElectrolyteDefaults } from "@/src/features/experiments/electrolytes";
import { createBackupPayload, validateBackup } from "@/src/features/backup/backup";
import { restoreBackupSettings } from "@/src/features/backup/settingsRestore";
import { defaultStandardCurves, defaultTemplates } from "@/src/features/templates/templates";
import type { ReactionElectrolyteTemplateMap } from "@/src/features/experiments/electrolytes";

const custom = { id: "custom-nh3", name: "我的氨条件", text: "用户已验证的氨实验条件" };
function backup(state: ReactionElectrolyteTemplateMap) {
  return createBackupPayload({ appVersion: "test", versionCode: 1, buildId: "test", records: [], curves: structuredClone(defaultStandardCurves),
    templates: structuredClone(defaultTemplates), revisions: [], settings: { reactionElectrolyteTemplates: state } });
}

describe("reaction-owned electrolyte commands", () => {
  it("B1/B3: binds a new template to exactly its current reaction, preserving user-provided NH3 defaults", () => {
    const original = defaultReactionElectrolyteTemplates();
    expect(original["no2-to-nh3"]).toHaveLength(1);
    expect(original["no3-to-nh3"]).toHaveLength(5);
    const state = saveElectrolyteTemplate(original, "no3-to-nh3", custom);
    expect(electrolyteTemplatesForReaction(state, "no3-to-nh3")).toEqual([...original["no3-to-nh3"], custom]);
    expect(state["no2-to-nh3"]).toBe(original["no2-to-nh3"]);
    expect(state["no2-to-oxime"]).toBe(original["no2-to-oxime"]);
    expect(state["no3-to-oxime"]).toBe(original["no3-to-oxime"]);
    expect(original["no3-to-nh3"]).toHaveLength(5);
  });
  it("B2: persists independent order after normalizing without sorting another reaction", () => {
    const original = saveElectrolyteTemplate(defaultReactionElectrolyteTemplates(), "no3-to-nh3", custom);
    const changed = reorderElectrolyteTemplate(original, "no2-to-oxime", "oxime-electrolyte-4", "oxime-electrolyte-1");
    const reloaded = normalizeReactionElectrolyteTemplates(JSON.parse(JSON.stringify(changed)));
    expect(reloaded["no2-to-oxime"].map((item) => item.id)).toEqual(["oxime-electrolyte-4", "oxime-electrolyte-1", "oxime-electrolyte-2", "oxime-electrolyte-3"]);
    expect(reloaded["no3-to-oxime"]).toEqual(original["no3-to-oxime"]);
    expect(reloaded["no3-to-nh3"]).toEqual(original["no3-to-nh3"]);
  });
  it("keeps copy and edit inside the owner even when default IDs match another reaction", () => {
    const original = defaultReactionElectrolyteTemplates();
    const copied = copyElectrolyteTemplate(original, "no2-to-oxime", "oxime-electrolyte-1", "custom-copy");
    const edited = saveElectrolyteTemplate(copied, "no2-to-oxime", { id: "oxime-electrolyte-1", name: "修改", text: "修改的条件" });
    expect(edited["no2-to-oxime"].at(-1)?.name).toContain("副本");
    expect(edited["no3-to-oxime"]).toEqual(original["no3-to-oxime"]);
    expect(edited["no3-to-nh3"]).toBe(original["no3-to-nh3"]);
    expect(() => copyElectrolyteTemplate(original, "no3-to-nh3", "oxime-electrolyte-1", "invalid-copy")).toThrow();
  });
  it("B4: truly removes custom NH3 templates without changing Oxime", () => {
    const original = defaultReactionElectrolyteTemplates();
    const state = deleteElectrolyteTemplate(saveElectrolyteTemplate(original, "no3-to-nh3", custom), "no3-to-nh3", custom.id);
    expect(state["no3-to-nh3"]).toEqual(original["no3-to-nh3"]);
    expect(state["no2-to-oxime"]).toBe(original["no2-to-oxime"]);
  });
  it("B5: NH3 restore leaves Oxime content, order and hidden state intact", () => {
    const base = defaultReactionElectrolyteTemplates();
    const reordered = reorderElectrolyteTemplate(base, "no2-to-oxime", "oxime-electrolyte-4", "oxime-electrolyte-1");
    const changed = deleteElectrolyteTemplate(reordered, "no2-to-oxime", "oxime-electrolyte-2");
    const restored = restoreReactionElectrolyteDefaults(saveElectrolyteTemplate(changed, "no3-to-nh3", custom), "no3-to-nh3");
    expect(restored["no2-to-oxime"]).toBe(changed["no2-to-oxime"]);
    expect(restored["no3-to-oxime"]).toBe(changed["no3-to-oxime"]);
    expect(restored["no3-to-nh3"]).toEqual([...base["no3-to-nh3"], custom]);
  });
  it("B6: restores hidden/edited system defaults and default order, preserving custom templates", () => {
    const defaults = defaultReactionElectrolyteTemplates();
    let state = saveElectrolyteTemplate(defaults, "no2-to-oxime", { ...custom, id: "custom-oxime" });
    state = saveElectrolyteTemplate(state, "no2-to-oxime", { id: "oxime-electrolyte-1", name: "changed", text: "changed" });
    state = reorderElectrolyteTemplate(state, "no2-to-oxime", "oxime-electrolyte-4", "oxime-electrolyte-1");
    state = deleteElectrolyteTemplate(state, "no2-to-oxime", "oxime-electrolyte-2");
    expect(electrolyteTemplatesForReaction(state, "no2-to-oxime")).toHaveLength(4);
    expect(state["no2-to-oxime"].find((item) => item.id === "oxime-electrolyte-2")?.hidden).toBe(true);
    const restored = restoreReactionElectrolyteDefaults(state, "no2-to-oxime");
    expect(restored["no2-to-oxime"].slice(0, 4)).toEqual(defaults["no2-to-oxime"]);
    expect(restored["no2-to-oxime"].at(-1)).toEqual({ ...custom, id: "custom-oxime" });
  });
  it("B7: rebuilds the selected conditions on switching to empty or populated NH3 without carrying Oxime text", () => {
    const state = defaultReactionElectrolyteTemplates();
    const oximeChoice = electrolyteConditionsForReaction(state, "no2-to-oxime");
    expect(oximeChoice.electrolyte).toContain("CYC");
    expect(electrolyteConditionsForReaction(state, "no3-to-nh3")).toEqual({ electrolyte: "1 M KOH + 0.1 M KNO₃" });
    const empty = { ...state, "no3-to-nh3": [] };
    expect(electrolyteConditionsForReaction(empty, "no3-to-nh3")).toEqual({});
    const withNh3 = saveElectrolyteTemplate(empty, "no3-to-nh3", custom);
    expect(electrolyteConditionsForReaction(withNh3, "no3-to-nh3")).toEqual({ electrolyte: custom.text });
    expect(electrolyteConditionsForReaction(withNh3, "no2-to-oxime")).toEqual(oximeChoice);
  });
  it("round-trips every scoped list, order, hidden default, custom and explicit empty list through backup and settings restore", () => {
    let state = saveElectrolyteTemplate(defaultReactionElectrolyteTemplates(), "no3-to-nh3", custom);
    state = { ...state, "no2-to-nh3": [] };
    state = copyElectrolyteTemplate(state, "no3-to-nh3", custom.id, "custom-nh3-copy");
    state = reorderElectrolyteTemplate(state, "no3-to-nh3", "custom-nh3-copy", custom.id);
    state = deleteElectrolyteTemplate(state, "no2-to-oxime", "oxime-electrolyte-1");
    const validated = validateBackup(JSON.parse(JSON.stringify(backup(state))));
    expect(validated.ok).toBe(true);
    const storage = new Map<string, string>();
    const restored = restoreBackupSettings(validated.payload!.data.settings, { getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => { storage.set(key, value); }, removeItem: (key) => { storage.delete(key); } });
    expect(restored.electrolyteTemplates).toEqual(state);
    expect(JSON.parse(storage.get("electro-reaction-electrolyte-templates")!)).toEqual(state);
    expect(electrolyteTemplatesForReaction(restored.electrolyteTemplates, "no2-to-oxime")).toHaveLength(3);
    expect(restored.electrolyteTemplates["no2-to-nh3"]).toEqual([]);
  });
  it("accepts legitimate older two-group backups and migrates legacy shared edits only to Oxime", () => {
    const payload = JSON.parse(JSON.stringify(backup(defaultReactionElectrolyteTemplates())));
    delete payload.data.settings.reactionElectrolyteTemplates["no2-to-nh3"];
    delete payload.data.settings.reactionElectrolyteTemplates["no3-to-nh3"];
    expect(validateBackup(payload).ok).toBe(true);
    const migrated = normalizeReactionElectrolyteTemplates(payload.data.settings.reactionElectrolyteTemplates);
    expect(migrated["no3-to-nh3"]).toEqual([]);
    const legacy = structuredClone(migrated["no2-to-oxime"]);
    legacy[0].text = "legacy custom text";
    const old = normalizeReactionElectrolyteTemplates(undefined, legacy);
    expect(old["no2-to-oxime"][0].text).toBe("legacy custom text");
    expect(old["no3-to-oxime"][0].text).toBe("legacy custom text");
    expect(old["no2-to-nh3"]).toEqual([]);
  });
  it("rolls back every scoped list and earlier settings writes when restoring settings fails mid-operation", () => {
    const key = "electro-reaction-electrolyte-templates";
    const previous = deleteElectrolyteTemplate(saveElectrolyteTemplate(defaultReactionElectrolyteTemplates(), "no3-to-nh3", custom), "no2-to-oxime", "oxime-electrolyte-1");
    const before = new Map([["electro-theme", "dark"], ["curve-r2-warning-threshold", "0.9"], [key, JSON.stringify(previous)]]);
    const storage = new Map(before);
    let fail = true;
    expect(() => restoreBackupSettings({ theme: "light", curveR2WarningThreshold: 0.99, reactionElectrolyteTemplates: defaultReactionElectrolyteTemplates() }, {
      getItem: (name) => storage.get(name) ?? null,
      setItem: (name, value) => { storage.set(name, value); if (name === key && fail) { fail = false; throw new Error("simulated restore failure"); } },
      removeItem: (name) => { storage.delete(name); },
    })).toThrow("simulated restore failure");
    expect(storage).toEqual(before);
    expect(normalizeReactionElectrolyteTemplates(JSON.parse(storage.get(key)!))).toEqual(previous);
  });
  it("rejects malformed hidden state and duplicate IDs only within the affected owner", () => {
    const payload = JSON.parse(JSON.stringify(backup(defaultReactionElectrolyteTemplates())));
    payload.data.settings.reactionElectrolyteTemplates["no2-to-oxime"][0].hidden = "yes";
    expect(validateBackup(payload).ok).toBe(false);
    payload.data.settings.reactionElectrolyteTemplates["no2-to-oxime"][0].hidden = true;
    payload.data.settings.reactionElectrolyteTemplates["no2-to-oxime"][1].id = "oxime-electrolyte-1";
    expect(validateBackup(payload).ok).toBe(false);
  });
});

describe("user-provided ammonia electrolyte defaults", () => {
  it("matches all six recipes exactly, in user order and in their own reactions", () => {
    const defaults = defaultReactionElectrolyteTemplates();
    expect(defaults["no3-to-nh3"].map((item) => item.text)).toEqual([
      "1 M KOH + 0.1 M KNO₃",
      "0.1 M KOH + 0.01 M KNO₃",
      "0.1 M K₂SO₄ + 0.5 M KNO₃",
      "0.1 M Na₂SO₄ + 0.05 M NaNO₃",
      "PBS + 0.1 M NaNO₃",
    ]);
    expect(defaults["no2-to-nh3"].map((item) => item.text)).toEqual(["1 M KOH + 0.1 M KNO₂"]);
    expect(electrolyteConditionsForReaction(defaults, "no2-to-nh3")).toEqual({ electrolyte: "1 M KOH + 0.1 M KNO₂" });
  });

  it("adds defaults to old empty groups without modifying Oxime or existing custom order", () => {
    const old = normalizeReactionElectrolyteTemplates(null);
    old["no3-to-nh3"] = [custom];
    const seeded = seedAmmoniaElectrolyteDefaults(old);
    expect(seeded["no3-to-nh3"]).toEqual([custom, ...defaultReactionElectrolyteTemplates()["no3-to-nh3"]]);
    expect(seeded["no2-to-nh3"]).toHaveLength(1);
    expect(seeded["no2-to-oxime"]).toBe(old["no2-to-oxime"]);
    expect(seeded["no3-to-oxime"]).toBe(old["no3-to-oxime"]);
    expect(old["no2-to-nh3"]).toEqual([]);
  });

  it("is idempotent and preserves edited or hidden default IDs without resurrecting them", () => {
    let state = defaultReactionElectrolyteTemplates();
    state = saveElectrolyteTemplate(state, "no3-to-nh3", { id: "no3-nh3-electrolyte-1", name: "我的修改", text: "自定义浓度" });
    state = deleteElectrolyteTemplate(state, "no3-to-nh3", "no3-nh3-electrolyte-2");
    state = reorderElectrolyteTemplate(state, "no3-to-nh3", "no3-nh3-electrolyte-5", "no3-nh3-electrolyte-1");
    expect(seedAmmoniaElectrolyteDefaults(seedAmmoniaElectrolyteDefaults(state))).toEqual(state);
    expect(electrolyteTemplatesForReaction(state, "no3-to-nh3")).toHaveLength(4);
    const restored = restoreReactionElectrolyteDefaults(state, "no3-to-nh3");
    expect(restored["no3-to-nh3"]).toEqual(defaultReactionElectrolyteTemplates()["no3-to-nh3"]);
    expect(restored["no2-to-nh3"]).toBe(state["no2-to-nh3"]);
  });
});

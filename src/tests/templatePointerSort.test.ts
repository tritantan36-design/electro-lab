import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { edgeScrollVelocity, sortOffsets, sortTarget, SORT_ACTIVATION_DISTANCE } from "@/src/ui/settings/useTemplatePointerSort";
import { defaultReactionElectrolyteTemplates, normalizeReactionElectrolyteTemplates } from "@/src/features/experiments/electrolytes";
import { deleteElectrolyteTemplate, reorderElectrolyteTemplate } from "@/src/application/electrolyteTemplates/electrolyteTemplateCommands";

const boxes = [{ id: "a", top: 100, height: 60 }, { id: "b", top: 170, height: 100 }, { id: "c", top: 280, height: 80 }];

describe("electrolyte handle sorting geometry and UI contracts", () => {
  it("activates at five pixels without a long-press delay", () => {
    expect(SORT_ACTIVATION_DISTANCE).toBe(5);
  });
  it("crosses slot centres with a four-pixel dead band", () => {
    expect(sortTarget(boxes, 0, 0, 94)).toBe(0);
    expect(sortTarget(boxes, 0, 0, 95)).toBe(1);
    expect(sortTarget(boxes, 0, 1, 90)).toBe(1);
    expect(sortTarget(boxes, 0, 1, 85)).toBe(0);
    expect(sortTarget(boxes, 0, 0, 200)).toBe(2);
    expect(sortTarget(boxes, 2, 2, -105)).toBe(1);
    expect(sortTarget(boxes, 2, 1, -100)).toBe(1);
    expect(sortTarget(boxes, 2, 1, -95)).toBe(2);
    expect(sortTarget(boxes, 2, 1, -195)).toBe(0);
  });
  it("makes room downward using actual variable card heights", () => {
    expect(sortOffsets(boxes, 0, 2)).toEqual({ b: -70, c: -70, a: 200 });
  });
  it("makes room upward and snaps to the exact final slot", () => {
    expect(sortOffsets(boxes, 2, 0)).toEqual({ c: -180, a: 90, b: 90 });
    expect(sortOffsets(boxes, 1, 1)).toEqual({ a: 0, b: 0, c: 0 });
    expect(sortOffsets([], 0, 0)).toEqual({});
  });
  it("scrolls gradually only near edges, with a bounded speed", () => {
    expect(edgeScrollVelocity(250, 100, 400)).toBe(0);
    expect(edgeScrollVelocity(124, 100, 400)).toBe(-210);
    expect(edgeScrollVelocity(100, 100, 400)).toBe(-420);
    expect(edgeScrollVelocity(376, 100, 400)).toBe(210);
    expect(edgeScrollVelocity(500, 100, 400)).toBe(420);
    expect(edgeScrollVelocity(100, 100, 100)).toBe(0);
  });
  it("persists the drag destination through the existing scoped command without changing NH3 or hidden entries", () => {
    const original = deleteElectrolyteTemplate(defaultReactionElectrolyteTemplates(), "no2-to-oxime", "oxime-electrolyte-2");
    const changed = reorderElectrolyteTemplate(original, "no2-to-oxime", "oxime-electrolyte-1", "oxime-electrolyte-4");
    const reloaded = normalizeReactionElectrolyteTemplates(JSON.parse(JSON.stringify(changed)));
    expect(reloaded["no2-to-oxime"].filter((item) => !item.hidden).map((item) => item.id)).toEqual(["oxime-electrolyte-3", "oxime-electrolyte-4", "oxime-electrolyte-1"]);
    expect(reloaded["no2-to-oxime"].find((item) => item.hidden)?.id).toBe("oxime-electrolyte-2");
    for (const owner of ["no3-to-oxime", "no2-to-nh3", "no3-to-nh3"] as const) expect(reloaded[owner]).toEqual(original[owner]);
  });
  it("edits directly from the card body and places copy/delete only in the editor footer", () => {
    const page = readFileSync("src/ui/settings/ElectrolyteTemplatesPage.tsx", "utf8");
    expect(page).toContain('className="electrolyte-template-card-copy" onClick={() => { if (!sort.busy) openEditor(item.id); }}');
    expect(page).toContain('aria-label={`编辑 ${item.name}`}');
    expect(page).not.toContain("actionId");
    expect(page).not.toContain("Ellipsis");
    expect(page).not.toContain("electrolyte-template-edit-button");
    expect(page).toContain("<ElectrolyteTemplateEditor");
    expect(page).toContain("editingId && !confirmDelete");
    expect(page).toContain("onCancel={() => setConfirmDelete(null)}");
    expect(page).toContain("setConfirmDelete(null); setEditingId(null)");
    const editor = readFileSync("src/ui/settings/ElectrolyteTemplateEditor.tsx", "utf8");
    expect(editor.indexOf("复制母版")).toBeGreaterThan(editor.indexOf("保存母版"));
    expect(editor).toContain('className="secondary-button danger"');
    expect(page).not.toContain("draggable");
    expect(page).not.toContain("onDragStart");
    expect(page).toContain('{...sort.handleProps(item.id)}');
    expect(page).toContain('sort.cancel(); setSelectedOwner(null)');
  });
  it("keeps body scrolling, compact handle width and unchanged drag transition", () => {
    const css = readFileSync("app/globals.css", "utf8");
    expect(css).toMatch(/\.electrolyte-drag-handle\s*\{[^}]*width: 32px;[^}]*min-height: 44px;[^}]*touch-action: none;/);
    expect(css).toMatch(/\.electrolyte-template-card-copy\s*\{[^}]*touch-action: pan-y;/);
    expect(css).toMatch(/\.electrolyte-template-card-heading\s*\{[^}]*grid-template-columns: 32px minmax\(0, 1fr\);/);
    expect(css).toMatch(/\.electrolyte-template-editor-actions button\s*\{[^}]*white-space: nowrap;/);
    const hook = readFileSync("src/ui/settings/useTemplatePointerSort.ts", "utf8");
    expect(hook).toContain('visual.id === id && visual.active ? "none"');
    expect(hook).toContain('visual.id === id ? 160 : 140');
    expect(hook).toContain('setPointerCapture(event.pointerId)');
    expect(hook).toContain('cancelAnimationFrame(frame.current)');
    expect(hook).toContain('onLostPointerCapture');
  });
});

import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { calibrationDilutionPlans, detectionVolumes, experimentReferenceModules } from "@/src/features/experiment-reference/experimentReferenceData";
import { ExperimentQuickReferencePage } from "@/src/ui/settings/experiment-reference/ExperimentQuickReferencePage";

describe("static calibration dilution mass and volume balance", () => {
  it("independently conserves nitrogen, water volume and remaining source for every working solution and point", () => {
    for (const plan of calibrationDilutionPlans) {
      const inventory = new Map<number, number>([[100, Infinity]]);
      for (const { row, point } of [...plan.working.map(row => ({ row, point: false })), ...plan.points.map(row => ({ row, point: true }))]) {
        expect(row.sourcePpm * row.takeMl / row.totalMl).toBeCloseTo(row.targetPpm, 12);
        expect(row.takeMl + row.waterMl).toBeCloseTo(row.totalMl, 12);
        if (row.sourcePpm !== 0) {
          const available = inventory.get(row.sourcePpm);
          expect(available).toBeDefined();
          expect(available!).toBeGreaterThanOrEqual(row.takeMl);
          inventory.set(row.sourcePpm, available! - row.takeMl);
        }
        inventory.set(row.targetPpm, (inventory.get(row.targetPpm) ?? 0) + row.totalMl);
        if (point) {
          expect(inventory.get(row.targetPpm)!).toBeGreaterThanOrEqual(plan.sampleMl);
          inventory.set(row.targetPpm, inventory.get(row.targetPpm)! - plan.sampleMl);
        }
      }
      for (const value of inventory.values()) expect(value).toBeGreaterThanOrEqual(0);
    }
  });
  it("uses only the requested stock volume and reserves the serial NH3 point before detection", () => {
    const [ammonia, nitrate, nitrite] = calibrationDilutionPlans;
    for (const [plan, concentration, used, made] of [[ammonia, 2, 9.25, 10], [nitrate, 2, 15, 20], [nitrite, 0.2, 15, 20]] as const) {
      expect(plan.points.filter(row => row.sourcePpm === concentration).reduce((sum, row) => sum + row.takeMl, 0)).toBe(used);
      expect(plan.working.find(row => row.targetPpm === concentration)!.totalMl).toBe(made);
    }
    expect(ammonia.points[4].totalMl - ammonia.points[5].takeMl).toBe(6);
    expect(nitrite.working[0].totalMl - nitrite.working[1].takeMl).toBe(3);
    expect(ammonia.points[5]).toMatchObject({ sourcePpm: 0.25, targetPpm: 0.125, supplement: true });
    expect(experimentReferenceModules[0].sections[0].rows[1].value).toBe("0 / 0.25 / 0.50 / 1.00 / 1.50 / 2.00");
  });
  it("adds actual reagent doses without forcing the three methods to a common final volume", () => {
    expect(detectionVolumes.map(row => row.sampleMl)).toEqual([3, 5, 5]);
    expect(detectionVolumes.map(row => row.finalMl)).toEqual([6.2, 5.1, 5.11]);
    for (const row of detectionVolumes) {
      expect(row.sampleMl + row.additions.reduce((sum, reagent) => sum + reagent.volumeMl, 0)).toBeCloseTo(row.finalMl, 12);
    }
  });
  it("hides working-solution preparation and the spare-range note while retaining blank/accuracy instructions", () => {
    const html = renderToStaticMarkup(createElement(ExperimentQuickReferencePage, { moduleId: "calibration-preparation", onOpenModule: () => {}, onBack: () => {} }));
    expect(html.indexOf("100 ppm-N 母液")).toBeLessThan(html.indexOf("稀释参数表"));
    for (const text of ["0.125 ppm", "补充参考点", "稀释参数表", "空白也须经过对应试剂流程", "校准移液器", "0.200 ppm", "2.000 ppm"]) expect(html).toContain(text);
    for (const removed of ["200 μL", "100 μL", "400 μL", "100.000 ppm-N", "浓度单位：ppm-N", "中间工作液", "备用范围的具体点位按实际标曲设置，暂不固定。"]) expect(html).not.toContain(removed);
    expect(html).not.toMatch(/<input|<textarea|<select/);
    const detection = renderToStaticMarkup(createElement(ExperimentQuickReferencePage, { moduleId: "detection-reagents", onOpenModule: () => {}, onBack: () => {} }));
    for (const removed of ["标曲 / 待测液取量", "理论终体积", "按现有试剂体积加和", "同一检测方法中"]) expect(detection).not.toContain(removed);
    for (const step of ["加入 200 μL 溶液 B", "加入 100 μL Griess 显色剂", "加入 10 μL 0.8 wt% NH₂SO₃H"]) expect(detection).toContain(step);
  });
  it("renders ppm in matrix concentrations while preserving each point/source/volume association", () => {
    const html = renderToStaticMarkup(createElement(ExperimentQuickReferencePage, { moduleId: "calibration-preparation", onOpenModule: () => {}, onBack: () => {} }));
    const tables = [...html.matchAll(/<table class="experiment-reference-matrix-table"[\s\S]*?<\/table>/g)].map(match => match[0]);
    expect(tables).toHaveLength(3);
    expect(html.match(/<h3>稀释参数表<\/h3>/g)).toHaveLength(3);
    for (const [index, plan] of calibrationDilutionPlans.entries()) {
      const table = tables[index];
      expect([...table.matchAll(/<th scope="col"[^>]*>([^<]*)<\/th>/g)].map(match => match[1])).toEqual(["参数", ...plan.points.map(row => row.targetPpm === 0 ? "0 ppm" : `${row.targetPpm.toFixed(3)} ppm`)]);
      const body = table.split("<tbody>")[1];
      const renderedRows = [...body.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map(match => match[1]);
      expect(renderedRows).toHaveLength(4);
      for (const [rowIndex, key] of (["sourcePpm", "takeMl", "waterMl", "totalMl"] as const).entries()) {
        const cells = [...renderedRows[rowIndex].matchAll(/<td>([^<]*)<\/td>/g)].map(match => match[1]);
        expect(cells).toEqual(plan.points.map(row => key === "sourcePpm" ? row.sourcePpm === 0 ? "—" : `${row.sourcePpm.toFixed(3)} ppm` : `${row[key].toFixed(2)} mL`));
      }
    }
    // Supplemental NH3 point is still sourced from 0.250; the page retains the N concentration basis.
    expect(tables[0]).toContain("0.125 ppm（补充参考点）");
    expect(tables[0]).toContain("<td>0.250 ppm</td>");
    expect(html).toContain("浓度均以 N 计");
    expect(html).toContain("2.000 ppm");
  });
});

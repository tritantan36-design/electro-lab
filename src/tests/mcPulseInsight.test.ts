import { describe, expect, it } from "vitest";
import { isMcMaterial, mcPulseIdentity, trustedPulse, pulseConditionKey } from "@/src/features/insights/pulseConditions";
import { aggregateFeByCompleteCondition, buildScientificStatus, getCompleteConditionKey } from "@/src/features/insights/bestCondition";
import { calculateParallelGroups } from "@/src/features/insights/parallel";
import { buildMcConditionComparison } from "@/src/features/insights/mcConditionComparison";
import { buildInsightsViewModel } from "@/src/viewmodels/insightsViewModel";
import { defaultTemplates } from "@/src/features/templates/templates";
import { normalizeElectrolyteKey } from "@/src/features/insights/electrolyteFilter";
import { mcRecord, mcExampleRecords, mcName, pulseA, pulseB, mcElectrolyteA, mcElectrolyteB } from "./fixtures/mcInsightData";
import type { ExperimentRecord } from "@/src/types/domain";

const filters = { catalystName: mcName, reactionTemplateId: "no2-to-oxime", timeRange: "all" as const, customStart: "", customEnd: "" };
const view = (records: ExperimentRecord[], patch = {}) => buildInsightsViewModel({ records, templates: defaultTemplates, filters: { ...filters, ...patch }, now: new Date("2026-12-15T12:00:00Z") });
const liquid = (record: ExperimentRecord, electrolyte: string) => ({ ...record, experimentalConditions: { electrolyte }, inputSnapshot: { ...record.inputSnapshot, experimentalConditions: { electrolyte } } });

describe("MC analysis identity and shared condition grouping", () => {
  it.each(["MC A", " mc A ", "Mc\tA", "MC", "MC\u00a0A"])("recognizes only the independent owner prefix %s", name => { expect(isMcMaterial(name)).toBe(true); });
  it.each(["MWCNT", "MCCNT", "XMC", "A MC", "MC-A", "MC_A", "BiCe-CNT"])("does not infer the prefix from %s", name => { expect(isMcMaterial(name)).toBe(false); });
  it("separates A1/A2/B1/B2/C1/D1 into four exact groups and two parallel groups", () => {
    const records = mcExampleRecords(), before = structuredClone(records);
    const groups = aggregateFeByCompleteCondition(records);
    expect(groups).toHaveLength(4);
    expect(groups.filter(group => group.count === 2).map(group => group.recordIds.sort()).sort()).toEqual([["A1", "A2"], ["B1", "B2"]]);
    expect(groups.find(group => group.recordIds.includes("A1"))).toMatchObject({ mean: 37, count: 2 });
    expect(groups.find(group => group.recordIds.includes("B1"))).toMatchObject({ mean: 61, count: 2 });
    const model = view(records);
    expect(model.coreAnalysis.parallelGroupCount).toBe(2);
    expect(model.summaryMetrics.find(metric => metric.key === "parallel-groups")?.value).toBe("2");
    expect(model.summaryMetrics.find(metric => metric.key === "best-average-fe")?.value).toBe("61.0%");
    expect(model.potentialExperiments[0].best.recordIds).toEqual(["B1", "B2"]);
    expect(model.potentialExperiments[0].otherConditions).toHaveLength(3);
    expect(model.mcPulseMixed).toBe(true); expect(model.summary.totalCount).toBe(6); expect(model.summary.effectiveCount).toBe(6);
    expect(records).toEqual(before);
  });
  it.each(["reductionPotentialV", "reductionDurationS", "recoveryPotentialV", "recoveryDurationS"] as const)("keeps every actual difference in %s", field => {
    const altered = { ...pulseA, [field]: pulseA[field] + 0.00000000001 };
    expect(getCompleteConditionKey(mcRecord("a", 30, pulseA))).not.toBe(getCompleteConditionKey(mcRecord("b", 30, altered)));
  });
  it("normalizes numeric equality and signed zero but not equal duty/period with another oxidation potential", () => {
    const same = { ...pulseA, reductionPotentialV: -1.50, recoveryPotentialV: -0, recoveryDurationS: 40.00 };
    expect(pulseConditionKey(same)).toBe(pulseConditionKey(pulseA));
    expect(aggregateFeByCompleteCondition([mcRecord("a", 30, pulseA), mcRecord("b", 32, same)])[0]).toMatchObject({ count: 2, mean: 31 });
    expect(pulseConditionKey({ ...pulseA, recoveryPotentialV: 0.2 })).not.toBe(pulseConditionKey(pulseA));
  });
  it("does not pool missing, malformed, snapshot-only or conflicting configurations", () => {
    const first = mcRecord("U1", 20), second = mcRecord("U2", 22);
    first.testNote = "-1.5v 300s 0v 40s";
    const broken = mcRecord("broken", 25, { ...pulseA, recoveryDurationS: 0 });
    const conflict = mcRecord("conflict", 25, pulseA); conflict.inputSnapshot.potentialV = -1.4;
    const snapshot = mcRecord("snapshot", 25, pulseA); snapshot.pulseConfig = undefined;
    const records = [...mcExampleRecords(), first, second, broken, conflict, snapshot];
    for (const record of [first, second, broken, conflict, snapshot]) expect(trustedPulse(record)).toBeNull();
    expect(mcPulseIdentity(first)).not.toBe(mcPulseIdentity(second));
    expect(aggregateFeByCompleteCondition(records)).toHaveLength(9);
    const model = view(records);
    expect(model.coreAnalysis.parallelGroupCount).toBe(2); expect(model.summary.totalCount).toBe(11);
    expect(model.mcPulseIssues).toHaveLength(5);
    expect(model.mcConditionComparison?.pulse?.groups.flatMap(group => group.rows.flatMap(row => row.allRecordIds)).sort()).toEqual(["A1", "A2", "B1", "B2", "C1", "D1"]);
  });
  it("preserves ordinary conditions and separates structured pulses without enabling MC cards", () => {
    const first = mcRecord("a", 36, undefined, "MCCNT"), second = mcRecord("b", 38, undefined, "MCCNT");
    const structured = [mcRecord("a", 36, pulseA, "MCCNT"), mcRecord("b", 38, pulseB, "MCCNT")];
    expect(aggregateFeByCompleteCondition(structured).map(group => group.mean).sort()).toEqual([36, 38]);
    expect(view(structured, { catalystName: "MCCNT" }).mcConditionComparison).toBeNull();
    expect(view(structured, { catalystName: "MCCNT" }).mcPulseIssues).toEqual([]);
    const t = first.parameterSnapshot.template;
    expect(getCompleteConditionKey(first)).toBe(JSON.stringify([first.reactionTemplateId, "MCCNT", t.product, -1.5, t.voltageReference, t.electrolyteVolumeMl, t.electrodeAreaCm2, normalizeElectrolyteKey(mcElectrolyteA), "constant_time", 3600, null]));
    expect(aggregateFeByCompleteCondition([first, second])[0]).toMatchObject({ mean: 37, count: 2 });
    expect(view([first, second], { catalystName: "MCCNT" }).mcConditionComparison).toBeNull();
    expect(view([first, second], { catalystName: "MCCNT" }).mcPulseIssues).toEqual([]);
  });
  it("keeps shared global ranking/chart/reading-time anomaly definitions consistent", () => {
    const records = mcExampleRecords();
    const single = view(records), all = view(records, { catalystName: "" });
    expect(all.materialRanking[0]).toMatchObject({ material: mcName, meanFE: 61, replicateCount: 2, recordIds: ["B1", "B2"] });
    expect(all.materialComparison?.materials[0].points[0]).toMatchObject({ mean: single.potentialExperiments[0].best.mean, count: 2 });
    for (const issues of buildScientificStatus(records, defaultTemplates).values()) expect(issues).toEqual([]);
    const same = [mcRecord("same1", 20, pulseA), mcRecord("same2", 50, pulseA)];
    expect(buildScientificStatus(same, defaultTemplates).get("same1")?.some(issue => issue.code === "parallel")).toBe(true);
    const structured = records.map(record => mcRecord(record.id, record.resultSummary!.faradaicEfficiencyMean!, record.pulseConfig, "ordinary"));
    expect(view(structured, { catalystName: "ordinary" }).potentialExperiments[0].best).toMatchObject({ mean: 61, count: 2 });
    for (const issues of buildScientificStatus(structured, defaultTemplates).values()) expect(issues).toEqual([]);
    const ordinary = records.map(record => mcRecord(record.id, record.resultSummary!.faradaicEfficiencyMean!, undefined, "ordinary"));
    expect(buildScientificStatus(ordinary, defaultTemplates).get("A1")?.some(issue => issue.code === "parallel")).toBe(true);
    // The original six-record control remains valid for genuinely non-pulsed input.
    const oldRule = view(ordinary, { catalystName: "ordinary" });
    expect(oldRule.potentialExperiments[0].best.mean).toBeCloseTo(280 / 6);
    expect(oldRule.potentialExperiments[0].best.count).toBe(6);
    expect(oldRule.summary.effectiveCount).toBe(0); expect(single.summary.effectiveCount).toBe(6);
    expect(oldRule.summary.totalCount).toBe(single.summary.totalCount);
    expect(oldRule.summary.maxFe).toBe(single.summary.maxFe);
    expect(ordinary.every(record => record.status === "normal" && record.anomalyFlags.length === 0)).toBe(true);
  });
  it("also splits the legacy suggested/manual analysis helper without rewriting saved parallel IDs", () => {
    const records = mcExampleRecords().map(record => ({ ...record, parallelGroupId: "owner-group" }));
    expect(calculateParallelGroups(records).map(group => group.recordIds.sort()).sort()).toEqual([["A1", "A2"], ["B1", "B2"]]);
    expect(records.every(record => record.parallelGroupId === "owner-group")).toBe(true);
    const ordinary = records.map(record => ({ ...record, catalystName: "ordinary" }));
    expect(calculateParallelGroups(ordinary).map(group => group.recordIds.sort()).sort()).toEqual([["A1", "A2"], ["B1", "B2"]]);
    expect(calculateParallelGroups(ordinary.map(record => ({
      ...record, pulseConfig: undefined, inputSnapshot: { ...record.inputSnapshot, pulseConfig: undefined },
    })))[0].count).toBe(6);
    expect(calculateParallelGroups([mcRecord("u1", 20), mcRecord("u2", 21)])).toEqual([]);
  });
});

describe("MC historical best Mean FE cards", () => {
  it("renders neither card for a single condition even across potentials", () => {
    expect(buildMcConditionComparison([mcRecord("one", 30, pulseA), mcRecord("two", 40, { ...pulseA, reductionPotentialV: -1.4 })])).toBeNull();
    expect(buildMcConditionComparison([mcRecord("one", 30, pulseA), mcRecord("two", 32, pulseA)])).toBeNull();
  });
  it("qualifies each card independently and retains a real single-record mean", () => {
    const a=mcRecord("a", 20, pulseA), b=mcRecord("b", 30, pulseB);
    const liquids=buildMcConditionComparison([a, liquid(mcRecord("c", 40, pulseA),mcElectrolyteB)])!;
    expect(liquids.pulse).toBeNull(); expect(liquids.electrolyte?.groups[0].rows.map(row=>row.meanFe)).toEqual([40,20]);
    const pulses=buildMcConditionComparison([a,b])!; expect(pulses.electrolyte).toBeNull();
    expect(pulses.pulse?.groups[0].rows[0]).toMatchObject({meanFe:30,n:1,sd:null,recordIds:["b"]});
    expect(buildMcConditionComparison([a,b,liquid(mcRecord("c",40,pulseA),mcElectrolyteB)])).toMatchObject({electrolyte:expect.any(Object),pulse:expect.any(Object)});
  });
  it("selects best complete-group mean 45, not pooled 37.5 or single maximum 50", () => {
    const records=[mcRecord("x1",20,pulseA),mcRecord("x2",40,pulseA),liquid(mcRecord("y1",50,pulseA),mcElectrolyteB),liquid(mcRecord("y2",40,pulseA),mcElectrolyteB),mcRecord("b",42,pulseB)];
    const before=structuredClone(records), model=buildMcConditionComparison(records)!;
    expect(model.pulse?.groups[0].rows[0]).toMatchObject({meanFe:45,n:2,recordIds:["y1","y2"],allRecordIds:["x1","x2","y1","y2"]});
    expect(model.electrolyte?.groups[0].rows.map(row=>row.meanFe)).toEqual([45,42]);
    expect(aggregateFeByCompleteCondition(records)).toHaveLength(3);expect(records).toEqual(before);
  });
  it("retains full saved conditions inside each candidate rather than pooling", () => {
    const base=mcRecord("a",20,pulseA), other=mcRecord("b",40,pulseA);
    other.parameterSnapshot={...other.parameterSnapshot,electrodeAreaCm2:2};
    const model=buildMcConditionComparison([base,other,mcRecord("c",30,pulseB)])!;
    expect(model.pulse?.groups[0].rows[0]).toMatchObject({meanFe:40,n:1,recordIds:["b"]});
    expect(aggregateFeByCompleteCondition([base,other])).toHaveLength(2);
  });
  it("isolates references and exact potentials without implicit conversion or rounding", () => {
    const ref=(r:ExperimentRecord)=>({...r,parameterSnapshot:{...r.parameterSnapshot,voltageReference:"V vs Ag/AgCl"}});
    expect(buildMcConditionComparison([mcRecord("a",20,pulseA),ref(mcRecord("b",30,pulseB))])).toBeNull();
    const model=buildMcConditionComparison([mcRecord("a",20,pulseA),mcRecord("b",30,pulseB),ref(mcRecord("c",40,pulseA)),ref(mcRecord("d",50,pulseB))])!;
    expect(model.pulse?.groups).toHaveLength(2);expect(new Set(model.pulse?.groups.map(g=>g.key)).size).toBe(2);
    expect(model.pulse?.groups.map(g=>g.rows.map(r=>r.meanFe))).toEqual(expect.arrayContaining([[30,20],[50,40]]));
    expect(buildMcConditionComparison([mcRecord("a",20,pulseA),mcRecord("b",30,{...pulseB,reductionPotentialV:-1.50000000000001})])).toBeNull();
  });
  it("only offers qualified potentials and defaults by variant count, with stable ties", () => {
    const records=[...mcExampleRecords(),mcRecord("solo",99,{...pulseA,reductionPotentialV:-1.45}),mcRecord("c",20,{...pulseA,reductionPotentialV:-1.4}),mcRecord("d",30,{...pulseB,reductionPotentialV:-1.4})];
    const model=buildMcConditionComparison(records)!.pulse!;
    expect(model.groups.map(g=>g.potential)).toEqual([-1.5,-1.4]);expect(model.defaultPotential).toBe(-1.5);
    expect(buildMcConditionComparison([...records].reverse())!.pulse?.defaultGroupKey).toBe(model.defaultGroupKey);
    expect(model.groups[0].rows.map(r=>r.meanFe)).toEqual([61,44,40,37]);
  });
  it("keeps equivalent config numbers together but preserves each real parameter difference", () => {
    const equal={...pulseA,recoveryPotentialV:-0,recoveryDurationS:40.0};
    const model=buildMcConditionComparison([mcRecord("a",20,pulseA),mcRecord("b",22,equal),mcRecord("c",30,{...pulseA,recoveryPotentialV:.2}),mcRecord("d",40,pulseB),mcRecord("e",50,{...pulseA,reductionDurationS:100})])!;
    expect(model.pulse?.groups[0].rows).toHaveLength(4);
    expect(model.pulse?.groups[0].rows.find(r=>r.n===2)?.meanFe).toBe(21);
  });
  it("excludes unknown/broken/conflicting pulse rows without deleting electrolyte history", () => {
    const unknown=mcRecord("u",90),broken=mcRecord("bad",95,{...pulseA,recoveryDurationS:0}),conflict=mcRecord("conflict",99,pulseA);conflict.inputSnapshot.potentialV=-1.4;
    const model=buildMcConditionComparison([mcRecord("a",20,pulseA),mcRecord("b",30,pulseB),unknown,broken,conflict])!;
    expect(model.pulse?.groups[0].rows.flatMap(r=>r.allRecordIds).sort()).toEqual(["a","b"]);
    const history=buildMcConditionComparison([unknown,liquid(mcRecord("u2",80),mcElectrolyteB)])!;
    expect(history.pulse).toBeNull();expect(history.electrolyte?.groups[0].rows.map(r=>r.meanFe)).toEqual([90,80]);
  });
  it("respects deleted records, invalid FE and existing page scopes", () => {
    const a=mcRecord("valid",36,pulseA),deleted={...mcRecord("deleted",37,pulseB),deletedAt:"2026-12-09T00:00:00Z"};
    expect(buildMcConditionComparison([a,deleted])).toBeNull();
    const bad=mcRecord("invalid",NaN,pulseB);expect(buildMcConditionComparison([a,bad])).toBeNull();
    const old={...mcRecord("old",38,pulseB),createdAt:"2025-01-01T00:00:00Z"};
    const other=liquid(mcRecord("other",90,pulseB),mcElectrolyteB);
    expect(view([a,deleted,old,other],{timeRange:"custom",customStart:"2026-12-01",customEnd:"2026-12-31",electrolyte:mcElectrolyteA}).mcConditionComparison).toBeNull();
  });
});

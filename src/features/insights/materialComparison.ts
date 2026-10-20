import { recordElectrolyte } from "@/src/features/experiments/electrolytes";
import { createRecordNormalizer, type RecordNormalizer } from "@/src/utils/recordDerivation";
import { formatCompact, formatDateTime, formatNumber } from "@/src/utils/format";
import { aggregateFeByCompleteCondition } from "./bestCondition";
import type { ExperimentRecord, ProductType, ReactionTemplate } from "@/src/types/domain";
import {
  aggregateAmmoniaFeByPotential,
  assessInsightComparability,
  checkRecordComparability,
  type PotentialAggregatePoint,
} from "./material";

/** One plotted point per potential: the best same-potential complete-condition mean.
 *  This is the existing single-material chart rule, reused without a second calculation. */
export interface MaterialComparisonPoint {
  potential: number;
  mean: number;
  sd: number | null;
  count: number;
  recordIds: string[];
}

/** One saved electrolysis record. Repeated potentials are intentionally not collapsed. */
export interface MaterialComparisonHistoryRow {
  id: string;
  potentialValue: number | null;
  potentialLabel: string;
  feLabel: string;
  dateLabel: string;
  electrolyteLabel: string;
  reactionLabel: string;
  createdAt: string;
}

export interface MaterialComparisonMaterial {
  material: string;
  points: MaterialComparisonPoint[];
  history: MaterialComparisonHistoryRow[];
  unplottedHistory: ComparisonRecordRow[];
  referenceStatus: "compatible" | "mixed" | "unknown" | "not-applicable";
  references: Array<{ key: string; label: string }>;
  sourceRecords: ExperimentRecord[];
  potentialExperiments: Array<{
    potential: number;
    best: MaterialComparisonPoint & { conditionRows: ReturnType<typeof aggregateFeByCompleteCondition>[number]["conditionRows"]; rawRecords: ComparisonRecordRow[] };
    allRecords: ComparisonRecordRow[];
  }>;
  recordCount: number;
  products: ProductType[];
  emptyReason: "no-records" | "no-valid-data" | null;
}
interface ComparisonRecordRow { id: string; dateLabel: string; materialLabel: string; potentialLabel: string; valueLabel: string }

export interface MaterialComparison {
  materials: MaterialComparisonMaterial[];
  defaultA: string;
  defaultB: string;
}

export function materialComparisonProductLabel(product: ProductType): string {
  return product === "ammonia" ? "NH₃" : "环己酮肟";
}

/** Compatibility only. No conversion, inferred reference or changes to saved potential. */
function referenceScope(records: ExperimentRecord[]): Pick<MaterialComparisonMaterial, "referenceStatus" | "references"> {
  const known = new Map<string, string>();
  let unknown = false;
  records.forEach(record => {
    const saved = record.parameterSnapshot.voltageReference ?? record.parameterSnapshot.template.voltageReference;
    const label = typeof saved === "string" ? saved.trim().replace(/^(?:V\s*)?vs\s*/i, "").replace(/\s+/g, " ").trim() : "";
    if (!label || /^(?:未知|未记录|unknown|n\/?a|—|-)$/i.test(label)) unknown = true;
    else known.set(label.toLowerCase(), label);
  });
  return { references: Array.from(known, ([key, label]) => ({ key, label })),
    referenceStatus: !records.length ? "not-applicable" : unknown ? "unknown" : known.size > 1 ? "mixed" : "compatible" };
}

export function materialComparisonReferenceIssue(a: MaterialComparisonMaterial, b: MaterialComparisonMaterial): string | null {
  for (const material of [a, b]) {
    if (material.referenceStatus === "unknown") return `「${material.material}」含电位参比未知的有效记录，不能直接比较；请核查原记录。`;
    if (material.referenceStatus === "mixed") return `「${material.material}」包含多种电位参比（${material.references.map(ref => ref.label).join(" / ")}），不能直接比较。`;
  }
  if (a.referenceStatus === "compatible" && b.referenceStatus === "compatible" && a.references[0].key !== b.references[0].key) {
    return `所选材料的电位参比不一致（${a.references[0].label} / ${b.references[0].label}），不能在同一电位轴直接比较。`;
  }
  return null;
}

function finitePotential(value: number): number | null {
  return Number.isFinite(value) ? value : null;
}

function recordProduct(
  record: ExperimentRecord,
  templateById: Map<string, ReactionTemplate>,
): ProductType | null {
  return record.parameterSnapshot?.reactionTemplateProduct
    ?? record.parameterSnapshot?.template?.product
    ?? templateById.get(record.reactionTemplateId)?.product
    ?? null;
}

/** Same reduction as the single-material chart: keep the first highest mean for a potential. */
function bestPointPerPotential(points: PotentialAggregatePoint[]): MaterialComparisonPoint[] {
  const best = new Map<number, PotentialAggregatePoint>();
  points.forEach((point) => {
    if (!Number.isFinite(point.potential) || !Number.isFinite(point.mean)) return;
    const current = best.get(point.potential);
    if (!current || point.mean > current.mean) best.set(point.potential, point);
  });
  return Array.from(best.values())
    .map((point) => ({
      potential: point.potential,
      mean: point.mean,
      sd: point.sd,
      count: point.count,
      recordIds: point.recordIds,
    }))
    .sort((a, b) => a.potential - b.potential);
}

function createdAtTime(value: string): number {
  const time = new Date(value).getTime();
  return Number.isFinite(time) ? time : Number.POSITIVE_INFINITY;
}

function historyOrder(a: MaterialComparisonHistoryRow, b: MaterialComparisonHistoryRow): number {
  const aPotential = a.potentialValue ?? Number.POSITIVE_INFINITY;
  const bPotential = b.potentialValue ?? Number.POSITIVE_INFINITY;
  if (aPotential !== bPotential) return aPotential - bPotential;
  const aCreated = createdAtTime(a.createdAt);
  const bCreated = createdAtTime(b.createdAt);
  if (aCreated !== bCreated) return aCreated - bCreated;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

export function buildMaterialComparison({
  records,
  templates,
  materials,
  expectedProduct = null,
  normalize = createRecordNormalizer(),
  dateLabel = formatDateTime,
}: {
  records: ExperimentRecord[];
  templates: ReactionTemplate[];
  materials: string[];
  expectedProduct?: ProductType | null;
  normalize?: RecordNormalizer;
  dateLabel?: (iso: string) => string;
}): MaterialComparison {
  const templateById = new Map(templates.map((template) => [template.id, template]));
  const names = Array.from(new Set(materials.map((name) => name.trim()).filter(Boolean)));
  const activeRecords = records.filter((record) => !record.deletedAt);

  const built = names.map<MaterialComparisonMaterial>((material) => {
    const materialRecords = activeRecords.filter((record) => record.catalystName.trim() === material);
    const comparability = checkRecordComparability(materialRecords, normalize);
    const assessment = assessInsightComparability(materialRecords, normalize);
    const reference = referenceScope(assessment.ammoniaFeRecords);
    // Mirrors buildMaterialInsight: keep chart points only for a single reaction dimension.
    const aggregate = comparability.reactionCount <= 1 && reference.referenceStatus === "compatible"
      ? aggregateAmmoniaFeByPotential(assessment.ammoniaFeRecords, normalize)
      : [];
    const points = bestPointPerPotential(aggregate);
    const products = new Set<ProductType>();
    if (expectedProduct) products.add(expectedProduct);
    materialRecords.forEach((record) => {
      const product = recordProduct(record, templateById);
      if (product) products.add(product);
    });
    const history = materialRecords.map<MaterialComparisonHistoryRow>((record) => {
      const potential = finitePotential(record.potentialV);
      const fe = normalize(record).resultSummary?.faradaicEfficiencyMean;
      return {
        id: record.id,
        potentialValue: potential,
        potentialLabel: potential === null ? "—" : `${formatCompact(potential, 3)} V`,
        feLabel: typeof fe === "number" && Number.isFinite(fe) ? `${formatNumber(fe, 2)}%` : "—",
        dateLabel: dateLabel(record.createdAt),
        electrolyteLabel: recordElectrolyte(record) ?? "未记录电解液",
        reactionLabel: templateById.get(record.reactionTemplateId)?.shortName
          ?? record.reactionTemplateName
          ?? record.reactionTemplateId,
        createdAt: record.createdAt,
      };
    }).sort(historyOrder);

    const asRecordRow = (row: MaterialComparisonHistoryRow): ComparisonRecordRow => ({ id: row.id, dateLabel: row.dateLabel,
      materialLabel: material, potentialLabel: row.potentialLabel, valueLabel: row.feLabel });
    const potentialExperiments = points.map(point => {
      const bestRecords = materialRecords.filter(record => point.recordIds.includes(record.id));
      return { potential: point.potential,
        best: { ...point, conditionRows: aggregateFeByCompleteCondition(bestRecords, normalize)[0]?.conditionRows ?? [],
          rawRecords: history.filter(row => point.recordIds.includes(row.id)).map(asRecordRow) },
        allRecords: history.filter(row => row.potentialValue === point.potential).map(asRecordRow) };
    });
    const coveredIds = new Set(potentialExperiments.flatMap(point => point.allRecords.map(row => row.id)));

    return {
      material,
      points,
      history,
      unplottedHistory: history.filter(row => !coveredIds.has(row.id)).map(asRecordRow),
      ...reference,
      sourceRecords: materialRecords,
      potentialExperiments,
      recordCount: materialRecords.length,
      products: Array.from(products),
      emptyReason: materialRecords.length === 0 ? "no-records"
        : reference.referenceStatus === "mixed" || reference.referenceStatus === "unknown" ? null
          : points.length === 0 ? "no-valid-data" : null,
    };
  });

  const ranked = built
    .filter((item) => item.points.length)
    .sort((a, b) => {
      const aBest = a.points.reduce((current, point) => Math.max(current, point.mean), Number.NEGATIVE_INFINITY);
      const bBest = b.points.reduce((current, point) => Math.max(current, point.mean), Number.NEGATIVE_INFINITY);
      return bBest - aBest || a.material.localeCompare(b.material, "zh-CN");
    });
  const defaultA = ranked[0]?.material ?? built[0]?.material ?? "";
  const defaultB = ranked.find((item) => item.material !== defaultA)?.material
    ?? built.find((item) => item.material !== defaultA)?.material
    ?? "";

  return { materials: built, defaultA, defaultB };
}

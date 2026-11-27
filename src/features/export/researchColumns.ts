/** One export-only schema: stable semantic keys, ordered Chinese titles and workbook presentation. */
const text = <K extends string>(key: K, title: string, width = 20) => ({ key, title, kind: "text" as const, width, format: "@" });
const numeric = <K extends string>(key: K, title: string, width = 18) => ({ key, title, kind: "number" as const, width, format: "0.####" });
const integer = <K extends string>(key: K, title: string) => ({ key, title, kind: "integer" as const, width: 18, format: "0" });
const date = <K extends string>(key: K, title: string) => ({ key, title, kind: "date" as const, width: 26, format: 'yyyy-mm-dd hh:mm:ss" UTC"' });

const BASE_COLUMNS = [
  text("catalyst", "催化剂名称"), text("reaction", "反应类型", 24), text("product", "检测产物"),
  numeric("potential", "电压（V）"), numeric("charge", "库伦量（C）"), numeric("duration", "电解时间（s）"),
  text("electrolyte", "电解液", 44), text("detectionItem", "检测项目", 30), integer("detectionOrdinal", "检测平行编号"),
  numeric("rawMeasurement", "原始检测值"), text("signalUnit", "原始检测值单位"), numeric("pointFE", "法拉第效率（%）"),
  numeric("pointYield", "产率"), text("yieldUnit", "产率单位", 24), numeric("electrodeArea", "电极面积（cm²）"),
  text("recordId", "记录ID", 28), text("experimentId", "实验编号", 28), date("createdAt", "记录创建时间"), text("notes", "备注", 44),
  text("channel", "检测通道", 26), text("nmrPeak", "核磁峰位（ppm）"), text("rawCatalyst", "原始催化剂名称"),
  text("rawSource", "原始数据来源", 28), text("pointStatus", "逐点计算结果状态", 28), text("dataStatus", "数据完整性状态", 44),
  integer("actualPointCount", "实际原始点数"), integer("statisticsCount", "参与统计点数"), integer("summaryCount", "历史汇总点数"),
  text("rawState", "原始检测值状态", 26), text("potentialState", "电压数据状态"), text("voltageReference", "电压参比基准", 24),
  text("curveId", "标准曲线ID", 28), integer("curveVersion", "标准曲线版本"), numeric("curveSlope", "标准曲线斜率"),
  numeric("curveIntercept", "标准曲线截距"), text("concentrationUnit", "浓度单位"), numeric("dilution", "稀释倍数"),
  numeric("volume", "电解液体积（mL）"), integer("electronNumber", "反应电子数"), text("formulaVersion", "公式版本", 28),
  text("appVersion", "计算时软件版本"), date("calculatedAt", "结果计算时间"), text("recordStatus", "实验记录状态"),
  text("anomalyFlags", "异常标记", 28), text("calculationVersion", "计算规则版本", 28), integer("schemaVersion", "记录数据结构版本"),
  integer("snapshotVersion", "计算快照版本"), text("groupId", "电解实验分组ID", 36),
] as const;
const testNoteColumn = text("testNote", "测试备注", 44);
export const RESEARCH_COLUMNS = [...BASE_COLUMNS, testNoteColumn] as const;
export const SUMMARY_COLUMNS = [...BASE_COLUMNS,
  numeric("signalMean", "信号均值"), numeric("signalSD", "信号标准差"), integer("savedCount", "历史保存点数"),
  numeric("feMean", "法拉第效率均值（%）", 24), numeric("feSD", "法拉第效率标准差（%）", 26),
  numeric("yieldMean", "产率均值"), numeric("yieldSD", "产率标准差"),
  numeric("aggregateFE", "历史保存法拉第效率（%）", 28), numeric("aggregateYield", "历史保存产率"), testNoteColumn,
] as const;
export type ResearchColumn = typeof SUMMARY_COLUMNS[number];
export type ResearchColumnKey = ResearchColumn["key"];
export type ExportValue = string | number;
export const RESEARCH_EXPORT_HEADERS = RESEARCH_COLUMNS.map(column => column.title);
export const SUMMARY_EXPORT_HEADERS = SUMMARY_COLUMNS.map(column => column.title);
export const researchColumnIndex = (key: ResearchColumnKey, columns: readonly ResearchColumn[] = SUMMARY_COLUMNS) => columns.findIndex(column => column.key === key);

import { inflateRawSync } from "node:zlib";
import { DOMParser } from "@xmldom/xmldom";

/** Independent read-only ZIP + OOXML decoder; does not import the XLSX writer or export projection. */
export async function readResearchXlsx(blob: Blob) {
  const bytes = Buffer.from(await blob.arrayBuffer()), files = new Map<string, string>();
  let end = bytes.length - 22;
  while (end >= 0 && bytes.readUInt32LE(end) !== 0x06054b50) end--;
  if (end < 0) throw Error("Missing ZIP directory");
  let cursor = bytes.readUInt32LE(end + 16);
  const entries = bytes.readUInt16LE(end + 10);
  for (let index = 0; index < entries; index++) {
    if (bytes.readUInt32LE(cursor) !== 0x02014b50) throw Error("Invalid ZIP entry");
    const method = bytes.readUInt16LE(cursor + 10), size = bytes.readUInt32LE(cursor + 20);
    const nameLength = bytes.readUInt16LE(cursor + 28), extra = bytes.readUInt16LE(cursor + 30), comment = bytes.readUInt16LE(cursor + 32);
    const local = bytes.readUInt32LE(cursor + 42), name = bytes.toString("utf8", cursor + 46, cursor + 46 + nameLength);
    const start = local + 30 + bytes.readUInt16LE(local + 26) + bytes.readUInt16LE(local + 28);
    const compressed = bytes.subarray(start, start + size);
    if (method !== 0 && method !== 8) throw Error("Unsupported ZIP method");
    files.set(name, (method === 8 ? inflateRawSync(compressed) : compressed).toString("utf8"));
    cursor += 46 + nameLength + extra + comment;
  }
  const parse = (name: string) => {
    const xml = files.get(name); if (!xml) throw Error(`Missing ${name}`);
    return new DOMParser().parseFromString(xml, "application/xml");
  };
  const shared = files.has("xl/sharedStrings.xml") ? Array.from(parse("xl/sharedStrings.xml").getElementsByTagName("si"), item => item.textContent ?? "") : [];
  const styles = parse("xl/styles.xml");
  const numberFormats = new Map<string, string>([["0", "General"], ["1", "0"]]);
  for (const fmt of Array.from(styles.getElementsByTagName("numFmt"))) numberFormats.set(fmt.getAttribute("numFmtId")!, fmt.getAttribute("formatCode")!);
  const cellStyles = Array.from(styles.getElementsByTagName("cellXfs")[0].getElementsByTagName("xf"), xf => numberFormats.get(xf.getAttribute("numFmtId")!) ?? "unknown");
  const fills = Array.from(styles.getElementsByTagName("fills")[0].getElementsByTagName("fill"), fill => fill.toString());
  const effectiveStyles = Array.from(styles.getElementsByTagName("cellXfs")[0].getElementsByTagName("xf"), xf => {
    const copy = xf.cloneNode(true) as typeof xf;
    copy.removeAttribute("fillId");
    copy.removeAttribute("applyFill");
    return { fill: fills[Number(xf.getAttribute("fillId") ?? 0)], other: copy.toString() };
  });
  const rels = new Map(Array.from(parse("xl/_rels/workbook.xml.rels").getElementsByTagName("Relationship"), rel => [rel.getAttribute("Id"), rel.getAttribute("Target")!]));
  const sheets = Array.from(parse("xl/workbook.xml").getElementsByTagName("sheet"), info => {
    const target = rels.get(info.getAttribute("r:id"));
    if (!target) throw Error("Missing sheet relationship");
    const name = target.startsWith("/") ? target.slice(1) : `xl/${target}`;
    const doc = parse(name), xml = files.get(name)!;
    const formats = new Map(Array.from(doc.getElementsByTagName("c"), cell => [cell.getAttribute("r")!, cellStyles[Number(cell.getAttribute("s") ?? 0)]]));
    const cellAppearance = new Map(Array.from(doc.getElementsByTagName("c"), cell => [cell.getAttribute("r")!, effectiveStyles[Number(cell.getAttribute("s") ?? 0)]]));
    const rows = Array.from(doc.getElementsByTagName("row"), row => {
      const values: Array<string | number> = [];
      for (const cell of Array.from(row.getElementsByTagName("c"))) {
        const column = cell.getAttribute("r")!.replace(/\d/g, "");
        let index = 0; for (const char of column) index = index * 26 + char.charCodeAt(0) - 64;
        while (values.length < index) values.push("");
        const value = cell.getElementsByTagName("v")[0]?.textContent ?? "";
        values[index - 1] = cell.getAttribute("t") === "s" ? shared[Number(value)] :
          cell.getAttribute("t") === "inlineStr" ? cell.getElementsByTagName("is")[0]?.textContent ?? "" : value === "" ? "" : Number(value);
      }
      return values;
    });
    return { name: info.getAttribute("name")!, rows, xml, formats, cellAppearance, formulaCount: doc.getElementsByTagName("f").length,
      filter: doc.getElementsByTagName("autoFilter")[0]?.getAttribute("ref"),
      frozenRows: doc.getElementsByTagName("pane")[0]?.getAttribute("ySplit") };
  });
  return { sheets, files };
}

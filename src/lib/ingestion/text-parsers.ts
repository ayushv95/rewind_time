import Papa from "papaparse";
import type { IngestionLimits } from "@/types/ingestion";
import { IngestionError } from "./errors";
import type { RawRecord } from "./normalize";

function check(records: RawRecord[], limits: IngestionLimits) {
  if (records.length > limits.maxRecords) throw new IngestionError(`Too many records. Split this file into exports of at most ${limits.maxRecords} records.`);
  if (records.at(-1) && records.at(-1)!.content.length > limits.maxRecordChars) throw new IngestionError(`A record exceeds ${limits.maxRecordChars.toLocaleString()} characters. Split large entries before uploading.`);
}

export function parseCsv(text: string, limits: IngestionLimits): RawRecord[] {
  const records: RawRecord[] = [];
  let headers: string[] | undefined;
  let row = 0;
  Papa.parse<string[]>(text, {
    skipEmptyLines: false,
    dynamicTyping: false,
    step(result, parser) {
      row++;
      if (result.errors.some(error => error.code !== "UndetectableDelimiter")) {
        parser.abort();
        throw new IngestionError(`Malformed CSV at logical row ${row}. Check quoting and export the file again.`);
      }
      const values = result.data;
      if (values.length === 1 && values[0].trim() === "") return;
      if (!headers) {
        headers = values.map(value => value.trim());
        if (headers.length > 100 || headers.some(header => !header || header.length > 100) || new Set(headers.map(value => value.toLowerCase())).size !== headers.length) {
          parser.abort();
          throw new IngestionError("CSV needs 1–100 unique, nonempty column headers (up to 100 characters each).");
        }
        return;
      }
      if (values.length !== headers.length) { parser.abort(); throw new IngestionError(`CSV row ${row} has a different number of columns than the header.`); }
      const fields = Object.fromEntries(headers.map((header, index) => [header, values[index]]));
      records.push({ content: JSON.stringify(fields), fields, sourceLocator: { kind: "csv", row } });
      check(records, limits);
    },
  });
  return records;
}

export function parseJson(text: string, limits: IngestionLimits): RawRecord[] {
  let parsed: unknown;
  try { parsed = JSON.parse(text); } catch { throw new IngestionError("Invalid JSON. Use an array of record objects or an object with a records array."); }
  const rootArray = Array.isArray(parsed);
  const values: unknown = rootArray ? parsed : parsed && typeof parsed === "object" && "records" in parsed ? parsed.records : null;
  if (!Array.isArray(values)) throw new IngestionError("JSON must contain an array of record objects, or {\"records\": [...] }.");
  if (values.length > limits.maxRecords) throw new IngestionError(`JSON exceeds the ${limits.maxRecords} record limit.`);
  const records: RawRecord[] = [];
  values.forEach((value: unknown, index) => {
    if (!value || typeof value !== "object" || Array.isArray(value) || Object.keys(value).length === 0) throw new IngestionError(`JSON record ${index + 1} must be a nonempty object.`);
    const fields = value as Record<string, unknown>;
    if (Object.keys(fields).length > 100) throw new IngestionError(`JSON record ${index + 1} exceeds 100 fields.`);
    records.push({ content: JSON.stringify(value), fields, sourceLocator: { kind: "json", path: `${rootArray ? "$" : "$.records"}[${index}]` } });
    check(records, limits);
  });
  return records;
}

export function parseText(text: string, limits: IngestionLimits): RawRecord[] {
  const records: RawRecord[] = [];
  text.split(/\r\n|\n|\r/).forEach((line, index) => {
    if (!line.trim()) return;
    const dateHint = /^\s*(\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2}))?)(?=\s|$)/.exec(line)?.[1];
    records.push({ content: line, fields: {}, dateHint, sourceLocator: { kind: "text", line: index + 1 } });
    check(records, limits);
  });
  return records;
}

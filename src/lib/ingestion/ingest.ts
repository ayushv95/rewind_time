import type { FileResult, IngestionLimits, IngestionResponse, ParsedFile } from "@/types/ingestion";
import { IngestionError, safeError } from "./errors";
import { decodeText, validateFile } from "./file-validation";
import { digest, normalizeRecord, suggestCategory, type RawRecord } from "./normalize";
import { parseCsv, parseJson, parseText } from "./text-parsers";
import { parsePdf } from "./pdf-parser";

export async function ingestFiles(files: File[], analysisId: string, year: number, limits: IngestionLimits): Promise<IngestionResponse> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(analysisId)) throw new IngestionError("Invalid preview session. Reload the page and try again.", 400);
  if (!Number.isInteger(year) || year < 1900 || year > 2100) throw new IngestionError("Choose a year between 1900 and 2100.", 400);
  if (!files.length || files.length > limits.maxFiles) throw new IngestionError(`Choose between 1 and ${limits.maxFiles} files.`, 400);
  if (files.reduce((sum, file) => sum + file.size, 0) > limits.maxBatchBytes) throw new IngestionError("The combined files exceed the batch size limit. Remove a file or use smaller exports.", 413);
  const fingerprints = new Set<string>();
  const recordKeys = new Map<string, string>();
  const results: FileResult[] = [];
  let recordCount = 0, textCount = 0;
  const deadline = Date.now() + limits.timeoutMs;

  for (const [index, file] of files.entries()) {
    try {
      const remainingTime = deadline - Date.now();
      if (remainingTime <= 0) throw new IngestionError("The processing time limit was reached. Retry with fewer or smaller files.");
      const format = validateFile(file, limits);
      const bytes = new Uint8Array(await file.arrayBuffer());
      const fingerprint = digest(bytes);
      if (fingerprints.has(fingerprint)) {
        results.push({ index, filename: file.name, status: "duplicate", error: "Identical file contents are already included in this batch; this copy was skipped." });
        continue;
      }
      const available = { ...limits, maxRecords: limits.maxRecords - recordCount, maxTextChars: limits.maxTextChars - textCount, timeoutMs: remainingTime };
      if (available.maxRecords <= 0 || available.maxTextChars <= 0) throw new IngestionError("The batch record or text limit was reached. Remove files and try again.");
      let raw: RawRecord[];
      const warnings: string[] = [];
      if (format === "pdf") {
        const parsed = await parsePdf(bytes, available);
        raw = parsed.records; warnings.push(...parsed.warnings);
      } else {
        const text = decodeText(bytes);
        if (text.length > available.maxTextChars) throw new IngestionError("Extracted text exceeds the batch limit. Split the file or remove other files.");
        raw = format === "csv" ? parseCsv(text, available) : format === "json" ? parseJson(text, available) : parseText(text, available);
        if (format === "csv") warnings.push("CSV headers are trimmed; row locators count logical CSV rows, including the header. Quoted multiline cells count as one row.");
        if (format === "json") warnings.push("Only top-level date, category, and numeric fields are normalized. Nested fields remain in the original record content.");
        if (format === "txt") warnings.push("Each nonempty line is one record. Only a leading ISO date is recognized; multiline entries are not combined.");
      }
      if (!raw.length) throw new IngestionError("No records were found. Include data rows or nonempty text.");
      const extractedChars = raw.reduce((sum, item) => sum + item.content.length, 0);
      if (extractedChars > available.maxTextChars) throw new IngestionError("Normalized records exceed the batch text limit. Split the file and try again.");
      const id = `file_${digest(`${analysisId}:${fingerprint}`)}`;
      const category = suggestCategory(file.name);
      const records = raw.map(item => normalizeRecord(item, analysisId, id, category));
      const dateIssues = records.filter(record => record.date === null).length;
      const dates = records.flatMap(record => record.date ? [record.date.slice(0, 10)] : []).sort();
      const outsideYear = records.filter(record => record.date && Number(record.date.slice(0, 4)) !== year).length;
      if (dateIssues) warnings.push(`${dateIssues} record(s) have missing, ambiguous, or invalid dates. They are retained as undated; inspect each record for details.`);
      if (outsideYear) warnings.push(`${outsideYear} record(s) fall outside ${year}. They are retained and visibly marked, not silently removed.`);
      let duplicateCount = 0;
      for (const record of records) {
        const key = digest(JSON.stringify([record.date, record.content]));
        const duplicateOf = recordKeys.get(key);
        if (duplicateOf) { record.duplicateOf = duplicateOf; duplicateCount++; }
        else recordKeys.set(key, record.id);
      }
      if (duplicateCount) warnings.push(`${duplicateCount} exact repeated record(s) were retained and flagged for review. Similar wording alone is not treated as a duplicate.`);
      const parsedFile: ParsedFile = { id, filename: file.name, format, size: file.size, fingerprint, category, records, warnings, status: "ready", dateRange: dates.length ? { start: dates[0], end: dates[dates.length - 1] } : null };
      fingerprints.add(fingerprint); recordCount += records.length; textCount += extractedChars;
      results.push({ index, status: "ready", file: parsedFile });
    } catch (error) {
      results.push({ index, status: "error", filename: file.name.slice(0, 180), error: safeError(error) });
    }
  }
  return { analysisId, year, results };
}

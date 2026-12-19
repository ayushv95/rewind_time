import { createHash } from "node:crypto";
import { categories, type Category, type SourceLocator, type SourceRecord } from "@/types/ingestion";

export interface RawRecord { content: string; fields: Record<string, unknown>; sourceLocator: SourceLocator; dateHint?: string }

export function digest(value: string | Uint8Array): string { return createHash("sha256").update(value).digest("hex"); }

export function normalizeDate(value: unknown): { date: string | null; issue: string | null } {
  if (value === undefined || value === null || value === "") return { date: null, issue: "No date provided" };
  if (typeof value !== "string") return { date: null, issue: "Numeric dates are not assumed to be timestamps" };
  const trimmed = value.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2}))?$/.exec(trimmed);
  if (!match) return { date: null, issue: "Use YYYY-MM-DD or an ISO timestamp with a timezone; ambiguous dates are retained without guessing" };
  const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (year < 1000 || month < 1 || month > 12 || day < 1 || day > days[month - 1] ||
      (match[4] && (Number(match[4]) > 23 || Number(match[5]) > 59 || Number(match[6] ?? 0) > 59)) ||
      (match[7] !== undefined && match[7] !== "Z" && (Number(match[7].slice(1, 3)) > 14 || Number(match[7].slice(4)) > 59 || (Number(match[7].slice(1, 3)) === 14 && Number(match[7].slice(4)) !== 0)))) {
    return { date: null, issue: "Invalid calendar date or time" };
  }
  const time = Date.parse(trimmed);
  return Number.isFinite(time) ? { date: match[4] ? new Date(time).toISOString() : trimmed, issue: null } : { date: null, issue: "Invalid date" };
}

export function suggestCategory(filename: string): Category {
  if (/expense|spend|finance|budget/i.test(filename)) return "Finance and expenses";
  if (/learn|study|course|education/i.test(filename)) return "Learning and education";
  if (/project|goal/i.test(filename)) return "Projects and goals";
  if (/work|career|meeting/i.test(filename)) return "Work and career";
  if (/activity|fitness|exercise/i.test(filename)) return "Health and activity";
  if (/journal|personal/i.test(filename)) return "Personal life";
  return "Other";
}

export function normalizeRecord(raw: RawRecord, analysisId: string, fileId: string, category: Category): SourceRecord {
  const fields = Object.entries(raw.fields);
  const dateValue = fields.find(([key]) => /^(date|timestamp|datetime|record_date|start_date)$/i.test(key))?.[1] ?? raw.dateHint;
  const normalized = normalizeDate(dateValue);
  const sourceCategory = fields.find(([key]) => key.toLowerCase() === "category")?.[1];
  const recordCategory = categories.find(value => value === sourceCategory) ?? category;
  const numbers = fields.flatMap(([key, value]) => {
    if (/(^id$|_id$|date|time|year|phone|postal|zip)/i.test(key)) return [];
    if (typeof value === "string" && !/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(value)) return [];
    if (typeof value !== "string" && typeof value !== "number") return [];
    const number = Number(value);
    return Number.isFinite(number) && Math.abs(number) <= Number.MAX_SAFE_INTEGER ? [[key, number] as const] : [];
  });
  return {
    id: `record_${digest(`${fileId}:${JSON.stringify(raw.sourceLocator)}`)}`,
    analysisId, fileId, date: normalized.date, category: recordCategory, content: raw.content,
    numericValues: Object.fromEntries(numbers), sourceLocator: raw.sourceLocator,
    metadata: { originalDate: dateValue == null ? null : String(dateValue), dateIssue: normalized.issue },
  };
}

export const categories = [
  "Work and career", "Personal life", "Finance and expenses", "Health and activity",
  "Learning and education", "Projects and goals", "Relationships and social activities", "Other",
] as const;
export type Category = (typeof categories)[number];
export type FileFormat = "csv" | "txt" | "json" | "pdf";
export type SourceLocator =
  | { kind: "csv"; row: number }
  | { kind: "text"; line: number }
  | { kind: "json"; path: string }
  | { kind: "pdf"; page: number };

export interface SourceRecord {
  id: string;
  analysisId: string;
  fileId: string;
  date: string | null;
  category: Category;
  content: string;
  numericValues: Record<string, number>;
  sourceLocator: SourceLocator;
  metadata: { originalDate: string | null; dateIssue: string | null };
  duplicateOf?: string;
}

export interface ParsedFile {
  id: string;
  filename: string;
  format: FileFormat;
  size: number;
  fingerprint: string;
  category: Category;
  records: SourceRecord[];
  dateRange: { start: string; end: string } | null;
  warnings: string[];
  status: "ready";
}

export type FileResult =
  | { index: number; status: "ready"; file: ParsedFile }
  | { index: number; status: "error"; filename: string; error: string }
  | { index: number; status: "duplicate"; filename: string; error: string };

export interface IngestionResponse { analysisId: string; year: number; results: FileResult[] }

export interface IngestionLimits {
  maxFileBytes: number;
  maxBatchBytes: number;
  maxFiles: number;
  maxRecords: number;
  maxTextChars: number;
  maxRecordChars: number;
  maxPdfPages: number;
  timeoutMs: number;
}

export function sourceLabel(locator: SourceLocator): string {
  switch (locator.kind) {
    case "csv": return `CSV row ${locator.row}`;
    case "text": return `Line ${locator.line}`;
    case "json": return locator.path;
    case "pdf": return `Page ${locator.page}`;
  }
}

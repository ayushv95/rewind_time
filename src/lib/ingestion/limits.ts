import type { IngestionLimits } from "@/types/ingestion";

function setting(env: Record<string, string | undefined>, key: string, fallback: number, ceiling: number): number {
  const value = Number(env[key]);
  return Number.isFinite(value) && value > 0 ? Math.min(Math.floor(value), ceiling) || fallback : fallback;
}

// Hard ceilings keep the in-memory MVP bounded even when configuration is mistaken.
export function getIngestionLimits(env: Record<string, string | undefined> = process.env): IngestionLimits {
  return {
    maxFileBytes: setting(env, "MAX_UPLOAD_SIZE_MB", 2, 3) * 1024 * 1024,
    maxBatchBytes: setting(env, "MAX_BATCH_SIZE_MB", 3, 3) * 1024 * 1024,
    maxFiles: setting(env, "MAX_UPLOAD_FILES", 10, 20),
    maxRecords: setting(env, "MAX_RECORD_COUNT", 5000, 10000),
    maxTextChars: setting(env, "MAX_EXTRACTED_TEXT_CHARS", 500000, 1000000),
    maxRecordChars: 20000,
    maxPdfPages: setting(env, "MAX_PDF_PAGES", 50, 100),
    timeoutMs: setting(env, "INGESTION_TIMEOUT_MS", 20000, 30000),
  };
}

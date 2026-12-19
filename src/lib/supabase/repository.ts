import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AnalysisSnapshot } from "@/types/analysis";
import type { SourceRecord } from "@/types/ingestion";
import { fileSchema, recordSchema } from "@/lib/analysis/storage-schema";
import { buildAggregates } from "@/lib/analysis/aggregate";
import { validateInterpretation } from "@/lib/analysis/evidence";
import { HttpError } from "@/lib/server/http";

export async function loadAnalysis(
  client: SupabaseClient,
  userId: string,
  id: string,
): Promise<AnalysisSnapshot> {
  const { data: row, error } = await client
    .from("analyses")
    .select("*")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (error)
    throw new HttpError(
      503,
      "Private storage is unavailable. Check the database migration and retry.",
    );
  if (!row)
    throw new HttpError(
      404,
      "This analysis is unavailable or does not belong to your account.",
    );
  const [
    { data: fileRows, error: fileError },
    { data: insightRows, error: insightError },
  ] = await Promise.all([
    client
      .from("uploaded_files")
      .select("data")
      .eq("analysis_id", id)
      .eq("user_id", userId)
      .order("position"),
    client
      .from("insights")
      .select("data")
      .eq("analysis_id", id)
      .eq("user_id", userId),
  ]);
  if (fileError || insightError)
    throw new HttpError(
      503,
      "Some saved data could not be loaded. Retry without uploading again.",
    );
  const records: SourceRecord[] = [];
  for (let start = 0; start <= 10000; start += 1000) {
    const { data, error: recordError } = await client
      .from("source_records")
      .select("data")
      .eq("analysis_id", id)
      .eq("user_id", userId)
      .order("file_id")
      .order("position")
      .range(start, start + 999);
    if (recordError)
      throw new HttpError(
        503,
        "Source records could not be loaded. Retry later.",
      );
    records.push(...(data ?? []).map((item) => recordSchema.parse(item.data)));
    if (!data || data.length < 1000) break;
  }
  if (
    records.length > 10000 ||
    records.some((record) => record.analysisId !== id)
  )
    throw new HttpError(500, "Stored source references could not be verified.");
  const files = (fileRows ?? []).map((item) =>
    fileSchema.parse({
      ...item.data,
      records: records.filter((record) => record.fileId === item.data.id),
    }),
  );
  if (
    files.reduce((sum, file) => sum + file.records.length, 0) !== records.length
  )
    throw new HttpError(500, "Stored file references could not be verified.");
  const stale =
    row.status === "analyzing" &&
    Date.parse(row.lease_until ?? "") < Date.now();
  const snapshot: AnalysisSnapshot = {
    id,
    title: row.title,
    year: row.year,
    files,
    data: buildAggregates(files, row.year),
    interpretation: null,
    status: stale ? "unavailable" : row.status,
    error: stale
      ? "The previous attempt stopped before completion. Your data is safe; retry interpretation."
      : row.error,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    mode: "private",
    attempts: row.attempts,
    model: row.model,
  };
  if (row.status === "complete")
    snapshot.interpretation = validateInterpretation(
      {
        insights: (insightRows ?? []).map((item) => item.data),
        contextNote: row.context_note,
      },
      snapshot,
    );
  return snapshot;
}

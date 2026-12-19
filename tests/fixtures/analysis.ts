import type { AnalysisSnapshot } from "../../src/types/analysis";
import { ingestFiles } from "../../src/lib/ingestion/ingest";
import { getIngestionLimits } from "../../src/lib/ingestion/limits";
import { buildAggregates } from "../../src/lib/analysis/aggregate";

export async function fixtureAnalysis(): Promise<AnalysisSnapshot> {
  const id = "10000000-0000-4000-8000-000000000001";
  const content = "date,activity,hours,amount,currency,category\n2025-01-01,Fictional drawing,0.1,10,USD,Learning and education\n2025-01-02,Fictional drawing,0.2,20,USD,Learning and education\n2025-03-01,Fictional garden,1,30,EUR,Projects and goals\n2025-03-01,Fictional garden,1,30,EUR,Projects and goals\n2024-12-31,Earlier note,2,5,USD,Other\nambiguous,Undated note,3,4,USD,Other";
  const response = await ingestFiles([new File([content], "fictional.csv", { type: "text/csv" })], id, 2025, getIngestionLimits({}));
  const files = response.results.flatMap(result => result.status === "ready" ? [result.file] : []);
  return { id, title: "Fictional reflection", year: 2025, files, data: buildAggregates(files, 2025), interpretation: null, status: "ready", error: null, createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z", mode: "private", attempts: 0, model: null };
}

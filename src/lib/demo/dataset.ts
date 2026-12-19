import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ingestFiles } from "@/lib/ingestion/ingest";
import { getIngestionLimits } from "@/lib/ingestion/limits";
import type { ParsedFile } from "@/types/ingestion";

export const demoYear = 2025;
const sources = [
  { filename: "fictional-year.csv", mime: "text/csv" },
  { filename: "fictional-projects.csv", mime: "text/csv" },
  { filename: "fictional-journal.txt", mime: "text/plain" },
  { filename: "fictional-learning.json", mime: "application/json" },
];

export async function getDemoFiles(): Promise<ParsedFile[]> {
  const files = await Promise.all(sources.map(async source => new File(
    [await readFile(join(process.cwd(), "public", "demo", source.filename))], source.filename, { type: source.mime },
  )));
  const response = await ingestFiles(files, "00000000-0000-4000-8000-000000000025", demoYear, getIngestionLimits({}));
  return response.results.map(result => {
    if (result.status !== "ready") throw new Error("The bundled fictional dataset failed validation.");
    return result.file;
  });
}

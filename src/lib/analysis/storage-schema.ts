import { z } from "zod";
import { categories } from "@/types/ingestion";

export const recordSchema = z.object({
  id: z.string(),
  analysisId: z.uuid(),
  fileId: z.string(),
  date: z.string().nullable(),
  category: z.enum(categories),
  content: z.string().max(20000),
  numericValues: z.record(z.string(), z.number().finite()),
  sourceLocator: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("csv"), row: z.number().int().positive() }),
    z.object({ kind: z.literal("text"), line: z.number().int().positive() }),
    z.object({ kind: z.literal("json"), path: z.string() }),
    z.object({ kind: z.literal("pdf"), page: z.number().int().positive() }),
  ]),
  metadata: z.object({
    originalDate: z.string().nullable(),
    dateIssue: z.string().nullable(),
  }),
  duplicateOf: z.string().optional(),
});
export const fileSchema = z.object({
  id: z.string(),
  filename: z.string(),
  format: z.enum(["csv", "txt", "json", "pdf"]),
  size: z.number(),
  fingerprint: z.string(),
  category: z.enum(categories),
  records: z.array(recordSchema).max(10000),
  dateRange: z.object({ start: z.string(), end: z.string() }).nullable(),
  warnings: z.array(z.string()),
  status: z.literal("ready"),
});

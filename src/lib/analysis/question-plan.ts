import { z } from "zod";
import type { AnalysisSnapshot, Aggregate } from "@/types/analysis";

export const questionPlanSchema = z
  .object({
    terms: z.array(z.string().trim().min(2).max(80)).max(8),
    start: z.iso.date(),
    end: z.iso.date(),
  })
  .strict();

export function calculateQuestion(snapshot: AnalysisSnapshot, value: unknown) {
  const plan = questionPlanSchema.parse(value);
  if (
    plan.start > plan.end ||
    !plan.start.startsWith(`${snapshot.year}-`) ||
    !plan.end.startsWith(`${snapshot.year}-`)
  )
    throw new Error("Question period must be within the reviewed year.");
  const included = new Set(snapshot.data.includedIds);
  const terms = plan.terms.map((term) => term.toLowerCase());
  const matched = snapshot.files
    .flatMap((file) => file.records)
    .filter((record) => {
      if (!included.has(record.id) || !record.date) return false;
      const date = record.date.slice(0, 10);
      if (date < plan.start || date > plan.end) return false;
      const content = record.content.toLowerCase();
      return !terms.length || terms.some((term) => content.includes(term));
    });
  const scope = `${plan.start} through ${plan.end}; ${terms.length ? `text contains any of: ${terms.join(", ")}` : "all included records"}`;
  const base = {
    month: null,
    category: null,
    recordIds: matched.map((record) => record.id),
    calculation: `Search all unique dated in-year records; ${scope}. Text matches do not prove attendance or completion.`,
  };
  const aggregates: Aggregate[] = [
    {
      ...base,
      id: "agg_query_records",
      label: `Matching records (${scope})`,
      value: matched.length,
      unit: "records",
    },
    {
      ...base,
      id: "agg_query_days",
      label: `Distinct recorded dates (${scope})`,
      value: new Set(matched.map((record) => record.date!.slice(0, 10))).size,
      unit: "days",
    },
  ];
  return {
    ...snapshot,
    data: {
      ...snapshot.data,
      aggregates: [...aggregates, ...snapshot.data.aggregates],
    },
  };
}

import type { AnalysisSnapshot, Insight } from "@/types/analysis";
import { buildAggregates } from "@/lib/analysis/aggregate";
import { validateInterpretation } from "@/lib/analysis/evidence";
import { categories } from "@/types/ingestion";
import type { ParsedFile } from "@/types/ingestion";
const demoYear = 2025;

export function buildDemoAnalysis(files: ParsedFile[]): AnalysisSnapshot {
  const snapshot: AnalysisSnapshot = {
    id: "00000000-0000-4000-8000-000000000025",
    year: demoYear,
    title: "Alex’s year of making room",
    files,
    data: buildAggregates(files, demoYear),
    interpretation: null,
    status: "complete",
    error: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    mode: "demo",
    attempts: 0,
    model: "Curated synthetic interpretation",
  };
  const base = {
    periodStart: "2025-01-01",
    periodEnd: "2025-12-31",
    limitations:
      "These are records of selected activities, not a complete account of Alex’s life or how the year felt.",
    isPrivate: true,
  };
  const insights: Insight[] = [0, 4, 5, 3, 2].map((index) => {
    const aggregate = snapshot.data.aggregates.find(
      (item) => item.id === `agg_category_${index}`,
    )!;
    return {
      ...base,
      id: `demo_category_${index}`,
      category: categories[index],
      kind: "pattern",
      evidenceLevel: "SUPPORTED",
      title: `${categories[index]} has a visible place in the record`,
      explanation: `${aggregate.value} dated records fall in this category. They provide a starting point for reflection, without establishing how important this area felt to Alex.`,
      evidenceIds: [aggregate.id],
      numericClaims: [{ aggregateId: aggregate.id, value: aggregate.value }],
    };
  });
  const total = snapshot.data.aggregates.find(
    (item) => item.id === "agg_records",
  )!;
  insights.push({
    ...base,
    id: "demo_recorded_year",
    category: "Other",
    kind: "pattern",
    evidenceLevel: "SUPPORTED",
    title: "A year seen through selected moments",
    explanation: `${total.value} dated records contribute to this review. They describe documented moments rather than measuring productivity or personal growth.`,
    evidenceIds: [total.id],
    numericClaims: [{ aggregateId: total.id, value: total.value }],
  });
  const records = files.flatMap((file) => file.records);
  const source = (text: string) =>
    records.find((record) => record.content.includes(text))!.id;
  insights.push({
    ...base,
    id: "demo_garden_shift",
    category: "Projects and goals",
    kind: "turning_point",
    evidenceLevel: "POSSIBLE",
    title: "Attention may have shifted from portfolio to garden",
    explanation:
      "A March note describes finishing a portfolio refresh and planning a garden focus. An April note records starting garden volunteering. Together they suggest a change in emphasis, rather than proving a lasting change in priorities.",
    evidenceIds: [
      source("Finished portfolio refresh"),
      source("Started garden volunteering"),
    ],
    numericClaims: [],
    limitations:
      "The notes describe intentions and selected activities. Unrecorded portfolio work could have continued.",
  });
  insights.push({
    ...base,
    id: "demo_drawing_return",
    category: "Learning and education",
    kind: "turning_point",
    evidenceLevel: "POSSIBLE",
    title: "Drawing reappears after a planned break",
    explanation:
      "A June note records a handover before a break; a September note describes restarting drawing sessions. This may mark a return to creative routines, but the records cannot establish what happened throughout the gap.",
    evidenceIds: [
      source("Wrapped the garden handover"),
      source("Restarted drawing sessions"),
    ],
    numericClaims: [],
    limitations:
      "August has no dated source records. Missing documentation is not evidence of inactivity or low motivation.",
  });
  insights.push({
    ...base,
    id: "demo_unknown",
    category: "Personal life",
    kind: "unknown",
    evidenceLevel: "INSUFFICIENT",
    title: "How sustainable did this year feel?",
    explanation:
      "Activity logs and expenses cannot establish emotional well-being or whether commitments felt sustainable. More direct context would be needed.",
    evidenceIds: [],
    numericClaims: [],
    limitations: "No emotional assessment is inferred from counts or spending.",
  });
  const april = snapshot.data.aggregates.find(
    (item) => item.id === "agg_month_4",
  )!;
  insights.push({
    ...base,
    periodStart: "2025-04-01",
    periodEnd: "2025-04-30",
    id: "demo_april",
    category: "Projects and goals",
    kind: "pattern",
    evidenceLevel: "SUPPORTED",
    title: "April offers several moments to inspect",
    explanation: `${april.value} dated records make up April’s chapter. The source excerpts let you inspect what was recorded without assuming that more documentation means a better month.`,
    evidenceIds: [april.id],
    numericClaims: [{ aggregateId: april.id, value: april.value }],
  });
  snapshot.interpretation = validateInterpretation(
    {
      insights,
      contextNote:
        "Curated examples based on fictional source records, not a live Gemini response. Counts and citations are validated by the same application code used for private analyses.",
    },
    snapshot,
  );
  return snapshot;
}

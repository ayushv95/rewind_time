import type { AnalysisSnapshot } from "@/types/analysis";
import type {
  AnalystMessage,
  NextYearPlan,
  StorySnapshot,
} from "@/types/workflow";

export function answerGrounded(
  snapshot: AnalysisSnapshot,
  question: string,
): AnalystMessage {
  const q = question.toLowerCase();
  const insights = snapshot.interpretation?.insights ?? [];
  const relevant = insights
    .filter(
      (i) =>
        q.includes(i.category.toLowerCase()) ||
        q.includes(i.title.toLowerCase().split(" ")[0]),
    )
    .slice(0, 3);
  const selected = relevant;
  const evidenceIds = selected.flatMap((i) => i.evidenceIds);
  const content = selected.length
    ? `${selected.map((i) => i.title + ": " + i.explanation).join(" ")} The available records cannot establish more than these cited observations.`
    : "The available records do not contain enough evidence to answer that question. Try asking about a dated category, month, or cited insight.";
  return {
    id: crypto.randomUUID(),
    role: "assistant",
    content,
    evidenceIds,
    evidenceLevel: selected.some((i) => i.evidenceLevel === "SUPPORTED")
      ? "SUPPORTED"
      : selected.length
        ? "POSSIBLE"
        : "INSUFFICIENT",
    createdAt: new Date().toISOString(),
  };
}

export function initialPlan(snapshot: AnalysisSnapshot): NextYearPlan {
  const insights = snapshot.interpretation?.insights ?? [];
  const supported = insights
    .filter((i) => i.evidenceLevel === "SUPPORTED")
    .slice(0, 3);
  return {
    id: crypto.randomUUID(),
    analysisId: snapshot.id,
    lessons: supported.slice(0, 2).map((i) => i.title),
    continue: supported
      .slice(0, 2)
      .map(
        (i) =>
          `Continue observing ${i.category.toLowerCase()} through dated records.`,
      ),
    reduce: [
      "Review this suggestion against your own context before accepting it.",
    ],
    goals: supported.map((i, n) => ({
      id: crypto.randomUUID(),
      title: `Explore ${i.category.toLowerCase()} with a monthly check-in`,
      outcome: "Record one short check-in each month",
      insightIds: [i.id],
      quarter: (["Q1", "Q2", "Q3"] as const)[n] ?? "Q4",
      status: "suggested",
    })),
    updatedAt: new Date().toISOString(),
  };
}

export function storyFromSnapshot(
  snapshot: AnalysisSnapshot,
  allowedInsightIds?: string[],
): StorySnapshot {
  const allowed = allowedInsightIds ? new Set(allowedInsightIds) : null;
  const insights = (snapshot.interpretation?.insights ?? [])
    .filter(
      (i) =>
        (!allowed || allowed.has(i.id)) && i.evidenceLevel !== "INSUFFICIENT",
    )
    .slice(0, 8);
  const chapters = [
    {
      id: "cover",
      type: "COVER",
      heading: `${snapshot.year} in review`,
      narrative:
        "A year understood through selected records and the patterns they support.",
      factIds: [],
    },
    {
      id: "numbers",
      type: "NUMBERS",
      heading: "The year in numbers",
      narrative: `${snapshot.data.aggregates.find((a) => a.id === "agg_records")?.value ?? 0} dated records contributed to this review.`,
      factIds: ["agg_records"],
    },
    ...insights.map((i) => ({
      id: i.id,
      type: i.kind.toUpperCase(),
      heading: i.title,
      narrative: i.explanation,
      factIds: i.evidenceIds,
    })),
    {
      id: "closing",
      type: "CLOSING",
      heading: "What to carry forward",
      narrative:
        "Keep the observations that feel useful, and add context where the records are incomplete.",
      factIds: [],
    },
  ];
  return {
    id: crypto.randomUUID(),
    analysisId: snapshot.id,
    title: `${snapshot.year} in review`,
    subtitle: "A private, evidence-linked reflection",
    chapters,
    visibility: Object.fromEntries(chapters.map((c) => [c.id, true])),
    token: null,
    revoked: false,
    updatedAt: new Date().toISOString(),
  };
}

import type { AnalysisSnapshot } from "@/types/analysis";
import { buildContext } from "./context";

const stopWords = new Set([
  "what",
  "when",
  "where",
  "which",
  "with",
  "that",
  "this",
  "have",
  "many",
  "much",
  "days",
  "year",
  "month",
  "about",
  "were",
  "show",
  "give",
  "then",
  "them",
  "people",
]);

// Score each included record once; context construction preserves monthly coverage.
export function buildQuestionContext(
  snapshot: AnalysisSnapshot,
  question: string,
  history: string[] = [],
) {
  const text = `${history.slice(-2).join(" ")} ${question}`.toLowerCase();
  const terms = [
    ...new Set(
      (text.match(/[a-z]{4,}/g) ?? [])
        .filter((term) => !stopWords.has(term))
        .map((term) => term.replace(/(?:ing|ed|s)$/, "")),
    ),
  ];
  if (!terms.length) return buildContext(snapshot);
  return buildContext(snapshot, 60000, (record) => {
    const content = record.content.toLowerCase();
    return terms.reduce(
      (score, term) => score + Number(content.includes(term)),
      0,
    );
  });
}

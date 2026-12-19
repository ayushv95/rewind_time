import type { AnalysisSnapshot } from "@/types/analysis";
import { buildContext } from "./context";

// Search the complete included source set, not the model's sampled excerpts.
export function buildQuestionContext(
  snapshot: AnalysisSnapshot,
  question: string,
  history: string[] = [],
) {
  const text = `${history.slice(-2).join(" ")} ${question}`.toLowerCase();
  const terms = [...new Set(text.match(/[a-z]{4,}/g) ?? [])].filter(
    (term) =>
      !new Set([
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
      ]).has(term),
  );
  const included = new Set(snapshot.data.includedIds);
  const records = snapshot.files
    .flatMap((file) => file.records)
    .filter((record) => included.has(record.id));
  const score = (content: string) =>
    terms.reduce(
      (total, term) =>
        total +
        Number(
          content.toLowerCase().includes(term.replace(/(?:ing|ed|s)$/, "")),
        ),
      0,
    );
  const ranked = records.toSorted(
    (a, b) => score(b.content) - score(a.content),
  );
  const positions = new Map(ranked.map((record, index) => [record.id, index]));
  const querySnapshot = {
    ...snapshot,
    files: snapshot.files.map((file) => ({
      ...file,
      records: file.records.toSorted(
        (a, b) =>
          (positions.get(a.id) ?? Infinity) - (positions.get(b.id) ?? Infinity),
      ),
    })),
  };
  return { snapshot: querySnapshot, ...buildContext(querySnapshot) };
}

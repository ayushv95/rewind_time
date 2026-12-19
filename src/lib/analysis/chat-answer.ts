import type { AnalysisSnapshot } from "@/types/analysis";
import { chatAnswerSchema } from "@/lib/ai/schemas";
import { validateInterpretation } from "./evidence";

export function validateChatAnswer(
  value: unknown,
  snapshot: AnalysisSnapshot,
  allowedIds: Set<string>,
) {
  const answer = chatAnswerSchema.parse(value);
  // Share the ownership, citation, period and numerical checks with analysis.
  validateInterpretation(
    {
      insights: [
        {
          id: "chat",
          title: "Answer",
          explanation: answer.content,
          category: "Other",
          kind: answer.evidenceLevel === "INSUFFICIENT" ? "unknown" : "pattern",
          periodStart: `${snapshot.year}-01-01`,
          periodEnd: `${snapshot.year}-12-31`,
          evidenceIds: answer.evidenceIds,
          evidenceLevel: answer.evidenceLevel,
          numericClaims: answer.numericClaims,
          limitations: "Limited to supplied records.",
          isPrivate: true,
        },
      ],
      contextNote: "",
    },
    snapshot,
    allowedIds,
  );
  return answer;
}

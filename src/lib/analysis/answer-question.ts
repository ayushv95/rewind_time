import type { AnalysisSnapshot } from "@/types/analysis";
import type { AnalystMessage } from "@/types/workflow";
import { GeminiProvider } from "@/lib/ai/gemini";
import { getGeminiConfig } from "@/lib/ai/config";
import { ProviderError } from "@/lib/ai/provider";
import { buildQuestionContext } from "./question-context";
import { calculateQuestion } from "./question-plan";
import { validateChatAnswer } from "./chat-answer";

export async function answerYearQuestion(
  snapshot: AnalysisSnapshot,
  question: string,
  history: { role: string; content: string }[] = [],
  provider = new GeminiProvider(getGeminiConfig()),
): Promise<AnalystMessage> {
  const recent = history.slice(-10).map((message) => ({
    role: message.role,
    content: message.content.slice(0, 1800),
  }));
  const plan = await provider.planQuestion({
    question,
    year: snapshot.year,
    history: recent,
  });
  let scoped: AnalysisSnapshot;
  try {
    scoped = calculateQuestion(snapshot, plan);
  } catch {
    throw new ProviderError(
      "invalid",
      "I couldn't determine the question's date range or topic. Try naming the activity and month explicitly.",
    );
  }
  const context = buildQuestionContext(
    scoped,
    question,
    recent
      .filter((message) => message.role === "user")
      .map((message) => message.content),
  );
  const result = await provider.answerQuestion({
    question,
    context: context.data,
    history: recent,
  });
  try {
    const answer = validateChatAnswer(result, scoped, context.allowedIds);
    return {
      id: crypto.randomUUID(),
      role: "assistant",
      content: answer.content,
      evidenceIds: answer.evidenceIds,
      evidenceLevel: answer.evidenceLevel,
      createdAt: new Date().toISOString(),
    };
  } catch (cause) {
    throw Object.assign(
      new ProviderError(
        "invalid",
        "I couldn't verify that answer against your records. Please try a more specific question; your analysis is unchanged.",
      ),
      { cause },
    );
  }
}

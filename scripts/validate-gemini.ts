import { fixtureAnalysis } from "../tests/fixtures/analysis";
import { GeminiProvider } from "../src/lib/ai/gemini";
import { ProviderError } from "../src/lib/ai/provider";
import { interpretAnalysis } from "../src/lib/analysis/interpret";
import { answerYearQuestion } from "../src/lib/analysis/answer-question";
import { getGeminiConfig } from "../src/lib/ai/config";

async function main() {
  const snapshot = await fixtureAnalysis();
  try {
    if (!process.argv.includes("--chat-only")) {
      const result = await interpretAnalysis(
        snapshot,
        new GeminiProvider(getGeminiConfig(), async (url, init) => {
          const response = await fetch(url, init);
          if (!response.ok) {
            const body = await response
              .clone()
              .json()
              .catch(() => ({}));
            const message = String(body.error?.message ?? "")
              .replaceAll(
                process.env.GEMINI_API_KEY ?? "never-match",
                "[redacted]",
              )
              .slice(0, 500);
            console.log(
              JSON.stringify({
                upstreamStatus: response.status,
                reason: message,
              }),
            );
          }
          return response;
        }),
      );
      console.log(
        JSON.stringify({
          ok: true,
          validatedInsights: result.insights.length,
          syntheticOnly: true,
        }),
      );
    }
    const provider = new GeminiProvider(getGeminiConfig());
    const question = "How many distinct days have drawing records?";
    const answer = await answerYearQuestion(snapshot, question, [], provider);
    if (
      !answer.content.includes("2") ||
      !answer.evidenceIds.includes("agg_query_days")
    )
      throw new Error("Synthetic day-count answer did not match the fixture.");
    const followup = await answerYearQuestion(
      snapshot,
      "And in March?",
      [
        { role: "user", content: question },
        { role: "assistant", content: answer.content },
      ],
      provider,
    );
    if (!followup.content.includes("0"))
      throw new Error("Synthetic follow-up did not match the fixture.");
    console.log(
      JSON.stringify({ chat: true, followup: true, syntheticOnly: true }),
    );
  } catch (error) {
    console.log(
      JSON.stringify({
        ok: false,
        code: error instanceof ProviderError ? error.code : "validation",
        syntheticValidation:
          error instanceof Error && error.cause instanceof Error
            ? error.cause.message
            : undefined,
        message:
          error instanceof ProviderError ? error.message : "Validation failed",
      }),
    );
    process.exitCode = 1;
  }
}
void main();

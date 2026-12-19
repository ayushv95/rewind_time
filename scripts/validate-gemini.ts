import { fixtureAnalysis } from "../tests/fixtures/analysis";
import { GeminiProvider } from "../src/lib/ai/gemini";
import { ProviderError } from "../src/lib/ai/provider";
import { interpretAnalysis } from "../src/lib/analysis/interpret";

async function main() {
  const snapshot = await fixtureAnalysis();
  try {
    const result = await interpretAnalysis(
      snapshot,
      new GeminiProvider(
        {
          apiKey: process.env.GEMINI_API_KEY ?? "",
          model: process.env.GEMINI_MODEL ?? "",
        },
        async (url, init) => {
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
        },
      ),
    );
    console.log(
      JSON.stringify({
        ok: true,
        validatedInsights: result.insights.length,
        syntheticOnly: true,
      }),
    );
  } catch (error) {
    console.log(
      JSON.stringify({
        ok: false,
        code: error instanceof ProviderError ? error.code : "validation",
        message:
          error instanceof ProviderError ? error.message : "Validation failed",
      }),
    );
    process.exitCode = 1;
  }
}
void main();

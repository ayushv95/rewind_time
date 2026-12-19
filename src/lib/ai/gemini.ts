import { z } from "zod";
import { ProviderError, type AIProvider } from "./provider";
import { analysisPrompt } from "./prompt";
import { responseJsonSchema } from "./schemas";

const block = z.object({ type: z.string(), text: z.string().optional() });
const envelope = z.object({
  status: z.string().optional(),
  output_text: z.string().optional(),
  outputs: z.array(block).optional(),
  steps: z
    .array(z.object({ type: z.string(), content: z.array(block).optional() }))
    .optional(),
});

export class GeminiProvider implements AIProvider {
  constructor(
    private readonly config: {
      apiKey: string;
      model: string;
      timeoutMs?: number;
    },
    private readonly fetcher: typeof fetch = fetch,
  ) {}
  async interpret(context: unknown): Promise<unknown> {
    if (!this.config.apiKey || !/^[a-zA-Z0-9._-]+$/.test(this.config.model))
      throw new ProviderError(
        "configuration",
        "AI is not configured. Your processed records and calculations remain available.",
      );
    try {
      const response = await this.fetcher(
        "https://generativelanguage.googleapis.com/v1beta/interactions",
        {
          method: "POST",
          cache: "no-store",
          signal: AbortSignal.timeout(this.config.timeoutMs ?? 45000),
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": this.config.apiKey,
            "Api-Revision": "2026-05-20",
          },
          body: JSON.stringify({
            model: this.config.model,
            store: false,
            generation_config: {
              max_output_tokens: 8192,
              thinking_summaries: "none",
            },
            system_instruction: analysisPrompt,
            input: JSON.stringify(context),
            response_format: {
              type: "text",
              mime_type: "application/json",
              schema: responseJsonSchema,
            },
          }),
        },
      );
      if (response.status === 429)
        throw new ProviderError(
          "quota",
          "Gemini quota is temporarily unavailable. Your records and calculations are safe; retry later or explore the synthetic demo.",
        );
      if (!response.ok)
        throw new ProviderError(
          "unavailable",
          "Gemini is unavailable or the configured model cannot be used. Your processed data is preserved.",
        );
      const reader = response.body?.getReader();
      if (!reader)
        throw new ProviderError(
          "invalid",
          "Gemini returned an empty response.",
        );
      let size = 0;
      const chunks: Uint8Array[] = [];
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 256000) {
          await reader.cancel();
          throw new ProviderError(
            "invalid",
            "Gemini returned an oversized response. No findings were published.",
          );
        }
        chunks.push(value);
      }
      const result = envelope.parse(
        JSON.parse(Buffer.concat(chunks).toString("utf8")),
      );
      if (result.status && result.status !== "completed")
        throw new ProviderError(
          "refusal",
          "Gemini did not complete the interpretation. No unvalidated findings were displayed.",
        );
      const text =
        result.output_text ??
        result.steps
          ?.filter((step) => step.type === "model_output")
          .flatMap((step) => step.content ?? [])
          .filter((part) => part.type === "text")
          .map((part) => part.text ?? "")
          .join("") ??
        result.outputs
          ?.filter((part) => part.type === "text")
          .map((part) => part.text ?? "")
          .join("");
      if (!text)
        throw new ProviderError(
          "refusal",
          "Gemini did not return an interpretation. Your source records remain available.",
        );
      return JSON.parse(text);
    } catch (error) {
      if (error instanceof ProviderError) throw error;
      if (
        error instanceof Error &&
        ["TimeoutError", "AbortError"].includes(error.name)
      )
        throw new ProviderError(
          "timeout",
          "Gemini timed out. Your completed calculations are preserved; retry the interpretation later.",
        );
      throw new ProviderError(
        "invalid",
        "Gemini returned an unreadable response or the connection failed. No findings were published.",
      );
    }
  }
}

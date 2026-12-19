import { z } from "zod";
import { ProviderError, type AIProvider } from "./provider";
import { analysisPrompt } from "./prompt";

const providerSchema = {
  type: "object",
  properties: {
    insights: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          title: { type: "string" },
          explanation: { type: "string" },
          category: { type: "string" },
          kind: { type: "string" },
          periodStart: { type: "string" },
          periodEnd: { type: "string" },
          evidenceLevel: { type: "string" },
          evidenceIds: { type: "array", items: { type: "string" } },
          limitations: { type: "string" },
          numericClaims: {
            type: "array",
            items: {
              type: "object",
              properties: {
                aggregateId: { type: "string" },
                value: { type: "number" },
              },
              required: ["aggregateId", "value"],
            },
          },
          isPrivate: { type: "boolean" },
        },
        required: [
          "id",
          "title",
          "explanation",
          "category",
          "kind",
          "periodStart",
          "periodEnd",
          "evidenceLevel",
          "evidenceIds",
          "limitations",
          "numericClaims",
          "isPrivate",
        ],
      },
    },
    contextNote: { type: "string" },
  },
  required: ["insights", "contextNote"],
};

const block = z.object({ type: z.string(), text: z.string().optional() });
const envelope = z.object({
  status: z.string().optional(),
  output_text: z.string().optional(),
  outputs: z.array(block).optional(),
  steps: z
    .array(z.object({ type: z.string(), content: z.array(block).optional() }))
    .optional(),
});

function normalizeModelOutput(value: unknown): unknown {
  if (!value || typeof value !== "object") return value;
  const source = value as Record<string, unknown>;
  const raw = Array.isArray(source.insights)
    ? source.insights
    : Array.isArray(source.findings)
      ? source.findings
      : [];
  const insights = raw.map((item, index) => {
    const row =
      item && typeof item === "object" ? (item as Record<string, unknown>) : {};
    const level = String(
      row.evidenceLevel ?? row.status ?? "POSSIBLE",
    ).toUpperCase();
    const kind = String(row.kind ?? "pattern").toLowerCase();
    return {
      id: String(row.id ?? `gemini_${index + 1}`),
      title: String(row.title ?? "Observed pattern"),
      explanation: String(
        row.explanation ??
          row.statement ??
          "The available records suggest a pattern.",
      ),
      category: row.category,
      kind: [
        "pattern",
        "turning_point",
        "milestone",
        "difficulty",
        "unknown",
      ].includes(kind)
        ? kind
        : "pattern",
      periodStart: String(row.periodStart ?? "1900-01-01"),
      periodEnd: String(row.periodEnd ?? "2100-12-31"),
      evidenceLevel:
        level === "HIGH"
          ? "SUPPORTED"
          : level === "LOW"
            ? "INSUFFICIENT"
            : level === "MEDIUM"
              ? "POSSIBLE"
              : level,
      evidenceIds: Array.isArray(row.evidenceIds) ? row.evidenceIds : [],
      limitations: Array.isArray(row.limitations)
        ? row.limitations.join(" ")
        : String(row.limitations ?? "The selected records are incomplete."),
      numericClaims: Array.isArray(row.numericClaims) ? row.numericClaims : [],
      isPrivate: true,
    };
  });
  return {
    insights,
    contextNote: String(
      source.contextNote ??
        "The records are selected evidence, not a complete account.",
    ),
  };
}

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
              schema: providerSchema,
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
      return normalizeModelOutput(JSON.parse(text));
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

  async answerQuestion(input: {
    question: string;
    context: unknown;
  }): Promise<unknown> {
    if (!this.config.apiKey || !this.config.model)
      throw new ProviderError("configuration", "AI is not configured.");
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
          system_instruction: `${analysisPrompt}\nAnswer the user's question directly. Return exactly {"content":string,"evidenceIds":string[],"evidenceLevel":"SUPPORTED"|"POSSIBLE"|"INSUFFICIENT"}. Use only supplied IDs. If the context cannot answer, say so and use INSUFFICIENT.`,
          input: JSON.stringify(input),
          response_format: { type: "text", mime_type: "application/json" },
        }),
      },
    );
    if (response.status === 429)
      throw new ProviderError(
        "quota",
        "Gemini quota is temporarily unavailable.",
      );
    if (!response.ok)
      throw new ProviderError(
        "unavailable",
        "Gemini is unavailable. Your calculations are preserved.",
      );
    const body = await response.json();
    const text =
      body.output_text ??
      body.steps
        ?.filter((step: { type: string }) => step.type === "model_output")
        .flatMap(
          (step: { content?: { type: string; text?: string }[] }) =>
            step.content ?? [],
        )
        .find((part: { type: string }) => part.type === "text")?.text;
    if (!text) throw new ProviderError("invalid", "Gemini returned no answer.");
    try {
      return JSON.parse(text);
    } catch {
      throw new ProviderError(
        "invalid",
        "Gemini returned an unreadable answer.",
      );
    }
  }
}

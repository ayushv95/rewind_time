import { ProviderError } from "./provider";

export function getGeminiConfig(
  env: Record<string, string | undefined> = process.env,
) {
  const apiKey = (env.GEMINI_API_KEY || env.GOOGLE_API_KEY || "").trim();
  const model = (env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite").replace(
    /^models\//,
    "",
  );
  if (!apiKey)
    throw new ProviderError(
      "configuration",
      "Gemini is not configured on this server: GEMINI_API_KEY is missing. Set it in .env.local and restart locally, or add it to the deployment environment and redeploy.",
    );
  if (!/^[a-zA-Z0-9._-]+$/.test(model))
    throw new ProviderError(
      "configuration",
      "GEMINI_MODEL is invalid. Use a model ID such as gemini-3.5-flash-lite, then restart or redeploy.",
    );
  return { apiKey, model };
}

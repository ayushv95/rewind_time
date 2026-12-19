import type { AnalysisSnapshot, Interpretation } from "@/types/analysis";
import type { AIProvider } from "@/lib/ai/provider";
import { ProviderError } from "@/lib/ai/provider";
import { buildContext } from "./context";
import { validateInterpretation } from "./evidence";

export async function interpretAnalysis(
  snapshot: AnalysisSnapshot,
  provider: AIProvider,
): Promise<Interpretation> {
  if (!snapshot.data.includedIds.length)
    throw new ProviderError(
      "invalid",
      "There are no dated records in the selected year. Add relevant data before asking for an interpretation.",
    );
  const context = buildContext(snapshot);
  const result = await provider.interpret(context.data);
  try {
    const validated = validateInterpretation(
      result,
      snapshot,
      context.allowedIds,
    );
    return { ...validated, contextNote: context.note };
  } catch {
    throw new ProviderError(
      "invalid",
      "The interpretation failed schema, date, calculation, or evidence checks. No unverified findings were saved; your processed data is preserved.",
    );
  }
}

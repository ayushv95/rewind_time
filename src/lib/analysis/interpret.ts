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
  let result = await provider.interpret(context.data);
  // One bounded retry for contract failures; never relax evidence checks.
  try {
    const validated = validateInterpretation(
      result,
      snapshot,
      context.allowedIds,
    );
    return { ...validated, contextNote: context.note };
  } catch (error) {
    result = await provider.interpret({
      ...context.data,
      correction: {
        instruction:
          "Regenerate the interpretation from the original evidence. Correct the validation failure. Omit claims you cannot substantiate. Do not invent replacements.",
        validation:
          error instanceof Error
            ? error.message.slice(0, 2000)
            : "Invalid output contract",
      },
    });
  }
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

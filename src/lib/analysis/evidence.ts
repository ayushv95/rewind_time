import type { AnalysisSnapshot, Interpretation } from "@/types/analysis";
import { interpretationSchema } from "@/lib/ai/schemas";

export function validateInterpretation(
  value: unknown,
  snapshot: AnalysisSnapshot,
  allowedIds?: Set<string>,
): Interpretation {
  const result = interpretationSchema.parse(value);
  const records = new Map(
    snapshot.files
      .flatMap((file) => file.records)
      .map((record) => [record.id, record]),
  );
  const aggregates = new Map(
    snapshot.data.aggregates.map((aggregate) => [aggregate.id, aggregate]),
  );
  const included = new Set(snapshot.data.includedIds);
  const ids = new Set<string>();
  for (const insight of result.insights) {
    if (ids.has(insight.id)) throw new Error("Duplicate insight ID");
    ids.add(insight.id);
    if (
      insight.periodStart > insight.periodEnd ||
      !insight.periodStart.startsWith(`${snapshot.year}-`) ||
      !insight.periodEnd.startsWith(`${snapshot.year}-`)
    )
      throw new Error("Insight period is outside the reviewed year");
    const sourceIds = new Set<string>();
    for (const ref of insight.evidenceIds) {
      if (allowedIds && !allowedIds.has(ref))
        throw new Error("Citation was not supplied in context");
      const aggregate = aggregates.get(ref);
      const referenced =
        aggregate?.recordIds ?? (records.has(ref) ? [ref] : null);
      if (!referenced) throw new Error("Unknown citation");
      for (const id of referenced) {
        const record = records.get(id);
        if (!record || record.analysisId !== snapshot.id || !included.has(id))
          throw new Error("Citation is outside this analysis");
        if (
          !record.date ||
          record.date.slice(0, 10) < insight.periodStart ||
          record.date.slice(0, 10) > insight.periodEnd
        )
          throw new Error("Citation is outside the claimed period");
        sourceIds.add(id);
      }
    }
    if (insight.evidenceLevel === "SUPPORTED" && sourceIds.size < 2)
      throw new Error("Supported claims require multiple source records");
    if (insight.evidenceLevel === "POSSIBLE" && sourceIds.size < 1)
      throw new Error("Possible claims require source evidence");
    if (insight.evidenceLevel === "INSUFFICIENT" && insight.kind !== "unknown")
      throw new Error("Insufficient evidence cannot support a factual finding");
    if (
      insight.kind === "turning_point" &&
      new Set([...sourceIds].map((id) => records.get(id)!.date!.slice(0, 7)))
        .size < 2
    )
      throw new Error("Turning points require evidence from different months");
    for (const claim of insight.numericClaims) {
      const aggregate = aggregates.get(claim.aggregateId);
      if (
        !aggregate ||
        aggregate.value !== claim.value ||
        !insight.evidenceIds.includes(claim.aggregateId)
      )
        throw new Error("Numeric claim does not match a cited calculation");
    }
    // Numerical prose must use a cited calculation (dates are permitted).
    const allowedNumbers = new Set([
      String(snapshot.year),
      ...insight.numericClaims.map((claim) => String(claim.value)),
    ]);
    const prose = `${insight.title} ${insight.explanation}`.replace(
      /\d{4}-\d{2}-\d{2}/g,
      "",
    );
    for (const match of prose.matchAll(/\b\d+(?:\.\d+)?\b/g))
      if (!allowedNumbers.has(match[0]))
        throw new Error(
          `Unverified numeric statement: ${match[0]}. Every quantity must match a numericClaims aggregate value. Use ISO dates or month names without day numbers.`,
        );
    insight.isPrivate = true;
  }
  return result;
}

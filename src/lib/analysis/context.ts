import type { AnalysisSnapshot } from "@/types/analysis";
import type { SourceRecord } from "@/types/ingestion";

export function buildContext(
  snapshot: AnalysisSnapshot,
  budget = 60000,
  scoreRecord?: (record: SourceRecord) => number,
) {
  const included = new Set(snapshot.data.includedIds);
  const records = snapshot.files
    .flatMap((file) => file.records)
    .filter((record) => included.has(record.id));
  const selected: {
    id: string;
    date: string | null;
    category: string;
    content: string;
  }[] = [];
  const candidates = snapshot.data.aggregates.map(
    ({ id, label, value, unit, month, category, calculation, recordIds }) => ({
      id,
      label,
      value,
      unit,
      month,
      category,
      calculation,
      sourceCount: new Set(recordIds).size,
      periodStart: `${snapshot.year}-01-01`,
      periodEnd: `${snapshot.year}-12-31`,
    }),
  );
  // Reserve space for the envelope, coverage, and application-authored notice.
  const envelope =
    JSON.stringify({ year: snapshot.year, coverage: snapshot.data.months })
      .length + 1000;
  if (budget < envelope) throw new Error("Context budget is too small.");
  let used = envelope;
  const aggregateContext: typeof candidates = [];
  for (const item of candidates) {
    const size = JSON.stringify(item).length + 1;
    if (used + size > budget / 2) continue;
    aggregateContext.push(item);
    used += size;
  }
  // Round-robin months prevents early months monopolizing a bounded context.
  const byMonth = new Map<number, { record: SourceRecord; score: number }[]>();
  for (const record of records) {
    if (!record.date) continue;
    const month = Number(record.date.slice(5, 7));
    const bucket = byMonth.get(month) ?? [];
    bucket.push({ record, score: scoreRecord?.(record) ?? 0 });
    byMonth.set(month, bucket);
  }
  const buckets = snapshot.data.months.map(
    ({ month }) => byMonth.get(month) ?? [],
  );
  if (scoreRecord) {
    for (const bucket of buckets) bucket.sort((a, b) => b.score - a.score);
  }
  const maxRows = Math.max(0, ...buckets.map((bucket) => bucket.length));
  selection: for (let row = 0; row < maxRows; row++) {
    for (const bucket of buckets) {
      if (selected.length >= 120) break selection;
      const record = bucket[row]?.record;
      if (!record) continue;
      const item = {
        id: record.id,
        date: record.date,
        category: record.category,
        content: record.content.slice(0, 2000),
      };
      const size = JSON.stringify(item).length + 1;
      if (used + size > budget) continue;
      selected.push(item);
      used += size;
    }
  }
  const note = `${selected.length} of ${records.length} in-year source records and ${aggregateContext.length} of ${candidates.length} aggregates supplied; individual excerpts limited to 2,000 characters. Supplied aggregates are calculated across their full source sets. Omitted context cannot support additional conclusions. Recording gaps do not imply inactivity.`;
  return {
    data: {
      year: snapshot.year,
      aggregates: aggregateContext,
      records: selected,
      coverage: snapshot.data.months,
      limitations: note,
    },
    allowedIds: new Set([
      ...selected.map((record) => record.id),
      ...aggregateContext.map((item) => item.id),
    ]),
    note,
  };
}

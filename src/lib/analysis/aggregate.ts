import type { Aggregate, AnalysisData } from "@/types/analysis";
import type { ParsedFile, SourceRecord } from "@/types/ingestion";
import { categories } from "@/types/ingestion";

// Decimal arithmetic avoids binary floating-point accumulation in displayed totals.
export function decimalSum(values: number[]): number | null {
  let total = 0n;
  for (const value of values) {
    const text = String(value);
    if (!/^-?\d+(?:\.\d{1,6})?$/.test(text)) return null;
    const [whole, fraction = ""] = text.replace("-", "").split(".");
    total +=
      (BigInt(whole) * 1000000n + BigInt(fraction.padEnd(6, "0"))) *
      (value < 0 ? -1n : 1n);
  }
  if (
    total > BigInt(Number.MAX_SAFE_INTEGER) ||
    total < -BigInt(Number.MAX_SAFE_INTEGER)
  )
    return null;
  return Number(total) / 1000000;
}

export function buildAggregates(
  files: ParsedFile[],
  year: number,
): AnalysisData {
  const records = files.flatMap((file) => file.records);
  const seen = new Set<string>();
  const included: SourceRecord[] = [];
  const undatedIds: string[] = [],
    outsideYearIds: string[] = [],
    duplicateIds: string[] = [];
  for (const record of records) {
    const key = JSON.stringify([record.date, record.content]);
    if (seen.has(key)) {
      duplicateIds.push(record.id);
      continue;
    }
    seen.add(key);
    if (!record.date) undatedIds.push(record.id);
    else if (Number(record.date.slice(0, 4)) !== year)
      outsideYearIds.push(record.id);
    else included.push(record);
  }
  const aggregates: Aggregate[] = [];
  function count(
    id: string,
    label: string,
    subset: SourceRecord[],
    month: number | null = null,
    category: Aggregate["category"] = null,
    value = subset.length,
    unit = "records",
    calculation = "Count unique dated records in the selected year; exact repeats, undated entries, and other years are excluded.",
  ) {
    aggregates.push({
      id,
      label,
      value,
      unit,
      calculation,
      recordIds: subset.map((record) => record.id),
      month,
      category,
    });
  }
  count("agg_records", "Dated records", included);
  const months = Array.from({ length: 12 }, (_, index) => {
    const month = index + 1;
    const subset = included.filter(
      (record) => Number(record.date!.slice(5, 7)) === month,
    );
    count(
      `agg_month_${month}`,
      `${new Date(Date.UTC(year, index)).toLocaleString("en", { month: "long", timeZone: "UTC" })} records`,
      subset,
      month,
    );
    return { month, count: subset.length, aggregateId: `agg_month_${month}` };
  });
  count(
    "agg_coverage",
    "Months with records",
    included,
    null,
    null,
    months.filter((month) => month.count > 0).length,
    "months",
    "Count calendar months containing at least one included record. This measures recording coverage, not life activity.",
  );
  count(
    "agg_files",
    "Sources in this year",
    included,
    null,
    null,
    new Set(included.map((record) => record.fileId)).size,
    "files",
    "Count distinct source files contributing included records.",
  );
  categories.forEach((category, index) =>
    count(
      `agg_category_${index}`,
      category,
      included.filter((record) => record.category === category),
      null,
      category,
    ),
  );
  // Never combine unlike files, fields, or currencies. Unknown units are not summed.
  for (const file of files) {
    const groups = new Map<
      string,
      { field: string; unit: string; records: SourceRecord[]; values: number[] }
    >();
    for (const record of included.filter((item) => item.fileId === file.id)) {
      for (const [field, value] of Object.entries(record.numericValues)) {
        let unit = (
          {
            hours: "hours",
            minutes: "minutes",
            steps: "steps",
            distance_km: "km",
          } as Record<string, string>
        )[field];
        if (field === "amount") {
          try {
            const source = JSON.parse(record.content);
            if (
              typeof source.currency === "string" &&
              /^[A-Z]{3}$/.test(source.currency)
            )
              unit = source.currency;
          } catch {
            /* Unstructured text has no trusted currency field. */
          }
        }
        if (!unit) continue;
        const key = `${field}:${unit}`;
        const group = groups.get(key) ?? {
          field,
          unit,
          records: [],
          values: [],
        };
        group.records.push(record);
        group.values.push(value);
        groups.set(key, group);
      }
    }
    for (const [key, group] of groups) {
      const sum = decimalSum(group.values);
      if (sum === null) continue;
      const id = `agg_numeric_${file.id}_${key}`;
      aggregates.push({
        id,
        label: `${group.field} · ${file.filename}`,
        value: sum,
        unit: group.unit,
        calculation: `Sum the ${group.field} field in this file only, in ${group.unit}. Missing values are not zeros; other currencies and files are separate.`,
        recordIds: group.records.map((record) => record.id),
        month: null,
        category: null,
      });
    }
  }
  return {
    aggregates,
    months,
    includedIds: included.map((record) => record.id),
    undatedIds,
    outsideYearIds,
    duplicateIds,
  };
}

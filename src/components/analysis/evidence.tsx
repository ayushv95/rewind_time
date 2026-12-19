"use client";
import type { AnalysisSnapshot, EvidenceLevel } from "@/types/analysis";
import { Sheet } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
export function EvidenceBadge({ level }: { level: EvidenceLevel }) {
  const label = {
    SUPPORTED: "Supported",
    POSSIBLE: "Possible",
    INSUFFICIENT: "Not enough evidence",
  }[level];
  return (
    <span
      className="inline-flex items-center gap-2 text-sm"
      style={{
        color:
          level === "SUPPORTED"
            ? "var(--supported)"
            : level === "POSSIBLE"
              ? "var(--possible)"
              : "var(--muted-foreground)",
      }}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}
function EvidenceContent({
  snapshot,
  ids,
}: {
  snapshot: AnalysisSnapshot;
  ids: string[];
}) {
  const aggregates = snapshot.data.aggregates.filter((item) =>
    ids.includes(item.id),
  );
  const recordCount = new Set(aggregates.flatMap((item) => item.recordIds))
    .size;
  return (
    <div className="space-y-5">
      {aggregates.map((item) => (
        <section
          key={item.id}
          className="rounded-lg border border-border bg-card p-5"
        >
          <h3 className="font-medium">
            {item.label}: {item.value} {item.unit}
          </h3>
          <p className="mt-3 leading-7 text-muted-foreground">
            {item.calculation}
          </p>
          <p className="mt-3 text-sm">
            {item.recordIds.length} contributing source records
          </p>
        </section>
      ))}
      {recordCount === 0 && (
        <p className="leading-7 text-muted-foreground">
          No source records support this conclusion. It is presented as an
          explicit unknown.
        </p>
      )}
      <p className="leading-7 text-muted-foreground">
        Source cells are hidden in this view. Citations establish traceability,
        not certainty; records may be incomplete.
      </p>
    </div>
  );
}
export function EvidenceDrawer({
  snapshot,
  ids,
  title,
  label = "View evidence",
}: {
  snapshot: AnalysisSnapshot;
  ids: string[];
  title: string;
  label?: string;
}) {
  return (
    <Sheet
      title={title}
      description="Inspect the calculations behind this statement. Source cells remain private in this view."
      trigger={<Button variant="outline">{label}</Button>}
    >
      <EvidenceContent snapshot={snapshot} ids={ids} />
    </Sheet>
  );
}

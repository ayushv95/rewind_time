"use client";
import { useState } from "react";
import type { AnalysisSnapshot, EvidenceLevel } from "@/types/analysis";
import { sourceLabel } from "@/types/ingestion";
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
  const [shown, setShown] = useState(10);
  const aggregates = snapshot.data.aggregates.filter((item) =>
    ids.includes(item.id),
  );
  const recordIds = new Set([
    ...ids,
    ...aggregates.flatMap((item) => item.recordIds),
  ]);
  const records = snapshot.files
    .flatMap((file) =>
      file.records.map((record) => ({ ...record, filename: file.filename })),
    )
    .filter((record) => recordIds.has(record.id));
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
      {records.length === 0 && (
        <p className="leading-7 text-muted-foreground">
          No source records support this conclusion. It is presented as an
          explicit unknown, not a factual finding.
        </p>
      )}
      {records.slice(0, shown).map((record) => (
        <article
          key={record.id}
          className="rounded-lg border border-border p-5"
        >
          <p className="break-all font-medium">{record.filename}</p>
          <p className="mt-2 text-sm text-primary">
            {sourceLabel(record.sourceLocator)} ·{" "}
            {record.date?.slice(0, 10) ?? "Undated"}
          </p>
          <p className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap break-words leading-7 [overflow-wrap:anywhere]">
            {record.content}
          </p>
          <p className="mt-3 text-sm text-muted-foreground">
            {record.category}
          </p>
          <details className="mt-3 text-sm text-muted-foreground">
            <summary className="cursor-pointer">Source ID</summary>
            <p className="mt-2 break-all font-mono">{record.id}</p>
          </details>
        </article>
      ))}
      {shown < records.length && (
        <Button variant="outline" onClick={() => setShown(shown + 10)}>
          Show next sources ({records.length - shown} remaining)
        </Button>
      )}
      <p className="leading-7 text-muted-foreground">
        Citations establish traceability, not certainty. The original records
        may be incomplete, and an interpretation can still be wrong. Asking and
        challenging arrive in Phase 4.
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
      description="Inspect the sources and calculations behind this statement."
      trigger={<Button variant="outline">{label}</Button>}
    >
      <EvidenceContent snapshot={snapshot} ids={ids} />
    </Sheet>
  );
}

"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, FileText } from "lucide-react";
import {
  categories,
  sourceLabel,
  type Category,
  type ParsedFile,
} from "@/types/ingestion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const pageSize = 10;

export function FilePreview({
  file,
  year,
  onCategoryChange,
  disabled = false,
}: {
  file: ParsedFile;
  year: number;
  disabled?: boolean;
  onCategoryChange?: (category: Category) => void;
}) {
  const [page, setPage] = useState(0);
  const lastPage = Math.max(0, Math.ceil(file.records.length / pageSize) - 1);
  const currentPage = Math.min(page, lastPage);
  const records = file.records.slice(
    currentPage * pageSize,
    (currentPage + 1) * pageSize,
  );
  return (
    <Card className="min-w-0 p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div className="min-w-0">
          <p className="eyebrow mb-3 flex items-center gap-2 text-primary">
            <FileText size={15} aria-hidden="true" />
            Ready for review · {file.format.toUpperCase()}
          </p>
          <h3 className="break-all text-lg font-medium">{file.filename}</h3>
          <p className="mt-2 text-xs leading-6 text-muted-foreground">
            {file.records.length} records · {(file.size / 1024).toFixed(1)} KB
            <br />
            {file.dateRange
              ? `${file.dateRange.start} to ${file.dateRange.end}`
              : "No reliable date range detected"}
          </p>
        </div>
        <div className="w-full sm:w-64">
          <label
            htmlFor={`category-${file.id}`}
            className="mb-2 block text-xs text-muted-foreground"
          >
            File category
          </label>
          <select
            id={`category-${file.id}`}
            disabled={disabled || !onCategoryChange}
            value={file.category}
            onChange={(event) =>
              onCategoryChange?.(event.target.value as Category)
            }
            className="min-h-11 w-full rounded-md border border-border bg-background px-3 text-sm"
          >
            {categories.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">
            {onCategoryChange
              ? "Initial suggestion uses the filename, not AI. Changing this applies to every record in this file."
              : "Saved source categories are shown here for inspection."}
          </p>
        </div>
      </div>
      {file.warnings.length > 0 && (
        <details className="mt-5 rounded-md border border-border p-4">
          <summary className="cursor-pointer text-sm text-primary">
            Parsing notes & limitations ({file.warnings.length})
          </summary>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-xs leading-6 text-muted-foreground">
            {file.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </details>
      )}
      <details className="mt-5" open>
        <summary className="cursor-pointer text-sm font-medium">
          Source records
        </summary>
        <div className="mt-4 space-y-3">
          {records.map((record) => (
            <article
              key={record.id}
              className="min-w-0 rounded-lg border border-border bg-background p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium text-primary">
                  {sourceLabel(record.sourceLocator)}
                </span>
                <span className="text-muted-foreground">
                  {record.date ?? "Undated"}
                </span>
              </div>
              <p className="mt-3 max-h-60 overflow-auto whitespace-pre-wrap break-words text-sm leading-7 [overflow-wrap:anywhere]">
                {record.content}
              </p>
              <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-muted-foreground">
                <span className="rounded border border-border px-2 py-1">
                  {record.category}
                </span>
                {record.date && Number(record.date.slice(0, 4)) !== year && (
                  <span className="rounded border border-primary/30 px-2 py-1 text-primary">
                    Outside {year}
                  </span>
                )}
                {record.duplicateOf && (
                  <span className="rounded border border-border px-2 py-1">
                    Exact repeat · retained
                  </span>
                )}
              </div>
              {record.metadata.dateIssue && (
                <p className="mt-3 text-xs leading-6 text-muted-foreground">
                  Date note: {record.metadata.dateIssue}
                  {record.metadata.originalDate !== null
                    ? ` (source value: ${record.metadata.originalDate})`
                    : "."}
                </p>
              )}
              <details className="mt-3 text-xs text-muted-foreground">
                <summary className="cursor-pointer">
                  Source reference & normalized fields
                </summary>
                <dl className="mt-2 space-y-2 break-all leading-6">
                  <div>
                    <dt className="text-foreground">Record ID</dt>
                    <dd>{record.id}</dd>
                  </div>
                  <div>
                    <dt className="text-foreground">File ID</dt>
                    <dd>{record.fileId}</dd>
                  </div>
                  <div>
                    <dt className="text-foreground">
                      Numeric fields (no totals calculated)
                    </dt>
                    <dd>
                      {Object.keys(record.numericValues).length
                        ? JSON.stringify(record.numericValues)
                        : "None detected"}
                    </dd>
                  </div>
                  {record.duplicateOf && (
                    <div>
                      <dt className="text-foreground">
                        Repeated record reference at processing
                      </dt>
                      <dd>{record.duplicateOf}</dd>
                    </div>
                  )}
                </dl>
              </details>
            </article>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground" aria-live="polite">
            Records {currentPage * pageSize + 1}–
            {Math.min((currentPage + 1) * pageSize, file.records.length)} of{" "}
            {file.records.length}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              disabled={currentPage === 0}
              onClick={() => setPage(currentPage - 1)}
              aria-label={`Previous records in ${file.filename}`}
            >
              <ChevronLeft />
              Previous
            </Button>
            <Button
              variant="outline"
              disabled={currentPage === lastPage}
              onClick={() => setPage(currentPage + 1)}
              aria-label={`Next records in ${file.filename}`}
            >
              Next
              <ChevronRight />
            </Button>
          </div>
        </div>
      </details>
    </Card>
  );
}

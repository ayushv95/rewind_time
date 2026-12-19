"use client";
import { FileText } from "lucide-react";
import { categories, type Category, type ParsedFile } from "@/types/ingestion";
import { Card } from "@/components/ui/card";
export function FilePreview({
  file,
  onCategoryChange,
  disabled = false,
}: {
  file: ParsedFile;
  year: number;
  disabled?: boolean;
  onCategoryChange?: (category: Category) => void;
}) {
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
              ? "Changing this applies to every record in this file."
              : "Saved category."}
          </p>
        </div>
      </div>
      <p className="mt-5 rounded-md border border-border bg-background p-4 text-sm leading-7 text-muted-foreground">
        Records were processed for calculations. Individual source cells are
        hidden here; aggregate results and evidence counts remain available.
      </p>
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
    </Card>
  );
}

"use client";
import { FilePreview } from "./file-preview";
import type { ParsedFile } from "@/types/ingestion";
export function DemoPreview({
  initialFiles,
  year,
}: {
  initialFiles: ParsedFile[];
  year: number;
}) {
  return (
    <section aria-label="Fictional source data" className="space-y-5">
      <p className="text-sm text-muted-foreground">
        Fictional {year} records ? parsed from sample exports
      </p>
      {initialFiles.map((file) => (
        <div key={file.id} className="space-y-3">
          <FilePreview file={file} year={year} />
          <a
            href={"/demo/" + file.filename}
            download
            className="inline-block min-h-11 py-3 text-xs text-primary underline underline-offset-4"
          >
            Download fictional source: {file.filename}
          </a>
        </div>
      ))}
      <p className="border-t border-border pt-5 text-sm leading-7 text-muted-foreground">
        These samples include missing and ambiguous dates. The curated demo uses
        fixed categories so its evidence stays consistent. To try category
        changes, download a sample and review it under New analysis. Your
        uploads are never mixed into this demo.
      </p>
    </section>
  );
}

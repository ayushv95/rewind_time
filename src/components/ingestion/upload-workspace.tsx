"use client";

import { useEffect, useRef, useState } from "react";
import { FilePlus2, LoaderCircle, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FilePreview } from "./file-preview";
import {
  categories,
  type Category,
  type FileResult,
  type IngestionLimits,
  type IngestionResponse,
} from "@/types/ingestion";
import { cn } from "@/lib/utils";
import { AnalysisSave } from "@/components/analysis-save";

interface SelectedFile {
  key: string;
  file: File;
  result?: FileResult;
  categoryOverride?: Category;
}

export function UploadWorkspace({
  limits,
  initialYear,
}: {
  limits: IngestionLimits;
  initialYear: number;
}) {
  const [year, setYear] = useState(initialYear);
  const [files, setFiles] = useState<SelectedFile[]>([]);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const sessionId = useRef<string | null>(null);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);

  function addFiles(incoming: File[]) {
    if (busy || saving) return;
    setError("");
    setNotice("");
    if (incoming.length + files.length > limits.maxFiles) {
      setError(`You can review at most ${limits.maxFiles} files at a time.`);
      return;
    }
    const combined = [...files.map((item) => item.file), ...incoming];
    if (
      combined.reduce((sum, file) => sum + file.size, 0) > limits.maxBatchBytes
    ) {
      setError(
        `Files together must be no larger than ${limits.maxBatchBytes / 1024 / 1024} MB. Remove a file or choose smaller exports.`,
      );
      return;
    }
    const invalid = incoming.find(
      (file) =>
        !/\.(csv|txt|json|pdf)$/i.test(file.name) ||
        !file.size ||
        file.size > limits.maxFileBytes,
    );
    if (invalid) {
      setError(
        `${invalid.name}: choose a nonempty CSV, TXT, JSON, or PDF under ${limits.maxFileBytes / 1024 / 1024} MB. No files from this selection were added.`,
      );
      return;
    }
    setFiles((previous) => [
      ...previous,
      ...incoming.map((file) => ({ key: crypto.randomUUID(), file })),
    ]);
    setNotice(
      `${incoming.length} file(s) added. Process files when you’re ready to review their contents.`,
    );
  }

  async function processFiles() {
    if (!files.length || busy || saving) return;
    setBusy(true);
    setError("");
    setNotice("Uploading and parsing your files. This may take a moment.");
    const abort = new AbortController();
    controller.current = abort;
    const timeout = setTimeout(
      () => abort.abort(),
      limits.timeoutMs * 2 + 5000,
    );
    sessionId.current ??= crypto.randomUUID();
    const form = new FormData();
    form.set("analysisId", sessionId.current);
    form.set("year", String(year));
    files.forEach(({ file }) => form.append("files", file));
    try {
      const response = await fetch("/api/uploads", {
        method: "POST",
        body: form,
        signal: abort.signal,
        cache: "no-store",
      });
      const data: IngestionResponse & { error?: string } =
        await response.json();
      if (!response.ok || !Array.isArray(data.results))
        throw new Error(
          data.error ?? "Files could not be processed. Try again.",
        );
      setFiles((previous) =>
        previous.map((item, index) => {
          const result = data.results.find((result) => result.index === index);
          // A retry failure must not destroy a previously completed preview.
          if (result?.status !== "ready" && item.result?.status === "ready")
            return item;
          if (result?.status === "ready" && item.categoryOverride) {
            const category = item.categoryOverride;
            return {
              ...item,
              result: {
                ...result,
                file: {
                  ...result.file,
                  category,
                  records: result.file.records.map((record) => ({
                    ...record,
                    category,
                  })),
                },
              },
            };
          }
          return { ...item, result };
        }),
      );
      const ready = data.results.filter(
        (result) => result.status === "ready",
      ).length;
      setNotice(
        `Processing finished: ${ready} file(s) ready, ${data.results.length - ready} skipped or unsuccessful. Earlier successful previews are retained if a retry fails.`,
      );
    } catch (caught) {
      setError(
        abort.signal.aborted
          ? "Processing was cancelled or timed out. Existing previews are retained; you can retry."
          : caught instanceof Error
            ? caught.message
            : "The connection failed. Your files remain selected so you can retry.",
      );
      setNotice("");
    } finally {
      clearTimeout(timeout);
      controller.current = null;
      setBusy(false);
    }
  }

  function changeCategory(key: string, category: Category) {
    if (saving || !categories.includes(category)) return;
    setFiles((previous) =>
      previous.map((item) =>
        item.key === key && item.result?.status === "ready"
          ? {
              ...item,
              categoryOverride: category,
              result: {
                ...item.result,
                file: {
                  ...item.result.file,
                  category,
                  records: item.result.file.records.map((record) => ({
                    ...record,
                    category,
                  })),
                },
              },
            }
          : item,
      ),
    );
    setNotice(
      "Category updated for every record in this file. Original source content is unchanged.",
    );
  }

  const readyCount = files.filter(
    (item) => item.result?.status === "ready",
  ).length;
  return (
    <div className="space-y-7">
      <Card className="p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div>
            <p className="eyebrow mb-3 text-primary">01 / Choose your year</p>
            <h2 className="text-xl">What chapter are you looking back on?</h2>
            <p className="mt-3 max-w-lg text-sm leading-7 text-muted-foreground">
              Your year helps flag records outside this period. Undated and
              out-of-year records stay visible for review.
            </p>
          </div>
          <div>
            <label
              htmlFor="review-year"
              className="mb-2 block text-xs text-muted-foreground"
            >
              Year to review
            </label>
            <input
              id="review-year"
              type="number"
              min={1900}
              max={2100}
              value={Number.isNaN(year) ? "" : year}
              disabled={saving || busy || files.some((item) => item.result)}
              onChange={(event) =>
                setYear(
                  event.target.value === "" ? NaN : Number(event.target.value),
                )
              }
              className="min-h-11 w-32 rounded-md border border-border bg-background px-3 disabled:opacity-60"
            />
            <p className="mt-2 max-w-40 text-xs leading-5 text-muted-foreground">
              Clear this session to change the year after processing.
            </p>
          </div>
        </div>
      </Card>
      <section aria-labelledby="upload-heading">
        <p className="eyebrow mb-3 text-primary">02 / Bring your records</p>
        <h2 id="upload-heading" className="mb-5 text-xl">
          A few pieces of your year.
        </h2>
        <div
          onDragOver={(event) => {
            event.preventDefault();
            if (!busy && !saving) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            addFiles(Array.from(event.dataTransfer.files));
          }}
          className={cn(
            "rounded-xl border border-dashed p-7 text-center transition-colors sm:p-10",
            dragging ? "border-primary bg-primary/10" : "border-border bg-card",
          )}
        >
          <Upload
            className="mx-auto mb-4 text-primary"
            size={26}
            aria-hidden="true"
          />
          <p className="mb-2 text-base">
            Drop your files here, or choose them below.
          </p>
          <p
            id="upload-help"
            className="mb-5 text-xs leading-6 text-muted-foreground"
          >
            CSV, TXT, JSON, PDF · {limits.maxFileBytes / 1024 / 1024} MB per
            file · {limits.maxBatchBytes / 1024 / 1024} MB total · up to{" "}
            {limits.maxFiles} files
            <br />
            UTF-8 text exports and text-based PDFs. Maximum{" "}
            {limits.maxRecords.toLocaleString()} records per batch and{" "}
            {limits.maxPdfPages} pages per PDF.
          </p>
          <input
            id="upload-files"
            type="file"
            multiple
            accept=".csv,.txt,.json,.pdf"
            aria-label="Choose records to upload"
            aria-describedby="upload-help"
            disabled={saving || busy}
            className="block w-full min-w-0 text-xs text-muted-foreground file:mr-3 file:min-h-11 file:rounded-md file:border-0 file:bg-primary file:px-4 file:text-sm file:text-primary-foreground sm:mx-auto sm:max-w-md"
            onChange={(event) => {
              addFiles(Array.from(event.target.files ?? []));
              event.target.value = "";
            }}
          />
        </div>
        <p className="mt-4 text-xs leading-6 text-muted-foreground">
          Files are sent to this application’s server for temporary processing,
          then held only in this page’s memory. Previewing alone does not save
          records to a database or send them to AI. Saving an analysis and AI
          interpretation each require a separate acknowledgement. Use Clear
          session when finished. Refreshing this page discards the preview.
        </p>
      </section>
      {files.length > 0 && (
        <section aria-labelledby="selected-heading">
          <h2 id="selected-heading" className="mb-4 text-lg">
            Selected files ({files.length})
          </h2>
          <ul className="divide-y divide-border rounded-xl border border-border bg-card px-4">
            {files.map((item) => (
              <li
                key={item.key}
                className="flex items-start justify-between gap-4 py-4"
              >
                <div className="min-w-0">
                  <p className="break-all text-sm">{item.file.name}</p>
                  <p className="mt-1 text-xs leading-6 text-muted-foreground">
                    {(item.file.size / 1024).toFixed(1)} KB ·{" "}
                    {busy
                      ? "Processing batch…"
                      : item.result?.status === "ready"
                        ? "Ready for review"
                        : item.result?.status === "duplicate"
                          ? "Duplicate file skipped"
                          : item.result?.status === "error"
                            ? "Needs attention"
                            : "Queued"}
                  </p>
                  {item.result && item.result.status !== "ready" && (
                    <p className="mt-2 text-xs leading-6 text-primary">
                      {item.result.error}
                    </p>
                  )}
                </div>
                <Button
                  variant="ghost"
                  disabled={saving || busy}
                  aria-label={`Remove ${item.file.name}`}
                  onClick={() => {
                    setFiles((previous) =>
                      previous.filter((file) => file.key !== item.key),
                    );
                    setNotice(
                      "File removed. Process remaining files to refresh duplicate checks; existing previews are retained.",
                    );
                  }}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="flex flex-wrap gap-3">
        <Button
          disabled={
            saving ||
            busy ||
            !files.length ||
            !Number.isInteger(year) ||
            year < 1900 ||
            year > 2100
          }
          onClick={processFiles}
        >
          {busy ? <LoaderCircle className="animate-spin" /> : <FilePlus2 />}
          {busy
            ? "Processing files…"
            : readyCount
              ? "Reprocess selected files"
              : "Process files"}
        </Button>
        {busy && (
          <Button variant="outline" onClick={() => controller.current?.abort()}>
            Cancel
          </Button>
        )}
        <Button
          variant="outline"
          disabled={saving || busy || !files.length}
          onClick={() => {
            setFiles([]);
            setNotice(
              "Session cleared. No uploaded records remain in this page.",
            );
            setError("");
            sessionId.current = null;
          }}
        >
          Clear session
        </Button>
      </div>
      <p role="status" className="text-sm leading-7 text-muted-foreground">
        {notice}
      </p>
      {error && (
        <p
          role="alert"
          className="rounded-md border border-primary/40 bg-primary/5 p-4 text-sm leading-7"
        >
          {error}
        </p>
      )}
      {readyCount > 0 && (
        <section aria-labelledby="preview-heading" className="space-y-5">
          <div>
            <p className="eyebrow mb-3 text-primary">
              03 / Review what came through
            </p>
            <h2 id="preview-heading" className="editorial text-4xl">
              Your records, before interpretation.
            </h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              Inspect the source, check the dates, and correct the category.
              This is extracted data, not an AI analysis.
            </p>
          </div>
          {files.map(
            (item) =>
              item.result?.status === "ready" && (
                <FilePreview
                  key={item.key}
                  file={item.result.file}
                  year={year}
                  disabled={saving || busy}
                  onCategoryChange={(category) =>
                    changeCategory(item.key, category)
                  }
                />
              ),
          )}
          <AnalysisSave
            key={JSON.stringify(
              files.map((item) => [item.key, item.categoryOverride]),
            )}
            onBusyChange={setSaving}
            year={year}
            disabled={saving || busy}
            files={files
              .filter((item) => item.result?.status === "ready")
              .map((item) => ({
                file: item.file,
                category: item.categoryOverride ?? null,
              }))}
            guestFiles={files.flatMap((item) =>
              item.result?.status === "ready" ? [item.result.file] : [],
            )}
          />
        </section>
      )}
    </div>
  );
}

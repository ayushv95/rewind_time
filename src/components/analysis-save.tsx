"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "./auth-provider";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import type { Category } from "@/types/ingestion";
import type { ParsedFile } from "@/types/ingestion";
import type { AnalysisSnapshot } from "@/types/analysis";
import { buildAggregates } from "@/lib/analysis/aggregate";
import { AnalysisDashboard } from "./analysis/dashboard";

export function AnalysisSave({
  year,
  files,
  disabled,
  onBusyChange,
  guestFiles,
}: {
  year: number;
  files: { file: File; category: Category | null }[];
  disabled: boolean;
  onBusyChange: (busy: boolean) => void;
  guestFiles: ParsedFile[];
}) {
  const { session, loading } = useAuth();
  const router = useRouter();
  const [title, setTitle] = useState(`My ${year} reflection`),
    [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const [guestSnapshot, setGuestSnapshot] = useState<AnalysisSnapshot | null>(
    null,
  );
  const requestId = useRef<string | null>(null);
  return (
    <Card className="space-y-5 p-6">
      <h3 className="editorial text-3xl">Ready to understand your year?</h3>
      <p className="leading-7 text-muted-foreground">
        Get one free Gemini review from these reviewed sources. Save it to a
        private account only if you want to keep it or make more reviews.
      </p>
      {loading ? (
        <p role="status">Checking account…</p>
      ) : !session ? (
        <p>No account is needed for your first review.</p>
      ) : (
        <p className="text-sm text-muted-foreground">
          Private workspace · {session.user.email}
        </p>
      )}
      <label className="block">
        Review title
        <input
          className="form-control mt-2"
          value={title}
          maxLength={120}
          disabled={busy}
          onChange={(event) => {
            setTitle(event.target.value);
            requestId.current = null;
          }}
        />
      </label>
      <label className="flex min-h-11 items-start gap-3 leading-7">
        <input
          type="checkbox"
          checked={consent}
          disabled={busy}
          onChange={(event) => setConsent(event.target.checked)}
          className="mt-2 size-5 shrink-0"
        />
        I understand that these records and category choices will be saved to my
        private account. Raw uploads are processed temporarily; I can delete the
        saved analysis.
      </label>
      <Button
        disabled={
          disabled || busy || !consent || !title.trim() || !files.length
        }
        onClick={async () => {
          if (!session) {
            const used = window.localStorage.getItem(
              "rewind_time_guest_review",
            );
            if (!used && guestFiles.length) {
              const now = new Date().toISOString();
              const id = crypto.randomUUID();
              const filesForReview = guestFiles.map((file) => ({
                ...file,
                analysisId: id,
                records: file.records.map((record) => ({
                  ...record,
                  analysisId: id,
                })),
              }));
              const guest: AnalysisSnapshot = {
                id,
                title: `Guest review for ${year}`,
                year,
                files: filesForReview,
                data: buildAggregates(filesForReview, year),
                interpretation: null,
                status: "ready",
                error: null,
                createdAt: now,
                updatedAt: now,
                mode: "private",
                attempts: 0,
                model: null,
              };
              setGuestSnapshot(guest);
              setMessage(
                "Generating your one-time free Gemini review. It will remain in this browser and will not be saved to Supabase.",
              );
              const response = await fetch("/api/guest/interpret", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(guest),
              });
              const result = await response.json();
              if (response.ok) {
                window.localStorage.setItem("rewind_time_guest_review", "used");
                setGuestSnapshot(result);
              } else
                setMessage(
                  result.error ??
                    "Gemini could not complete the free review. Your deterministic calculations remain available.",
                );
            } else {
              window.open("/account", "_blank", "noopener,noreferrer");
              setMessage(
                "Your one-time guest review has already been used. Sign in to save another analysis.",
              );
            }
            return;
          }
          setBusy(true);
          onBusyChange(true);
          setMessage(
            "Validating original files, building monthly calculations, and saving private records…",
          );
          requestId.current ??= crypto.randomUUID();
          const form = new FormData();
          form.set("requestId", requestId.current);
          form.set("year", String(year));
          form.set("title", title);
          form.set("storageConsent", "true");
          form.set(
            "categories",
            JSON.stringify(files.map((file) => file.category)),
          );
          files.forEach(({ file }) => form.append("files", file));
          try {
            const response = await fetch("/api/analyses", {
              method: "POST",
              headers: { Authorization: `Bearer ${session.access_token}` },
              body: form,
            });
            const result = await response.json();
            if (!response.ok)
              throw new Error(result.error ?? "Could not save the analysis.");
            router.push(`/analyses/${result.id}`);
          } catch (error) {
            setMessage(
              error instanceof Error
                ? error.message
                : "Network unavailable. Your preview is preserved.",
            );
          } finally {
            setBusy(false);
            onBusyChange(false);
          }
        }}
      >
        {busy
          ? "Saving your year…"
          : session
            ? "Analyze my year"
            : "Review my year free"}
      </Button>
      <p role="status" className="text-sm leading-7 text-muted-foreground">
        {message}
      </p>
      {guestSnapshot && (
        <div className="border-t border-border pt-6">
          <p className="mb-4 text-sm text-primary">
            Guest review · deterministic calculations only
          </p>
          <AnalysisDashboard snapshot={guestSnapshot} section="overview" />
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/account" target="_blank" rel="noreferrer">
                Save this review
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/account" target="_blank" rel="noreferrer">
                Make more reviews
              </Link>
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}

"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "./auth-provider";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import type { Category } from "@/types/ingestion";

export function AnalysisSave({
  year,
  files,
  disabled,
  onBusyChange,
}: {
  year: number;
  files: { file: File; category: Category | null }[];
  disabled: boolean;
  onBusyChange: (busy: boolean) => void;
}) {
  const { session, loading, error } = useAuth();
  const router = useRouter();
  const [title, setTitle] = useState(`My ${year} reflection`),
    [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const requestId = useRef<string | null>(null);
  return (
    <Card className="space-y-5 p-6">
      <h3 className="editorial text-3xl">Ready to understand your year?</h3>
      <p className="leading-7 text-muted-foreground">
        Save these reviewed sources privately to build verified calculations.
        Sending excerpts to Gemini is a separate choice on the next screen.
      </p>
      {loading ? (
        <p role="status">Checking account…</p>
      ) : !session ? (
        <p>
          {error ?? "Sign in to save your analysis."}{" "}
          <Link
            href="/account"
            target="_blank"
            rel="noreferrer"
            className="text-primary underline"
          >
            Open account in a new tab
          </Link>
        </p>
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
            window.open("/account", "_blank", "noopener,noreferrer");
            setMessage(
              "Sign in in the account tab, then return here and click Analyze my year again.",
            );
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
            : "Sign in to analyze"}
      </Button>
      <p role="status" className="text-sm leading-7 text-muted-foreground">
        {message}
      </p>
    </Card>
  );
}

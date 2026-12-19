"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AnalysisSnapshot } from "@/types/analysis";
import { useAuth } from "@/components/auth-provider";
import { AnalysisShell } from "./shell";
import { AnalysisDashboard } from "./dashboard";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function PrivateWorkspace(props: { id: string; section: string }) {
  const { session } = useAuth();
  return (
    <PrivateContent
      key={`${props.id}:${session?.user.id ?? "signed-out"}`}
      {...props}
    />
  );
}

function PrivateContent({ id, section }: { id: string; section: string }) {
  const { session, loading: authLoading, error: authError } = useAuth();
  const router = useRouter();
  const [snapshot, setSnapshot] = useState<AnalysisSnapshot | null>(null),
    [error, setError] = useState("");
  const [loadingAnalysis, setLoadingAnalysis] = useState(true);
  const [busy, setBusy] = useState(false),
    [consent, setConsent] = useState(false),
    [stage, setStage] = useState("");
  const load = useCallback(
    async (preserveError = false) => {
      if (!session) return;
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 15000);
      try {
        const response = await fetch(`/api/analyses/${id}`, {
          headers: { Authorization: `Bearer ${session.access_token}` },
          cache: "no-store",
          signal: controller.signal,
        });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error);
        setSnapshot(body);
        if (!preserveError) setError("");
      } catch (error) {
        setError(
          error instanceof DOMException && error.name === "AbortError"
            ? "The saved analysis took too long to load. Check your connection and retry."
            : error instanceof Error
              ? error.message
              : "Your saved analysis could not be loaded. Retry when connected.",
        );
      } finally {
        window.clearTimeout(timeout);
        setLoadingAnalysis(false);
      }
    },
    [id, session],
  );
  useEffect(() => {
    // load updates state only after its network promise settles, never on mount synchronously.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);
  useEffect(() => {
    if (snapshot?.status !== "analyzing") return;
    const timer = setInterval(() => {
      void load();
    }, 4000);
    return () => clearInterval(timer);
  }, [snapshot?.status, load]);
  useEffect(() => {
    document.querySelector<HTMLElement>("main h1")?.focus();
  }, [section]);
  if (authLoading)
    return (
      <main id="main-content" className="p-10" role="status">
        Checking your session…
      </main>
    );
  if (!session)
    return (
      <main
        id="main-content"
        className="mx-auto max-w-2xl space-y-5 px-6 py-20"
      >
        <h1 className="editorial text-4xl">Your reflection is private.</h1>
        <p>{authError ?? "Sign in to open this analysis."}</p>
        <Button asChild>
          <Link href="/account">Open account</Link>
        </Button>
      </main>
    );
  if (!snapshot)
    return (
      <main id="main-content" className="space-y-5 p-10">
        <p role={error ? "alert" : "status"}>
          {error ||
            (loadingAnalysis
              ? "Loading your saved records…"
              : "Your saved analysis is not available yet.")}
        </p>
        <Button variant="outline" onClick={() => void load()}>
          Retry
        </Button>
      </main>
    );
  return (
    <AnalysisShell
      base={`/analyses/${id}`}
      year={snapshot.year}
      title={snapshot.title}
      demo={false}
      status={snapshot.status}
    >
      {error && (
        <p role="alert" className="mb-6 rounded-md border border-border p-5">
          {error}
        </p>
      )}
      {section === "overview" && (
        <Card className="mb-10 space-y-4 p-5 sm:p-7">
          <h2 className="text-xl">
            {snapshot.status === "complete"
              ? "Interpretation saved"
              : snapshot.status === "analyzing"
                ? "Interpreting your evidence"
                : "Your evidence is ready"}
          </h2>
          <ol className="grid gap-3 text-sm text-muted-foreground sm:grid-cols-3">
            <li>✓ Files validated and records saved</li>
            <li>✓ Monthly calculations and evidence mapped</li>
            <li>
              {snapshot.status === "complete"
                ? "✓ Conclusions validated and saved"
                : snapshot.status === "analyzing"
                  ? "Current: AI interpretation and validation"
                  : "Pending: AI interpretation"}
            </li>
          </ol>
          {snapshot.status !== "complete" && (
            <>
              <p className="analysis-copy text-muted-foreground">
                Gemini receives bounded excerpts and aggregates from these
                records. Provider data-use terms vary by tier and region; unpaid
                processing may be used to improve Google products. Do not send
                sensitive information without reviewing the applicable terms.
              </p>
              <a
                href="https://ai.google.dev/gemini-api/terms"
                target="_blank"
                rel="noreferrer"
                className="inline-block min-h-11 py-3 text-primary underline"
              >
                Review Gemini data-use terms
              </a>
              <label className="flex items-start gap-3 leading-7">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(event) => setConsent(event.target.checked)}
                  className="mt-2 size-5 shrink-0"
                />
                I have reviewed the data-use notice and agree to send these
                excerpts and calculations to Gemini for interpretation.
              </label>
              <Button
                disabled={
                  !consent ||
                  busy ||
                  snapshot.status === "analyzing" ||
                  snapshot.attempts >= 3 ||
                  !snapshot.data.includedIds.length
                }
                onClick={async () => {
                  setBusy(true);
                  setStage(
                    "Asking Gemini to interpret the evidence, then validating its conclusions…",
                  );
                  setError("");
                  try {
                    const response = await fetch(
                      `/api/analyses/${id}/interpret`,
                      {
                        method: "POST",
                        headers: {
                          Authorization: `Bearer ${session.access_token}`,
                          "Content-Type": "application/json",
                        },
                        body: JSON.stringify({ aiConsent: true }),
                      },
                    );
                    const body = await response.json();
                    if (!response.ok) throw new Error(body.error);
                    setSnapshot(body);
                  } catch (error) {
                    setError(
                      error instanceof Error
                        ? error.message
                        : "Network interrupted. Refresh to inspect the saved processing state.",
                    );
                  } finally {
                    setBusy(false);
                    setStage("");
                    await load(true);
                  }
                }}
              >
                {busy || snapshot.status === "analyzing"
                  ? "Interpreting…"
                  : snapshot.attempts
                    ? "Retry interpretation"
                    : "Generate evidence-backed insights"}
              </Button>
              <p
                role="status"
                className="text-sm leading-7 text-muted-foreground"
              >
                {stage ||
                  snapshot.error ||
                  "No percentage is shown because completion time is unknown. You can leave and return to this saved analysis."}
              </p>
              {snapshot.attempts >= 3 && (
                <p className="text-sm text-muted-foreground">
                  The three-attempt limit has been reached. Your source data and
                  calculations remain available.
                </p>
              )}
            </>
          )}
          {snapshot.status === "complete" && (
            <p className="analysis-copy text-muted-foreground">
              This saved result is reused; reopening it makes no AI call. All
              insights remain private. Challenges and corrections arrive in
              Phase 4.
            </p>
          )}
        </Card>
      )}
      <AnalysisDashboard snapshot={snapshot} section={section} />
      <details className="mt-12 border-t border-border pt-6">
        <summary className="cursor-pointer py-3 text-muted-foreground">
          Private data controls
        </summary>
        <p className="my-4 leading-7 text-muted-foreground">
          Deleting removes the saved analysis, extracted records, calculations,
          and findings. Raw uploaded files were never stored.
        </p>
        <Button
          variant="outline"
          onClick={async () => {
            if (
              !window.confirm(
                "Delete this analysis and all associated saved records, calculations, and findings? This cannot be undone.",
              )
            )
              return;
            try {
              const response = await fetch(`/api/analyses/${id}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${session.access_token}` },
              });
              if (response.ok) router.push("/analyses");
              else setError("Deletion did not complete. Please retry.");
            } catch {
              setError(
                "Connection interrupted. Deletion could not be confirmed. Refresh before retrying.",
              );
            }
          }}
        >
          Delete analysis
        </Button>
      </details>
    </AnalysisShell>
  );
}

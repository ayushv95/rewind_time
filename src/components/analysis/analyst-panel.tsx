"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { AnalysisSnapshot } from "@/types/analysis";
import type { AnalystMessage } from "@/types/workflow";

export function AnalystPanel({
  snapshot,
  guest = false,
}: {
  snapshot: AnalysisSnapshot;
  guest?: boolean;
}) {
  const { session } = useAuth();
  const token = session?.access_token;
  const [messages, setMessages] = useState<AnalystMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (guest || !token) return;
    const controller = new AbortController();
    void fetch(`/api/analyses/${snapshot.id}/chat`, {
      signal: controller.signal,
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok)
          throw new Error(body.error ?? "Conversation history could not load.");
        if (!controller.signal.aborted) setMessages(body.messages ?? []);
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setError(
            error instanceof Error
              ? error.message
              : "Conversation history could not load.",
          );
      });
    return () => controller.abort();
  }, [snapshot.id, token, guest]);
  return (
    <section className="space-y-6" aria-label="Year chat">
      <div>
        <h2 className="editorial chapter-heading mt-4">
          Ask about your whole year.
        </h2>
        <p className="analysis-copy mt-5 text-muted-foreground">
          Ask Gemini about activities, patterns, or specific months. Counts are
          calculated from your uploaded records; missing details stay unknown.
        </p>
      </div>
      <Card className="space-y-5 p-5 sm:p-7">
        <div
          className="max-h-[480px] space-y-4 overflow-auto"
          role="log"
          aria-live="polite"
          aria-label="Conversation"
        >
          {messages.length === 0 && (
            <p className="text-muted-foreground">
              Try “How many days did I have interviews?” or “What changed over
              the year?”
            </p>
          )}
          {messages.map((message) => (
            <div
              key={message.id}
              className={
                message.role === "user"
                  ? "ml-4 rounded-md bg-accent p-4 sm:ml-8"
                  : "mr-4 rounded-md border border-border p-4 sm:mr-8"
              }
            >
              <p className="text-xs text-muted-foreground">
                {message.role === "user" ? "You" : "Gemini"}
              </p>
              <p className="mt-2 whitespace-pre-wrap leading-7">
                {message.content}
              </p>
            </div>
          ))}
        </div>
        <form
          className="flex flex-col gap-3 sm:flex-row"
          onSubmit={async (event) => {
            event.preventDefault();
            const submitted = question.trim();
            if (busy || submitted.length < 2) return;
            setBusy(true);
            setError("");
            try {
              const response = await fetch(
                guest ? "/api/guest/chat" : `/api/analyses/${snapshot.id}/chat`,
                {
                  method: "POST",
                  signal: AbortSignal.timeout(55000),
                  headers: {
                    "Content-Type": "application/json",
                    ...(!guest
                      ? { Authorization: `Bearer ${token ?? ""}` }
                      : {}),
                  },
                  body: JSON.stringify(
                    guest
                      ? {
                          question: submitted,
                          snapshot: {
                            id: snapshot.id,
                            title: snapshot.title,
                            year: snapshot.year,
                            files: snapshot.files,
                          },
                          history: messages
                            .slice(-10)
                            .map(({ role, content }) => ({ role, content })),
                        }
                      : { question: submitted },
                  ),
                },
              );
              const body = await response.json();
              if (!response.ok)
                throw new Error(body.error ?? "Question failed. Please retry.");
              setMessages((previous) => [
                ...previous,
                {
                  id: crypto.randomUUID(),
                  role: "user",
                  content: submitted,
                  evidenceIds: [],
                  evidenceLevel: "INSUFFICIENT",
                  createdAt: new Date().toISOString(),
                },
                body.answer,
              ]);
              setQuestion("");
            } catch (error) {
              setError(
                error instanceof Error && error.name !== "TimeoutError"
                  ? error.message
                  : "The answer took too long. Your review is safe; please retry.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <input
            aria-label="Ask about your year"
            className="form-control"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            maxLength={1000}
            disabled={busy}
            placeholder="Ask anything about your uploaded year…"
          />
          <Button type="submit" disabled={busy || question.trim().length < 2}>
            {busy ? "Thinking…" : "Ask Gemini"}
          </Button>
        </form>
        {busy && (
          <p role="status">Checking your records and preparing an answer…</p>
        )}
        {error && <p role="alert">{error}</p>}
      </Card>
    </section>
  );
}

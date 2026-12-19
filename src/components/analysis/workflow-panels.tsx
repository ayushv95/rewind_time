"use client";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import type { AnalysisSnapshot } from "@/types/analysis";
import type {
  AnalystMessage,
  NextYearPlan,
  StorySnapshot,
} from "@/types/workflow";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

function usePrivateFetch(id: string) {
  const { session } = useAuth();
  return useCallback(
    async (path: string, init?: RequestInit) =>
      fetch(`/api/analyses/${id}/${path}`, {
        ...init,
        headers: {
          Authorization: `Bearer ${session?.access_token ?? ""}`,
          "Content-Type": "application/json",
          ...(init?.headers ?? {}),
        },
      }),
    [id, session?.access_token],
  );
}
export function AnalystPanel({ snapshot }: { snapshot: AnalysisSnapshot }) {
  const request = usePrivateFetch(snapshot.id);
  const [messages, setMessages] = useState<AnalystMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    void request("chat")
      .then((r) => r.json())
      .then((b) => setMessages(b.messages ?? []))
      .catch(() => setError("Conversation history could not load."));
  }, [request]);
  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow text-primary">
          Phase 4 / Evidence-grounded questions
        </p>
        <h1 tabIndex={-1} className="editorial chapter-heading mt-4">
          Ask about the year.
        </h1>
        <p className="analysis-copy mt-5 text-muted-foreground">
          Answers use cited insights from this saved analysis. User context and
          source evidence remain distinct.
        </p>
      </div>
      <Card className="space-y-5 p-5 sm:p-7">
        <div
          className="max-h-[480px] space-y-4 overflow-auto"
          aria-live="polite"
        >
          {messages.length === 0 && (
            <p className="text-muted-foreground">
              Ask which patterns, months, or categories deserve a closer look.
            </p>
          )}
          {messages.map((m) => (
            <div
              key={m.id}
              className={
                m.role === "user"
                  ? "ml-8 rounded-md bg-accent p-4"
                  : "mr-8 rounded-md border border-border p-4"
              }
            >
              <p className="text-xs text-muted-foreground">
                {m.role === "user"
                  ? "You"
                  : `Evidence answer · ${m.evidenceLevel}`}
              </p>
              <p className="mt-2 leading-7">{m.content}</p>
              {m.evidenceIds.length > 0 && (
                <p className="mt-2 text-xs text-primary">
                  Citations: {m.evidenceIds.join(", ")}
                </p>
              )}
            </div>
          ))}
        </div>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!question.trim()) return;
            setError("");
            const result = await request("chat", {
              method: "POST",
              body: JSON.stringify({ question }),
            });
            const body = await result.json();
            if (!result.ok) setError(body.error ?? "Question failed.");
            else {
              setMessages((previous) => [
                ...previous,
                {
                  id: crypto.randomUUID(),
                  role: "user",
                  content: question,
                  evidenceIds: [],
                  evidenceLevel: "INSUFFICIENT",
                  createdAt: new Date().toISOString(),
                },
                body.answer,
              ]);
              setQuestion("");
            }
          }}
          className="flex gap-3"
        >
          <input
            aria-label="Ask about your year"
            className="form-control"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={1000}
            placeholder="What changed over the year?"
          />
          <Button type="submit">Ask</Button>
        </form>
        {error && <p role="alert">{error}</p>}
      </Card>
      <CorrectionForm snapshot={snapshot} request={request} />
    </div>
  );
}
function CorrectionForm({
  snapshot,
  request,
}: {
  snapshot: AnalysisSnapshot;
  request: ReturnType<typeof usePrivateFetch>;
}) {
  const [insightId, setInsightId] = useState(
    snapshot.interpretation?.insights[0]?.id ?? "",
  );
  const [content, setContent] = useState("");
  const [notice, setNotice] = useState("");
  return (
    <Card className="space-y-4 p-5 sm:p-7">
      <h2 className="editorial text-3xl">Challenge an interpretation</h2>
      <p className="text-sm leading-7 text-muted-foreground">
        Your context is stored separately and never rewrites the original
        records.
      </p>
      <select
        className="form-control"
        value={insightId}
        onChange={(e) => setInsightId(e.target.value)}
      >
        {snapshot.interpretation?.insights.map((i) => (
          <option key={i.id} value={i.id}>
            {i.title}
          </option>
        ))}
      </select>
      <textarea
        className="form-control min-h-28"
        value={content}
        onChange={(e) => setContent(e.target.value)}
        maxLength={3000}
        placeholder="Add missing context or explain what seems inaccurate."
      />
      <Button
        disabled={!content.trim()}
        onClick={async () => {
          const r = await request("corrections", {
            method: "POST",
            body: JSON.stringify({ insightId, content }),
          });
          setNotice(
            r.ok
              ? "Context saved for reconsideration."
              : "Context could not be saved.",
          );
          if (r.ok) setContent("");
        }}
      >
        {"Save context"}
      </Button>
      {notice && <p role="status">{notice}</p>}
    </Card>
  );
}
export function PlanPanel({ snapshot }: { snapshot: AnalysisSnapshot }) {
  const request = usePrivateFetch(snapshot.id);
  const [plan, setPlan] = useState<NextYearPlan | null>(null);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    void request("plan")
      .then((r) => r.json())
      .then((b) => setPlan(b.plan));
  }, [request]);
  return (
    <div className="space-y-6">
      <p className="eyebrow text-primary">Phase 5 / Editable next-year plan</p>
      <h1 tabIndex={-1} className="editorial chapter-heading">
        Make room for what matters.
      </h1>
      <p className="analysis-copy text-muted-foreground">
        Suggestions link back to supported observations. Accept, edit, or remove
        them before treating anything as a commitment.
      </p>
      {!plan && (
        <Button
          onClick={async () => {
            const r = await request("plan", { method: "POST", body: "{}" });
            const b = await r.json();
            if (r.ok) setPlan(b.plan);
            else setNotice(b.error ?? "Plan unavailable.");
          }}
        >
          Generate evidence-linked plan
        </Button>
      )}
      {plan && (
        <Card className="space-y-6 p-5 sm:p-7">
          <div>
            <h2 className="editorial text-3xl">Lessons</h2>
            {plan.lessons.map((x) => (
              <p className="mt-3" key={x}>
                {x}
              </p>
            ))}
          </div>
          <div>
            <h2 className="editorial text-3xl">Suggested priorities</h2>
            {plan.goals.map((goal) => (
              <label
                className="mt-4 block rounded-md border border-border p-4"
                key={goal.id}
              >
                <input
                  type="checkbox"
                  className="mr-3 size-5 align-middle"
                  checked={goal.status === "accepted"}
                  onChange={(e) =>
                    setPlan({
                      ...plan,
                      goals: plan.goals.map((g) =>
                        g.id === goal.id
                          ? {
                              ...g,
                              status: e.target.checked
                                ? "accepted"
                                : "suggested",
                            }
                          : g,
                      ),
                    })
                  }
                />
                <span>{goal.title}</span>
                <span className="mt-2 block text-sm text-muted-foreground">
                  {goal.outcome} · {goal.quarter} · supports{" "}
                  {goal.insightIds.join(", ")}
                </span>
              </label>
            ))}
          </div>
          <Button
            onClick={async () => {
              const r = await request("plan", {
                method: "POST",
                body: JSON.stringify({ plan }),
              });
              setNotice(r.ok ? "Plan saved." : "Plan could not be saved.");
            }}
          >
            Save edited plan
          </Button>
          {notice && <p role="status">{notice}</p>}
        </Card>
      )}
    </div>
  );
}
export function StoryPanel({ snapshot }: { snapshot: AnalysisSnapshot }) {
  const request = usePrivateFetch(snapshot.id);
  const [story, setStory] = useState<StorySnapshot | null>(null);
  const [shareUrl, setShareUrl] = useState("");
  const [notice, setNotice] = useState("");
  return (
    <div className="space-y-6">
      <p className="eyebrow text-primary">Phase 5 / Privacy-aware story</p>
      <h1 tabIndex={-1} className="editorial chapter-heading">
        A story you choose to share.
      </h1>
      <p className="analysis-copy text-muted-foreground">
        Only the server-created allowlist enters the share snapshot. Private
        source records and internal evidence details stay out.
      </p>
      {!story && (
        <Button
          onClick={async () => {
            const r = await request("story", { method: "POST", body: "{}" });
            const b = await r.json();
            if (r.ok) {
              setStory(b.story);
              setShareUrl(b.shareUrl);
            } else setNotice(b.error ?? "Story unavailable.");
          }}
        >
          Create private preview
        </Button>
      )}
      {story && (
        <Card className="space-y-7 p-5 sm:p-8">
          <p className="text-sm text-muted-foreground">{story.subtitle}</p>
          {story.chapters.map((c) => (
            <article className="border-t border-border pt-5" key={c.id}>
              <h2 className="editorial text-3xl">{c.heading}</h2>
              <p className="analysis-copy mt-3">{c.narrative}</p>
            </article>
          ))}
          <p className="break-all rounded-md bg-accent p-4 text-sm">
            Share URL: {shareUrl}
          </p>
          <Button
            variant="outline"
            onClick={async () => {
              const r = await request("story/revoke", {
                method: "POST",
                body: "{}",
              });
              setNotice(
                r.ok ? "Share link revoked." : "Could not revoke link.",
              );
            }}
          >
            {"Revoke share link"}
          </Button>
          {notice && <p role="status">{notice}</p>}
        </Card>
      )}
    </div>
  );
}

export function DemoWorkflowPanel({
  snapshot,
  section,
}: {
  snapshot: AnalysisSnapshot;
  section: string;
}) {
  const [challenged, setChallenged] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const insight = snapshot.interpretation?.insights.find(
    (i) => i.evidenceLevel !== "INSUFFICIENT",
  );
  if (section === "analyst")
    return (
      <div className="space-y-6">
        <p className="eyebrow text-primary">Synthetic demo · Analyst</p>
        <h1 tabIndex={-1} className="editorial chapter-heading">
          Ask the fictional year.
        </h1>
        <Card className="space-y-5 p-6">
          <p className="text-sm text-muted-foreground">
            Fixture answer · evidence-backed demonstration
          </p>
          <p>
            Across the selected records,{" "}
            {insight?.title ?? "the available observations"}. The demo cannot
            establish motivations or anything outside these fictional exports.
          </p>
          {insight && (
            <p className="text-xs text-primary">
              Citations: {insight.evidenceIds.join(", ")}
            </p>
          )}
          <Button onClick={() => setChallenged(true)}>
            Challenge this conclusion
          </Button>
          {challenged && (
            <p role="status">
              Challenge recorded in this demo. In a private analysis, your
              context is saved separately for reconsideration.
            </p>
          )}
        </Card>
      </div>
    );
  if (section === "next-year")
    return (
      <div className="space-y-6">
        <p className="eyebrow text-primary">Synthetic demo · Next year</p>
        <h1 tabIndex={-1} className="editorial chapter-heading">
          A small, evidence-linked plan.
        </h1>
        <Card className="space-y-5 p-6">
          <h2 className="editorial text-3xl">Suggested priority</h2>
          <p>
            Keep a monthly record for{" "}
            {insight?.category ?? "the categories you care about"} so future
            reflection has clearer evidence.
          </p>
          <p className="text-sm text-muted-foreground">
            Supports: {insight?.id ?? "none"}. This fixture suggestion is not a
            commitment.
          </p>
          <Button onClick={() => setAccepted(true)}>
            {accepted
              ? "Priority accepted for this demo"
              : "Accept demo priority"}
          </Button>
        </Card>
      </div>
    );
  return (
    <div className="space-y-6">
      <p className="eyebrow text-primary">Synthetic demo · Story preview</p>
      <h1 tabIndex={-1} className="editorial chapter-heading">
        A share preview with privacy in view.
      </h1>
      <Card className="space-y-5 p-6">
        <h2 className="editorial text-3xl">
          A year seen through selected moments
        </h2>
        <p>
          {snapshot.data.aggregates.find((a) => a.id === "agg_records")
            ?.value ?? 0}{" "}
          dated records contribute to this fictional review. Private source
          details are excluded from this preview.
        </p>
        <Button variant="outline">Preview fictional public story</Button>
      </Card>
    </div>
  );
}

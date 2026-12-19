"use client";
import { useState } from "react";
import type { AnalysisSnapshot, Insight } from "@/types/analysis";
import { categories } from "@/types/ingestion";
import { Card } from "@/components/ui/card";
import { EvidenceBadge, EvidenceDrawer } from "./evidence";
import { ActivityChart } from "./chart";
import { DemoPreview } from "@/components/ingestion/demo-preview";
import { AnalystPanel, DemoWorkflowPanel, PlanPanel, StoryPanel } from "./workflow-panels";

function InsightCard({
  insight,
  snapshot,
}: {
  insight: Insight;
  snapshot: AnalysisSnapshot;
}) {
  return (
    <Card className="flex min-w-0 flex-col gap-5 p-5 sm:p-7">
      <p className="text-sm text-muted-foreground">
        {insight.category} · {insight.periodStart} – {insight.periodEnd}
      </p>
      <EvidenceBadge level={insight.evidenceLevel} />
      <h3 className="editorial text-2xl leading-tight sm:text-3xl">
        {insight.title}
      </h3>
      <p className="analysis-copy">{insight.explanation}</p>
      <p className="analysis-copy text-muted-foreground">
        <span className="text-foreground">What this cannot establish:</span>{" "}
        {insight.limitations}
      </p>
      <div className="mt-auto">
        <EvidenceDrawer
          snapshot={snapshot}
          ids={insight.evidenceIds}
          title={insight.title}
        />
      </div>
    </Card>
  );
}

export function AnalysisDashboard({
  snapshot,
  section = "overview",
}: {
  snapshot: AnalysisSnapshot;
  section?: string;
}) {
  const [month, setMonth] = useState(1),
    [category, setCategory] = useState("all"),
    [level, setLevel] = useState("all"),
    [monthFilter, setMonthFilter] = useState("all");
  const insights = snapshot.interpretation?.insights ?? [];
  const totals = snapshot.data.aggregates.filter((item) =>
    ["agg_records", "agg_coverage", "agg_files"].includes(item.id),
  );
  const monthName = (value: number) =>
    new Date(Date.UTC(snapshot.year, value - 1)).toLocaleString("en", {
      month: "long",
      timeZone: "UTC",
    });
  if (!["overview", "timeline", "insights"].includes(section)) {
    if (snapshot.mode === "demo") return <DemoWorkflowPanel snapshot={snapshot} section={section} />;
    if (snapshot.mode === "private" && section === "analyst")
      return <AnalystPanel snapshot={snapshot} />;
    if (snapshot.mode === "private" && section === "next-year")
      return <PlanPanel snapshot={snapshot} />;
    if (snapshot.mode === "private" && section === "story")
      return <StoryPanel snapshot={snapshot} />;
    return (
      <div className="max-w-2xl">
        <p className="eyebrow text-primary">Your next chapter</p>
        <h1 className="editorial chapter-heading mt-5">
          {section === "analyst"
            ? "A conversation comes next."
            : section === "next-year"
              ? "Room for an intentional plan."
              : "A story you choose to share."}
        </h1>
        <p className="analysis-copy mt-6 text-muted-foreground">
          {section === "analyst"
            ? "Questions, challenges, and corrections arrive in Phase 4. Your current analysis and evidence remain available in Overview, Timeline, and Insights."
            : "Planning and story creation arrive in Phase 5. Nothing is published or shared from this workspace."}
        </p>
      </div>
    );
  }
  return (
    <div className="space-y-10">
      <header>
        <p className="eyebrow mb-4 text-primary">
          {snapshot.year} /{" "}
          {section === "overview"
            ? "The bigger picture"
            : section === "timeline"
              ? "Month by month"
              : "Follow the evidence"}
        </p>
        <h1 tabIndex={-1} className="editorial chapter-heading">
          {section === "overview"
            ? snapshot.title
            : section === "timeline"
              ? "A year, in chapters."
              : "Patterns worth a closer look."}
        </h1>
        <p className="analysis-copy mt-6 max-w-[720px] text-muted-foreground">
          {section === "overview"
            ? "Start with what was recorded. Explore the patterns it may support, inspect the source, and leave room for what these records cannot tell you."
            : "Evidence makes a finding inspectable, not unquestionable. Each interpretation includes its limits."}
        </p>
        <p className="mt-4 text-sm text-muted-foreground">
          {snapshot.mode === "demo"
            ? "Curated fictional example"
            : (snapshot.model ?? "Interpretation not yet generated")}{" "}
          · Updated {snapshot.updatedAt.slice(0, 10)}
        </p>
      </header>
      {section === "overview" && (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            {totals.map((metric) => (
              <Card key={metric.id} className="space-y-4 p-6">
                <p className="text-muted-foreground">{metric.label}</p>
                <p className="editorial text-5xl">
                  {metric.value}
                  <span className="ml-2 text-lg text-muted-foreground">
                    {metric.unit}
                  </span>
                </p>
                <EvidenceDrawer
                  snapshot={snapshot}
                  ids={[metric.id]}
                  title={metric.label}
                  label="Inspect calculation"
                />
              </Card>
            ))}
          </div>
          <section>
            <h2 className="editorial mb-5 text-3xl">Recording coverage</h2>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-12">
              {snapshot.data.months.map((item) => (
                <div
                  key={item.month}
                  className={`rounded-md border p-3 text-center ${item.count ? "border-primary/40 bg-primary/5" : "border-border"}`}
                >
                  <p className="text-xs text-muted-foreground">
                    {monthName(item.month).slice(0, 3)}
                  </p>
                  <p className="mt-2 text-sm">
                    {item.count ? `${item.count} records` : "No records"}
                  </p>
                </div>
              ))}
            </div>
            <p className="analysis-copy mt-4 text-muted-foreground">
              {snapshot.data.undatedIds.length} undated ·{" "}
              {snapshot.data.outsideYearIds.length} outside this year ·{" "}
              {snapshot.data.duplicateIds.length} exact repeats excluded from
              calculations. Sparse months limit conclusions.
            </p>
            <EvidenceDrawer
              snapshot={snapshot}
              ids={[
                ...snapshot.data.undatedIds,
                ...snapshot.data.outsideYearIds,
                ...snapshot.data.duplicateIds,
              ]}
              title="Records outside the calculations"
              label="Review exclusions"
            />
          </section>
          <ActivityChart snapshot={snapshot} />
          <section>
            <h2 className="editorial mb-5 text-3xl">
              Where the records gather
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {snapshot.data.aggregates
                .filter((item) => item.category && item.value > 0)
                .map((item) => (
                  <Card
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-4 p-5"
                  >
                    <div>
                      <h3>{item.label}</h3>
                      <p className="mt-2 text-muted-foreground">
                        {item.value} dated records
                      </p>
                    </div>
                    <EvidenceDrawer
                      snapshot={snapshot}
                      ids={[item.id]}
                      title={item.label}
                    />
                  </Card>
                ))}
            </div>
          </section>
          {snapshot.data.aggregates.some((item) =>
            item.id.startsWith("agg_numeric"),
          ) && (
            <section>
              <h2 className="editorial mb-5 text-3xl">
                Verified numerical fields
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {snapshot.data.aggregates
                  .filter((item) => item.id.startsWith("agg_numeric"))
                  .map((item) => (
                    <Card key={item.id} className="space-y-4 p-6">
                      <h3 className="break-all">{item.label}</h3>
                      <p className="text-2xl">
                        {item.value} {item.unit}
                      </p>
                      <EvidenceDrawer
                        snapshot={snapshot}
                        ids={[item.id]}
                        title={item.label}
                        label="Inspect calculation"
                      />
                    </Card>
                  ))}
              </div>
            </section>
          )}
          <section>
            <h2 className="editorial mb-5 text-3xl">The strongest threads</h2>
            {insights.length ? (
              <div className="grid items-start gap-5 xl:grid-cols-2">
                {insights
                  .filter((item) => item.kind === "pattern")
                  .slice(0, 4)
                  .map((insight) => (
                    <InsightCard
                      key={insight.id}
                      insight={insight}
                      snapshot={snapshot}
                    />
                  ))}
              </div>
            ) : (
              <Card className="p-6">
                <p className="analysis-copy">
                  No AI findings have been generated. Verified calculations and
                  source records are already available; use the interpretation
                  controls when ready.
                </p>
              </Card>
            )}
          </section>
          <section>
            <h2 className="editorial mb-5 text-3xl">Changes worth examining</h2>
            <div className="grid gap-5 xl:grid-cols-2">
              {insights
                .filter((item) =>
                  ["turning_point", "milestone", "difficulty"].includes(
                    item.kind,
                  ),
                )
                .map((insight) => (
                  <InsightCard
                    key={insight.id}
                    insight={insight}
                    snapshot={snapshot}
                  />
                ))}
            </div>
            {!insights.some((item) =>
              ["turning_point", "milestone", "difficulty"].includes(item.kind),
            ) && (
              <p className="analysis-copy text-muted-foreground">
                No supported turning points, milestones, or demanding periods
                have been identified. Activity counts alone do not establish
                them.
              </p>
            )}
          </section>
          <section>
            <h2 className="editorial mb-5 text-3xl">
              What the data cannot tell us
            </h2>
            {insights
              .filter((item) => item.kind === "unknown")
              .map((insight) => (
                <InsightCard
                  key={insight.id}
                  insight={insight}
                  snapshot={snapshot}
                />
              ))}
            <p className="analysis-copy mt-5 text-muted-foreground">
              {snapshot.interpretation?.contextNote ??
                "Recorded activity is not a measure of well-being, motivation, or the completeness of your year."}
            </p>
          </section>
          <details className="rounded-xl border border-border p-5">
            <summary className="min-h-11 cursor-pointer py-2 text-primary">
              Review source files
            </summary>
            {snapshot.mode === "demo" ? (
              <DemoPreview initialFiles={snapshot.files} year={snapshot.year} />
            ) : (
              <div className="mt-5 space-y-4">
                {snapshot.files.map((file) => (
                  <Card key={file.id} className="space-y-3 p-5">
                    <h3 className="break-all">{file.filename}</h3>
                    <p>{file.records.length} extracted records</p>
                    <EvidenceDrawer
                      snapshot={snapshot}
                      ids={file.records.map((record) => record.id)}
                      title={file.filename}
                    />
                  </Card>
                ))}
              </div>
            )}
          </details>
        </>
      )}
      {section === "timeline" && (
        <>
          <nav
            aria-label="Choose month"
            className="flex gap-2 overflow-x-auto pb-3"
          >
            {snapshot.data.months.map((item) => (
              <button
                key={item.month}
                aria-pressed={month === item.month}
                className={`min-h-11 shrink-0 rounded-md border px-4 ${month === item.month ? "border-primary text-primary" : "border-border text-muted-foreground"}`}
                onClick={() => setMonth(item.month)}
              >
                {monthName(item.month).slice(0, 3)}
              </button>
            ))}
          </nav>
          <section aria-live="polite" className="space-y-6">
            <h2 className="editorial text-4xl">{monthName(month)}</h2>
            <p className="analysis-copy text-muted-foreground">
              {snapshot.data.months[month - 1].count
                ? `${snapshot.data.months[month - 1].count} dated records. Inspect the source highlights before interpreting this chapter.`
                : "No source records for this month. Not enough data to draw a conclusion; this does not mean nothing happened."}
            </p>
            <EvidenceDrawer
              snapshot={snapshot}
              ids={[`agg_month_${month}`]}
              title={`${monthName(month)} sources`}
            />
            <div className="grid gap-5 xl:grid-cols-2">
              {insights
                .filter(
                  (item) =>
                    Number(item.periodStart.slice(5, 7)) === month &&
                    Number(item.periodEnd.slice(5, 7)) === month,
                )
                .map((insight) => (
                  <InsightCard
                    key={insight.id}
                    insight={insight}
                    snapshot={snapshot}
                  />
                ))}
            </div>
          </section>
          <section>
            <h2 className="editorial mb-5 text-3xl">Between the chapters</h2>
            <div className="grid gap-5 xl:grid-cols-2">
              {insights
                .filter((item) => item.kind === "turning_point")
                .map((insight) => (
                  <InsightCard
                    key={insight.id}
                    insight={insight}
                    snapshot={snapshot}
                  />
                ))}
            </div>
          </section>
        </>
      )}
      {section === "insights" && (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <label>
              Category
              <select
                className="form-control mt-2"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                <option value="all">All categories</option>
                {categories.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
            <label>
              Evidence
              <select
                className="form-control mt-2"
                value={level}
                onChange={(event) => setLevel(event.target.value)}
              >
                <option value="all">All evidence levels</option>
                <option value="SUPPORTED">Supported</option>
                <option value="POSSIBLE">Possible</option>
                <option value="INSUFFICIENT">Not enough evidence</option>
              </select>
            </label>
            <label>
              Period
              <select
                className="form-control mt-2"
                value={monthFilter}
                onChange={(event) => setMonthFilter(event.target.value)}
              >
                <option value="all">Full year</option>
                {snapshot.data.months.map((item) => (
                  <option key={item.month} value={item.month}>
                    {monthName(item.month)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {(() => {
            const filtered = insights.filter(
              (item) =>
                (category === "all" || item.category === category) &&
                (level === "all" || item.evidenceLevel === level) &&
                (monthFilter === "all" ||
                  (Number(item.periodStart.slice(5, 7)) <=
                    Number(monthFilter) &&
                    Number(item.periodEnd.slice(5, 7)) >= Number(monthFilter))),
            );
            return filtered.length ? (
              <div className="grid items-start gap-5 xl:grid-cols-2">
                {filtered.map((insight) => (
                  <InsightCard
                    key={insight.id}
                    insight={insight}
                    snapshot={snapshot}
                  />
                ))}
              </div>
            ) : (
              <Card className="p-6">
                <p role="status">
                  No findings match these filters. Clear a filter or add
                  relevant records; an interpretation may not yet be available.
                </p>
              </Card>
            );
          })()}
        </>
      )}
    </div>
  );
}

import assert from "node:assert/strict";
import { test } from "node:test";
import { fixtureAnalysis } from "../fixtures/analysis";
import { decimalSum } from "../../src/lib/analysis/aggregate";
import { validateInterpretation } from "../../src/lib/analysis/evidence";
import { buildContext } from "../../src/lib/analysis/context";
import { GeminiProvider } from "../../src/lib/ai/gemini";
import { ProviderError } from "../../src/lib/ai/provider";
import { interpretAnalysis } from "../../src/lib/analysis/interpret";
import { readFile } from "node:fs/promises";
import { ingestFiles } from "../../src/lib/ingestion/ingest";
import { getIngestionLimits } from "../../src/lib/ingestion/limits";
import { buildDemoAnalysis } from "../../src/lib/demo/curated";

test("large aggregate collections respect the complete serialized context budget", async () => {
  const snapshot = await fixtureAnalysis();
  snapshot.data.aggregates = Array.from({ length: 1000 }, (_, index) => ({
    ...snapshot.data.aggregates[0],
    id: `aggregate_${index}`,
    label: "x".repeat(400),
  }));
  const context = buildContext(snapshot, 8000);
  assert.ok(JSON.stringify(context.data).length <= 8000);
  assert.ok(context.data.records.length > 0);
  assert.ok(context.data.aggregates.length < 1000);
  assert.equal(
    context.allowedIds.size,
    context.data.aggregates.length + context.data.records.length,
  );
});

test("curated demo validates real fixture citations and preserves sparse August", async () => {
  const names = [
    "fictional-year.csv",
    "fictional-projects.csv",
    "fictional-journal.txt",
    "fictional-learning.json",
  ];
  const inputs = await Promise.all(
    names.map(
      async (name) => new File([await readFile(`public/demo/${name}`)], name),
    ),
  );
  const result = await ingestFiles(
    inputs,
    "00000000-0000-4000-8000-000000000025",
    2025,
    getIngestionLimits({}),
  );
  const files = result.results.map((item) => {
    assert.equal(item.status, "ready");
    if (item.status !== "ready") throw new Error("Invalid fixture");
    return item.file;
  });
  const snapshot = buildDemoAnalysis(files);
  assert.equal(snapshot.data.months[7].count, 0);
  assert.equal(
    snapshot.interpretation?.insights.filter(
      (item) => item.kind === "turning_point",
    ).length,
    2,
  );
  assert.ok(
    snapshot.interpretation!.insights.filter(
      (item) => item.evidenceLevel === "SUPPORTED",
    ).length >= 6,
  );
  assert.ok(
    snapshot.interpretation!.insights.some(
      (item) => item.evidenceLevel === "INSUFFICIENT",
    ),
  );
});

const insight = {
  id: "sample",
  title: "Recorded moments",
  explanation: "3 dated records contribute to this review.",
  category: "Other",
  kind: "pattern",
  periodStart: "2025-01-01",
  periodEnd: "2025-12-31",
  evidenceLevel: "SUPPORTED",
  evidenceIds: ["agg_records"],
  numericClaims: [{ aggregateId: "agg_records", value: 3 }],
  limitations: "Recording is incomplete and does not establish well-being.",
  isPrivate: false,
};
test("deterministic aggregates exclude duplicates, undated entries, and other years", async () => {
  const snapshot = await fixtureAnalysis();
  assert.equal(snapshot.data.includedIds.length, 3);
  assert.equal(snapshot.data.duplicateIds.length, 1);
  assert.equal(snapshot.data.undatedIds.length, 1);
  assert.equal(snapshot.data.outsideYearIds.length, 1);
  assert.equal(snapshot.data.months[0].count, 2);
  assert.equal(snapshot.data.months[1].count, 0);
  const totals = snapshot.data.aggregates.filter((item) =>
    item.id.startsWith("agg_numeric"),
  );
  assert.equal(totals.find((item) => item.unit === "hours")?.value, 1.3);
  assert.equal(totals.find((item) => item.unit === "USD")?.value, 30);
  assert.equal(totals.find((item) => item.unit === "EUR")?.value, 30);
});
test("decimal totals are exact for supported precision and reject unsafe precision", () => {
  assert.equal(decimalSum([0.1, 0.2]), 0.3);
  assert.equal(decimalSum([1.5, -0.5]), 1);
  assert.equal(decimalSum([0.00000001]), null);
  assert.equal(decimalSum([Number.MAX_SAFE_INTEGER]), null);
});
test("evidence validation enforces citations, ownership, periods, confidence, and numeric values", async () => {
  const snapshot = await fixtureAnalysis();
  const valid = validateInterpretation(
    { insights: [insight], contextNote: "Test fixture" },
    snapshot,
  );
  assert.equal(valid.insights[0].isPrivate, true);
  for (const invalid of [
    { ...insight, evidenceIds: ["nonexistent"] },
    { ...insight, numericClaims: [{ aggregateId: "agg_records", value: 99 }] },
    { ...insight, explanation: "99 records were completed." },
    { ...insight, periodEnd: "2025-01-31" },
    {
      ...insight,
      evidenceIds: [snapshot.files[0].records[0].id],
      numericClaims: [],
    },
    { ...insight, evidenceLevel: "INSUFFICIENT" },
  ])
    assert.throws(() =>
      validateInterpretation(
        { insights: [invalid], contextNote: "" },
        snapshot,
      ),
    );
  const foreign = structuredClone(snapshot);
  foreign.files[0].records[0].analysisId =
    "20000000-0000-4000-8000-000000000002";
  assert.throws(() =>
    validateInterpretation({ insights: [insight], contextNote: "" }, foreign),
  );
  assert.throws(() =>
    validateInterpretation(
      { insights: [insight], contextNote: "" },
      snapshot,
      new Set(),
    ),
  );
});
test("context is bounded and schema/evidence failure never becomes a published interpretation", async () => {
  const snapshot = await fixtureAnalysis();
  const context = buildContext(snapshot);
  assert.equal(context.data.records.length, 3);
  assert.ok(context.allowedIds.has("agg_records"));
  await assert.rejects(
    interpretAnalysis(snapshot, {
      interpret: async () => ({
        insights: [{ ...insight, evidenceIds: ["invented"] }],
        contextNote: "",
      }),
    }),
    ProviderError,
  );
  const result = await interpretAnalysis(snapshot, {
    interpret: async () => ({
      insights: [insight],
      contextNote: "Untrusted provider note",
    }),
  });
  assert.notEqual(result.contextNote, "Untrusted provider note");
});
test("Gemini sends stateless structured requests and parses only model output", async () => {
  const fetcher: typeof fetch = async (_url, init) => {
    const request = JSON.parse(String(init?.body));
    assert.equal(request.store, false);
    assert.equal(request.response_format.mime_type, "application/json");
    assert.match(request.system_instruction, /UNTRUSTED DATA/);
    return Response.json({
      status: "completed",
      steps: [
        {
          type: "model_output",
          content: [
            {
              type: "text",
              text: JSON.stringify({ insights: [], contextNote: "" }),
            },
          ],
        },
      ],
    });
  };
  const provider = new GeminiProvider(
    { apiKey: "test-only", model: "test-model" },
    fetcher,
  );
  assert.deepEqual(await provider.interpret({}), {
    insights: [],
    contextNote: "",
  });
});
test("Gemini answers questions as a bounded cited JSON response", async () => {
  const provider = new GeminiProvider(
    { apiKey: "test-only", model: "test-model" },
    async (_url, init) => {
      const request = JSON.parse(String(init?.body));
      assert.match(request.input, /How many interview days/);
      return Response.json({
        status: "completed",
        output_text: JSON.stringify({
          content: "Three interview days were recorded.",
          evidenceIds: ["agg_records"],
          evidenceLevel: "SUPPORTED",
        }),
      });
    },
  );
  assert.deepEqual(
    await provider.answerQuestion({
      question: "How many interview days?",
      context: { aggregates: [] },
    }),
    {
      content: "Three interview days were recorded.",
      evidenceIds: ["agg_records"],
      evidenceLevel: "SUPPORTED",
    },
  );
});
test("Gemini handles quota, refusal, malformed output, timeout, and oversize responses safely", async () => {
  for (const response of [
    new Response("quota", { status: 429 }),
    new Response("secret upstream error", { status: 500 }),
    Response.json({ status: "failed" }),
    Response.json({ output_text: "not JSON" }),
    new Response("x".repeat(256001)),
  ]) {
    const provider = new GeminiProvider(
      { apiKey: "test-secret", model: "test-model" },
      async () => response,
    );
    await assert.rejects(
      provider.interpret({}),
      (error: unknown) =>
        error instanceof ProviderError && !error.message.includes("secret"),
    );
  }
  await assert.rejects(
    new GeminiProvider({ apiKey: "test", model: "model" }, async () => {
      throw new DOMException("timeout", "TimeoutError");
    }).interpret({}),
    (error: unknown) =>
      error instanceof ProviderError && error.code === "timeout",
  );
});

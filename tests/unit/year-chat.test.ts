import assert from "node:assert/strict";
import { test } from "node:test";
import { fixtureAnalysis } from "../fixtures/analysis";
import { getGeminiConfig } from "../../src/lib/ai/config";
import { calculateQuestion } from "../../src/lib/analysis/question-plan";
import {
  parseGuestSnapshot,
  createGuestTicket,
  verifyGuestTicket,
} from "../../src/lib/analysis/guest";

test("Gemini configuration names missing settings, normalizes model IDs and provides a default", () => {
  assert.throws(() => getGeminiConfig({}), /GEMINI_API_KEY is missing/);
  assert.equal(
    getGeminiConfig({ GEMINI_API_KEY: "test" }).model,
    "gemini-3.5-flash-lite",
  );
  assert.deepEqual(
    getGeminiConfig({
      GOOGLE_API_KEY: " test ",
      GEMINI_MODEL: " models/example ",
    }),
    { apiKey: "test", model: "example" },
  );
  assert.throws(
    () =>
      getGeminiConfig({ GEMINI_API_KEY: "test", GEMINI_MODEL: "not a model" }),
    /invalid/,
  );
});

test("whole-year question counts use all included records and distinct dates", async () => {
  const snapshot = await fixtureAnalysis();
  const plan = { terms: ["drawing"], start: "2025-01-01", end: "2025-12-31" };
  const scoped = calculateQuestion(snapshot, plan);
  assert.equal(scoped.data.aggregates[0].value, 2);
  assert.equal(scoped.data.aggregates[1].value, 2);
  assert.equal(
    calculateQuestion(snapshot, { ...plan, start: "2025-03-01" }).data
      .aggregates[1].value,
    0,
  );
  assert.equal(
    calculateQuestion(snapshot, { ...plan, terms: [] }).data.aggregates[0]
      .value,
    3,
  );
  assert.throws(() =>
    calculateQuestion(snapshot, { ...plan, start: "2024-01-01" }),
  );
  assert.throws(() =>
    calculateQuestion(snapshot, {
      ...plan,
      start: "2025-12-31",
      end: "2025-01-01",
    }),
  );
  assert.ok(
    !snapshot.data.aggregates.some((item) => item.id === "agg_query_days"),
  );
});

test("guest snapshots rebuild calculations and chat tickets bind to completed sources and expire", async () => {
  const snapshot = await fixtureAnalysis();
  snapshot.data.aggregates[0].value = 900;
  const validated = parseGuestSnapshot(snapshot);
  assert.equal(validated.data.aggregates[0].value, 3);
  const ticket = createGuestTicket(validated, "synthetic-test-secret", 1000);
  assert.equal(
    verifyGuestTicket(
      ticket,
      parseGuestSnapshot(validated),
      "synthetic-test-secret",
      2000,
    ),
    true,
  );
  assert.equal(
    verifyGuestTicket(
      ticket,
      validated,
      "synthetic-test-secret",
      1000 + 86400000,
    ),
    false,
  );
  const differentReview = { ...validated, title: "Another review" };
  assert.equal(
    verifyGuestTicket(ticket, differentReview, "synthetic-test-secret", 2000),
    false,
  );
  snapshot.files[0].records[0].analysisId =
    "00000000-0000-4000-8000-000000000000";
  assert.throws(() => parseGuestSnapshot(snapshot));
});

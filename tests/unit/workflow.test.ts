import assert from "node:assert/strict";
import { test } from "node:test";
import { fixtureAnalysis } from "../fixtures/analysis";
import {
  answerGrounded,
  initialPlan,
  storyFromSnapshot,
} from "../../src/lib/workflow/grounded";

test("analyst answers cite only existing insight evidence and admit unsupported questions", async () => {
  const snapshot = await fixtureAnalysis();
  snapshot.interpretation = {
    insights: [
      {
        id: "supported",
        title: "Recorded moments",
        explanation: "Three dated records contribute.",
        category: "Other",
        kind: "pattern",
        periodStart: "2025-01-01",
        periodEnd: "2025-12-31",
        evidenceLevel: "SUPPORTED",
        evidenceIds: ["agg_records"],
        limitations: "Selected records are incomplete.",
        numericClaims: [{ aggregateId: "agg_records", value: 3 }],
        isPrivate: true,
      },
    ],
    contextNote: "fixture",
  };
  const answer = answerGrounded(snapshot, "What happened in Other?");
  assert.equal(answer.role, "assistant");
  assert.deepEqual(answer.evidenceIds, ["agg_records"]);
  const unknown = answerGrounded(snapshot, "What was my mood?");
  assert.equal(unknown.evidenceLevel, "INSUFFICIENT");
});

test("plans link suggested goals to insights and stories respect an explicit allowlist", async () => {
  const snapshot = await fixtureAnalysis();
  snapshot.interpretation = {
    insights: [
      {
        id: "one",
        title: "One",
        explanation: "A supported observation.",
        category: "Other",
        kind: "pattern",
        periodStart: "2025-01-01",
        periodEnd: "2025-12-31",
        evidenceLevel: "SUPPORTED",
        evidenceIds: ["agg_records"],
        limitations: "Incomplete.",
        numericClaims: [{ aggregateId: "agg_records", value: 3 }],
        isPrivate: true,
      },
      {
        id: "two",
        title: "Two",
        explanation: "Another observation.",
        category: "Other",
        kind: "pattern",
        periodStart: "2025-01-01",
        periodEnd: "2025-12-31",
        evidenceLevel: "SUPPORTED",
        evidenceIds: ["agg_records"],
        limitations: "Incomplete.",
        numericClaims: [{ aggregateId: "agg_records", value: 3 }],
        isPrivate: true,
      },
    ],
    contextNote: "fixture",
  };
  const plan = initialPlan(snapshot);
  assert.ok(plan.goals.every((goal) => goal.insightIds.length > 0));
  const story = storyFromSnapshot(snapshot, ["two"]);
  assert.ok(story.chapters.some((chapter) => chapter.id === "two"));
  assert.equal(
    story.chapters.some((chapter) => chapter.id === "one"),
    false,
  );
});

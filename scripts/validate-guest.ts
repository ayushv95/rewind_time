import assert from "node:assert/strict";
import { fixtureAnalysis } from "../tests/fixtures/analysis";

async function main() {
  const base = process.argv[2] ?? "http://127.0.0.1:3200";
  if (!["127.0.0.1", "localhost"].includes(new URL(base).hostname))
    throw new Error("Use a local server for this synthetic integration check.");
  const snapshot = await fixtureAnalysis();
  const response = await fetch(`${base}/api/guest/interpret`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: base },
    body: JSON.stringify(snapshot),
  });
  const result = await response.json();
  if (!response.ok)
    throw new Error(result.error ?? `Analysis HTTP ${response.status}`);
  assert.equal(result.status, "complete");
  const cookie = response.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
  assert.ok(cookie.includes("rewind_guest_chat="));
  const chat = await fetch(`${base}/api/guest/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: base,
      Cookie: cookie,
    },
    body: JSON.stringify({
      snapshot: result,
      question: "How many distinct days have drawing records?",
      history: [],
    }),
  });
  const answer = await chat.json();
  if (!chat.ok) throw new Error(answer.error ?? `Chat HTTP ${chat.status}`);
  assert.ok(answer.answer.content.includes("2"));
  assert.ok(answer.answer.evidenceIds.includes("agg_query_days"));
  console.log(
    JSON.stringify({
      guestAnalysis: true,
      guestChat: true,
      syntheticOnly: true,
    }),
  );
}
main().catch((error) => {
  console.error(
    error instanceof Error ? error.message : "Synthetic integration failed.",
  );
  process.exitCode = 1;
});

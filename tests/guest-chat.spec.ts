import { test, expect } from "@playwright/test";
import { fixtureAnalysis } from "./fixtures/analysis";

test("free review exposes Gemini chat, preserves follow-ups, and recovers from chat errors", async ({
  page,
}) => {
  const snapshot = await fixtureAnalysis();
  await page.route("**/api/config", (route) =>
    route.fulfill({ json: { configured: false } }),
  );
  await page.route("**/api/guest/interpret", (route) =>
    route.fulfill({
      json: {
        ...snapshot,
        status: "complete",
        model: "test-gemini",
        interpretation: { insights: [], contextNote: "Synthetic browser test" },
      },
    }),
  );
  let requests = 0;
  await page.route("**/api/guest/chat", async (route) => {
    const input = route.request().postDataJSON();
    requests++;
    if (requests === 2) {
      expect(input.history).toHaveLength(2);
      await route.fulfill({
        status: 503,
        json: { error: "Gemini is temporarily busy. Please retry." },
      });
    } else
      await route.fulfill({
        json: {
          answer: {
            id: `answer-${requests}`,
            role: "assistant",
            content: "2 dates contain drawing records.",
            evidenceIds: ["agg_query_days"],
            evidenceLevel: "SUPPORTED",
            createdAt: new Date().toISOString(),
          },
        },
      });
  });
  await page.goto("/new");
  await page.getByLabel("Year to review").fill("2025");
  await page.getByLabel("Choose records to upload").setInputFiles({
    name: "synthetic.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      "date,activity\n2025-01-01,Drawing\n2025-01-02,Drawing",
    ),
  });
  await page
    .getByRole("button", { name: "Process files", exact: true })
    .click();
  await page.getByRole("checkbox", { name: /I agree to send/ }).check();
  await page
    .getByRole("button", { name: "Review my year free", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Ask about your whole year." }),
  ).toBeVisible();
  const input = page.getByRole("textbox", { name: "Ask about your year" });
  await input.fill("How many drawing days?");
  await page.getByRole("button", { name: "Ask Gemini", exact: true }).click();
  await expect(page.getByRole("log")).toContainText(
    "2 dates contain drawing records.",
  );
  await expect(page.getByRole("log")).not.toContainText("agg_query_days");
  await input.fill("And in March?");
  await page.getByRole("button", { name: "Ask Gemini", exact: true }).click();
  await expect(
    page.getByRole("region", { name: "Year chat" }).getByRole("alert"),
  ).toContainText("temporarily busy");
  await expect(input).toHaveValue("And in March?");
  await expect(
    page.getByRole("button", { name: "Ask Gemini", exact: true }),
  ).toBeEnabled();
});

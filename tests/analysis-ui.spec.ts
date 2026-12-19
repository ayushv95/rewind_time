import { expect, test } from "@playwright/test";
import { fixtureAnalysis } from "./fixtures/analysis";

test("insights filter, evidence drawer focus, and sparse months remain inspectable", async ({
  page,
}) => {
  await page.goto("/demo/insights");
  await page
    .getByRole("combobox", { name: "Evidence", exact: true })
    .selectOption("POSSIBLE");
  await expect(
    page.getByRole("heading", {
      name: "Attention may have shifted from portfolio to garden",
    }),
  ).toBeVisible();
  const trigger = page
    .getByRole("button", { name: "View evidence", exact: true })
    .first();
  await trigger.click();
  const drawer = page.getByRole("dialog");
  await expect(drawer).toBeVisible();
  await expect(
    drawer.getByText("fictional-year.csv", { exact: true }).first(),
  ).toBeVisible();
  await expect(drawer.getByText(/CSV row/).first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(drawer).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await page
    .getByRole("combobox", { name: "Category", exact: true })
    .selectOption("Finance and expenses");
  await expect(page.getByRole("status")).toContainText("No findings match");
  await page.goto("/demo/timeline");
  await page.getByRole("button", { name: "Aug", exact: true }).click();
  await expect(
    page.getByText(/No source records for this month/),
  ).toBeVisible();
});

test("required responsive widths fit and expose complete navigation", async ({
  page,
}, testInfo) => {
  for (const width of [320, 375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/demo");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Alex");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    if (width < 1024) {
      await page.getByRole("button", { name: "Open navigation" }).click();
      await page
        .getByRole("dialog")
        .getByRole("link", { name: "Insights", exact: true })
        .click();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(
        "Patterns worth",
      );
    }
    if (width === 375 || width === 1440)
      await page.screenshot({
        path: testInfo.outputPath(`analysis-${width}.png`),
        fullPage: false,
      });
  }
});

test("private UI preserves calculations on provider failure, reloads saved results, and deletes deliberately", async ({
  page,
}) => {
  let snapshot = await fixtureAnalysis();
  await page.route("**/api/config", (route) =>
    route.fulfill({
      json: {
        configured: true,
        url: "https://mock.supabase.co",
        key: "mock-public-key",
      },
    }),
  );
  await page.addInitScript(() => {
    const user = {
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      email: "fictional@example.test",
      aud: "authenticated",
      role: "authenticated",
      app_metadata: {},
      user_metadata: {},
      created_at: "2026-01-01",
    };
    const payload = btoa(
      JSON.stringify({
        sub: user.id,
        exp: Math.floor(Date.now() / 1000) + 3600,
      }),
    );
    localStorage.setItem(
      "sb-mock-auth-token",
      JSON.stringify({
        access_token: `e30.${payload}.signature`,
        refresh_token: "synthetic-refresh",
        token_type: "bearer",
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        user,
      }),
    );
  });
  await page.route("https://mock.supabase.co/**", (route) =>
    route.fulfill({ json: {} }),
  );
  await page.route(`**/api/analyses/${snapshot.id}`, (route) =>
    route.request().method() === "DELETE"
      ? route.fulfill({ status: 204 })
      : route.fulfill({ json: snapshot }),
  );
  await page.route("**/api/analyses", (route) =>
    route.fulfill({ json: { analyses: [] } }),
  );
  await page.route(`**/api/analyses/${snapshot.id}/interpret`, (route) => {
    snapshot = {
      ...snapshot,
      status: "unavailable",
      attempts: 1,
      error:
        "Gemini quota is temporarily unavailable. Your saved data is preserved.",
    };
    return route.fulfill({ json: snapshot });
  });
  await page.goto(`/analyses/${snapshot.id}`);
  await expect(
    page.getByRole("heading", { name: "Your evidence is ready" }),
  ).toBeVisible();
  const button = page.getByRole("button", {
    name: "Generate evidence-backed insights",
  });
  await expect(button).toBeDisabled();
  await page.getByRole("checkbox").check();
  await button.click();
  await expect(
    page.getByText(/Gemini quota is temporarily unavailable/),
  ).toBeVisible();
  await expect(page.getByText("Dated records", { exact: true })).toBeVisible();
  await page.reload();
  await expect(
    page.getByText(/Gemini quota is temporarily unavailable/),
  ).toBeVisible();
  await page.getByText("Private data controls", { exact: true }).click();
  page.once("dialog", (dialog) => dialog.accept());
  await page
    .getByRole("button", { name: "Delete analysis", exact: true })
    .click();
  await expect(page).toHaveURL(/\/analyses$/);
});

test("private endpoints reject unauthenticated reads and writes", async ({
  request,
}) => {
  const id = "10000000-0000-4000-8000-000000000001";
  for (const response of [
    await request.get("/api/analyses"),
    await request.get(`/api/analyses/${id}`),
    await request.delete(`/api/analyses/${id}`),
    await request.post(`/api/analyses/${id}/interpret`, {
      data: { aiConsent: true },
    }),
    await request.post("/api/analyses", { data: {} }),
  ]) {
    expect(response.status()).toBe(401);
    expect(response.headers()["cache-control"]).toContain("no-store");
  }
  const config = await request.get("/api/config");
  expect(JSON.stringify(await config.json())).not.toMatch(
    /GEMINI_API_KEY|SUPABASE_SERVICE_ROLE_KEY|sb_secret_/,
  );
});

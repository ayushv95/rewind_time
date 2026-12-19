import { expect, test } from "@playwright/test";

test("landing and all six destinations preserve the synthetic analysis", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();
  await page
    .getByRole("link", { name: "Check demo/sample data" })
    .first()
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Alex");
  await page.getByText("Review source files", { exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "fictional-projects.csv", exact: true }),
  ).toBeVisible();
  const download = await page.request.get("/demo/fictional-projects.csv");
  expect(download.status()).toBe(200);
  for (const label of [
    "Timeline",
    "Insights",
    "AI Analyst",
    "Next Year",
    "Your Story",
    "Overview",
  ]) {
    const desktop = page.getByRole("navigation", {
      name: "Reflection navigation",
      exact: true,
    });
    if (await desktop.isVisible())
      await desktop.getByRole("link", { name: label, exact: true }).click();
    else {
      await page.getByRole("button", { name: "Open navigation" }).click();
      await page
        .getByRole("dialog")
        .getByRole("link", { name: label, exact: true })
        .click();
    }
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  }
  await page.goto("/new");
  await expect(page.getByLabel("Choose records to upload")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "fictional-projects.csv", exact: true }),
  ).toHaveCount(0);
  const response = await page.goto("/demo/does-not-exist");
  expect(response?.status()).toBe(404);
  expect(errors).toEqual([]);
});

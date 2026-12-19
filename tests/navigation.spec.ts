import { expect, test } from "@playwright/test";

test("landing, demo navigation, and new-analysis entry remain honest and usable", async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Your year,");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.screenshot({ path: testInfo.outputPath("landing.png"), fullPage: true });
  await page.getByRole("link", { name: "Try Demo" }).first().click();
  await expect(page.getByRole("heading", { name: "Your year is still a blank page." })).toBeVisible();
  for (const label of ["Timeline", "Insights", "AI Analyst", "Next Year", "Your Story", "Overview"]) {
    const link = page.getByRole("navigation", { name: "Reflection navigation" }).getByRole("link", { name: label, exact: true });
    await link.click();
    await expect(link).toHaveAttribute("aria-current", "page");
    await expect(page.getByText("No records · No generated results")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  await page.screenshot({ path: testInfo.outputPath("demo.png"), fullPage: true });
  await page.getByRole("link", { name: "New analysis" }).click();
  await expect(page.getByRole("heading", { name: "Not accepting files just yet." })).toBeVisible();
  await expect(page.locator('input[type="file"]')).toHaveCount(0);
  await page.getByRole("link", { name: "Explore the empty demo" }).click();
  await expect(page).toHaveURL(/\/demo$/);
  const response = await page.goto("/demo/does-not-exist");
  expect(response?.status()).toBe(404);
  expect(errors).toEqual([]);
});

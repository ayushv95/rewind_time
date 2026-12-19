import { expect, test } from "@playwright/test";
import { makePdf } from "./fixtures/pdf";

test("upload all four formats, correct categories, retain successful previews, and clear the session", async ({
  page,
}, testInfo) => {
  const runtimeErrors: string[] = [];
  page.on("pageerror", (error) => runtimeErrors.push(error.message));
  await page.goto("/new");
  await page.getByLabel("Year to review").fill("2025");
  const csv =
    "date,note,amount\n2025-01-01,Fictional purchase,12.5\n2025-01-01,Fictional purchase,12.5";
  await page.getByLabel("Choose records to upload").setInputFiles([
    { name: "expenses.csv", mimeType: "text/csv", buffer: Buffer.from(csv) },
    { name: "copy.csv", mimeType: "text/csv", buffer: Buffer.from(csv) },
    {
      name: "journal.txt",
      mimeType: "text/plain",
      buffer: Buffer.from(
        "2024-12-30 A fictional prior-year note\n<script>window.injected=true</script>",
      ),
    },
    {
      name: "learning.json",
      mimeType: "application/json",
      buffer: Buffer.from(
        '[{"date":"03/04/2025","note":"Fictional learning"}]',
      ),
    },
    {
      name: "notes.pdf",
      mimeType: "application/pdf",
      buffer: makePdf("Fictional PDF note"),
    },
    {
      name: "broken.json",
      mimeType: "application/json",
      buffer: Buffer.from("{"),
    },
  ]);
  await page
    .getByRole("button", { name: "Process files", exact: true })
    .click();
  await expect(page.getByRole("status").first()).toContainText(
    "4 file(s) ready",
    { timeout: 30000 },
  );
  await expect(page.getByText("Duplicate file skipped")).toBeVisible();
  await expect(page.getByText("Invalid JSON.", { exact: false })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Your records, before interpretation." }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "notes.pdf", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(/Records were processed for calculations/).first(),
  ).toBeVisible();
  await expect(
    page.getByText("Fictional PDF note", { exact: true }),
  ).toHaveCount(0);
  expect(await page.evaluate(() => "injected" in window)).toBe(false);
  await page
    .getByLabel("File category", { exact: true })
    .first()
    .selectOption("Personal life");
  await expect(page.getByRole("status").first()).toContainText(
    "Category updated",
  );
  await expect(
    page.getByLabel("File category", { exact: true }).first(),
  ).toHaveValue("Personal life");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: testInfo.outputPath("upload-preview.png"),
    fullPage: true,
  });

  await page.route("**/api/uploads", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({
        error: "Temporarily unavailable. Retry your files.",
      }),
    }),
  );
  await page.getByRole("button", { name: "Reprocess selected files" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Temporarily unavailable",
  );
  await expect(
    page.getByRole("heading", { name: "notes.pdf", exact: true }),
  ).toBeVisible();
  await page.unroute("**/api/uploads");
  await page
    .getByRole("button", { name: "Remove broken.json", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Clear session", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Your records, before interpretation." }),
  ).toHaveCount(0);
  await expect(page.getByLabel("Year to review")).toBeEnabled();
  expect(runtimeErrors).toEqual([]);
});

test("drag/drop, metadata-only review, client validation, and reload clearing work", async ({
  page,
}) => {
  await page.goto("/new");
  await page.getByLabel("Choose records to upload").setInputFiles({
    name: "unsupported.exe",
    mimeType: "application/octet-stream",
    buffer: Buffer.from("bad"),
  });
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "No files from this selection were added",
  );
  const transfer = await page.evaluateHandle(() => {
    const data = new DataTransfer();
    data.items.add(
      new File(
        [
          Array.from(
            { length: 12 },
            (_, index) =>
              `2025-01-${String(index + 1).padStart(2, "0")} Fictional line ${index + 1}`,
          ).join("\n"),
        ],
        "dropped.txt",
        { type: "text/plain" },
      ),
    );
    return data;
  });
  await page
    .getByText("Drop your files here, or choose them below.")
    .dispatchEvent("drop", { dataTransfer: transfer });
  await page
    .getByRole("button", { name: "Process files", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "dropped.txt", exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/12 records/).first()).toBeVisible();
  await expect(page.getByText("Fictional line 1", { exact: true })).toHaveCount(
    0,
  );
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Selected files", exact: false }),
  ).toHaveCount(0);
});

test("server validates requests independently of the client and never caches uploaded content", async ({
  request,
}) => {
  const common = {
    analysisId: "10000000-0000-4000-8000-000000000001",
    year: "2025",
  };
  const unsupported = await request.post("/api/uploads", {
    multipart: {
      ...common,
      files: {
        name: "payload.exe",
        mimeType: "application/octet-stream",
        buffer: Buffer.from("abc"),
      },
    },
  });
  expect(unsupported.status()).toBe(200);
  expect(unsupported.headers()["cache-control"]).toContain("no-store");
  expect((await unsupported.json()).results[0].status).toBe("error");
  const invalidMime = await request.post("/api/uploads", {
    multipart: {
      ...common,
      files: {
        name: "notes.csv",
        mimeType: "text/html",
        buffer: Buffer.from("date,note\n2025-01-01,fake"),
      },
    },
  });
  expect((await invalidMime.json()).results[0].error).toContain(
    "does not match",
  );
  const invalidYear = await request.post("/api/uploads", {
    multipart: {
      ...common,
      year: "1899",
      files: {
        name: "notes.txt",
        mimeType: "text/plain",
        buffer: Buffer.from("text"),
      },
    },
  });
  expect(invalidYear.status()).toBe(400);
  const crossOrigin = await request.post("/api/uploads", {
    headers: { origin: "https://unrelated.example" },
    multipart: common,
  });
  expect(crossOrigin.status()).toBe(403);
  const oversize = await request.post("/api/uploads", {
    multipart: {
      ...common,
      files: {
        name: "large.txt",
        mimeType: "text/plain",
        buffer: Buffer.alloc(2 * 1024 * 1024 + 1, "a"),
      },
    },
  });
  expect((await oversize.json()).results[0].error).toContain("exceeds");
  const oversizedBody = await request.post("/api/uploads", {
    headers: { "content-type": "multipart/form-data; boundary=test" },
    data: Buffer.alloc(3 * 1024 * 1024 + 65537, "a"),
  });
  expect(oversizedBody.status()).toBe(413);
  const wrongFormat = await request.post("/api/uploads", {
    data: { file: "no" },
  });
  expect(wrongFormat.status()).toBe(415);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { getIngestionLimits } from "../../src/lib/ingestion/limits";
import { decodeText, validateFile } from "../../src/lib/ingestion/file-validation";
import { normalizeDate } from "../../src/lib/ingestion/normalize";
import { parseCsv, parseJson, parseText } from "../../src/lib/ingestion/text-parsers";
import { ingestFiles } from "../../src/lib/ingestion/ingest";
import { parsePdf } from "../../src/lib/ingestion/pdf-parser";
import { readBoundedBody } from "../../src/lib/ingestion/request-body";
import { makePdf } from "../fixtures/pdf";

const limits = getIngestionLimits({});
const analysisId = "10000000-0000-4000-8000-000000000001";
const upload = (content: string | Buffer, name = "records.csv", type = "text/csv") => new File([typeof content === "string" ? content : new Uint8Array(content)], name, { type });

test("ISO dates are calendar-checked, timestamps normalize to UTC, ambiguous values are preserved as undated", () => {
  assert.equal(normalizeDate("2024-02-29").date, "2024-02-29");
  for (const value of ["2025-02-29", "2025-13-01", "2025-04-31", "03/04/2025", "2025-01-01T25:00:00Z", "2025-01-01T09:00:00", "2025-01-01T12:00:00+14:30", 1735689600]) assert.equal(normalizeDate(value).date, null);
  assert.equal(normalizeDate("2025-01-01T00:30:00+05:30").date, "2024-12-31T19:00:00.000Z");
});

test("CSV preserves quoted commas, multiline values, leading zero strings, and logical row locators", () => {
  const rows = parseCsv('date,note,code\r\n2025-01-01,"one, two\nthree",0012\r\n\r\n2025-02-01,last,0042', limits);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].fields.note, "one, two\nthree");
  assert.equal(rows[0].fields.code, "0012");
  assert.deepEqual(rows[0].sourceLocator, { kind: "csv", row: 2 });
  assert.deepEqual(rows[1].sourceLocator, { kind: "csv", row: 4 });
});

test("CSV rejects missing/duplicate headers, mismatched rows, broken quotes, and excessive rows", () => {
  for (const value of ['date,date\n1,2', 'date,\n1,2', 'date,note\n1,2,3', 'date,note\n1,"broken']) assert.throws(() => parseCsv(value, limits));
  assert.throws(() => parseCsv("date,note\n2025-01-01,a\n2025-02-01,b", { ...limits, maxRecords: 1 }), /Too many records/);
});

test("JSON validates structure, preserves nested content, and tracks exact array paths", () => {
  const rows = parseJson('{"records":[{"date":"2025-01-01","nested":{"note":"fictional"}}]}', limits);
  assert.deepEqual(rows[0].sourceLocator, { kind: "json", path: "$.records[0]" });
  assert.match(rows[0].content, /nested/);
  assert.deepEqual(parseJson('[{"note":"a"}]', limits)[0].sourceLocator, { kind: "json", path: "$[0]" });
  for (const value of ['[', '{}', '[1]', '[null]', '[{}]']) assert.throws(() => parseJson(value, limits));
});

test("TXT keeps physical line locations and does not guess undated lines", () => {
  const rows = parseText("2025-01-01 First\n\nNo date\r\n2025-02-01 Next", limits);
  assert.equal(rows.length, 3);
  assert.deepEqual(rows[1].sourceLocator, { kind: "text", line: 3 });
  assert.equal(rows[1].dateHint, undefined);
  assert.equal(rows[2].dateHint, "2025-02-01");
});

test("metadata checks reject empty, oversized, unsupported, mismatched, and unsafe filenames", () => {
  for (const file of [upload("", "a.txt", "text/plain"), upload("x", "a.exe"), upload("x", "a.pdf", "text/html"), upload("x", "../a.csv"), { name: "a.csv", type: "text/csv", size: limits.maxFileBytes + 1 }]) assert.throws(() => validateFile(file, limits));
  assert.equal(validateFile(upload("x", "A.CSV", "application/octet-stream"), limits), "csv");
});

test("text decoder rejects binary, non-UTF-8, and disguised HTML/PDF contents", () => {
  for (const bytes of [new Uint8Array([0, 1, 2]), new Uint8Array([0xff, 0xfe]), Buffer.from("%PDF-1.4"), Buffer.from("<!doctype html><html>")]) assert.throws(() => decodeText(bytes));
  assert.equal(decodeText(Buffer.from("\ufeffdate,note\n2025-01-01,café")), "date,note\n2025-01-01,café");
});

test("normalization retains IDs on retry, scopes them to a session, extracts numbers, and flags repeats", async () => {
  const file = upload("date,amount,account_id,category\n2025-01-01,12.5,001,Finance and expenses\n2025-01-01,12.5,001,Finance and expenses\n03/04/2025,20,002,Other");
  const first = await ingestFiles([file], analysisId, 2025, limits);
  const retry = await ingestFiles([file], analysisId, 2025, limits);
  const other = await ingestFiles([file], "20000000-0000-4000-8000-000000000002", 2025, limits);
  const ready = first.results[0];
  assert.equal(ready.status, "ready");
  if (ready.status !== "ready" || retry.results[0].status !== "ready" || other.results[0].status !== "ready") return;
  assert.equal(ready.file.records[0].id, retry.results[0].file.records[0].id);
  assert.notEqual(ready.file.records[0].id, other.results[0].file.records[0].id);
  assert.deepEqual(ready.file.records[0].numericValues, { amount: 12.5 });
  assert.equal(ready.file.records[1].duplicateOf, ready.file.records[0].id);
  assert.equal(ready.file.records[2].metadata.originalDate, "03/04/2025");
  assert.equal(ready.file.records[2].date, null);
  assert.equal(ready.file.records[0].category, "Finance and expenses");
});

test("duplicate files are skipped by content; a malformed file does not discard valid siblings", async () => {
  const content = "date,note\n2025-01-01,Fictional";
  const response = await ingestFiles([upload(content), upload(content, "renamed.csv"), upload("{", "bad.json", "application/json")], analysisId, 2025, limits);
  assert.deepEqual(response.results.map(item => item.status), ["ready", "duplicate", "error"]);
});

test("batch count, byte, record, and text budgets are enforced; no silent truncation", async () => {
  await assert.rejects(ingestFiles([upload("a")], analysisId, 2025, { ...limits, maxFiles: 0 }));
  await assert.rejects(ingestFiles([upload("abc")], analysisId, 2025, { ...limits, maxBatchBytes: 2 }));
  const response = await ingestFiles([upload("date,note\n2025-01-01,a"), upload("date,note\n2025-02-01,b", "b.csv")], analysisId, 2025, { ...limits, maxRecords: 1 });
  assert.deepEqual(response.results.map(item => item.status), ["ready", "error"]);
  assert.equal((await ingestFiles([upload("text longer than limit", "a.txt", "text/plain")], analysisId, 2025, { ...limits, maxTextChars: 5 })).results[0].status, "error");
  assert.throws(() => parseText("a".repeat(21), { ...limits, maxRecordChars: 20 }), /record exceeds/);
});

test("out-of-year entries remain visible and filenames cannot supply record dates", async () => {
  const result = (await ingestFiles([upload("2024-12-31 Fictional\nNo date", "2025-01-01.txt", "text/plain")], analysisId, 2025, limits)).results[0];
  assert.equal(result.status, "ready");
  if (result.status !== "ready") return;
  assert.equal(result.file.records.length, 2);
  assert.equal(result.file.records[1].date, null);
  assert.ok(result.file.warnings.some(warning => warning.includes("outside 2025")));
});

test("invalid session and year values are rejected", async () => {
  await assert.rejects(ingestFiles([upload("x")], "not-a-session", 2025, limits));
  await assert.rejects(ingestFiles([upload("x")], analysisId, 2025.5, limits));
});

test("PDF extracts real text with page references in an isolated process", async () => {
  const { records } = await parsePdf(makePdf("Fictional reading notes", 2), limits);
  assert.equal(records.length, 2);
  assert.match(records[0].content, /Fictional reading notes/);
  assert.deepEqual(records[1].sourceLocator, { kind: "pdf", page: 2 });
});

test("PDF rejects corrupt, missing-signature, blank, over-page, and timed-out documents", async () => {
  await assert.rejects(parsePdf(Buffer.from("not a PDF"), limits), /signature/);
  await assert.rejects(parsePdf(Buffer.from("%PDF-1.4\ninvalid"), limits), /could not be read/);
  await assert.rejects(parsePdf(makePdf(""), limits), /No extractable text/);
  await assert.rejects(parsePdf(makePdf("Fictional", 2), { ...limits, maxPdfPages: 1 }), /page limit/);
  await assert.rejects(parsePdf(makePdf(), { ...limits, timeoutMs: 1 }), /timed out/);
});

test("request reader bounds streamed bytes without relying on Content-Length", async () => {
  const request = new Request("http://localhost/api/uploads", { method: "POST", body: "abcdef" });
  await assert.rejects(readBoundedBody(request, 3, 1000), /too large/);
  const valid = new Request("http://localhost/api/uploads", { method: "POST", body: "abc" });
  assert.equal(new TextDecoder().decode(await readBoundedBody(valid, 3, 1000)), "abc");
});

test("environment limits fall back safely and cannot exceed hard ceilings", () => {
  const configured = getIngestionLimits({ MAX_UPLOAD_SIZE_MB: "500", MAX_RECORD_COUNT: "-1", MAX_UPLOAD_FILES: "invalid" });
  assert.equal(configured.maxFileBytes, 3 * 1024 * 1024);
  assert.equal(configured.maxRecords, 5000);
  assert.equal(configured.maxFiles, 10);
});

test("bundled demo sources pass the actual parsers and include source limitations", async () => {
  const filenames = ["fictional-projects.csv", "fictional-journal.txt", "fictional-learning.json"];
  const files = await Promise.all(filenames.map(async name => upload(await readFile(`public/demo/${name}`), name, "")));
  const response = await ingestFiles(files, analysisId, 2025, limits);
  assert.ok(response.results.every(item => item.status === "ready"));
  assert.equal(response.results.reduce((sum, item) => sum + (item.status === "ready" ? item.file.records.length : 0), 0), 15);
});

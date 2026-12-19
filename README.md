# rewind_time

Your year, understood. Your next year, intentional.

Phase 3 adds private saved analyses, deterministic calculations, Gemini interpretation, evidence validation, and responsive dashboards. [The PRD](rewind_time_PRD.md) is the source of truth, alongside the technical architecture and UI/UX specification. Phase 4 has not started and requires approval.

## Local setup

Use Node.js 22.3+ (22 or 24 LTS recommended) and npm. Validated locally with Node 24 on Windows.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. Upload previews and the fictional demo work without credentials. Copy `.env.example` to `.env.local` to configure private storage and interpretation. Never commit credentials or prefix secrets with `NEXT_PUBLIC_`.

## Available workflows

- `/new`: choose a year, add multiple CSV/TXT/JSON/PDF files using drag-and-drop or the file picker, process them, inspect paginated records, correct file categories, remove files, retry, or clear the session.
- `/demo`: four downloadable fictional exports, curated and explicitly labeled findings, calculated totals, and real source citations. No live AI call or account is needed.
- `/demo/timeline` and `/demo/insights`: monthly coverage, turning points, filters, and evidence drawers. Analyst, planning, and story routes explain their later-phase scope.
- `/account`: Supabase email/password sign-in and registration. `/analyses`: private saved analyses. `/analyses/[id]`: persisted sources, calculations, consent-gated interpretation, retry state, and deletion.
- `POST /api/uploads`: bounded multipart processing (`files`, `analysisId`, `year`); returns per-file outcomes. A bad file does not discard successful siblings. Responses are private and non-cacheable.

Private API routes verify the Supabase user and enforce ownership. Database row-level security also isolates accounts. Application writes use server-only service credentials; browsers cannot write computed analysis rows directly. Upload session IDs are not authentication credentials.

## Privacy and lifetime

Preview uploads are processed temporarily and held in page memory. Saving requires explicit acknowledgement and persists normalized records, source excerpts, category choices, and computed aggregates to the private account; original upload files are not stored. Refresh clears an unsaved preview. Saved analyses survive refresh. AI interpretation requires a separate acknowledgement and sends bounded source excerpts and aggregates to Gemini with `store:false`; provider data-use terms still apply. Delete analysis removes associated content. Request timestamps without content may remain for rate limiting until the next request prunes entries older than 24 hours.

A failed retry retains earlier successful previews. Cancel stops the browser request; any server work already underway remains subject to its processing deadline. Removal discards the selected file and its preview; reprocess the remaining files to refresh cross-file duplicate references.

## Input contracts and normalization

| Format | Supported shape | Source reference | Limitations |
| --- | --- | --- | --- |
| CSV | UTF-8 with unique, nonempty headers; quoted commas and multiline cells supported | Logical CSV row including header | Headers are trimmed, malformed rows reject the file, no silent truncation |
| TXT | UTF-8; each nonempty physical line is a record | Original line number | Only a leading ISO date followed by whitespace/end-of-line is recognized; multiline entries are not merged |
| JSON | Array of nonempty objects or an object containing a `records` array | `$[index]` or `$.records[index]` | Top-level date/category/numeric fields normalized; nested data retained as source content |
| PDF | Unlocked, text-based PDF | Original page number | One record per text-bearing page; no OCR, image/attachment parsing, table guarantees, or automatic date inference |

Dates accept valid `YYYY-MM-DD` or ISO timestamps with an explicit timezone. Timestamps normalize to UTC, which can change the day/year; original date values are retained. Ambiguous, invalid, numeric, and missing dates remain undated with explanations. Records outside the selected year are flagged and retained. Recognized structured date fields: `date`, `timestamp`, `datetime`, `record_date`, `start_date`.

Source records contain stable session-scoped IDs, file IDs, source locators, original content, normalized dates, categories, and finite numeric fields. Numeric-looking identifiers, leading-zero strings, currency strings, and non-finite values are not coerced into authoritative numbers. Recognized metrics are summed deterministically in Phase 3; other numeric fields remain source data.

File categories are deterministic filename suggestions. A matching explicit record category is retained until the user overrides the file category. Changes apply to all records in that file. Exact file bytes detect renamed duplicates; duplicate files are skipped. Exact repeated record content and normalized date are flagged but retained; this does not identify fuzzy or semantically similar duplicates.

## Resource controls

| Variable | Default | Hard ceiling |
| --- | --- | --- |
| `MAX_UPLOAD_SIZE_MB` | 2 MiB per file | 3 MiB |
| `MAX_BATCH_SIZE_MB` | 3 MiB total file bytes | 3 MiB |
| `MAX_UPLOAD_FILES` | 10 | 20 |
| `MAX_RECORD_COUNT` | 5,000 across a batch | 10,000 |
| `MAX_EXTRACTED_TEXT_CHARS` | 500,000 across a batch | 1,000,000 |
| `MAX_PDF_PAGES` | 50 per PDF | 100 |
| `INGESTION_TIMEOUT_MS` | 20,000 per read/processing stage | 30,000 |

Individual normalized records are capped at 20,000 characters. The request reader bounds actual streamed bytes, including when Content-Length is absent or incorrect, with a 64 KiB multipart allowance. File extensions, MIME compatibility, text encoding, PDF signatures, and parsed contents are validated on the server. Browser checks are only a convenience.

PDF parsing uses a separate Node process with a 128 MiB JavaScript heap cap, bounded output, page/text limits, and a hard wall-clock timeout. Native allocations are not covered by the JavaScript heap cap. The child executes fixed application code and receives uploads only as data; PDF evaluation is disabled. This isolation avoids native PDF-library worker-thread instability observed on Windows. Diagnostics are not forwarded because they may contain source content.

This route uses the Node runtime, not Edge. Deployment must verify child-process support, traced PDF dependencies, memory/concurrency constraints, hosting request/response limits, and abuse controls. Deployment and load testing remain Phase 6 work; the local build is not proof of hosting compatibility.

## Validation

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
npm start
```

- Lint fails on warnings. Type checking generates Next.js route types and runs strict TypeScript.
- `npm test` runs parser, date, duplicate, budget, request-reader, PDF process, and synthetic dataset checks using Node's test runner with `tsx`.
- Browser/API tests run against the production build on port 3100 at desktop and mobile sizes using installed Google Chrome. Run the build first; install Chrome if missing. They exercise all four upload formats, partial failures, categories, retries, pagination, drag/drop, deletion, reload clearing, escaped content, demo isolation, navigation, and server-side rejection paths.
- Screenshots and failure traces go to ignored `test-results/`; tests use synthetic content only. No business-logic tests depend on live AI or storage.

## Code map

- `src/app/new/page.tsx`: upload entry point and server-provided limits.
- `src/app/api/uploads/route.ts`: request validation and ingestion boundary.
- `src/lib/ingestion`: bounded reading, validation, parsers, date normalization, stable references, duplicate detection, and batch orchestration.
- `src/types/ingestion.ts`: canonical records, file results, categories, and source locator contracts.
- `src/components/ingestion`: responsive upload state, record preview, category correction, and source inspection.
- `src/lib/demo/dataset.ts` and `public/demo`: isolated fictional exports processed through the same service.
- `tests/unit`, `tests/fixtures`, and `tests/*.spec.ts`: unit fixtures and production-browser/API checks.

The UI uses ink, ivory, amber, and semantic evidence colors from the UI/UX specification. It includes a desktop rail, mobile navigation, keyboard-operable evidence drawers, visible focus, chart data tables, and reduced-motion support. Basic responsive checks do not constitute a full accessibility or cross-browser audit.

## Dependencies

[Papa Parse](https://www.npmjs.com/package/papaparse) 5.7.2 (MIT) handles CSV quoting and delimiter detection. [pdf-parse](https://www.npmjs.com/package/pdf-parse) 2.4.5 (Apache-2.0) supplies maintained PDF text extraction on compatible Node versions; its bundled declarations and installed package metadata were checked. `server-only` prevents the upload route from entering a client bundle; `tsx` runs TypeScript unit tests. Added Zod for structured contracts, Recharts for charts, Radix Dialog for modal focus management, and Supabase JS for authentication/storage. Gemini usage depends on your project quota and billing configuration; tests do not make live calls unless explicitly invoked. Exact versions are reproducible through `package-lock.json`.

See [Phase 3 implementation and validation](docs/phase-3.md) for service setup, architecture, checks, and remaining live-validation limitations.

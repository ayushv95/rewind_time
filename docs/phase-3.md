# Phase 3: AI analysis and dashboard

Scope: private persistence, deterministic aggregation, Gemini interpretation, evidence validation, monthly views, patterns and turning points. Phase 4 conversation, retrieval, challenges, and corrections are not implemented. Planning, sharing, and story generation also remain deferred.

## Service setup

1. Copy `.env.example` to ignored `.env.local`. Set `SUPABASE_URL`, its public anon/publishable key in `SUPABASE_ANON_KEY`, and the server-only `SUPABASE_SERVICE_ROLE_KEY`. Never put elevated credentials in the public-key field or `NEXT_PUBLIC_` variables.
2. Review and apply `supabase/migrations/202612190001_phase3.sql` to the intended Supabase project. It creates six tables, owner-scoped read policies, and three server-only transactional functions. Inspect any existing schema before applying; this is the initial migration, not an idempotent upgrade of pre-existing tables.
3. Enable Supabase email/password authentication and configure the appropriate site URL and email confirmation settings. Sign up through `/account`; confirmation may be required before sign-in.
4. Set `AI_PROVIDER=gemini`, `GEMINI_MODEL` to an available Interactions API model, and `GEMINI_API_KEY`. Restart the application after changing configuration. Keys remain on the server except the deliberately public Supabase key.
5. Preview sources under `/new`, acknowledge private storage, and save. On the saved page, separately review provider data use and acknowledge AI processing before interpretation.

Supabase MCP registration and OAuth succeeded for the supplied project. The running tool session does not expose that newly registered server; reopening Codex is required for live migration and account validation. MCP authentication does not populate the application's environment variables.

## Implementation map

- `src/lib/analysis`: deterministic calculations, bounded context, evidence validation, and provider orchestration.
- `src/lib/ai`: provider interface, versioned prompt, strict Zod contracts, and Gemini Interactions adapter.
- `src/lib/supabase` and `src/app/api/analyses`: verified account identity, RLS reads, server-authorized writes, saved results, and deletion.
- `src/components/analysis`: responsive shell, overview, timeline, filters, accessible chart table, evidence drawers, and private processing states.
- `src/lib/demo`: clearly labeled curated fictional findings validated against the same calculated data and evidence rules.

## Data and validation behavior

Original files are re-parsed at save time; client previews are never trusted as canonical data. Exact repeats, undated entries, and other years remain inspectable but are excluded from year aggregates. Counts cover all included records. Sums recognize explicit hours, minutes, steps, distance_km, and amounts with an explicit currency. Files and currencies remain separate. Decimal totals reject unsupported precision or unsafe magnitude rather than silently rounding.

AI context is capped at 60,000 serialized characters, 120 source excerpts, and 2,000 characters per excerpt. Month sampling is round-robin. Aggregate context is bounded too; the application records how much context was supplied. Gemini receives structured response requirements and `store:false`; this is not a promise of zero provider retention under all service terms. Consult [Gemini data-use terms](https://ai.google.dev/gemini-api/terms).

Validation rejects malformed results, unknown citations, cross-analysis references, out-of-period evidence, incorrect numeric claims, and confidence levels lacking their required source counts. Turning points require evidence from different months. Invalid output is never published. These mechanical checks cannot prove that a narrative interpretation is semantically correct; source inspection and explicit limitations remain essential. All saved findings are private.

Completed interpretations are reused on reload. Atomic database claims allow only one current attempt, with a 90-second lease, 60-second retry cooldown, three attempts per analysis, and five attempts per account per hour. Failed or timed-out requests preserve sources and calculations. Deleting an analysis cascades through its content; rate-limit timestamps temporarily survive deletion to prevent quota bypass.

## Validation and limits

Local results on 2026-12-19: lint passed with no warnings; strict type checking passed; all 26 unit/database tests passed; production build passed; all 16 desktop/mobile browser tests passed. Responsive checks cover 320, 375, 768, 1024, and 1440 pixels. Desktop and mobile screenshots were inspected. `git diff --check` passed, `.env.local` is ignored, and the browser bundle contained no configured secret values.

Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, then `npm run test:e2e`. Unit tests use synthetic records and embedded PostgreSQL (PGlite) for the actual migration, RLS ownership, atomic saves, claims, and deletion. Browser tests cover demo filters, drawer focus, sparse months, responsive navigation, uploads, private error/reload/deletion UI with mocked services, and unauthenticated API rejection.

`npm run validate:gemini` is an explicit live call using a small synthetic fixture; it is never included in the default tests. On 2026-12-19, the model-list API confirmed the configured model was available, but inference returned HTTP 503 due to high demand. Earlier attempts timed out. Successful live interpretation remains unverified. The application reported provider unavailability without publishing a fabricated result.

Live Supabase migration, email authentication, persistence, and account-isolation validation remain pending the reopened MCP session and application credentials. Local SQL tests are not a substitute for these live checks. Hosting compatibility, production hardening, load testing, and a full accessibility audit remain Phase 6 work.

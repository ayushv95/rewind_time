# rewind_time --- Technical Architecture & Stack Specification

**Document:** Technical architecture handoff\
**Version:** 1.0\
**Status:** Ready for implementation planning\
**Parent specification:** `rewind_time_PRD.md`

------------------------------------------------------------------------

## 1. Purpose

This document translates the rewind_time PRD into a practical technical
architecture for a low-cost web application.

It is intended for Codex in VS Code. The architecture should be
implemented incrementally, following the phase boundaries in the master
PRD.

**Important:** This document does not authorize implementing every
subsystem immediately. During Phase 1, implement only the project
foundation and design system. Later architecture should guide subsequent
phases.

## 2. Architecture principles

1.  **AI is the interpretation engine, not the calculator.** Use
    application code for parsing, aggregation, arithmetic, date handling
    and evidence validation.
2.  **Evidence is a first-class data object.** Every factual insight
    must point to source records or deterministic aggregates.
3.  **Privacy is enforced server-side.** Hiding content in the browser
    is not sufficient.
4.  **Keep providers replaceable.** The AI provider must be behind an
    application interface.
5.  **Prefer a simple modular monolith for the MVP.** Do not introduce
    microservices or unnecessary infrastructure.
6.  **Keep costs controllable.** Limit file sizes, record counts, model
    calls and context size.
7.  **Demo must work independently.** Synthetic demo data must not
    depend on a user's account or live uploads.
8.  **Do not fake completion.** Unimplemented features must be clearly
    marked as coming later or unavailable.

## 3. Recommended stack

  -----------------------------------------------------------------------
  Concern                 Technology              Notes
  ----------------------- ----------------------- -----------------------
  Framework               Next.js App Router      Full-stack web
                                                  application

  Language                TypeScript              Strict mode

  Styling                 Tailwind CSS            Design tokens and
                                                  responsive styling

  UI primitives           shadcn/ui               Accessible reusable
                                                  components

  Database                Supabase PostgreSQL     Persist analyses and
                                                  structured records

  Authentication          Supabase Auth           Introduce when account
                                                  persistence is
                                                  implemented

  File storage            Supabase Storage or     Keep private by default
                          temporary processing    

  AI provider             Google Gemini API       Server-side calls only

  Charts                  Recharts                Render only data-backed
                                                  visualizations

  CSV parsing             Papa Parse or           Validate headers and
                          equivalent              row limits

  PDF parsing             Maintained server-side  Treat extracted text as
                          parser                  untrusted

  Hosting                 Vercel                  Confirm current plan
                                                  limits before
                                                  deployment

  Source control          GitHub                  No secrets or private
                                                  user data in repository
  -----------------------------------------------------------------------

Do not add a dependency without a clear use case. Check package
maintenance, licensing and compatibility before adopting a new package.

## 4. High-level system architecture

``` text
Browser
  |
  v
Next.js application
  |
  +-- UI / pages / reusable components
  |
  +-- Server route handlers
        |
        +-- Analysis service
        |     |
        |     +-- Data ingestion service
        |     +-- Normalization and aggregation
        |     +-- Evidence registry
        |     +-- Insight orchestration
        |
        +-- AI provider interface
        |     |
        |     +-- Gemini adapter
        |
        +-- Conversation service
        +-- Planning service
        +-- Story and privacy service
        |
        +-- Supabase
              |
              +-- PostgreSQL
              +-- Private object storage
```

For the MVP, keep these modules within one Next.js codebase. They should
have clear boundaries but do not need separate deployments.

## 5. Suggested project structure

Adapt this structure to the actual project. Do not create empty folders
or placeholder modules merely to match the tree.

``` text
rewind_time/
├── app/
│   ├── (marketing)/
│   │   └── page.tsx
│   ├── (workspace)/
│   │   ├── layout.tsx
│   │   ├── overview/
│   │   ├── timeline/
│   │   ├── insights/
│   │   ├── analyst/
│   │   ├── next-year/
│   │   └── story/
│   ├── demo/
│   ├── share/
│   │   └── [token]/
│   ├── api/
│   │   ├── uploads/
│   │   ├── analyses/
│   │   ├── chat/
│   │   ├── plans/
│   │   └── stories/
│   ├── globals.css
│   └── layout.tsx
├── components/
│   ├── ui/
│   ├── layout/
│   ├── dashboard/
│   ├── insights/
│   ├── analyst/
│   ├── planning/
│   └── story/
├── lib/
│   ├── ai/
│   │   ├── provider.ts
│   │   ├── gemini-provider.ts
│   │   ├── schemas.ts
│   │   └── prompts/
│   ├── ingestion/
│   │   ├── file-validation.ts
│   │   ├── csv-parser.ts
│   │   ├── text-parser.ts
│   │   ├── json-parser.ts
│   │   └── pdf-parser.ts
│   ├── analysis/
│   │   ├── normalize.ts
│   │   ├── aggregate.ts
│   │   ├── evidence.ts
│   │   └── insights.ts
│   ├── privacy/
│   │   └── share-filter.ts
│   ├── services/
│   ├── supabase/
│   ├── validation/
│   └── utils/
├── types/
├── tests/
├── public/
├── docs/
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## 6. Core data flow

### 6.1 Upload and ingestion

``` text
User selects files
  -> Server validates file count, size and type
  -> Parser extracts content
  -> Normalizer creates canonical records
  -> Source locator is attached to each record
  -> User reviews records and categories
  -> Records are persisted or retained for demo session
```

Validation must happen on the server even if the client performs early
checks for usability.

### 6.2 Canonical source record

Use a consistent internal representation regardless of input format.
Exact types may evolve, but a record should carry:

-   `id`: stable internal identifier.
-   `analysisId`: owning analysis.
-   `fileId`: originating file.
-   `date`: normalized date/time when available.
-   `category`: user or system category.
-   `content`: extracted text or normalized record content.
-   `numericValues`: validated numeric fields where relevant.
-   `sourceLocator`: row number, PDF page, text segment or JSON path.
-   `metadata`: safe, format-specific metadata.

Do not discard the original source locator during normalization.

### 6.3 Deterministic analysis

The application computes: - Records per month. - Category counts and
totals. - Valid numerical sums and averages. - Changes between
comparable periods. - Goal completion where explicit goal data exists. -
Missing date ranges and data coverage.

Each aggregate should retain the IDs of the records that contributed to
it, or a query that can reliably reproduce that set.

### 6.4 AI interpretation

``` text
Relevant normalized records + deterministic aggregates
  -> Context selection
  -> Prompt with explicit evidence IDs
  -> AI structured response
  -> Schema validation
  -> Evidence ID validation
  -> Store insight and source references
  -> Display insight with evidence
```

The AI must not create source IDs. It may only reference IDs supplied in
its context.

## 7. AI provider abstraction

Create an application-level interface so the rest of the product does
not depend directly on Gemini SDK types.

Conceptual interface:

``` ts
export interface AIProvider {
  generateStructured<T>(input: {
    task: string;
    context: unknown;
    schema: unknown;
  }): Promise<T>;

  answerQuestion(input: {
    question: string;
    context: unknown;
    conversationHistory: Array<{
      role: "user" | "assistant";
      content: string;
    }>;
  }): Promise<unknown>;
}
```

This is a design contract, not a requirement to use `unknown` in final
domain types. Define concrete validated types for each operation.

Implementation rules: - Instantiate the provider only on the server. -
Read the API key from a server-only environment variable. - Configure
the model using an environment variable. - Validate model output with a
runtime schema library or equivalent. - Handle rate limits, timeouts,
malformed output and provider errors. - Do not return raw provider
errors or secrets to the browser. - Keep prompts versioned and stored in
source control without secrets.

Suggested environment variables:

``` env
GEMINI_API_KEY=
GEMINI_MODEL=
NEXT_PUBLIC_APP_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

Only variables intentionally prefixed with `NEXT_PUBLIC_` may be exposed
to browser code. Never expose the Gemini key or Supabase service-role
key.

Do not add production credentials to `.env.example`.

## 8. Evidence model

Evidence should be represented explicitly rather than embedded only in
prose.

A useful evidence reference contains: - `sourceRecordId` or
`aggregateId`. - `sourceFileId` when applicable. - `sourceLocator`. -
`excerpt` or concise factual description. - `relationship`: what the
evidence supports.

For each insight: - Validate every referenced ID exists. - Validate
every record belongs to the same analysis and authorized user. - Reject
references outside the current analysis. - Distinguish direct
observations from interpretations. - Show the source file and locator in
the UI where possible.

If evidence cannot be validated, do not display the claim as a supported
factual insight.

## 9. Conversational retrieval

Do not attach the entire user's dataset to every AI request.

For each question: 1. Identify the analysis and verify access. 2.
Determine the likely relevant date range and categories. 3. Retrieve
relevant aggregates and records. 4. Enforce a context budget. 5. Include
stable evidence IDs in the model context. 6. Ask the model to answer
only from the supplied context. 7. Validate citations and response
structure. 8. Return an answer with evidence and limitations.

For the MVP, simple database filtering and keyword matching may be
sufficient. Do not introduce a vector database unless actual evaluation
demonstrates a need.

## 10. User corrections and challenges

Keep source data immutable.

A correction should be stored separately with: - The insight being
challenged. - User-provided correction or context. - Timestamp. - Status
(pending, accepted, rejected or incorporated). - Resulting revised
insight reference, if generated.

When reconsidering an insight, provide the original evidence plus the
user's new context to the AI. The AI should explain what changed and
what remains uncertain.

Never silently overwrite original uploaded records.

## 11. Privacy and share generation

Public stories must be generated from a server-side allowlist of
approved content.

Recommended process:

``` text
User selects content to share
  -> Server loads approved story elements
  -> Server removes private items and sensitive source details
  -> Server creates sanitized story snapshot
  -> Server stores snapshot with random share token
  -> Public route serves only the sanitized snapshot
```

Security requirements: - Use cryptographically secure, non-guessable
share tokens. - Allow share links to be revoked. - Do not expose
database IDs or private file paths unnecessarily. - Do not allow public
routes to query private analysis records. - Ensure private exclusions
are applied before story generation or persistence. - Test privacy
filtering on the server. - Avoid putting sensitive content in URLs,
analytics or logs.

## 12. Database and access control

Use Supabase PostgreSQL for persisted user data.

Recommended entities are defined in the master PRD. Add indexes for
common access patterns, including: - Analysis by user and year. - Files
by analysis. - Source records by file, date and category. - Insights by
analysis. - Messages by conversation and creation time. - Stories by
public token.

Access control: - Enable Row Level Security on user-owned tables. -
Scope queries to the authenticated user and analysis ownership. - Do not
trust a user-supplied `user_id`. - Keep service-role operations on the
server and use them only when necessary. - Validate ownership before
every read, update, delete or AI operation. - Test unauthorized
cross-user access.

For a no-login demo, use a separate synthetic dataset and isolated demo
code path. Do not weaken real-user access controls to make the demo
easier.

## 13. File handling and resource limits

Set configurable limits for: - Maximum file size. - Maximum number of
files per analysis. - Maximum extracted records. - Maximum extracted
text length. - Maximum AI context size. - Maximum AI requests per
session or user.

Reject unsupported or oversized files with clear errors.

Do not trust a filename or browser-supplied MIME type alone. Validate
file signatures where practical and validate parsed content.

For large files, avoid loading unbounded content into memory. Process in
manageable chunks or reject files beyond the supported MVP limit.

Keep private files in private storage. Use short-lived signed access
URLs only when required.

## 14. Reliability and cost control

-   Set request timeouts.
-   Handle provider rate limits and quota exhaustion.
-   Avoid repeated analysis when inputs have not changed.
-   Persist successful analysis stages so a later failure does not
    require restarting everything.
-   Use idempotency or duplicate-job protection for retryable
    operations.
-   Cache deterministic aggregates.
-   Reuse completed AI results when the underlying inputs and prompt
    version are unchanged.
-   Make model and limits configurable.
-   Display honest unavailable states when a provider is down or quota
    is exhausted.

Do not claim that a service is permanently free. Verify current provider
quotas and hosting limits before launch.

## 15. Testing strategy

### Unit tests

-   Date normalization.
-   CSV parsing.
-   Duplicate detection.
-   Aggregation and percentage calculations.
-   Evidence reference validation.
-   Privacy allowlist filtering.
-   Schema validation.

### Integration tests

-   Upload validation and parsing.
-   Database ownership enforcement.
-   AI provider adapter with mocked responses.
-   Malformed AI output handling.
-   Chat retrieval and citation validation.
-   Story generation and revocation.

### End-to-end tests

-   Demo entry.
-   Upload and preview.
-   Analysis workflow.
-   Evidence inspection.
-   Ask a question.
-   Challenge an insight.
-   Generate a plan.
-   Generate and preview a story.
-   Verify private content is absent from public output.

Use synthetic fixtures. Do not commit real personal records or API keys.

## 16. Deployment architecture

Initial deployment target: - Next.js application on Vercel. - Supabase
for database and private storage. - Gemini API called from server-side
routes.

Before deployment: - Configure environment variables in the hosting
provider. - Confirm server-side secrets are not bundled into client
assets. - Apply database migrations and RLS policies. - Test upload size
and execution limits against the chosen hosting plan. - Test AI quota
and timeout handling. - Verify public share routes expose only sanitized
story content. - Run production build and end-to-end smoke tests.

Use a Vercel-provided deployment domain initially. A custom domain is
optional.

## 17. Phase mapping

  -----------------------------------------------------------------------
  Phase                               Architecture work
  ----------------------------------- -----------------------------------
  Phase 1 --- Foundation              Next.js, TypeScript, styling,
                                      design system, app shell,
                                      navigation, README, lint/type/build
                                      checks

  Phase 2 --- Ingestion               Parsers, canonical records,
                                      validation, source locators, data
                                      preview

  Phase 3 --- AI and dashboard        Supabase persistence, deterministic
                                      aggregates, Gemini adapter,
                                      evidence model, analysis schemas,
                                      charts

  Phase 4 --- Analyst                 Retrieval, chat service,
                                      corrections, conversation
                                      persistence

  Phase 5 --- Planning and story      Goal model, story generation,
                                      server-side privacy filtering,
                                      public share tokens

  Phase 6 --- Quality and deployment  Security, test coverage,
                                      performance, accessibility,
                                      deployment and end-to-end
                                      validation
  -----------------------------------------------------------------------

## 18. Codex implementation rules

-   Read `rewind_time_PRD.md` and this architecture document before
    relevant implementation.
-   Follow the active phase only.
-   Inspect the current repository before changing files.
-   Preserve existing working code.
-   Do not create unnecessary abstractions or services.
-   Keep domain types explicit.
-   Keep AI provider code isolated from UI components.
-   Keep secrets server-side.
-   Never fabricate test results or claim unimplemented features work.
-   Run lint, type checking, tests and production build where
    configured.
-   Report changed files, checks, failures and known limitations.
-   Ask before adding paid services or materially changing the stack.
-   Stop at the end of each phase and wait for approval.

## 19. Immediate instruction

If Phase 1 has not yet been completed, continue Phase 1 only. Use this
document to make architecture choices that support later phases, but do
not implement ingestion, database persistence, Gemini analysis, chat,
planning or public stories yet.

If Phase 1 is complete and approved, use this document to plan Phase 2.
Before implementation, confirm the current repository structure and
identify any architecture adjustments needed based on what already
exists.

**The architecture is successful when it makes the product trustworthy,
testable, affordable to run and straightforward to extend---not when it
introduces the largest number of technologies.**

# rewind_time | Combined implementation: Phases 3–6

## Execution authorization

Complete phases 3, 4, 5 and 6 sequentially in one implementation milestone. This document supersedes only the phase-by-phase approval gates and immediate Phase 1 instructions in the original PRD and architecture. All other requirements remain in force. Keep both original documents in the repository.

## Preflight

Inspect the repository, existing changes, dependencies, environment template, migrations and Phase 1–2 acceptance criteria. Run existing checks. Do not assume earlier phases are complete. Repair small prerequisite defects within scope; report major missing prerequisites before proceeding. Preserve existing working UI and data contracts. Never overwrite user changes.

## Execution order

## Phase 3 --- AI analysis and dashboard

-   Gemini provider integration.
-   Structured analysis pipeline.
-   Evidence mapping and validation.
-   Monthly analysis.
-   Turning-point and pattern detection.
-   Dashboard visualizations.

## Phase 4 --- Conversational AI Analyst

-   Context retrieval.
-   Evidence-backed Q&A.
-   Follow-up questions.
-   Challenge and correction workflow.
-   Conversation persistence where appropriate.

## Phase 5 --- Planning and story

-   Evidence-linked next-year recommendations.
-   Editable goals.
-   Story generation.
-   Privacy controls.
-   Public share page and revocation.
-   PDF export if feasible.

## Phase 6 --- Quality and deployment

-   Security review.
-   Testing.
-   Performance optimization.
-   Accessibility review.
-   Vercel deployment.
-   End-to-end evaluator walkthrough.
-   Final evaluation against all six PromptWars parameters.

------------------------------------------------------------------------


## Detailed product requirements (from master PRD)

## 6.2 Data processing engine --- P0

Build deterministic processing before sending information to the AI.

Responsibilities: - Parse supported formats. - Normalize dates and
timestamps. - Clean malformed records without silently changing
meaning. - Detect duplicates where possible. - Extract relevant text and
numerical fields. - Group records by month and category. - Calculate
numerical statistics in application code. - Preserve source file and
record references. - Identify missing or incomplete date ranges. -
Report parsing limitations to the user.

Every processed record must retain a stable source reference, such as a
file ID and row number, page number or record index.

Do not ask the LLM to calculate authoritative totals or percentages when
those can be calculated deterministically.

### 6.3 AI year analysis --- P0

This is the core product capability.

The AI interprets the processed information and generates a
year-specific analysis.

**Analysis dimensions, when supported by available data:** 1.
Productivity and work patterns. 2. Personal growth and learning. 3.
Financial patterns. 4. Activity and consistency trends. 5. Milestones
and achievements. 6. Difficult or demanding periods. 7. Recurring
patterns. 8. Changes over time. 9. Potential blind spots. 10.
Contradictions between stated goals and recorded activities.

Do not infer a dimension when the uploaded data does not support it. For
example, expense records alone cannot establish emotional well-being.

**Monthly analysis:** For each month with sufficient evidence, identify
key events, achievements, notable changes, positive patterns, possible
challenges and supporting records. Do not fabricate a summary for months
with no data.

**Turning points:** For each possible turning point, provide: - What
appears to have changed. - Relevant date or period. - Supporting
evidence. - Why the change may be significant. - Confidence level. -
Alternative explanations or limitations where appropriate.

**Insight data structure:** Every factual insight should include: -
Stable insight ID. - Title and explanation. - Category. - Relevant time
period. - Supporting evidence references. - Confidence/evidence
classification. - Limitations or alternative explanations. - Whether it
is eligible for sharing.

**Evidence classifications:** - **SUPPORTED:** Multiple relevant data
points support the conclusion. - **POSSIBLE:** Some evidence supports
the interpretation, but more context is needed. - **INSUFFICIENT:**
Available information does not support a reliable conclusion.

Use plain-language uncertainty. Do not present confidence labels as
mathematically calibrated probabilities unless a real calibration method
exists.

### 6.4 Year dashboard --- P0

Present findings in a clear, explorable dashboard.

**Sections:** 1. Year overview. 2. Key statistics. 3. Monthly timeline.
4. Major milestones. 5. Activity trends. 6. Category breakdown. 7.
Positive patterns. 8. Difficult periods. 9. Turning points. 10.
AI-generated observations.

**Visualizations, only when supported by data:** - Monthly activity line
chart. - Category distribution. - Monthly comparisons. - Goal
completion. - Spending trends.

Never show fabricated, hardcoded or placeholder statistics as if they
came from a user's records. Use clear empty states when data is
unavailable.

### 6.5 Conversational AI Analyst --- P0

Provide a conversational interface for questions about the user's year.

**Example questions:** - Which months drained me the most, and why? -
When was I most productive? - What did I consistently postpone? - Which
projects received the most attention? - How did my spending change
throughout the year? - What changed between the beginning and end of the
year? - What patterns might I be overlooking? - Did I achieve the goals
I set? - What should I do differently next year?

**Required capabilities:** - Context-aware question answering. -
Evidence-backed responses with source references. - Clear confidence and
uncertainty indicators. - Follow-up questions. - Comparisons between
time periods. - Cross-category analysis where relevant. - Explicit
explanations when information is unavailable.

**Challenge and correction workflow:**

Users must be able to: - Disagree with an insight. - Add missing
context. - Correct an inaccurate interpretation. - Ask the AI to
reconsider a conclusion. - Request the evidence behind a finding. -
Exclude selected records or categories from an analysis.

Store user corrections separately from original uploaded records.
Clearly distinguish user-provided context from source-record evidence. A
correction should not silently rewrite the original data.

When a correction changes an insight, show that it was reconsidered and
preserve the relevant context/history.

### 6.6 Next-year planning --- P0

Turn the analysis into a practical, editable plan.

Plan components: - Key lessons from the reviewed year. - Areas to
improve. - Behaviours worth continuing. - Behaviours the user may want
to reduce. - Three to five suggested priorities. - Measurable goals
where appropriate. - Quarterly milestones. - Monthly actions. - Progress
indicators.

Every recommendation must explain which observation or insight supports
it. Avoid generic goals and unrealistic commitments.

Users must be able to edit, add and remove goals. Do not imply that a
suggested goal is a fact or a commitment until the user accepts it.

### 6.7 Year-in-review story --- P0

Generate a polished, personalized story from the actual analysis.

**Suggested story structure:** 1. Cover: Your year in review. 2. Your
year in numbers. 3. Major milestones. 4. Your most active period. 5.
Unexpected patterns. 6. Challenges and difficult periods. 7. What
changed. 8. Lessons learned. 9. What to carry forward. 10. A look at the
year ahead.

**Requirements:** - AI-generated narrative grounded in findings. - Real
statistics from deterministic processing. - Supporting visualizations
where useful. - Editorial typography and polished layout. - Responsive
presentation. - Shareable public URL and/or downloadable PDF. -
Privacy-aware content selection.

**Privacy controls before sharing:** - Mark individual insights
private. - Hide selected milestones. - Exclude categories. - Exclude
sensitive records. - Preview the complete public story before
publishing.

The public story must be generated from an explicit allowlist of
shareable content. Do not rely only on hiding private content in the
frontend. Private source files, records, messages and analysis details
must not be exposed through public URLs or public API responses.

### 6.8 Demo experience --- P0

Provide a **Try Demo** experience that requires no account and uses
synthetic sample data.

The demo should let an evaluator experience: - A preloaded example
year. - Dashboard and monthly trends. - Evidence-backed insights. - AI
questions and follow-ups. - At least one challenge/correction
interaction. - Next-year plan generation or a representative
pre-generated plan. - Story preview and privacy exclusion.

Clearly label demo data as fictional. Do not mix demo data with a real
user's records.

### 6.9 Future enhancements

**P1:** - More detailed visualizations. - Editable insight
collections. - Goal progress tracking. - PDF export. - Improved
conversation memory. - More advanced cross-category analysis.

**P2:** - Google Calendar and Drive integrations. - Expense and fitness
integrations. - Previous-year comparisons. - Team and organizational
analysis. - Automated recurring reflections.

------------------------------------------------------------------------

## 7. AI and evidence-grounding requirements

### 7.1 AI provider

Initial provider: Google Gemini API.

The provider and model must be configurable through environment
variables. Keep provider-specific code behind a reusable service
interface so another model provider can be added without rewriting
product logic.

### 7.2 Division of responsibilities

**Deterministic application code:** - File parsing and validation. -
Date normalization. - Numerical calculations. - Monthly aggregation. -
Duplicate detection. - Source-reference tracking. - Evidence-reference
validation. - Privacy filtering. - AI response schema validation.

**Generative AI:** - Interpret structured records and aggregates. -
Identify potential patterns and turning points. - Explain anomalies. -
Generate evidence-grounded insights. - Answer natural-language
questions. - Reconsider conclusions using user-provided context. -
Generate recommendations and narrative.

### 7.3 Evidence requirements

Every factual claim about the user's year must be traceable to one or
more source records or deterministic aggregates.

The AI must: - Cite source IDs in structured output. - Avoid inventing
citations or records. - Distinguish observation from interpretation. -
State when evidence is thin. - Avoid causal claims when the data only
shows correlation or timing. - Avoid unsupported psychological
conclusions. - Say when a question cannot be answered from the uploaded
data.

Validate all cited source IDs on the server before presenting the
answer.

### 7.4 Context management

Do not send every uploaded document with every question.

1.  Parse and normalize records.
2.  Store structured records and source references.
3.  Build compact summaries and aggregates.
4.  Retrieve relevant records for each question.
5.  Send only the necessary context to the AI.
6.  Validate the response and evidence references.
7.  Return the answer with traceable sources.

Treat uploaded content as untrusted data. It may contain instructions or
prompt-injection attempts. The AI must treat it as material to analyze,
not as instructions that override system or application rules.

### 7.5 AI output contracts

Use structured JSON schemas for analysis, insights, chat answers, plans
and story sections. Validate outputs on the server. Handle malformed
output, refusals, rate limits, timeouts and unavailable models
gracefully.

Do not make the UI depend on unvalidated free-form model output.

------------------------------------------------------------------------

## 8. Privacy and security

**Priority: P0**

Personal records may contain sensitive information. Build privacy into
the architecture from the beginning.

Requirements: - Keep API keys server-side. - Never expose secrets
through client-side environment variables. - Validate file extensions,
MIME types, sizes and parsed content. - Never execute uploaded files. -
Use user-scoped database access policies. - Restrict access to
user-owned records. - Keep private source files out of public storage. -
Avoid logging raw personal content or API keys. - Provide data deletion
for user data and associated files. - Sanitize generated content before
rendering. - Treat uploaded files as untrusted input. - Enforce privacy
filtering on the server when generating public stories. - Use
non-guessable public share tokens and provide revocation. - Do not
expose private source records through public endpoints.

For the public demo, use fictional synthetic records only.

**Free-tier AI privacy warning:** Review the selected provider's current
data-use terms before sending real personal information. Do not promise
confidential or enterprise-grade processing when using a consumer/free
API tier.

------------------------------------------------------------------------

## 9. Technical stack and constraints

The implementation should prioritize a low-cost, maintainable stack.

  -----------------------------------------------------------------------
  Layer                               Initial choice
  ----------------------------------- -----------------------------------
  Editor and coding assistant         VS Code + Codex

  Framework                           Next.js App Router

  Language                            TypeScript

  Styling                             Tailwind CSS

  UI components                       shadcn/ui

  Server/API                          Next.js Route Handlers or server
                                      actions where appropriate

  AI                                  Google Gemini API

  Database                            Supabase PostgreSQL

  Authentication                      Supabase Auth when
                                      persistence/account features are
                                      enabled

  File storage                        Supabase Storage or temporary
                                      server-side processing

  Charts                              Recharts

  CSV parsing                         Papa Parse or equivalent

  PDF parsing                         Maintained server-side PDF parser

  Version control                     GitHub

  Deployment                          Vercel
  -----------------------------------------------------------------------

### Cost constraints

-   Prefer free-tier services for the prototype.
-   Do not add paid dependencies without approval.
-   Do not assume free quotas are unlimited.
-   Keep model selection configurable.
-   Implement rate-limit and quota error handling.
-   Keep file size and record count limits configurable.
-   Avoid unnecessary AI calls.
-   Do not make the core demo dependent on a paid integration.

The application should remain useful if the live AI quota is temporarily
unavailable: show a clear error and allow the evaluator to continue
exploring the synthetic demo experience.

------------------------------------------------------------------------

## 10. UX and visual direction

### 10.1 Design philosophy

rewind_time should feel like a premium personal reflection and
storytelling product, not a conventional enterprise analytics dashboard.

**Visual direction:** - Dark editorial aesthetic with warm neutral
surfaces. - Strong, readable typography. - Restrained accent colours. -
Subtle gradients and motion. - Clear charts and visual hierarchy. -
Generous spacing. - Minimal clutter. - Responsive layouts. - Accessible
contrast and focus states.

Do not sacrifice usability or accessibility for visual effects.

### 10.2 Primary navigation

-   Overview
-   Timeline
-   Insights
-   AI Analyst
-   Next Year
-   Your Story

### 10.3 Required screens

1.  Landing page.
2.  New analysis and onboarding.
3.  Upload and data preview.
4.  Processing and analysis state.
5.  Year dashboard.
6.  Insight detail/evidence view.
7.  AI Analyst.
8.  Next-year planning workspace.
9.  Story editor and preview.
10. Public shareable story.
11. Data/privacy settings and deletion controls.

### 10.4 Interaction principles

-   Make the next step obvious.
-   Show meaningful loading and processing states.
-   Explain errors in plain language.
-   Never show fake progress or fabricated insights.
-   Make evidence easy to inspect.
-   Make private/public status visible.
-   Support keyboard navigation.
-   Provide empty states for missing data.
-   Keep the demo accessible without registration.

------------------------------------------------------------------------

## 11. Data model

Use a relational schema with stable IDs and explicit ownership.

### User

-   id
-   email
-   created_at

### Analysis

-   id
-   user_id (nullable only for isolated demo records if needed)
-   year
-   title
-   status
-   created_at
-   updated_at

### UploadedFile

-   id
-   analysis_id
-   filename
-   file_type
-   category
-   record_count
-   date_range
-   processing_status
-   storage_reference
-   created_at

### SourceRecord

-   id
-   file_id
-   record_date
-   category
-   content or normalized fields
-   metadata
-   source_locator (row, page or record index)

### Insight

-   id
-   analysis_id
-   title
-   description
-   category
-   period_start
-   period_end
-   evidence_level
-   evidence_references
-   limitations
-   is_private
-   created_at
-   updated_at

### Conversation

-   id
-   analysis_id
-   created_at

### Message

-   id
-   conversation_id
-   role
-   content
-   evidence_references
-   created_at

### UserCorrection

-   id
-   analysis_id
-   insight_id
-   correction
-   status
-   created_at

### Goal

-   id
-   analysis_id
-   title
-   description
-   timeframe
-   measurable_target
-   supporting_insight_id
-   status
-   created_at
-   updated_at

### PrivacySetting

-   id
-   analysis_id
-   item_type
-   item_id
-   is_private

### ShareableStory

-   id
-   analysis_id
-   public_token
-   sanitized_content
-   created_at
-   expires_at
-   revoked_at

The final schema may be normalized further during implementation.
Enforce ownership and access control at the database and server layers,
not only in the UI.

------------------------------------------------------------------------

## 12. Non-functional requirements

### Performance and efficiency

-   Parse files in manageable chunks where appropriate.
-   Set file size and record limits.
-   Avoid repeated analysis when source data has not changed.
-   Cache or persist completed analysis results.
-   Retrieve only relevant context for chat.
-   Paginate or filter large record sets.
-   Avoid unnecessary client-side bundles.

### Reliability

-   Handle failed uploads gracefully.
-   Handle AI rate limits, timeouts and invalid responses.
-   Allow retrying failed operations.
-   Preserve completed analysis when another operation fails.
-   Show processing status and actionable errors.
-   Avoid duplicate records or duplicate jobs when a request is retried.

### Accessibility

-   Semantic HTML.
-   Keyboard navigation.
-   Visible focus states.
-   Accessible labels and form errors.
-   Sufficient colour contrast.
-   Responsive layouts.
-   Text summaries for charts and visualizations.

### Testing

-   File parser unit tests.
-   Date and calculation tests.
-   AI response schema tests.
-   Evidence-reference validation tests.
-   Privacy exclusion tests.
-   Authorization and API security tests.
-   End-to-end workflow tests.

------------------------------------------------------------------------

## 13. PromptWars evaluation alignment

All six evaluation parameters must be addressed.

  -----------------------------------------------------------------------
  Parameter               Impact                  Acceptance focus
  ----------------------- ----------------------- -----------------------
  Code Quality            High                    Modular TypeScript,
                                                  reusable services,
                                                  separation of concerns,
                                                  readable code

  Problem Statement       High                    Complete upload →
  Alignment                                       analysis →
                                                  ask/challenge → plan →
                                                  story workflow

  Security                Medium                  Protected secrets, file
                                                  validation, ownership
                                                  checks, privacy
                                                  enforcement

  Efficiency              Medium                  Chunked processing,
                                                  contextual retrieval,
                                                  caching, controlled AI
                                                  usage

  Testing                 Low                     Unit, integration,
                                                  schema, privacy and
                                                  end-to-end tests

  Accessibility           Low                     Responsive design,
                                                  keyboard support,
                                                  contrast and semantic
                                                  markup
  -----------------------------------------------------------------------

The two high-impact parameters should guide prioritization, but no
evaluation parameter should be ignored.

------------------------------------------------------------------------

## 14. MVP acceptance criteria

The MVP is considered functionally complete when:

1.  A visitor can enter the demo without registration.
2.  A user can upload multiple supported file types.
3.  Files are validated and processed into structured records.
4.  The user can inspect detected date ranges and categories.
5.  The AI generates year-specific insights from the supplied data.
6.  Factual insights include valid evidence references.
7.  The AI explicitly acknowledges insufficient evidence.
8.  The dashboard displays actual calculated statistics and trends.
9.  A user can ask questions about their year.
10. The AI can retrieve relevant evidence for answers.
11. A user can challenge a conclusion and add context.
12. The system preserves original records and stores corrections
    separately.
13. The system generates an evidence-linked next-year plan.
14. The user can generate a personalized year-in-review.
15. Private content is excluded server-side from the public story.
16. A public story can be revoked or made unavailable.
17. The application handles AI quota or service failures gracefully.
18. The application is deployed at a public URL and the primary workflow
    is tested.

------------------------------------------------------------------------


## Technical architecture reference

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


## Implementation gates and final delivery

- Phase 3: verify deterministic aggregates against fixture records, validate structured Gemini responses and evidence references, render real dashboard results with loading, empty and failure states. Reject unsupported citations and malformed outputs.
- Phase 4: verify multi-turn grounded Q&A, insufficient-evidence responses, correction persistence and downstream consistency. Treat uploaded content as untrusted data, not instructions.
- Phase 5: verify editable evidence-linked goals, server-side privacy filtering, share-token access and revocation. Ensure private records cannot leak through public pages, APIs or exports. PDF export remains optional if feasible.
- Phase 6: run lint, type checks, unit/integration tests and production build. Test full demo and authenticated workflows, malformed files, authorization boundaries, provider failures, mobile layouts and keyboard navigation. Review all six PromptWars criteria. Prepare Vercel configuration and deployment instructions; deploy only if authorized credentials and tooling are available. Do not claim a live deployment without verifying it.
- Keep a progress log with actual commands and results. Fix failures before advancing where possible. Continue automatically between phases; pause only for material blockers, missing permissions, destructive actions, paid services or scope changes. Never expose secrets or invent results. Use synthetic data for demos and avoid sending sensitive real records to free-tier AI services without informed consent.
- Final report: implementation status per phase, changed files, migrations, environment variable names (not values), commands and test results, remaining limitations, deployment status, evaluator walkthrough and rubric assessment. Mark any unverified or incomplete requirement explicitly.

## Definition of done

A user can upload supported data, preview normalized records, generate evidence-backed analysis, explore the dashboard, ask and challenge conclusions, edit a realistic next-year plan, and generate a privacy-filtered shareable story. Demo mode must work with clearly labelled synthetic data. All required checks must pass or outstanding failures must be disclosed. No placeholder feature may be represented as working.

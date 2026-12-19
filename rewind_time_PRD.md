# rewind_time --- Product Requirements & Build Specification

**Product:** rewind_time\
**Tagline:** Your year, understood. Your next year, intentional.\
**Document:** Master PRD and implementation handoff\
**Version:** 1.0\
**Status:** Approved for Phase 1\
**Platform:** Responsive web application\
**Primary audience:** Individuals\
**Initial deployment target:** Vercel\
**Development approach:** VS Code + Codex

------------------------------------------------------------------------

## 1. Product summary

**rewind_time** is a Generative AI-powered year-in-review analyst. It
helps a person understand what actually happened during their year by
turning scattered records---such as journal notes, calendar exports,
expense/activity CSVs, project logs, retrospectives, text files and
PDFs---into evidence-backed insights.

Users can ask questions about their year, inspect the evidence behind
conclusions, challenge or correct interpretations, and turn the findings
into a realistic plan for the year ahead. They can also generate a
polished, shareable year-in-review story that excludes anything they
mark private.

The product must be more than a file uploader, dashboard or generic
chatbot. The central experience is a connected workflow:

**Bring your data → Understand your year → Ask and challenge → Plan your
next year → Share your story.**

### Product principle

> Help people understand what actually happened, explain what the
> available evidence suggests, acknowledge what cannot be known, and
> help them decide what to do next.

The AI must not simply tell users what they want to hear. It must
distinguish evidence from interpretation, state uncertainty plainly and
never invent events, statistics, motivations or explanations.

------------------------------------------------------------------------

## 2. Problem statement

People create large amounts of personal information throughout the year,
but it is distributed across different apps, files and formats. At
year-end, they often rely on memory to evaluate progress, achievements,
challenges and personal growth.

Memory is selective. People can overlook gradual changes, recurring
patterns, turning points and contradictions between what they intended
to do and what their records show.

Most year-in-review products focus on surface-level statistics or
templated highlights. They do not deeply connect different data sources,
explain why a pattern may matter, cite the records supporting an
insight, or let users challenge the conclusions.

rewind_time addresses this by using Generative AI to interpret
user-provided information and create an honest, evidence-grounded
reflection.

------------------------------------------------------------------------

## 3. Goals and non-goals

### 3.1 Product goals

1.  Turn structured and unstructured personal information into
    meaningful insights.
2.  Help users understand how their year unfolded over time.
3.  Make AI conclusions transparent, traceable and challengeable.
4.  Identify patterns, turning points, anomalies and possible blind
    spots.
5.  Clearly disclose missing or insufficient evidence.
6.  Convert reflection into realistic, editable goals and actions.
7.  Generate a personalized, privacy-aware year-in-review story.
8.  Deliver a complete and reliable end-to-end web experience.

### 3.2 Non-goals for the MVP

-   Native mobile applications.
-   Continuous background monitoring.
-   Automatic access to every personal application.
-   Social networking or public user profiles.
-   Medical, psychological, legal or financial advice.
-   Unsupported predictions about future behaviour.
-   Team collaboration, organization-level permissions or enterprise
    administration.
-   Paid integrations or infrastructure that are not necessary for the
    MVP.

------------------------------------------------------------------------

## 4. Target users

### Primary audience: Individuals

People who want to understand their personal, professional and lifestyle
progress.

Examples include: - Students reflecting on learning, projects and
academic progress. - Professionals reviewing career development and
workload. - Founders reviewing projects, decisions and milestones. -
Individuals reflecting on habits, activities, spending and personal
goals.

### Future audience: Teams

Teams may eventually upload retrospectives, project logs and activity
records to understand organizational patterns. Team workspaces and
collaboration are not part of the initial MVP.

------------------------------------------------------------------------

## 5. Core user journey

The product should support one connected journey:

1.  A visitor lands on the rewind_time homepage.
2.  They choose **Try Demo** or start a new analysis.
3.  They select the year they want to review.
4.  They upload one or more supported files.
5.  The application validates and processes the files.
6.  The user reviews extracted records, date ranges and suggested
    categories.
7.  The AI analyzes the available information.
8.  The user explores the year dashboard and evidence-backed insights.
9.  The user asks questions in the AI Analyst.
10. The user challenges an interpretation or adds missing context.
11. The AI revisits the conclusion and records the correction or
    context.
12. The user generates and edits a next-year plan.
13. The user generates a year-in-review story.
14. The user reviews privacy exclusions and previews the public version.
15. The user shares or exports the story.

The demo journey must be available without registration. Do not make
sign-up a prerequisite for experiencing the core product.

------------------------------------------------------------------------

## 6. Functional requirements

Priority definitions:

-   **P0:** Required for the complete MVP and challenge workflow.
-   **P1:** Valuable improvement after the core workflow works.
-   **P2:** Future expansion.

### 6.1 Data ingestion --- P0

Users must be able to provide their own information.

**MVP supported formats:** - CSV - TXT - JSON - PDF

**Future formats and integrations:** - XLSX - DOCX - Google Calendar -
Google Drive - Other supported application exports

**Upload requirements:** - Drag-and-drop and file-picker upload. -
Multiple file uploads. - File type and size validation. - Upload and
processing status. - Progress and understandable error states. - File
removal before analysis. - Duplicate detection where practical. -
Corrupted or unsupported file handling. - No execution of uploaded
files.

**Suggested data categories:** - Work and career - Personal life -
Finance and expenses - Health and activity - Learning and education -
Projects and goals - Relationships and social activities - Other

AI may suggest a category, but the user must be able to change it.

**Data preview:** Before analysis, show the filename, file type, record
count when available, detected date range, suggested category and
processing status. Let the user remove files or correct categories
before proceeding.

### 6.2 Data processing engine --- P0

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

# 15. Development roadmap

Build in phases. Complete and validate each phase before moving to the
next.

## Phase 1 --- Foundation and design system

**Goal:** Establish a stable, polished application foundation before
implementing the data and AI pipeline.

Deliverables: - Next.js App Router project using TypeScript. - Tailwind
CSS and shadcn/ui setup. - Responsive application shell. - Landing page
for rewind_time. - Primary navigation and page layouts. - Initial design
tokens and reusable components. - Demo entry point and empty demo
state. - Environment variable template. - Git repository and README. -
Basic linting, type checking and build validation.

Phase 1 must not pretend that upload, AI analysis or dashboard data is
functional if those features have not yet been implemented. Use clearly
labelled placeholders or empty states.

**Phase 1 acceptance criteria:** - Project installs and runs locally. -
Production build succeeds. - Landing page renders correctly. -
Navigation works. - Core layouts are responsive. - Design system is
consistent. - No API secrets are committed. - README explains local
setup. - Code is modular and ready for subsequent phases.

## Phase 2 --- Data ingestion and processing

-   Upload interface.
-   File validation.
-   CSV, TXT, JSON and PDF parsing.
-   Normalization and source references.
-   Data preview and category correction.
-   Synthetic demo dataset.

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

# 16. Instructions for the coding agent

The coding agent is Codex running in VS Code.

Treat this document as the source of truth for product requirements.

### General rules

1.  Read the full PRD before implementing.
2.  Work only on the current development phase.
3.  Do not skip ahead to later phases without approval.
4.  Prefer simple, maintainable implementations over unnecessary
    abstraction.
5.  Use TypeScript and define clear types for application data.
6.  Keep UI, business logic, data processing and AI provider code
    separate.
7.  Do not hardcode API keys, credentials or user-specific data.
8.  Do not fabricate functionality, statistics or AI results.
9.  Use synthetic data for demo content and label it clearly.
10. Add tests for important business logic.
11. Run lint, type checks and production builds before declaring a phase
    complete.
12. Report completed work, changed files, commands run, test results and
    known limitations.
13. Ask before introducing a paid service, dependency or scope change.
14. Keep the application deployable throughout development.

### Phase execution protocol

At the start of each phase: - Review relevant PRD requirements. -
Inspect the existing project. - State the implementation plan briefly. -
Identify dependencies and risks.

During implementation: - Work in small, coherent steps. - Keep the app
runnable. - Avoid unrelated refactoring. - Add or update documentation.

At the end of each phase: - Run available checks. - Report pass/fail
results honestly. - List incomplete items. - Confirm acceptance
criteria. - Wait for approval before moving to the next phase.

------------------------------------------------------------------------

# 17. Immediate instruction: Start Phase 1

Implement **Phase 1 --- Foundation and design system only**.

First inspect the current workspace. If it is empty, initialize the
project. If a project already exists, preserve useful existing work and
adapt it rather than overwriting it.

Create the foundational rewind_time experience with: - A polished
landing page. - Clear product positioning. - A prominent Try Demo call
to action. - A new analysis entry point. - Responsive navigation. -
Consistent dark editorial design. - Reusable UI components. - Clear
empty states for features scheduled for later phases.

Do not implement fake AI analysis or pretend that file processing is
complete. The goal is a reliable, attractive and maintainable
foundation.

When Phase 1 is complete, provide a concise implementation report and
stop for review.

------------------------------------------------------------------------

## Final product principle

rewind_time should help a person see their year more clearly---not
manufacture a flattering story about it.

Every important conclusion should be grounded in evidence, every
uncertainty should be acknowledged, and every recommendation should help
the user make a more intentional decision about the year ahead.

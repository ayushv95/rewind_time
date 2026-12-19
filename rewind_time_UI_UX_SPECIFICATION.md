# rewind_time — UI/UX Specification

**Version:** 1.0  
**Status:** Ready for implementation  
**Depends on:** `rewind_time_PRD.md`, `02_TECH_STACK_AND_ARCHITECTURE.md`  
**Product:** `rewind_time`

## 1. Experience Goal

`rewind_time` should feel like a private editorial reflection experience powered by a rigorous personal analyst. It should not look like a generic SaaS dashboard, a cheerful habit tracker or a decorative AI chatbot.

The experience must help a user move naturally through one connected journey:

`Bring your year → Understand it → Inspect the evidence → Challenge conclusions → Plan the next year → Create a private-safe review`

The interface should make three qualities visible at all times:

1. **Grounded:** conclusions are tied to evidence.
2. **Honest:** uncertainty and missing data are explicit.
3. **Personal:** the experience feels reflective, calm and specific to the user.

## 2. Core UX Principles

### 2.1 Evidence before authority

AI insights must never appear as unquestionable facts. Each insight exposes its evidence, confidence classification and limitations without forcing the user to open a technical debug view.

### 2.2 One continuous narrative

Upload, analysis, dashboard, conversation, planning and story creation should feel like chapters of one experience. Preserve context and progress across all modules.

### 2.3 Progressive disclosure

Lead with a clear human insight. Let users expand the evidence, source records and technical details when they want them.

### 2.4 Honest states

Never fill sparse months with fake observations. Use intentional empty states such as “Not enough data to draw a conclusion.”

### 2.5 User remains in control

Users can remove files, challenge insights, add context, hide content and preview the exact public result before sharing.

### 2.6 Reflection without judgement

Use neutral language. Avoid moral scores, guilt-driven streaks, psychological diagnoses and labels such as “bad month.”

## 3. Information Architecture

### Public routes

- Landing page
- Public year-in-review page
- Privacy and data-use explanation

### Product routes

- New analysis
- Upload and data review
- Processing
- Overview
- Timeline
- Insights
- AI Analyst
- Next Year
- Your Story
- Settings and deletion

### Primary product navigation

| Item | Purpose |
|---|---|
| Overview | Summary of the full year and strongest findings |
| Timeline | Month-by-month exploration and turning points |
| Insights | All evidence-backed conclusions and blind spots |
| AI Analyst | Questions, evidence requests and challenges |
| Next Year | Lessons, priorities, goals and quarterly actions |
| Your Story | Curate, preview and share a privacy-safe review |

Desktop uses a persistent left rail. Mobile uses a compact top bar and bottom navigation for the most-used destinations, with the complete navigation in a sheet.

## 4. Visual Direction

### 4.1 Mood

The visual language is **dark editorial with warm human detail**:

- Deep ink background rather than pure black
- Warm ivory text rather than stark white
- Muted amber as the primary accent
- Sage for supported evidence
- Dusty blue for possible conclusions
- Muted rose for warnings or exclusions
- Large editorial headings paired with clean utilitarian body text
- Generous negative space and deliberate pacing
- Fine rules, restrained borders and soft surface contrast

Avoid neon gradients, glassmorphism everywhere, excessive glow, gamified badges and dense admin-dashboard layouts.

### 4.2 Color tokens

| Token | Suggested value | Use |
|---|---:|---|
| `--background` | `#0E0F11` | Main canvas |
| `--surface-1` | `#15171A` | Primary panels |
| `--surface-2` | `#1C1F23` | Raised/interactive panels |
| `--text-primary` | `#F2EDE3` | Main text |
| `--text-secondary` | `#AAA69D` | Supporting text |
| `--border` | `#303238` | Dividers and controls |
| `--accent` | `#D8A45B` | Primary action and highlights |
| `--supported` | `#79A88A` | Supported evidence |
| `--possible` | `#7897B5` | Possible interpretation |
| `--insufficient` | `#A79E91` | Insufficient evidence |
| `--warning` | `#C78278` | Risk, removal and validation |

Final values must pass WCAG AA contrast in their actual text/background combinations. Do not use status colors as the only status cue.

### 4.3 Typography

- Editorial display: a high-character serif or refined display face for hero and chapter headings.
- Interface and data: a highly legible sans-serif for body, navigation, controls and charts.
- Monospace: only for source IDs, dates or technical metadata.
- Use fluid type scaling with `clamp()`.
- Body text should remain 16px or larger on mobile.

Recommended fallback approach:

- Display: `Newsreader`, then Georgia, serif
- UI: `Inter`, then system sans-serif

### 4.4 Spacing and layout

- Base spacing unit: 4px
- Common rhythm: 8, 12, 16, 24, 32, 48, 64, 96px
- Maximum reading width: 720px
- Dashboard content max width: 1440px
- Cards use 16–24px padding on mobile and 24–32px on desktop
- Minimum pointer target: 44×44px
- Use a 12-column desktop grid, 8-column tablet grid and 4-column mobile grid

### 4.5 Shape and depth

- Medium radii: 12–18px
- Avoid fully pill-shaped containers except compact filters or status labels
- Use borders and surface shifts more than heavy shadows
- Reserve accent glow for one focal moment, such as analysis completion

## 5. Design System Components

### Foundation

- Button: primary, secondary, ghost, destructive, icon
- Link and inline action
- Text input, textarea, select, checkbox, switch
- Tabs and segmented control
- Dialog, sheet, popover, tooltip
- Toast and inline alert
- Skeleton and progress indicator
- Empty, error and unavailable states

### Product-specific

- `EvidenceBadge`
- `ConfidenceIndicator`
- `EvidenceDrawer`
- `SourceReference`
- `InsightCard`
- `TurningPointCard`
- `MonthChapter`
- `MetricCard`
- `DataCoverageMap`
- `FileUploadCard`
- `ProcessingStage`
- `CorrectionComposer`
- `GoalCard`
- `PrivacyToggle`
- `StoryChapterCard`
- `ChartWithSummary`

Every component must define default, hover, focus, active, disabled, loading, empty and error states where relevant.

## 6. Evidence and Confidence UI

### Evidence labels

| Label | User-facing meaning | Presentation |
|---|---|---|
| Supported | Multiple relevant records support this | Sage dot + “Supported” |
| Possible | Some evidence exists, but context is incomplete | Blue dot + “Possible” |
| Insufficient | Available information cannot support a reliable conclusion | Neutral dot + “Not enough evidence” |

Never display “92% true.” Confidence numbers can appear in details for debugging or advanced review, but the main interface uses plain-language classification.

### Insight card anatomy

1. Category and time period
2. Human-readable insight title
3. Two-to-four sentence explanation
4. Evidence label
5. Compact evidence summary
6. “View evidence” action
7. Limitation or alternative explanation
8. Actions: ask, challenge, hide from story

### Evidence drawer

The drawer opens without losing page context and includes:

- Claim being supported
- List of source records or aggregates
- Source filename and row/page reference
- Relevant excerpt, date and category
- Calculation explanation for aggregates
- Data limitation note
- Action to ask the analyst about the evidence

## 7. Global Application Shell

### Desktop

- 248px collapsible left navigation
- Product wordmark and current analysis/year at top
- Primary navigation in the middle
- Data/privacy status and account/demo state at bottom
- Main content area with sticky contextual header when useful

### Mobile

- Compact sticky header with wordmark, year and menu
- Bottom navigation for Overview, Timeline, Analyst and Story
- Remaining items inside navigation sheet
- Drawers become full-height sheets

### Global status

Show a subtle persistent indicator when:

- User is in synthetic demo mode
- An analysis is processing
- Some data failed to process
- Changes have not been reflected in the analysis
- The AI provider is temporarily unavailable

## 8. Screen Specifications

## 8.1 Landing Page

### Goal

Explain the product within seconds and let evaluators enter the full demo immediately.

### Structure

1. Minimal header: wordmark, “How it works,” privacy, sign in
2. Hero statement: **Your year, understood. Your next year, intentional.**
3. Short supporting sentence explaining evidence-backed analysis
4. Primary CTA: **Try the demo**
5. Secondary CTA: **Analyze my year**
6. Interactive insight preview with expandable evidence
7. Three-step explanation: bring data, inspect patterns, shape next year
8. Honest-AI section showing supported, possible and unknown examples
9. Privacy promise
10. Final CTA

The hero should not use a fake dashboard screenshot full of invented metrics. Use one polished interactive sample insight from the synthetic dataset.

## 8.2 New Analysis

### Goal

Set context without creating a long onboarding form.

### Inputs

- Year being reviewed
- Optional review title
- Optional focus areas
- Data-use acknowledgement

### Actions

- Continue to upload
- Use synthetic demo instead

Show a step indicator: `Set up → Add data → Review → Analyze`.

## 8.3 Upload and Data Review

### Layout

- Main upload workspace
- Right-side analysis readiness panel on desktop
- Stacked readiness panel on mobile

### Upload area

- Drag and drop plus visible browse button
- Supported types and size limit
- Strong keyboard focus state
- Live-region status announcements

### File card

- Filename and type
- Size
- Category suggestion with editable select
- Record count and date range after parsing
- Status: queued, processing, ready, warning, failed
- Privacy sensitivity marker
- Remove action with confirmation only after processing matters

### Readiness panel

Display data coverage by month and category, not a manipulative “quality score.” Explain gaps plainly:

> August has little recorded activity. Insights about that month may be limited.

Primary CTA changes from **Add data** to **Analyze my year** once at least one valid source exists.

## 8.4 Processing Screen

### Goal

Make real processing understandable without inventing progress.

### Stages

1. Validating files
2. Extracting records
3. Building monthly patterns
4. Connecting evidence
5. Asking AI to interpret findings
6. Validating conclusions

Use completed/current/pending states. If exact completion percentage is unknown, do not show a fake percent. Provide calm contextual messages and allow the user to leave; processing status remains accessible globally.

Failure states must identify the failed stage, preserve completed work and offer a bounded retry.

## 8.5 Overview

### Opening chapter

- Personalized year title
- One-paragraph editorial synthesis
- Data coverage note
- Last updated time

### Sections

1. Year pulse: a small set of verified metrics
2. Strongest patterns
3. Key turning point
4. Month-by-month activity visualization
5. Milestones
6. What the data cannot tell us
7. Suggested questions for the analyst

Keep metric cards secondary to narrative insight. Every metric links to its calculation or source coverage.

## 8.6 Timeline

### Goal

Let users understand the sequence of the year and identify changes over time.

### Desktop

- Sticky horizontal month selector
- Main monthly chapter column
- Context panel for coverage, category balance and selected evidence

### Mobile

- Swipeable/scrollable month tabs
- Single-column chapters

Each month chapter includes:

- Coverage summary
- Key events and milestones
- Relevant metrics
- Insights
- Source highlights
- Comparison with previous/next period when justified

Turning points appear between months, visually marking the transition rather than belonging arbitrarily to one month.

## 8.7 Insights Library

### Goal

Provide a complete, filterable view of conclusions without turning it into a spreadsheet.

### Filters

- Category
- Time period
- Evidence label
- Included/hidden in story
- Challenged/revised

### Views

- Editorial card grid by default
- Compact list for scanning

Group featured insights under:

- Patterns worth continuing
- Friction and demanding periods
- Turning points
- Blind spots and contradictions
- Unknowns and missing evidence

No-results states should suggest clearing filters or adding relevant data.

## 8.8 Insight Detail

Use a focused overlay or page containing:

- Full insight narrative
- Evidence and sources
- Limitations
- Timeline context
- Revision history
- User context, visibly distinguished from uploaded evidence
- Actions: ask about this, challenge, add context, hide/show in story

## 8.9 AI Analyst

### Layout

- Conversation occupies the main area
- Current evidence context appears in a collapsible side panel
- Suggested questions appear only before or between relevant exchanges

### Message design

AI answers contain:

- Direct response first
- Evidence references inline
- Confidence/limitation block
- Optional follow-up routes

User messages that challenge an insight open a structured flow:

1. What seems wrong?
2. Add missing context
3. Review what the AI will reconsider
4. Show changed, unchanged or uncertain conclusion
5. Let the user accept or dismiss the revision

Do not simulate streaming if the backend does not stream. Preserve draft text and prevent accidental duplicate submission.

## 8.10 Next Year

### Goal

Convert reflection into a small, realistic plan linked to evidence.

### Structure

1. Lessons to carry forward
2. Three-to-five recommended priorities
3. Editable goals
4. Quarterly roadmap
5. Risks and helpful constraints

Each recommendation shows “Why this?” and links to its supporting insight. Users can edit, reorder, remove and add goals.

Goal editor fields:

- Goal title
- Why it matters
- Measurable outcome
- Timeframe
- Quarterly checkpoints
- Supporting insight

Avoid generating dozens of tasks. Default to three high-quality priorities.

## 8.11 Your Story Editor

### Goal

Curate a shareable review while making privacy explicit and reversible.

### Desktop layout

- Chapter list and privacy controls on the left
- Live story preview on the right

### Mobile layout

- Edit and Preview tabs

### Chapter controls

- Include/exclude
- Reorder
- Edit heading or narrative
- Select supporting visual
- Mark specific insight or milestone private

Always show a clear privacy summary:

- Items included
- Items excluded
- Categories excluded
- Whether source excerpts appear

Primary CTA: **Preview shareable version**. Do not publish directly from the editor.

## 8.12 Privacy Preview and Publish

Preview must render the exact payload that will be public, not merely hide elements with CSS.

Before publishing, show:

- Public title
- Included chapters
- Excluded private items
- Link visibility and expiration, if supported
- Confirmation that raw uploads and conversations are never shared

Actions:

- Back to edit
- Publish private link
- Download, when implemented

Publishing is a deliberate final action. The resulting screen provides copy-link, open-preview and unpublish controls.

## 8.13 Public Year Review

### Goal

Create an elegant editorial story that works without product navigation.

### Structure

- Cover
- Year in verified numbers
- Milestones
- Strongest pattern
- Turning point
- Challenge and lesson
- What changes next
- Closing reflection

Use scroll pacing and subtle transitions, not an aggressive slideshow. Public pages contain no evidence drawer, raw source reference, private category or internal confidence metadata unless explicitly included.

## 8.14 Settings and Data Deletion

Include:

- Analysis title/year
- Data sources
- AI model/data-use note
- Export options when available
- Delete analysis

Deletion requires a clear confirmation describing what will be removed. Avoid dark patterns.

## 9. State Design

Every major screen must define:

- Initial
- Loading
- Success
- Partial success
- Empty
- Validation error
- Permission error
- Provider unavailable
- Offline/network failure

### Example language

Good: “We found only two records for August, so we cannot confidently explain the change.”

Avoid: “Oops! Our AI got confused.”

Good: “Gemini is temporarily unavailable. Your processed data is safe; retry the interpretation step.”

Avoid: “Analysis failed. Start over.”

## 10. Motion and Interaction

- Default transitions: 160–240ms
- Page/chapter reveals: 300–450ms maximum
- Use easing that feels calm, not bouncy
- Animate state changes only when motion clarifies hierarchy or continuity
- Charts may draw once when entering view, but values must be available immediately to assistive technology
- Respect `prefers-reduced-motion`
- Never block progress behind decorative animation

## 11. Responsive Behaviour

### Mobile: 320–767px

- Single-column layouts
- Full-width cards
- Sheets instead of side drawers
- Tables become cards or horizontal regions with labels
- Sticky primary action only when it does not obscure content

### Tablet: 768–1023px

- Two-column layouts where useful
- Collapsible navigation
- Story editor switches between edit and preview when space is tight

### Desktop: 1024px+

- Persistent navigation
- Contextual side panels
- Maximum content widths prevent excessive line length

Test at 320, 375, 768, 1024 and 1440px.

## 12. Accessibility Specification

- Use semantic HTML before ARIA.
- Provide a skip-to-content link.
- Maintain logical heading order.
- All controls have programmatic names.
- Focus moves intentionally when dialogs and sheets open/close.
- After navigation, focus the page heading or main region appropriately.
- Errors are associated with their fields and announced.
- Drag-and-drop has an equivalent browse control.
- Charts include accessible summaries and data tables where useful.
- Statuses use text/icon plus color.
- Do not trap keyboard focus outside modal contexts.
- Maintain AA contrast and visible focus.
- Avoid auto-advancing content.

## 13. Content Style

### Voice

Calm, perceptive, specific and transparent.

### Writing rules

- Lead with the conclusion.
- Use plain language.
- Distinguish observation from interpretation.
- Name the period and evidence where useful.
- State uncertainty without sounding evasive.
- Avoid therapy language, diagnosis and motivational clichés.
- Avoid “You failed,” “You were lazy” and similarly judgemental claims.

### Example

**Weak:** You had an amazing and highly productive spring!

**Strong:** March through May contained your most consistent project activity: 18 completed tasks across three projects. Your records do not show whether this period felt sustainable.

## 14. Demo Experience Specification

The demo must be fully enterable from the landing page without authentication.

It should contain:

- One coherent fictional person
- Twelve months of uneven but plausible coverage
- Work, learning, projects, activity and expense categories
- At least six supported insights
- At least two possible insights
- At least one explicit unknown
- Two turning points
- One challenge/revision example
- Three next-year priorities
- A complete privacy-safe story

Show a persistent “Synthetic demo” label. All demo values must originate from shared fixture data and domain types, not be duplicated across components.

## 15. Analytics Events

Collect product-level events without raw personal content:

- `demo_started`
- `analysis_created`
- `file_added`
- `analysis_started`
- `analysis_completed`
- `insight_opened`
- `evidence_opened`
- `question_asked`
- `insight_challenged`
- `correction_accepted`
- `plan_generated`
- `story_previewed`
- `story_published`

Never include journal text, filenames, prompts, answers or sensitive record values in analytics properties.

## 16. Phase 1 UI Boundary

Phase 1 should deliver the design system, application shell, landing page and navigable synthetic demo foundation.

### Implement now

- Core tokens, typography, spacing and layout
- Buttons, form controls, cards, badges, dialogs and loading/empty states
- Responsive product shell and primary navigation
- Landing page
- Synthetic demo Overview
- Navigable Timeline, Insights, Analyst, Next Year and Story screens using coherent fixture data
- Evidence drawer pattern
- Responsive and keyboard behavior
- Reduced-motion support

### Represent honestly as preview/foundation

- File upload
- Live processing
- Gemini conversation
- Editing and publishing

Do not create fake interactive controls that silently do nothing. Disable them with a clear “Available after data ingestion is implemented” explanation or omit them until their phase.

## 17. UI Acceptance Criteria

- The visual style is recognizably editorial and not a generic dashboard template.
- Landing-page value proposition and demo CTA are visible without scrolling on standard desktop and mobile screens.
- A user can enter the synthetic demo in one action.
- All six primary product areas are reachable and preserve the selected analysis context.
- Every displayed insight has an evidence label and evidence access point.
- Supported, possible and insufficient states remain understandable without color.
- No fabricated statistic is presented as user data.
- Layout works at the defined responsive widths.
- Keyboard navigation and visible focus work across all interactive components.
- Screen-reader-friendly labels, landmarks and chart summaries exist.
- Reduced-motion preferences are respected.
- Loading, empty, partial and error states are designed for core flows.

## 18. Codex Instruction

```text
Read rewind_time_PRD.md, 02_TECH_STACK_AND_ARCHITECTURE.md and 03_UI_UX_SPECIFICATION.md completely before changing code. Treat them as the source of truth. Architecture controls technical boundaries; the UI/UX specification controls interaction and visual behaviour.

Implement only the currently approved development phase. For Phase 1, build the design system, responsive application shell, landing page and coherent synthetic demo foundation described in the UI/UX specification. Do not begin real file ingestion or live Gemini integration.

Use reusable accessible components and shared typed fixture data. Do not scatter hard-coded demo values across page components. Every visible insight must show its evidence classification and provide an evidence-detail pattern. Do not add dead buttons or pretend unbuilt functionality works.

Before implementation, inspect the workspace and provide a concise plan. After implementation, run lint, type checking, unit tests and the production build. Report changed files, command results, accessibility checks, assumptions and remaining work. Stop for approval before the next phase.
```

## 19. Definition of UX Success

The UX succeeds when a first-time evaluator can enter the demo, understand one meaningful pattern, inspect the evidence behind it, see how a conclusion can be challenged, connect the finding to a next-year action and preview a privacy-safe story without explanation from the builder.

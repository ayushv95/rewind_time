# rewind_time

Your year, understood. Your next year, intentional.

Phase 1 implements the foundation and design system only. [The PRD](rewind_time_PRD.md) is the source of truth. Phase 2 requires explicit approval.

## Local setup

Use Node.js 22 LTS or newer and npm (validated with Node 24).

```sh
npm ci
npm run dev
```

Open http://localhost:3000. No account, external service, or environment variable is required. `.env.example` documents reserved configuration for future phases; copy it to `.env.local` only when needed. Never commit credentials or prefix secrets with `NEXT_PUBLIC_`. These variables are not consumed in Phase 1.

## Validation and production

```sh
npm run lint
npm run typecheck
npm run build
npm start
```

`npm run test:e2e` runs production-browser smoke checks at desktop and mobile sizes using installed Google Chrome (install Chrome first if unavailable). Run `npm run build` first. Playwright starts a temporary local server on port 3100. Screenshots and failure traces go to ignored `test-results/`.

Phase 1 validation passed: lint with zero warnings, strict type checking, production build, and both browser smoke tests. Browser checks cover all primary links, entry points, keyboard skip-link focus, mobile workspace overflow, runtime errors, and unknown-route handling. Mobile landing and desktop workspace screenshots were also visually reviewed. This is not a full accessibility audit or cross-browser certification.

Lint treats warnings as failures. Type checking generates Next.js route types before running strict TypeScript. Production builds require permission to spawn Node worker processes.

## Routes and scope

| Route | Current behavior |
| --- | --- |
| `/` | Responsive editorial landing page and product direction |
| `/demo` | Account-free, explicitly empty demo overview |
| `/demo/timeline` | Timeline empty state |
| `/demo/insights` | Insights empty state |
| `/demo/analyst` | Analyst unavailable state; no message input |
| `/demo/next-year` | Planning empty state |
| `/demo/story` | Story empty state; no publishing |
| `/new` | New-analysis entry point explaining Phase 2 availability |

Navigation is functional. Uploads, synthetic datasets, parsing, AI, charts, authentication, persistence, privacy controls, and sharing are intentionally absent. No fabricated statistics, simulated progress, or fake analysis results are shown. No files or personal information are collected.

## Structure and design system

- `src/app`: App Router pages, shared layouts, metadata, and design tokens.
- `src/components`: brand, responsive workspace navigation, and reusable empty-state/layout components.
- `src/components/ui`: locally owned shadcn/ui-style Button (Radix Slot + CVA) and Card primitives.
- `src/lib`: typed navigation content and class-name utility.
- `components.json`: shadcn/ui registry configuration with Tailwind v4 and `@/` aliases, ready for additional components.

The palette uses charcoal backgrounds, warm ivory typography, sage accents, and restrained borders. CSS tokens centralize colors and radius; system sans and Georgia serif avoid build-time font downloads. Layouts use mobile-first grids and wrapping navigation. Semantic landmarks, a skip link, visible focus, current-page indicators, decorative icon hiding, and reduced-motion support are included.

Keep UI, future deterministic processing, and provider-specific server code separate. Add business-logic tests when those services are implemented. The Phase 1 foundation has no provider calls or processing logic.

## Technical references

The setup follows [Next.js App Router installation](https://nextjs.org/docs/app/getting-started/installation), [Tailwind's Next.js integration](https://tailwindcss.com/docs/installation/framework-guides/nextjs), and [shadcn/ui manual configuration](https://ui.shadcn.com/docs/installation/manual). Dependencies are locked in `package-lock.json`. No paid services are used.

Git is initialized locally. No remote repository, commit, or deployment is created automatically.

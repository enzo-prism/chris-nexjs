# Christopher B. Wong, DDS Website (Next.js + Vercel)

Production website for Christopher B. Wong, DDS in Palo Alto.  
The app runs on Next.js App Router with API route handlers, centralized SEO metadata, automated quality gates, and Vercel deployment.

## Current product scope

- Marketing pages, location pages, services, and blog content.
- Interactive lead flows: appointment request, contact form, newsletter.
- No production chat widget or `/api/chat` endpoint in current launch scope.
- **"Rooted" design system (2026-10-16 full redesign):** evergreen / cream /
  gold palette taken from the practice's redwood-tooth mark and Dr. Wong's
  *Full Circle* film, Newsreader + Figtree type, custom line icons, and
  CSS-only motion (roots that draw themselves, growth-ring ripples, scroll
  reveals) that respects reduced motion. Every page uses it. See
  `docs/design-system.md` and `docs/release-2026-10-16-rooted-redesign.md`.
- Navigation: sticky header with a services mega menu (four groups), a
  full-screen mobile menu with quick actions and a "What brings you in?"
  finder, and a floating phone action bar (Call / Map / Request).
- Homepage: review ribbon, care finder, the *Full Circle* film, the team
  (every person with a real photo and, where patients named them, a verbatim
  review quote), the practice's first real team group photo, the garden
  office, cost clarity, visit info, and FAQs.
- *Full Circle* film (2:14 landscape + 0:56 vertical cut, self-hosted) in a
  custom `StoryPlayer`: captions, chapters, scrub thumbnails, double-tap seek,
  keyboard shortcuts, iOS fullscreen, and bandwidth-aware source selection.
  Plays on the homepage, `/about`, and `/office-tour` (its watch page). See
  `docs/full-circle-film.md`.
- Service pages share one template (fit check, visit steps, options, cost and
  insurance, matched patient reviews, who you'll see, FAQs, related services);
  location pages run on one data-driven template (`data/locations.ts`).
- Real photos and video only: AI-generated and stock imagery was removed
  site-wide in the redesign.
- `/gallery` media showcase with click-to-play video and a lightbox; the
  `/office-tour` page pairs the film with four real office clips.
- `/changelog` ("Site updates") merges update history from current and legacy
  repositories.
- Seasonal layer (Christmas from November 27 through December 31, 2026;
  Halloween and Thanksgiving ran before it) that switches itself on and off by date; see the AGENTS.md
  "Seasonal layer" section.
- `/schedule` request funnel starts in the first phone screen and shows the
  insurance field with out-of-network guidance.
- Lead-source attribution: appointment and contact leads carry a coarse channel
  (e.g. tagged Google Business Profile, organic, direct) into the office inbox
  and analytics. See `docs/analytics.md`.
- Reviews: 382 published 5-star Google reviews plus 10 hand-curated Yelp reviews
  (392 total on `/testimonials`), refreshed from Business Profile review
  notifications. See `docs/reviews-data.md`.

## Architecture at a glance

- Runtime: Next.js 15 App Router.
- UI stack: React 19, TypeScript, Tailwind, shadcn/ui primitives.
- Routing strategy:
  - explicit App Router pages for canonical public URLs
  - catch-all route reserved for legacy compatibility fallback (`app/[...slug]/page.tsx`)
- API layer: Next route handlers under `app/api/*`.
- Data layer: repository pattern under `server/storage/*`.
- Storage mode:
  - Uses Neon/Postgres when `DATABASE_URL` is set.
  - Falls back to in-memory storage when DB is unavailable.
- SEO source of truth: `shared/seo.ts`, `shared/redirects.ts`, Next metadata APIs.
- Deployment target: Vercel.

## Repository map

- `app/`: route segments, metadata, sitemap, robots, API handlers.
- `client/src/`: page components, UI components, hooks, and data modules.
  - includes reusable animated SVG accents under `client/src/components/common/animated/`
- `server/`: storage contract + DB/memory implementations.
- `shared/`: schemas, redirects, office info, SEO definitions.
- `scripts/`: test gates and operational audit scripts.
- `docs/`: runbooks, quality specs, SEO/perf plans, feature docs.

## Deployment topology

- Repository of record: `enzo-prism/chris-nexjs` on `main`.
- Verified Vercel production project: `chris-wong-dds`.
- Public domains: `https://www.chriswongdds.com` and `https://chriswongdds.com`.
- The apex domain permanently redirects to the canonical `www` host.
- This checkout does not include `.vercel/project.json`. A manual CLI deployment
  must explicitly link and verify `chris-wong-dds` before deploying.

Release default:

- Preferred: commit and push to `main`, then verify the Git-triggered Vercel production deploy for `chris-wong-dds`.
- Use local `vercel --prod --yes` only when the workspace is clean, the project
  link has been inspected, and a manual CLI deploy is intentional.

## Quick start

1. Install dependencies.

```bash
pnpm install
```

2. Create local environment file.

```bash
cp .env.example .env
```

3. Start development server.

```bash
pnpm run dev
```

Port behavior:
- `.env.example` sets `PORT=5000`, so local dev will run on `http://localhost:5000` unless changed.
- If `PORT` is removed, Next defaults to `3000`.

## Environment variables

The tracked `.env.example` is the source of truth for local configuration:

- Local server: `HOST`, `PORT`, `REUSE_PORT_ENABLED`,
  `ALLOW_LOCAL_PORT_FALLBACK`, `DEV_FALLBACK_PORT`.
- Storage: optional `DATABASE_URL`; required only for Postgres/Neon persistence
  and Drizzle commands. The app can use in-memory storage without it.
- Lead delivery: optional `NEXT_PUBLIC_FORM_ENDPOINT` and
  `SCHEDULE_FORM_ENDPOINT` overrides. When unset, production delivery uses the
  configured default Formspree inbox.
- Optional forwarding: `SCHEDULE_CRM_WEBHOOK_URL` and
  `SCHEDULE_SLACK_WEBHOOK_URL`.
- Analytics and ads: `NEXT_PUBLIC_GA_MEASUREMENT_ID`,
  `NEXT_PUBLIC_GOOGLE_ADS_ID`, and
  `NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_LABEL`.

Command URL overrides (not required in `.env`):

- `SEO_AUDIT_BASE_URL` for runtime SEO scripts.
- `IMAGE_AUDIT_BASE_URL` for image runtime audit.
- `PERF_BASE_URL` for perf smoke.
- `LIGHTHOUSE_BASE_URL`, `LIGHTHOUSE_RUNS`, `LIGHTHOUSE_SKIP_PRECHECK` for Lighthouse runs.

Changelog generation:
- `CHANGELOG_REPOS` to override default repo/branch sources.
- `CHANGELOG_LIMIT` to cap entries.
- `CHANGELOG_OUTPUT` to customize output path.

## Commands

Core:
- `pnpm run dev`
- `pnpm run build`
- `pnpm run start`
- `pnpm run check`

Contract and quality checks:
- `pnpm audit --prod --audit-level=high`
- `pnpm run test:api`
- `pnpm run test:routes`
- `pnpm run test:design-system`
- `pnpm run test:images`
- `pnpm run test:gallery`
- `pnpm run test:blog-index` (the static related-posts index in `client/src/data/blogIndex.ts` matches the blog seed; regenerate with `pnpm run blog-index:generate`)

Mobile UX checks:
- `node scripts/mobile-ux-source.test.mjs` (static mobile-UX source guards — font sizes, touch targets, etc.)
- `pnpm run test:mobile` (Playwright mobile suite under `tests/mobile/`, builds + serves the app, runs against an iPhone-class viewport via system Chrome)

SEO checks:
- `pnpm run test:seo`
- `pnpm run test:seo:onpage`
- `pnpm run test:seo:links`
- `pnpm run test:seo:schema`
- `pnpm run test:seo:freshness`
- `pnpm run test:seo:all`

Performance checks:
- `pnpm run build:perf`
- `pnpm run start:perf`
- `pnpm run perf:smoke`
- `pnpm run test:bundle`
- `pnpm run perf:lighthouse`

Release convenience gate:
- `pnpm run test:production`
  - runs `check`, `test:bundle`, `test:api`, `test:routes`, `test:design-system`, `build`
  - starts `next start`, then runs runtime `test:images` and `test:seo:all`
  - default runtime URL is `http://localhost:3000` (override with `PRODUCTION_TEST_PORT` or `PRODUCTION_TEST_BASE_URL`)

Utility:
- `pnpm run changelog:generate`
- `pnpm run og:generate` (rebuilds `public/images/og/*.jpg` from the `ogImage` sources in `shared/seo.ts`; run after adding or replacing a share photo — see `docs/seo-technical-architecture.md`)
- `pnpm run llms:generate` (regenerates both tracked `llms.txt` copies; CI rejects drift)
- `pnpm run reviews:import`
- `pnpm run reviews:audit`
- `pnpm run test:reviews`

## API surface

Read endpoints:
- `GET /api/services`
- `GET /api/services/:slug`
- `GET /api/blog-posts`
- `GET /api/blog-posts?service=<service-slug>`
- `GET /api/blog-posts/:slug`
- `GET /api/testimonials`
- `GET /api/search?query=<term>`
- `GET /rss.xml`

Legacy `/api/rss.xml` permanently redirects to the canonical `/rss.xml` feed.

Write endpoints:
- `POST /api/contact`
- `POST /api/newsletter`
- `POST /api/schedule-request`

See `docs/api-contracts.md` for request limits, delivery semantics, privacy
rules, and error responses.

## SEO and canonical behavior

- Canonical host: `https://www.chriswongdds.com`.
- Canonical host redirect:
  - Host redirect in `vercel.json`.
  - Legacy + protocol/canonical handling in `middleware.ts`.
- Metadata source:
  - `shared/seo.ts`
  - `app/[...slug]/page.tsx` `generateMetadata`
  - `app/layout.tsx` global metadata
- SEO files:
  - `app/sitemap.ts`
  - `app/robots.ts`
  - `app/rss.xml/route.ts` (canonical feed route)
- Current SEO map totals:
  - 46 total canonical definitions
  - 35 indexable
  - 11 noindex or retired definitions
- Consolidated city routes permanently redirect to `/locations`: Los Altos, Los Altos Hills, Sunnyvale, Cupertino, Redwood City, Redwood Shores, and Atherton.
- `/analytics` and `/ga-test` intentionally return `404` in every environment.

## Analytics behavior (GA4 + Vercel Web Analytics)

- Google tag is installed globally from root layout head for all routes.
- Measurement ID defaults to `G-94WRBJY51J` and can be overridden by `NEXT_PUBLIC_GA_MEASUREMENT_ID`.
- SPA page-view events are sent on initial load and on route transitions.
- Manual GA4 page views include `page_referrer` to preserve navigation attribution on single-page transitions.
- There is no consent pop-up. Analytics storage defaults to granted unless the visitor has stored an explicit denial; advertising storage, advertising user data, and advertising personalization default to denied.
- GA4 and browser-originated Vercel events honor the stored analytics opt-out and the production-host/path gates below.
- Global click instrumentation captures `tel_click`, `email_click`, `book_appointment_click`, and `outbound_click`.
- Retired internal staff/test routes (`/analytics`, `/ga-test`) return `404` and are excluded from analytics reporting.
- The fallback GA measurement ID is only active on the known production hosts; any other environment should set `NEXT_PUBLIC_GA_MEASUREMENT_ID` explicitly if GA collection is desired.
- Vercel Web Analytics is mounted from the root layout via `@vercel/analytics/next`, with `beforeSend` filtering that excludes `/analytics` and `/ga-test` from Vercel page-view reporting.
- Vercel custom key events are now wired for:
  - `phone_call_click`
  - `email_click`
  - `book_appointment_click`
  - `outbound_click`
  - `contact_form_submit`
  - `newsletter_signup`
  - `appointment_request_submit`
- Vercel custom-event payloads are intentionally flat and scrubbed of phone numbers, email addresses, free-text messages, and full outbound URLs.
- `schedule_start` fires on the first real form interaction, not on form mount; abandonment timing begins only after that start.
- Hotjar does not initialize on contact, scheduling, confirmation, or whitening-scheduling routes, and lead forms carry suppression attributes.

## Naming rule (editorial and compliance)

Doctor name format must be one of:
- `Dr. Christopher B. Wong`
- `Christopher B. Wong, DDS`

Never combine `Dr.` and `DDS` in the same line.

Person schema `name` is `Christopher B. Wong` with separate honorifics — do not
duplicate `Dr.` in the name string. Do not put SEO phrases into Person **or**
WebSite `alternateName`.

Payment copy must match accepted methods (Visa, MasterCard, FSA/HSA); keep Insurance UI and the `data.ts` payment FAQ in lockstep. Keep body
copy free of SEO keyword stuffing. After substantive copy changes, update
`LASTMOD_OVERRIDES` in `shared/seo.ts`. Full standing rules:
`docs/seo-growth-plan.md` Editorial guardrails.

## Documentation index

- Codex/operator guide: `docs/codex-operator-guide.md`
- Local development: `LOCAL_DEV.md`
- Deployment runbook: `docs/deployment.md`
- Analytics guide: `docs/analytics.md`
- Testing guide: `docs/testing.md`
- Performance workflow: `docs/performance.md`
- Production readiness spec: `docs/production-readiness-spec.md`
- SEO growth plan: `docs/seo-growth-plan.md`
- SEO keyword map: `docs/seo-keyword-map.md`
- SEO implementation backlog: `docs/seo-implementation-backlog.md`
- Aug 12 sitewide copy cleanup: `docs/release-2026-08-12-sitewide-copy-cleanup.md`
- Aug 30 site overhaul release candidate: `docs/release-2026-08-30-site-overhaul.md`
- Oct 12 dentist section and smiling thumbnail: `docs/release-2026-10-12-dentist-section.md`
- Gallery feature guide: `docs/gallery.md`
- Review data runbook: `docs/reviews-data.md`
- Changelog operations guide: `docs/changelog.md`
- SVG animation system guide: `docs/svg-animation-system.md`

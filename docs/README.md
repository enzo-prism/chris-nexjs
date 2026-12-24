# Documentation Index

Use this file as the central index for project documentation.

## Core guides

- `../README.md`  
  Top-level project overview, architecture summary, command map.
- `codex-operator-guide.md`
  Fastest path for future Codex/operator sessions.
  Covers orientation order, safe release behavior, analytics ownership, and repo-specific gotchas.
- `../LOCAL_DEV.md`  
  Local setup and development workflows.
- `analytics.md`
  Analytics ownership map for GA4, consent mode, and Vercel Web Analytics.
- `deployment.md`  
  Vercel deployment runbook.
  Includes the verified `chris-wong-dds` production target, explicit local-link
  safety, SHA/deployment sync checks, and release verification commands.
- `testing.md`  
  Test matrix and release command sets.
- `api-contracts.md`
  Public API limits, lead-delivery semantics, privacy rules, and verification.
- `performance.md`  
  Performance budgets and measurement workflow.
- `production-readiness-spec.md`  
  Release quality criteria and gates.
- `release-2026-07-15-growth-and-hardening.md`
  Shipped SEO, conversion, privacy, and reliability changes for that release.
- `release-2026-07-24-bugfix-audit.md`
  Full-codebase bug hunt: lead-API error handling, structured-data accuracy,
  `og:image` delivery, and a Playwright spec that was asserting against the 404
  page. Each fix notes why the existing gates missed it; ends with the known
  issues left open on purpose.
- `release-2026-07-27-bugfix-sweep.md`
  Three-track review follow-up: newsletter signups now delivered durably via
  Formspree, legacy schedule payloads no longer 400 on the v2 day cap, wouter
  links replaced with `next/link` on dedicated routes, blog and
  `/patient-stories` share images fixed (WebP → PNG/JPEG), divergent Dentist
  schemas reconciled, and the mobile action-bar spacer matched to the bar.
- `release-2026-08-12-sitewide-copy-cleanup.md`
  Sitewide copy/SEO trust cleanup on PR #6 (merged to main/prod): removed
  “Wong dentist” stuffing and CareCredit drift, fixed experience/implant/safety
  FAQ accuracy, doctor-name and Person schema formatting, softened service
  openers, request-not-book CTAs, and light UX polish. Follow-up residuals
  (WebSite alternateName, thank-you meta, FAQ FSA/HSA, LASTMOD bumps) noted in
  the same release doc; standing rules in `seo-growth-plan.md` Editorial
  guardrails.
- `release-2026-08-30-site-overhaul.md`
  Release-candidate scope and the exact pre-release and post-production
  readback checklist for the design, UX, performance, SEO, dependency, and
  documentation overhaul.
- `release-2026-09-22-conversion-redesign.md`
  Data-driven conversion pass: compact `/schedule` first screen, visible
  insurance field, homepage rewrite (care paths, doctor/team facts, cost
  clarity, verified review quotes, intro video), `/invisalign` trim, and
  end-to-end lead-source attribution. Lists the owner actions still needed
  (plan pricing, GBP tagged links, call tracking, Ads ID, Search Console).

- `release-2026-10-12-dentist-section.md`
  Clearer homepage doctor/team hierarchy, the original intro video's smiling
  poster frame, modal keyboard accessibility, and local/production release evidence.
- `release-2026-10-16-rooted-redesign.md`
  Full-site "Rooted" redesign: new design system, navigation, every page
  rebuilt, the *Full Circle* film in a custom player, real photos only (AI and
  stock imagery removed), SEO consolidations and schema, gate changes, release
  evidence, and the open questions for the practice.

- `release-2026-12-24-design-bug-sweep.md`
  Sitewide visual audit from 320 to 1920px: holiday-aware "today" hours, small-phone
  overflow, form errors, contrast, and tap targets, with before/after screenshots.
- `release-2026-12-24-cross-browser-pass.md`
  Second audit in Firefox and Safari's engine, from 280 to 2560px, sideways and
  folded phones, enlarged text, print, and high contrast, plus the design flaws
  found by eye. Lists what was not tested on real hardware.

## Design

- `design-system.md`
  The "Rooted" tokens, type, component classes, React primitives, page kits,
  motion and accessibility rules.
- `full-circle-film.md`
  The *Full Circle* film files, the StoryPlayer, bandwidth rules, and the facts
  the film states (keep site copy consistent with them).

## SEO documentation

- `release-2026-11-06-seo-aeo.md`
  November audit implementation, source/date provenance, indexing-readiness diagnostics, validation, and outstanding practice/Google dependencies.

- `seo-technical-architecture.md`
  Technical SEO architecture, crawl surfaces, metadata rules, and release checks.
- `seo-growth-plan.md`  
  Operational SEO growth plan, cadence, and enduring Editorial guardrails.
- `seo-keyword-map.md`  
  URL-level keyword mapping and anti-cannibalization guide.
- `seo-implementation-backlog.md`
  Prioritized technical SEO implementation tickets and completion log.

## Feature operations

- `scheduling-ux-streamline-plan.md`
  Mobile-first scheduling flow architecture, conditional step behavior, and rollout checks.
- `scheduling-event-taxonomy.md`
  `/schedule` analytics event map, payload contract, and QA instrumentation checks.
- `scheduling-audit-2026-03-04.md`
  Localhost Lighthouse + runtime verification snapshot with prioritized follow-up actions.
- `gallery.md`  
  `/gallery` media model, no-crop frame strategy, Cloudinary still-image pack, and QA checklist.
- `svg-animation-system.md`
  Superseded (2026-10-16) by the motion rules in `design-system.md`; kept for history.
- `reviews-data.md`
  Google reviews import pipeline, data quality profile, integrity checks, and
  the Business Profile notification-email refresh method (last backfill
  2026-09-23: +33 reviews, 382 Google / 392 total published).
- `changelog.md`  
  `/changelog` generation flow using GitHub CLI.

## Supporting project context

- `../replit.md`  
  Additional architecture and workflow summary.

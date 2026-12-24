# December 24, 2026 — Design bug sweep

## Problem and scope

A visual audit of 39 pages (every static route, two articles, the 404 page)
at 320, 360, 390, 768, 1024, 1280, 1440, and 1920px, plus the menus, forms,
photo lightbox, and holiday layer. Each page was checked for sideways scroll,
clipped or overflowing text, contrast, tap-target size, image sizing, and axe
violations, then reviewed by eye.

This release fixes layout and styling. It adds no pages, dependencies,
environment variables, tracking events, or API changes. Page copy is unchanged
apart from hours labels that were wrong during holidays and one shortened
bike-ride label on `/dentist-stanford`, so no `lastmod` moved.

## What was wrong

**Wrong information**

- The desktop header and the highlighted row on `/contact` read the regular
  weekly hours, so they said "Today 8:00 AM–5:00 PM" while the office was
  closed for the holidays. They now say "Closed today" and the header and
  footer add "Reopens Mon, Jan 4". Short days show the short hours.

**Phones**

- `/contact`, `/services`, `/hipaa`, and several service pages scrolled
  sideways at 320–360px.
- "Continue to Contact Details" on `/schedule` stuck out of the form card.
- Dr. Wong's portrait in "Who you'll see" was squeezed to a sliver.
- The *Full Circle* play button covered Dr. Wong's face.
- The practice name in the header was cut off at 360px and below.
- The team photo on `/office-tour` was hidden behind its own caption.
- Phone numbers, email addresses, and hour ranges split across lines; arrows
  wrapped onto a line of their own.
- Footer links, review chips, breadcrumbs, and film chapters were smaller than
  the 44px tap target.

**Tablets and desktops**

- Bars in the treatment timelines started at different heights.
- The hero review card covered the film button around 1024px.
- Decorative roots ran behind headings and body copy in the dark bands.
- Only some main-menu items underlined the current page.
- The "Good to know" band did not line up with the page grid.
- Several cards were stretched with a large empty area.

**Forms**

- Invalid fields had no red border, and an error stayed after it was fixed.
- The selected scheduling option looked disabled (gray).

**Contrast**

- Eyebrows on dark cards, film labels, and blog counts were below WCAG AA.

## Shared pieces added

- `getOfficeDay()` in `shared/officeInfo.ts` and the `useOfficeToday()` hook:
  one source for any "today" label, special dates included.
- `ArrowLabel` and `keepTogether()`: text that must not split across lines.
- `.roots-fade`: root art dissolves before the copy starts.
- `StoryPlayer` `playPlacement="edge"`: play control clear of the face.

See [design-system.md](design-system.md) for how to use them.

## Dependency patch

An advisory published after the last release (GHSA-mc5p-3gj7-h877, high) made
the CI production audit fail. `es-toolkit`, used only through `recharts`, is
pinned from 1.52.0 to the patched 1.53.1 in `pnpm.overrides`.

## Regression coverage

- `scripts/office-day.test.ts` (in `test:api`): regular day, short day,
  closure with reopening date, ordinary weekend, Palo Alto time zone.
- `tests/mobile/overflow.spec.ts`: no sideways scroll at 320 and 360px on seven
  routes; the schedule step button stays inside its card at 320px.

## Local verification

| Gate | Result |
| --- | --- |
| Type check, business-info check, production build | Passed |
| Mobile and conversion browser suite | 82 passed; submissions intercepted |
| Routes, design system, seasonal, reviews, gallery, blog index | Passed |
| Mobile source, contact UX, social metadata, AEO, analytics guards | Passed |
| Full runtime SEO and schema | Passed; 61 pages |
| `test:api` | Passed except the Lighthouse Chrome-cleanup case, which cannot run in the cloud container |
| `test:images` | Local images passed; Cloudinary is blocked from the container, so CI is the check for those |

The schedule-heading guard in `scripts/mobile-ux-source.test.mjs` now expects
`font-medium`, the display weight the design system uses everywhere else.

## Before and after

- [Contact hours, 320px](design-sweep-2026-12/contact-hours-320.png)
- [Schedule button, 320px](design-sweep-2026-12/schedule-button-320.png)
- [Care team card, 390px](design-sweep-2026-12/care-team-390.png)
- [Film player, 390px](design-sweep-2026-12/film-player-390.jpg)
- [Header hours, 1280px](design-sweep-2026-12/header-hours-1280.png)

## Release and rollback

Released through the usual Git workflow (merge to `main` deploys Vercel project
`chris-wong-dds`). To roll back, revert the merge commit; there is no data or
configuration to undo.

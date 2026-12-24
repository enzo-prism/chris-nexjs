# December 24, 2026: Cross-browser and device pass

## Problem and scope

A second design audit after the [design bug sweep](release-2026-12-24-design-bug-sweep.md).
The first one used Chrome at common sizes. This one repeats it in Firefox 162
and WebKitGTK 2.52 (Safari's engine), at 28 widths from 280 to 2560px, on
sideways and folded phones, with enlarged browser text, in high-contrast mode,
and on paper. Every page was then reviewed by eye on desktop and phone.

Layout and styling only: no new pages, dependencies, environment variables,
tracking events, or API changes. One holiday link was reworded, so no `lastmod`
moved.

## What was wrong

**Safari**

- The header cut the tops off the letters in the practice name.
- A form with errors kept the page where it was, so the message sat off screen.

**Firefox**

- Back landed partway up the page. The page-wide smooth scrolling animated the
  browser's own scroll restoration and it stopped short.

**Every browser**

- Back jumped to the top of the page instead of the place the visitor left.
- On a slow connection, the page jumped to the top once it finished loading, so
  a visitor lost their place and an early tap missed its link.
- Dropdown menus stayed open after the keyboard moved past them.
- The keyboard focus ring was too faint to see.
- Larger browser text squeezed the desktop layout instead of switching to the
  roomier one, because breakpoints were in pixels.
- Printed pages came out with dark bands, hidden text, and site controls.
- Windows high-contrast mode lost the edges of buttons, cards, and fields.

**Phones and tablets**

- The practice name was cut off with "…" at 412 and 430px (Pixel, Pro Max).
- Folded phones (280px) cut off the homepage heading, copy, and buttons.
- Sideways, the gallery caption covered the photo and the film was taller than
  the screen.
- Turning a tablet sideways with the menu open left the page unable to scroll.
- Tapped buttons kept their hover style.
- The moving review ribbon could not be paused by touch.
- Card shadows ended in a hard line under every swipe row.

**Design flaws**

- The footer holiday greeting had root artwork running through the words.
- White names on team photos sat on white coats.
- Article text and `/cosmetic-dentistry` "What to bring" did not line up with
  the rest of the page.
- `/contact` showed the holiday schedule notice twice, and on some pages the
  notice split the page content from its "Good to know" notes.
- The holly on review cards was so small that it looked like a smudge.
- A holiday link said "Book a cleaning before the new year" while the office is
  closed until January 4. It now says "Request a cleaning for the new year".
- Smaller: dots left at line ends in the hours, dates split across lines, a
  search hint cut off, uneven wrapping in the nearby-towns note.

## Shared pieces added

- `revealFocused()`: brings a focused error into view in every browser.
- `PausableRibbon`: pause button for the moving reviews.
- `.rail-room`, `.rail-room-md`: room for shadows under a swipe row.
- Office phone numbers inside `keepTogether()` copy are now call links. iOS
  number detection is off, because it restyled numbers and split them.

See [design-system.md](design-system.md) for the rules that came out of this.

## Regression coverage

- `tests/mobile/device-resilience.spec.ts`: header name on eight widths, folded
  phone, late loading, Back, form errors, sideways gallery, tablet rotation, dropdown
  keyboard, single holiday notice, footer greeting.
- `scripts/mobile-ux-source.test.mjs`: rem breakpoints, hover only where
  supported, no page-wide smooth scrolling, print and high-contrast styles.

## What was not tested on real hardware

Safari on an iPhone, iPad, or Mac (its engine was tested, on Linux), Android
phones, Samsung Internet, and Edge (both run Chrome's engine). Device sizes were
simulated. Photos hosted on Cloudinary could not load where this was tested.

## Local verification

| Gate | Result |
| --- | --- |
| `check`, production build, `test:routes`, `test:seo:all` | Passed |
| Mobile and conversion browser suite | 92 passed; submissions intercepted |
| Design system, seasonal, reviews, gallery, blog index, bundle, Invisalign media, analytics, source guards | Passed |
| `test:api` | Passed except the Lighthouse Chrome-cleanup case, which cannot run in the cloud container |
| `test:images` | Cloudinary is blocked from the container, so CI is the check for those |

## Before and after

- [Header name, 412px](cross-browser-2026-12/header-412.jpg)
- [Homepage on a folded phone, 280px](cross-browser-2026-12/folded-phone-280.jpg)
- [Gallery on a sideways phone](cross-browser-2026-12/sideways-phone-photo.jpg)
- [Footer greeting, 390px](cross-browser-2026-12/footer-greeting-390.jpg)
- [Team card](cross-browser-2026-12/team-card.jpg)
- [Article alignment, 1440px](cross-browser-2026-12/article-alignment-1440.jpg)

## Release and rollback

Merging to `main` deploys Vercel project `chris-wong-dds`. To roll back, revert
the merge commit; there is no data or configuration to undo.

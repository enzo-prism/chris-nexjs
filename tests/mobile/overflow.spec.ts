import { test, expect } from "@playwright/test";
import { gotoAndHydrate } from "./_helpers";

/**
 * (B) No horizontal scroll at a phone viewport.
 *
 * The document must never be wider than the viewport (allowing 1px for
 * sub-pixel rounding). Horizontal overflow on mobile is a classic layout bug:
 * it produces a horizontal scrollbar and content that runs off the edge.
 */

const ROUTES = [
  "/",
  "/services",
  "/schedule",
  "/contact",
  // A location page: the widest layouts on the site (hero + city cards).
  // `/dentist-palo-alto` used to be listed here but has never existed as a
  // route, so this case was silently asserting against the 404 page.
  "/dentist-menlo-park",
];

for (const route of ROUTES) {
  test(`no horizontal overflow at 390px on ${route}`, async ({ page }) => {
    await gotoAndHydrate(page, route);
    // Let any deferred chrome / images that could push width settle.
    await expect(page.locator("main")).toBeVisible();

    const { scrollWidth, innerWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));

    const overflow = scrollWidth - innerWidth;
    expect(
      scrollWidth,
      `${route} overflows horizontally by ${overflow}px ` +
        `(scrollWidth=${scrollWidth}, innerWidth=${innerWidth})`,
    ).toBeLessThanOrEqual(innerWidth + 1);
  });
}

// Small phones (iPhone SE and older Androids). The December 2026 sweep found
// /contact, /services, and /hipaa scrolling sideways here while passing at 390.
const SMALL_PHONE_WIDTHS = [320, 360] as const;
const SMALL_PHONE_ROUTES = [
  "/",
  "/services",
  "/schedule",
  "/contact",
  "/hipaa",
  "/crowns-palo-alto",
  "/office-tour",
];

for (const width of SMALL_PHONE_WIDTHS) {
  test(`no horizontal overflow at ${width}px on small-phone routes`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    for (const route of SMALL_PHONE_ROUTES) {
      await gotoAndHydrate(page, route);
      await expect(page.locator("main")).toBeVisible();
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect
        .soft(scrollWidth, `${route} at ${width}px overflows by ${scrollWidth - clientWidth}px`)
        .toBeLessThanOrEqual(clientWidth);
    }
  });
}

// "Continue to Contact Details" used to stick out of the form card at 320px.
// The page itself did not scroll, so the checks above could not see it.
test("schedule step button stays inside the form card at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await gotoAndHydrate(page, "/schedule");
  const button = page.getByRole("button", { name: "Continue to Contact Details", exact: true });
  await expect(button).toBeVisible();
  const spill = await button.evaluate((el) => {
    const form = el.closest("form");
    if (!form) throw new Error("step button is not inside a form");
    const inner = el.getBoundingClientRect();
    const outer = form.getBoundingClientRect();
    return Math.max(outer.left - inner.left, inner.right - outer.right, el.scrollWidth - el.clientWidth);
  });
  expect(spill, "button spills past the form").toBeLessThanOrEqual(1);
});

// /reviews redirects to /testimonials. A 2px overflow here came from the
// nowrap "Show more reviews" button, so assert scrollWidth against clientWidth
// at the QA viewports — no 1px slack.
const REVIEWS_PATH = "/reviews";
const REVIEWS_WIDTHS = [320, 375, 390, 1440] as const;

for (const width of REVIEWS_WIDTHS) {
  test(`no horizontal overflow at ${width}px on ${REVIEWS_PATH}`, async ({ page }) => {
    await page.setViewportSize({ width, height: width >= 1440 ? 900 : 720 });
    await gotoAndHydrate(page, REVIEWS_PATH);
    await expect(page.locator("main")).toBeVisible();
    await expect(page.locator('[data-review-surface="testimonials-hero"]')).toBeVisible();

    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));

    expect(
      scrollWidth,
      `${REVIEWS_PATH} at ${width}px overflows by ${scrollWidth - clientWidth}px ` +
        `(scrollWidth=${scrollWidth}, clientWidth=${clientWidth})`,
    ).toBeLessThanOrEqual(clientWidth);

    const remaining = page.locator("[data-reviews-remaining]");
    await expect(remaining).toBeVisible();
    const wrap = await remaining.evaluate((el) => {
      const style = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      const fontSize = parseFloat(style.fontSize);
      const lineHeight = parseFloat(style.lineHeight);
      return {
        whiteSpace: style.whiteSpace,
        height: rect.height,
        lineHeight: Number.isFinite(lineHeight) ? lineHeight : fontSize * 1.2,
        text: (el.textContent ?? "").replace(/\s+/g, " ").trim(),
      };
    });
    expect(
      wrap.whiteSpace,
      `${REVIEWS_PATH} remaining count at ${width}px must stay nowrap`,
    ).toBe("nowrap");
    expect(
      wrap.height,
      `${REVIEWS_PATH} remaining count is ${wrap.height}px tall at ${width}px (line-height ${wrap.lineHeight})`,
    ).toBeLessThanOrEqual(wrap.lineHeight + 2);
    expect(wrap.text).toMatch(/^\(\d+ more\)$/);
  });
}

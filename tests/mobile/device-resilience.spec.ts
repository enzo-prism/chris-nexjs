import { expect, test, type Page } from "@playwright/test";

import { gotoAndHydrate } from "./_helpers";

/**
 * Guards for the December 2026 cross-browser pass: odd viewport sizes, rotated
 * phones, the Back button, and keyboard focus. The bugs were found in Firefox
 * and WebKit too, but each guard below also holds in Chromium.
 */

const consent = async (page: Page) => {
  const decline = page.getByRole("button", { name: /^decline$/i });
  if (await decline.isVisible().catch(() => false)) await decline.click();
};

const wordmarkOverflow = (page: Page) =>
  page
    .locator("header")
    .getByText("Christopher B. Wong, DDS", { exact: true })
    .first()
    .evaluate((el) => el.scrollWidth - el.clientWidth);

test("the header shows the whole practice name on every phone width", async ({ page }) => {
  await gotoAndHydrate(page, "/");
  for (const width of [320, 344, 360, 375, 390, 412, 430, 480]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await wordmarkOverflow(page), `name cut off at ${width}px`).toBeLessThanOrEqual(0);
  }
});

test("folded phones never scroll sideways", async ({ page }) => {
  await page.setViewportSize({ width: 280, height: 653 });
  for (const path of ["/", "/contact", "/schedule", "/services", "/changelog"]) {
    await gotoAndHydrate(page, path);
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(extra, `${path} overflows at 280px`).toBeLessThanOrEqual(0);
    // A hero with overflow hidden cuts copy off without scrolling the page.
    const cutOff = await page.evaluate(() =>
      [...document.querySelectorAll("main h1, main .lead")]
        .filter((el) => el.getBoundingClientRect().right > window.innerWidth)
        .map((el) => el.textContent),
    );
    expect(cutOff, `${path} copy runs off the screen at 280px`).toEqual([]);
  }
});

test("a page that finishes loading late does not pull the reader back to the top", async ({ page }) => {
  // Hold the scripts so the visitor scrolls before the page has started up.
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(/\/_next\/static\/chunks\//, async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/", { waitUntil: "commit" });
  await page.locator("footer").waitFor({ state: "attached" });
  await page.evaluate(() => window.scrollTo(0, 1500));
  release();
  // React marks elements it has taken over.
  await page.waitForFunction(() =>
    Object.keys(document.querySelector("header a") ?? {}).some((key) => key.startsWith("__reactProps")),
  );
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(1200);
});

test("Back returns to the place the visitor left", async ({ page }) => {
  await gotoAndHydrate(page, "/services");
  await consent(page);
  const link = page.locator('main a[href="/dental-implants"]').first();
  await link.scrollIntoViewIfNeeded();
  const left = await page.evaluate(() => window.scrollY);
  expect(left).toBeGreaterThan(500);
  await link.click();
  await page.waitForURL("**/dental-implants");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(5);
  await page.goBack();
  await page.waitForURL("**/services");
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBeGreaterThan(left - 40);
});

test("a failed contact form brings the first problem into view", async ({ page }) => {
  await gotoAndHydrate(page, "/contact");
  await consent(page);
  const submit = page.getByRole("button", { name: /^send message$/i });
  await submit.scrollIntoViewIfNeeded();
  await submit.click();
  await expect
    .poll(() =>
      page.evaluate(() => {
        const el = document.activeElement;
        if (!el || !el.matches('[aria-invalid="true"], [role="alert"]')) return false;
        const box = el.getBoundingClientRect();
        const header = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
        return box.top >= header && box.bottom <= window.innerHeight;
      }),
    )
    .toBe(true);
});

test("the gallery caption stays clear of the photo on a sideways phone", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 340 });
  await gotoAndHydrate(page, "/gallery");
  await consent(page);
  await page.getByRole("button", { name: /reception/i }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const gap = async () => {
    const photo = await dialog.locator("img").first().boundingBox();
    const caption = await dialog.getByText(/^\d+ \/ \d+$/).boundingBox();
    return photo && caption ? caption.y - (photo.y + photo.height) : -999;
  };
  await expect.poll(gap).toBeGreaterThanOrEqual(-1);
});

test("the phone menu lets go of the page when a tablet is turned sideways", async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1180 });
  await gotoAndHydrate(page, "/");
  await consent(page);
  await page.getByRole("button", { name: /open.*menu/i }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.setViewportSize({ width: 1180, height: 820 });
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect
    .poll(() => page.evaluate(() => getComputedStyle(document.body).overflow))
    .not.toBe("hidden");
});

test("desktop dropdowns close when the keyboard moves past them", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await gotoAndHydrate(page, "/");
  await consent(page);
  const trigger = page.locator("header").getByRole("button", { name: /^about/i });
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await page.locator("header nav").getByRole("link", { name: /^reviews$/i }).focus();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
});

test("/contact shows the holiday schedule once", async ({ page }) => {
  // Any day of the closure; the notice is date-aware.
  await page.clock.setFixedTime(new Date("2026-12-24T18:00:00Z"));
  await gotoAndHydrate(page, "/contact");
  await expect(page.locator("main").getByText(/^Temporary Hours:/)).toHaveCount(1);
  await expect(page.getByRole("button", { name: /dismiss schedule update/i })).toHaveCount(0);
});

test("the footer greeting is not crossed by the root artwork", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-24T18:00:00Z"));
  await gotoAndHydrate(page, "/services");
  const { footer, greeting, roots } = await page.evaluate(() => {
    const el = document.querySelector(".cw-season-footer") as HTMLElement;
    return {
      footer: el.getBoundingClientRect().top,
      greeting: parseFloat(getComputedStyle(el, "::before").height),
      roots: el.querySelector(".footer-roots")!.getBoundingClientRect().top,
    };
  });
  // Outside the season there is no greeting and the roots start at the top.
  if (Number.isFinite(greeting)) expect(roots).toBeGreaterThanOrEqual(footer + greeting - 1);
});

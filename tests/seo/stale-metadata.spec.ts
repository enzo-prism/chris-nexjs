import { expect, test, type Page } from "@playwright/test";

// Regression cover for the stale metadata left behind by an early client-side
// navigation (vercel/next.js#101842). Slowing the CPU widens the window before
// hydration, so clicking as soon as the DOM is parsed reliably navigates early.

test.beforeEach(async ({ context }) => {
  await context.route(/google-analytics\.com|googletagmanager\.com|hotjar\.(?:com|io)|vercel-insights\.com|\/_vercel\/(?:insights|speed-insights)|\/api\/(?:contact|schedule-request|newsletter)|formspree\.io/, (route) => route.abort());
});

type HeadSnapshot = {
  canonical: string[];
  titles: string[];
  descriptions: number;
  ogUrls: string[];
};

async function readHead(page: Page): Promise<HeadSnapshot> {
  return page.evaluate(() => ({
    canonical: [...document.head.querySelectorAll('link[rel="canonical"]')].map((l) => l.getAttribute("href") ?? ""),
    titles: [...document.head.querySelectorAll("title")].map((t) => t.textContent ?? ""),
    descriptions: document.head.querySelectorAll('meta[name="description"]').length,
    ogUrls: [...document.head.querySelectorAll('meta[property="og:url"]')].map((m) => m.getAttribute("content") ?? ""),
  }));
}

const cases = [
  { from: "/", link: "#find-care", name: "Compare cosmetic dentistry options", to: "/cosmetic-dentistry" },
  { from: "/services", link: 'a[href="/dental-implants"]', name: null, to: "/dental-implants" },
];

for (const entry of cases) {
  test(`early navigation ${entry.from} -> ${entry.to} leaves one set of metadata`, async ({ page, context }, testInfo) => {
    const cdp = await context.newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 });

    for (let attempt = 0; attempt < 3; attempt++) {
      await page.goto(entry.from, { waitUntil: "domcontentloaded" });
      const link = entry.name
        ? page.locator(entry.link).getByRole("link", { name: entry.name })
        : page.locator(entry.link).filter({ visible: true }).first();
      await link.click();
      await page.waitForURL((url) => url.pathname === entry.to);
      const expected = `https://www.chriswongdds.com${entry.to}`;
      await expect
        .poll(async () => (await readHead(page)).canonical, { timeout: 5000, message: `attempt ${attempt}` })
        .toEqual([expected]);
      const head = await readHead(page);
      expect(head.titles, `attempt ${attempt}`).toHaveLength(1);
      expect(head.titles[0]).toBe(await page.title());
      expect(head.descriptions, `attempt ${attempt}`).toBe(1);
      expect(head.ogUrls, `attempt ${attempt}`).toEqual([expected]);
    }
    await testInfo.attach("head-after-early-navigation", {
      body: JSON.stringify(await readHead(page), null, 2),
      contentType: "application/json",
    });
  });
}

test("direct loads keep exactly one canonical after hydration", async ({ page }) => {
  for (const path of ["/", "/cosmetic-dentistry", "/services", "/blog/how-long-does-invisalign-take"]) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await page.waitForLoadState("networkidle");
    const head = await readHead(page);
    expect(head.canonical, path).toHaveLength(1);
    expect(head.titles, path).toHaveLength(1);
    expect(head.descriptions, path).toBe(1);
  }
});

test("/cosmetic-dentistry is listed in the services sitemap", async ({ request }) => {
  const index = await request.get("/sitemap.xml");
  expect(index.status()).toBe(200);
  expect(await index.text()).toContain("https://www.chriswongdds.com/sitemap-services.xml");
  const services = await request.get("/sitemap-services.xml");
  expect(services.status()).toBe(200);
  const xml = await services.text();
  expect(xml.match(/<loc>https:\/\/www\.chriswongdds\.com\/cosmetic-dentistry<\/loc>/g)).toHaveLength(1);
});

test("tags managed by react-helmet (data-rh) are never removed", async ({ page }) => {
  await page.goto("/cosmetic-dentistry");
  await page.waitForLoadState("networkidle");
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
  // Simulate helmet-managed tags, which React does not own.
  await page.evaluate(() => {
    const rss = document.createElement("link");
    rss.setAttribute("rel", "alternate");
    rss.setAttribute("type", "application/rss+xml");
    rss.setAttribute("href", "/rss.xml");
    rss.setAttribute("data-rh", "true");
    rss.id = "helmet-rss-probe";
    document.head.appendChild(rss);
    const canonical = document.createElement("link");
    canonical.setAttribute("rel", "canonical");
    canonical.setAttribute("href", "https://www.chriswongdds.com/cosmetic-dentistry");
    canonical.setAttribute("data-rh", "true");
    canonical.id = "helmet-canonical-probe";
    document.head.appendChild(canonical);
  });
  // Force another head mutation so the cleanup runs after the injection.
  await page.evaluate(() => {
    const meta = document.createElement("meta");
    meta.name = "probe-trigger";
    document.head.appendChild(meta);
  });
  await page.waitForTimeout(1000);
  await expect(page.locator("#helmet-rss-probe")).toHaveCount(1);
  await expect(page.locator("#helmet-canonical-probe")).toHaveCount(1);

  // Control: an unowned tag without data-rh is still cleaned up.
  await page.evaluate(() => {
    const orphan = document.createElement("meta");
    orphan.name = "description";
    orphan.content = "orphan probe";
    orphan.id = "orphan-probe";
    document.head.appendChild(orphan);
  });
  await expect(page.locator("#orphan-probe")).toHaveCount(0);
});

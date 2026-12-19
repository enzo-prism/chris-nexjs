import { expect, test } from "@playwright/test";

test.beforeEach(async ({ context }) => {
  // These UI checks must never submit an inquiry or emit acquisition telemetry,
  // including if the suite is intentionally pointed at a hosted deployment.
  await context.route(/google-analytics\.com|googletagmanager\.com|hotjar\.(?:com|io)|vercel-insights\.com|\/_vercel\/(?:insights|speed-insights)|\/api\/(?:contact|schedule-request|newsletter)|formspree\.io/, (route) => route.abort());
});

test("decision guides work without JavaScript and do not overflow", async ({ browser, baseURL }, testInfo) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: testInfo.project.use.viewport,
  });
  const page = await context.newPage();
  try {
    for (const [path, id] of [["/", "home-decision-guides"], ["/services", "services-decision-guides"]]) {
      const response = await page.goto(`${baseURL}${path}`);
      expect(response?.status(), `Expected a real page at ${path}`).toBe(200);
      const guides = page.locator(`#${id}`);
      await expect(guides.getByRole("link", { name: "How long does Invisalign take?" })).toHaveAttribute("href", "/blog/how-long-does-invisalign-take");
      await expect(guides.getByRole("link", { name: "Veneer options", exact: true })).toHaveAttribute("href", "/dental-veneers");
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      await guides.screenshot({ path: testInfo.outputPath(`${id}.png`) });
    }
  } finally {
    await context.close();
  }
});

test("practice decision answers match their structured data", async ({ page }, testInfo) => {
  const cases = [
    { path: "/invisalign", question: "Are refinements and retainers included in my Invisalign fee?", answer: "individual written estimate", costId: "invisalign-cost", intent: "invisalign" },
    { path: "/emergency-dental", question: "Does an online request confirm a same-day emergency appointment?", answer: "office must confirm the visit time", costId: "emergency-cost", intent: "emergency" },
    { path: "/dental-implants", question: "Who places the implant and who restores my tooth?", answer: "Trusted surgical partners perform implant placement", costId: "implants-cost", intent: "implants" },
  ];
  for (const entry of cases) {
    const response = await page.goto(entry.path);
    expect(response?.status(), `Expected a real page at ${entry.path}`).toBe(200);
    const detail = page.locator("details").filter({ has: page.getByRole("heading", { name: entry.question, exact: true }) });
    if (!(await detail.getAttribute("open"))) {
      // An open boolean attribute can be the empty string; inspect the property.
      const open = await detail.evaluate((element) => (element as HTMLDetailsElement).open);
      if (!open) await detail.locator("summary").click();
    }
    await expect(detail.locator(".prose-rooted")).toBeVisible();
    await expect(detail).toContainText(entry.answer);
    const answers = await page.locator('script[type="application/ld+json"]').evaluateAll((scripts) => {
      const nodes = scripts.flatMap((script) => JSON.parse(script.textContent || "{}"));
      return nodes.filter((node) => node["@type"] === "FAQPage").flatMap((node) => node.mainEntity);
    });
    const answer = answers.find((item) => item.name === entry.question);
    expect(answer?.acceptedAnswer.text).toContain(entry.answer);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    const cost = page.locator(`#${entry.costId}`);
    await expect(cost).toBeVisible();
    await expect(cost.locator(`a[href*="intent=${entry.intent}"]`).first()).toHaveAttribute("href", /\/schedule\?intent=/);
    await cost.screenshot({ path: testInfo.outputPath(`${entry.costId}.png`) });
  }
});

test("article sources are visible and editorial changes do not imply clinical review", async ({ page }) => {
  const response = await page.goto("/blog/how-long-does-invisalign-take");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("How Long Does Invisalign Take in Palo Alto?");
  const sources = page.getByRole("complementary", { name: "Sources and further reading" });
  await expect(sources.getByRole("link", { name: /How Invisalign treatment works/ })).toHaveAttribute("href", "https://www.invisalign.com/how-it-works");
  await expect(page.locator("article header")).toContainText("Published March 14, 2026");
  await expect(page.locator("article header")).toContainText("Updated December 19, 2026");
  await expect(page.locator("article header")).not.toContainText("Clinically reviewed");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});

test("service booking details appear with the first actions", async ({ page }, testInfo) => {
  for (const path of ["/invisalign", "/emergency-dental"]) {
    await page.goto(path);
    const hero = page.locator("section").filter({ has: page.getByRole("heading", { level: 1 }) }).first();
    await expect(hero.getByRole("link", { name: /Call Dr. Wong/ })).toHaveAttribute("href", "tel:+16503266319");
    if (path === "/invisalign") {
      await expect(page).toHaveTitle(/Invisalign in Palo Alto.*Cost & Consultation/);
      await expect(hero).toContainText("consultation fee");
      await expect(hero).toContainText("refinements and retainers");
      const story = hero.getByRole("link", { name: /one patient combined/ });
      await expect(story).toHaveAttribute("href", "/patient-stories#invisalign-whitening-bonding-66yo");
      await story.click();
      await expect(page.locator("#invisalign-whitening-bonding-66yo")).toBeVisible();
      await page.goBack();
    } else {
      await expect(hero).toContainText("Regular hours");
      await expect(hero).toContainText("next business day");
      await expect(hero).toContainText("whether imaging costs extra");
      await expect(hero.getByRole("link", { name: "Emergency visit costs" })).toHaveAttribute("href", "#emergency-cost");
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await hero.screenshot({ path: testInfo.outputPath(path.slice(1) + "-hero.png") });
  }
});

test("cosmetic comparison is discoverable and does not imply a clinical review", async ({ page }, testInfo) => {
  await page.goto("/");
  await page.locator("#find-care").getByRole("link", { name: "Compare cosmetic dentistry options" }).click();
  await expect(page).toHaveURL(/\/cosmetic-dentistry$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Cosmetic dentistry in Palo Alto");
  const url = "https://www.chriswongdds.com/cosmetic-dentistry";
  // Wait for Next to remove the previous route's head during the transition.
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", url);
  const nodes = await page.locator('script[type="application/ld+json"]').evaluateAll((scripts) =>
    scripts.flatMap((script) => JSON.parse(script.textContent || "{}")).flatMap((node) => node["@graph"] ?? node),
  );
  expect(nodes).toContainEqual(expect.objectContaining({ "@type": "Service", url }));
  const guide = nodes.find((node) => node["@type"] === "WebPage" && node.url === url);
  expect(guide).toBeDefined();
  expect(guide).not.toHaveProperty("reviewedBy");
  expect(guide).not.toHaveProperty("lastReviewed");
  for (const path of ["/invisalign", "/teeth-whitening-palo-alto", "/dental-veneers", "/restorative-dentistry#tooth-wear"]) {
    await expect(page.locator(`#compare a[href="${path}"]`)).toBeVisible();
  }
  await expect(page.locator('main a[href*="intent=cosmetic"]').first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath("cosmetic.png"), animations: "disabled" });
  await page.locator('#compare a[href$="#tooth-wear"]').click();
  await expect(page.locator("#tooth-wear")).toBeVisible();

  // Check a fresh server load too, then confirm the correct request type without submitting.
  const response = await page.goto("/cosmetic-dentistry");
  expect(response?.status()).toBe(200);
  const html = await response!.text();
  expect(html.match(/<link[^>]*rel="canonical"[^>]*>/g)).toHaveLength(1);
  expect(html).toContain(`rel="canonical" href="${url}"`);
  await page.locator('main a[href*="intent=cosmetic"]').first().click();
  await expect(page.locator("#appointment-type-cosmetic-consultation")).toBeChecked();
});

test("guide answers and links work before hydration", async ({ browser, baseURL }, testInfo) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: testInfo.project.use.viewport });
  const page = await context.newPage();
  try {
    for (const [slug, href] of [
      ["how-long-does-invisalign-take", "/invisalign#invisalign-process"],
      ["zoom-vs-take-home-whitening-palo-alto", "/teeth-whitening-palo-alto#whitening-options"],
      ["teeth-whitening-sensitivity-what-helps", "/teeth-whitening-palo-alto#whitening-candidacy"],
      ["night-guard-teeth-grinding-palo-alto", "/restorative-dentistry#tooth-wear"],
      ["dental-implants-vs-bridge-palo-alto", "/dental-implants#implants-cost"],
      ["cosmetic-bonding-vs-veneer-for-one-chipped-front-tooth-palo-alto", "/cosmetic-dentistry#compare"],
    ]) {
      await page.goto(`${baseURL}/blog/${slug}`);
      const answer = page.getByRole("complementary", { name: "Quick answer" });
      await expect(answer).toBeVisible();
      await expect(page.locator("article header")).toContainText("Updated December 19, 2026");
      await expect(page.locator("title")).not.toHaveText(/Dr\. Wong.*Dr\. Wong/);
      const article = await page.locator('script[type="application/ld+json"]').evaluateAll((scripts) =>
        scripts.flatMap((script) => JSON.parse(script.textContent || "{}")).find((node) => node["@type"] === "BlogPosting"),
      );
      expect(article.dateModified).toMatch(/^2026-12-19T/);
      expect(article.reviewedBy).toBeUndefined();
      const sources = page.getByRole("complementary", { name: "Sources and further reading" });
      expect(article.citation.length).toBeGreaterThan(0);
      for (const url of article.citation) await expect(sources.locator(`a[href="${url}"]`)).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      if (slug === "teeth-whitening-sensitivity-what-helps") {
        await expect(page.locator('section[aria-labelledby="related-articles-title"]').getByRole('link', { name: /knocks out/i })).toHaveCount(0);
        await answer.screenshot({ path: testInfo.outputPath("whitening-answer.png") });
      }
      await expect(answer.getByRole("link")).toHaveAttribute("href", href);
      await answer.getByRole("link").click();
      await expect(page.locator(`#${href.split("#")[1]}`)).toBeVisible();
    }
  } finally {
    await context.close();
  }
});

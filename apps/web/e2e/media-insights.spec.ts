import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { revalidate, serviceClient, uniqueSuffix } from "./helpers";

const MEDIA_PATHS = [
  "/media-insights",
  "/media-insights/news",
  "/media-insights/insights",
  "/media-insights/blog",
  "/media-insights/publications",
  "/media-insights/coverage",
  "/media-insights/events",
  "/media-insights/press",
  "/media-insights/design-kit",
];

async function refresh(request: Parameters<typeof revalidate>[0]) {
  await revalidate(request, {
    tags: ["media", "nav", "research", "media:platform:lifesynthara"],
    paths: [...MEDIA_PATHS, "/platforms/lifesynthara"],
  });
}

test("media landing renders the locked sections and published data", async ({ page }) => {
  await page.goto("/media-insights");

  await expect(page.getByRole("heading", { level: 1 })).toContainText("MEDIA & INSIGHTS");
  for (const id of [
    "media-hero-heading",
    "media-featured-heading",
    "media-news-heading",
    "media-insights-heading",
    "media-publications-heading",
    "media-updates-heading",
    "media-events-heading",
    "media-coverage-heading",
    "media-resources-heading",
    "media-newsletter-heading",
    "media-contact-heading",
  ]) {
    await expect(page.locator(`#${id}`)).toBeVisible();
  }

  await expect(page.getByRole("heading", { name: "InnovaSci publishes its Media & Insights framework" }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "How closed-loop experimentation changes scientific workflows" }).first()).toBeVisible();
  await expect(page.getByText("Generative design of therapeutic candidates", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("LifeSynthara platform update", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Scientific AI and autonomous laboratories webinar", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("External coverage").first()).toBeVisible();
  await expect(page.getByRole("link", { name: /Company fact sheet/i }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Media Contact" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Subscribe" })).toBeVisible();
  await expect(page.locator('main a[href="/media-insights/press"]').first()).toBeVisible();
  await expect(page.locator('main a[href="/media-insights/design-kit"]').first()).toBeVisible();
});

test("global search and filters work without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();

  await page.goto("/media-insights?q=closed-loop");
  await expect(page.getByText("How closed-loop experimentation changes scientific workflows", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("InnovaSci publishes its Media & Insights framework", { exact: true })).toHaveCount(0);

  await page.goto("/media-insights?type=publication");
  await expect(page.getByText("Generative design of therapeutic candidates", { exact: true }).first()).toBeVisible();

  await page.goto("/media-insights?topic=ai-machine-learning");
  await expect(page.getByText("How closed-loop experimentation changes scientific workflows", { exact: true }).first()).toBeVisible();

  await page.goto("/media-insights/news?category=company");
  await expect(page.getByText("InnovaSci publishes its Media & Insights framework", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Research team reports autonomous validation milestone", { exact: true })).toHaveCount(0);

  await page.goto("/media-insights/events?status=recordings");
  await expect(page.getByText("Computational discovery conference talk", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Scientific AI and autonomous laboratories webinar", { exact: true })).toHaveCount(0);

  await context.close();
});

test("detail pages expose canonical data, external coverage and publication overlay", async ({ page }) => {
  await page.goto("/media-insights/news/innova-sci-publishes-media-insights-framework");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("InnovaSci publishes its Media & Insights framework");
  await expect(page.getByText("Scientific context", { exact: true })).toBeVisible();
  await expect(page.getByText("Dr. Amara Okafor").first()).toBeVisible();
  expect(await page.locator('script[type="application/ld+json"]').first().textContent()).toContain("NewsArticle");

  await page.goto("/media-insights/coverage/innova-sci-featured-independent-technology-coverage");
  await expect(page.getByText("External coverage", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Example Science Daily").first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Read the original coverage →" })).toHaveAttribute("href", "https://example.com/coverage/innovasci");
  expect(await page.locator('script[type="application/ld+json"]').first().textContent()).toContain("isBasedOn");

  await page.goto("/media-insights/publications/generative-therapeutic-design");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Generative design of therapeutic candidates");
  await expect(page.getByText("A media-facing summary of the peer-reviewed generative therapeutic design study.")).toBeVisible();
  await expect(page.getByText("Bibliographic fields are not copied into Media & Insights.")).toBeVisible();
  expect(await page.locator('script[type="application/ld+json"]').first().textContent()).toContain("ScholarlyArticle");
});


test("blog and insights stay separate content routes", async ({ page }) => {
  await page.goto("/media-insights/insights");
  await expect(page.getByText("How closed-loop experimentation changes scientific workflows", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Why scientific communication needs a content model", { exact: true })).toHaveCount(0);

  await page.goto("/media-insights/blog");
  await expect(page.getByText("Why scientific communication needs a content model", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("How closed-loop experimentation changes scientific workflows", { exact: true })).toHaveCount(0);
});

test("event JSON-LD exposes event status, location and start date", async ({ page }) => {
  await page.goto("/media-insights/events/computational-discovery-conference-talk");
  const jsonLd = await page.locator('script[type="application/ld+json"]').first().textContent();
  expect(jsonLd).toContain('"@type":"Event"');
  expect(jsonLd).toContain('"eventStatus"');
  expect(jsonLd).toContain('"startDate"');
  expect(jsonLd).toContain('"location"');
});

test("platform pages show their filtered media list", async ({ page, request }) => {
  await refresh(request);
  await page.goto("/platforms/lifesynthara");
  const section = page.locator('section[aria-labelledby="platform-media-heading"]');
  await expect(section.getByRole("heading", { name: "Media & Insights" })).toBeVisible();
  await expect(section.getByText("LifeSynthara platform update", { exact: true }).first()).toBeVisible();
  await expect(section.getByRole("link", { name: "View all media →" })).toHaveAttribute("href", /\/media-insights\?platform=/);
});

test("RMS publication edits appear in media after revalidation", async ({ page, request }) => {
  const supabase = serviceClient();
  const suffix = uniqueSuffix();
  const slug = "generative-therapeutic-design";
  const original = await supabase.from("publications").select("id,title").eq("slug", slug).single();
  expect(original.error).toBeNull();
  const title = original.data?.title as string;
  const updatedTitle = `${title} ${suffix}`;

  try {
    const update = await supabase.from("publications").update({ title: updatedTitle }).eq("id", original.data?.id);
    expect(update.error).toBeNull();
    await refresh(request);
    await page.goto(`/media-insights/publications/${slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(updatedTitle);
  } finally {
    await supabase.from("publications").update({ title }).eq("id", original.data?.id);
    await refresh(request);
  }
});

test("draft media content never becomes public", async ({ page, request }) => {
  const supabase = serviceClient();
  const suffix = uniqueSuffix();
  const slug = `e2e-media-draft-${suffix}`;
  const insert = await supabase.from("content_items").insert({
    content_type: "news",
    title: `E2E draft ${suffix}`,
    slug,
    excerpt: "Draft fixture",
    status: "draft",
  });
  expect(insert.error).toBeNull();

  try {
    await refresh(request);
    const response = await page.goto(`/media-insights/news/${slug}`);
    expect(response?.status()).toBe(404);
    await page.goto("/media-insights/news");
    await expect(page.getByText(`E2E draft ${suffix}`)).toHaveCount(0);
  } finally {
    await supabase.from("content_items").delete().eq("slug", slug);
    await refresh(request);
  }
});

test("newsletter uses double opt-in and unsubscribe", async ({ request }) => {
  const supabase = serviceClient();
  const email = `media-newsletter-${uniqueSuffix()}@example.test`;
  await supabase.from("rate_limits").delete().like("bucket", "newsletter:%");
  const subscribe = await request.post("/api/newsletter/subscribe", {
    data: { email, consent: true },
  });
  expect(subscribe.ok()).toBeTruthy();

  const pending = await supabase
    .from("newsletter_subscribers")
    .select("id,confirmed_at,unsubscribed_at")
    .eq("email", email)
    .single();
  expect(pending.error).toBeNull();
  expect(pending.data?.confirmed_at).toBeNull();
  const id = pending.data?.id as string;

  const confirm = await request.get(`/api/newsletter/confirm?token=${id}`, { maxRedirects: 0 });
  expect(confirm.status()).toBe(307);
  const confirmed = await supabase.from("newsletter_subscribers").select("confirmed_at").eq("id", id).single();
  expect(confirmed.data?.confirmed_at).not.toBeNull();

  const unsubscribe = await request.get(`/api/newsletter/unsubscribe?token=${id}`, { maxRedirects: 0 });
  expect(unsubscribe.status()).toBe(307);
  const unsubscribed = await supabase.from("newsletter_subscribers").select("unsubscribed_at").eq("id", id).single();
  expect(unsubscribed.data?.unsubscribed_at).not.toBeNull();

  await supabase.from("newsletter_subscribers").delete().eq("id", id);
});

test("media pages have no serious or critical accessibility violations", async ({ page }) => {
  for (const path of ["/media-insights", "/media-insights/news", "/media-insights/publications", "/media-insights/events", "/media-insights/press", "/media-insights/design-kit"]) {
    await page.goto(path);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations.filter((violation) => ["serious", "critical"].includes(violation.impact ?? ""))).toEqual([]);
  }
});

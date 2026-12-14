import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import {
  cleanupCategoryAndPlatform,
  createPublishedCategoryAndPlatform,
  revalidate,
  serviceClient,
  uniqueSuffix,
} from "./helpers";

const categorySections = 'section[aria-labelledby^="category-"]';
const platformLinks = `${categorySections} a[href^="/platforms/"]`;

test("landing page renders categories and platforms from the database", async ({ page }) => {
  await page.goto("/platforms");

  await expect(page.getByRole("heading", { level: 1, name: "Platforms" })).toBeVisible();
  await expect(page.locator(categorySections)).toHaveCount(4);
  await expect(page.locator(platformLinks)).toHaveCount(7);

  await expect(
    page.getByRole("heading", { level: 2, name: "SCIENTIFIC & DISCOVERY PLATFORMS", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: "SCIENTIFIC SIMULATION & VIRTUAL LAB PLATFORMS", exact: true }),
  ).toBeVisible();
});

test("mega menu reads categories and platforms dynamically", async ({ page }) => {
  await page.goto("/platforms");
  const primary = page.locator('nav[aria-label="Primary"]');
  await primary.locator("summary").filter({ hasText: "PLATFORMS" }).click();

  const openPanel = primary.locator("details[open]");
  await expect(openPanel).toBeVisible();
  await expect(openPanel.locator('a[href^="/platforms/"]')).toHaveCount(7);
  await expect(openPanel.getByRole("link", { name: "VIEW ALL PLATFORMS →" })).toBeVisible();
});

test("category filter returns only matching published platforms", async ({ page }) => {
  await page.goto("/platforms?category=ai-model-developer");
  await expect(page.locator(categorySections)).toHaveCount(1);
  await expect(page.locator(platformLinks)).toHaveCount(2);
  await expect(page.getByRole("heading", { level: 2, name: "AI MODEL & DEVELOPER PLATFORMS" })).toBeVisible();
  await expect(page.locator(platformLinks).filter({ hasText: "LifeSynthara" })).toHaveCount(0);
});

test("full-text search filters by name and acronym", async ({ page }) => {
  await page.goto("/platforms?q=modelforge");
  await expect(page.locator(platformLinks)).toHaveCount(1);
  await expect(page.locator(platformLinks).filter({ hasText: "ModelForge" })).toBeVisible();
});

test("filters work without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/platforms?category=compute-orchestration-lab-automation");
  await expect(page.locator(platformLinks)).toHaveCount(2);
  await expect(page.locator(platformLinks).filter({ hasText: "LabSynape" })).toBeVisible();
  await context.close();
});

test("detail page renders record data, sub-components and related platforms", async ({ page }) => {
  await page.goto("/platforms/lifesynthara");

  await expect(page.getByRole("heading", { level: 1 })).toContainText("LifeSynthara");
  await expect(page.getByRole("heading", { name: "Capabilities" })).toBeVisible();
  await expect(page.getByText("Drug Discovery")).toBeVisible();

  const components = page.locator('section[aria-labelledby="platform-components-heading"]');
  await expect(components).toContainText("LifeSynapse");
  await expect(components).toContainText("PhysiQ");
  await expect(components).not.toContainText("ModelForge");
  await expect(components).not.toContainText("ModelGateway");

  const related = page.locator('section[aria-labelledby="platform-related-heading"]');
  await expect(related).toContainText("InnovaSci Scientific Compute Fabric");
  await expect(related).toContainText("ModelGateway");
});

test("detail JSON-LD has SoftwareApplication and no pricing or ratings", async ({ page }) => {
  await page.goto("/platforms/lifesynthara");
  const raw = await page.locator('script[type="application/ld+json"]').first().textContent();
  expect(raw).toBeTruthy();
  const json = JSON.parse(raw ?? "{}");
  const application = json["@graph"].find((item: { "@type": string }) => item["@type"] === "SoftwareApplication");
  expect(application.name).toContain("LifeSynthara");
  expect(application.applicationCategory).toBe("Scientific discovery platform");
  expect(application.offers).toBeUndefined();
  expect(application.aggregateRating).toBeUndefined();
  expect(application.operatingSystem).toBeUndefined();
});

test("relationship graph has a text table alternative", async ({ page }) => {
  await page.goto("/platforms");
  await page.getByText("View as table").click();
  const rows = page.locator("table tbody tr");
  await expect(rows).toHaveCount(8);
  await expect(page.locator("table tbody")).toContainText("provisions compute for");
});

test("marketplace route is 404 until CPMS points a row at it", async ({ page }) => {
  const response = await page.goto("/platforms/modelgateway/marketplace");
  expect(response?.status()).toBe(404);
});

test("the public web service does not serve CPMS routes", async ({ page }) => {
  // On Vercel the top-level /admin rewrite sends this path to the admin service.
  // The local Playwright server runs only the web service, so it returns 404.
  const response = await page.goto("/admin");
  expect(response?.status()).toBe(404);
});

test("new fifth category and platform work with no code change after revalidation", async ({
  page,
  request,
}) => {
  const supabase = serviceClient();
  const suffix = uniqueSuffix();
  const created = await createPublishedCategoryAndPlatform(supabase, suffix);

  try {
    await revalidate(request);

    await page.goto("/platforms");
    await expect(page.getByRole("heading", { level: 2, name: created.categoryName, exact: true })).toBeVisible();
    await expect(page.locator(platformLinks).filter({ hasText: created.platformName })).toBeVisible();
    await expect(page.locator(categorySections)).toHaveCount(5);

    await page.goto(`/platforms/${created.platformSlug}`);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(created.platformName);
  } finally {
    await cleanupCategoryAndPlatform(supabase, created);
    await revalidate(request);
  }
});

test("unpublished platform is absent from page, sitemap and detail route", async ({ page, request }) => {
  const supabase = serviceClient();
  const suffix = uniqueSuffix();
  const created = await createPublishedCategoryAndPlatform(supabase, suffix);
  const draftSlug = `e2e-draft-${suffix}`;
  const draftName = `E2E Draft ${suffix}`;

  const draft = await supabase
    .from("platforms")
    .insert({
      slug: draftSlug,
      name: draftName,
      category_id: created.categoryId,
      platform_type: "other",
      status: "draft",
    })
    .select("id")
    .single();
  if (draft.error) throw draft.error;

  try {
    await revalidate(request);

    await page.goto("/platforms");
    await expect(page.getByText(draftName)).toHaveCount(0);

    const sitemap = await request.get("/sitemap.xml");
    expect(await sitemap.text()).not.toContain(draftSlug);

    const detail = await page.goto(`/platforms/${draftSlug}`);
    expect(detail?.status()).toBe(404);
  } finally {
    await supabase.from("platforms").delete().eq("id", draft.data.id);
    await cleanupCategoryAndPlatform(supabase, created);
    await revalidate(request);
  }
});

test("publishing a relationship updates the page after revalidation", async ({ page, request }) => {
  const supabase = serviceClient();
  const from = await supabase.from("platforms").select("id").eq("slug", "agriintellix").single();
  const to = await supabase.from("platforms").select("id").eq("slug", "iscf").single();
  if (from.error) throw from.error;
  if (to.error) throw to.error;

  const relationship = await supabase
    .from("platform_relationships")
    .insert({
      from_platform_id: from.data.id,
      to_platform_id: to.data.id,
      kind: "uses",
      status: "published",
      display_order: 99,
    })
    .select("id")
    .single();
  if (relationship.error) throw relationship.error;

  try {
    await revalidate(request);
    await page.goto("/platforms");
    const flows = page.locator('section[aria-labelledby="platform-flows-heading"]');
    await expect(flows).toContainText("AgriIntelliX™");
    await expect(flows).toContainText("uses");
    await expect(page.locator("table tbody")).toContainText("uses");
    await expect(page.locator("table tbody tr")).toHaveCount(9);
  } finally {
    await supabase.from("platform_relationships").delete().eq("id", relationship.data.id);
    await revalidate(request);
  }
});

test("track-view stores aggregate views without personal data", async ({ request }) => {
  const supabase = serviceClient();
  const platform = await supabase.from("platforms").select("id").eq("slug", "lifesynthara").single();
  if (platform.error) throw platform.error;

  const response = await request.post("/api/track-view", { data: { slug: "lifesynthara" } });
  expect(response.status()).toBe(204);

  const row = await supabase
    .from("platform_views")
    .select("*")
    .eq("platform_id", platform.data.id)
    .order("day", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (row.error) throw row.error;
  expect(row.data?.views ?? 0).toBeGreaterThan(0);
  expect(Object.keys(row.data ?? {}).sort()).toEqual(["day", "id", "platform_id", "views"]);
});

test("landing and detail pages have no serious or critical accessibility violations", async ({
  page,
}) => {
  for (const path of ["/platforms", "/platforms/lifesynthara"]) {
    await page.goto(path);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    const serious = results.violations.filter(
      (violation) => violation.impact === "serious" || violation.impact === "critical",
    );
    expect(serious, JSON.stringify(serious, null, 2)).toEqual([]);
  }
});

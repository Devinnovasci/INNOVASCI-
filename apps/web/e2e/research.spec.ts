import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { createClient } from "@supabase/supabase-js";
import { revalidate, serviceClient, uniqueSuffix } from "./helpers";

const RESEARCH_TAGS = ["research", "nav"];

async function refresh(request: Parameters<typeof revalidate>[0]) {
  await revalidate(request, { tags: RESEARCH_TAGS, paths: ["/research", "/research/iird"] });
}

test("research hub renders the locked sections from published RMS data", async ({ page }) => {
  await page.goto("/research");

  await expect(page.getByRole("heading", { level: 1 })).toContainText("Research");
  for (const id of [
    "research-overview-heading",
    "research-institute-heading",
    "research-departments-heading",
    "research-laboratories-heading",
    "research-programs-heading",
    "research-projects-heading",
    "research-researchers-heading",
    "research-publications-heading",
    "research-resources-heading",
    "research-technologies-heading",
    "research-ip-heading",
    "research-partnerships-heading",
    "research-opportunities-heading",
    "research-impact-heading",
    "research-cta-heading",
  ]) {
    await expect(page.locator(`#${id}`)).toBeVisible();
  }

  await expect(page.getByRole("heading", { name: "Department of AI-Powered Drug Discovery & Precision Medicine" })).toBeVisible();
  await expect(page.getByText("LifeSynthara Dry Laboratory", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Precision Therapeutics Program", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Lead Optimization Project", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Dr. Amara Okafor", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Generative design of therapeutic candidates", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Department of AI & Scientific Technology", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("AI & Scientific Technologies", { exact: true })).toHaveCount(0);
  await expect(page.locator('a[href="/research/iird/about"]').first()).toBeVisible();
  await expect(page.locator('main a[href="/collaborations"]').first()).toBeVisible();
  await expect(page.locator('a[href="/careers"]').first()).toBeVisible();
  await expect(page.locator('main a[href^="/platforms/"]').first()).toBeVisible();
});

test("published RMS structure renders three departments and five laboratories grouped by domain", async ({ page }) => {
  await page.goto("/research/departments");
  await expect(page.locator("main article")).toHaveCount(3);
  await expect(page.getByText("Department of AI & Scientific Technology", { exact: true })).toBeVisible();

  await page.goto("/research/laboratories");
  await expect(page.locator("main article")).toHaveCount(5);
  await expect(page.getByRole("heading", { name: "Life Sciences", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Agriculture & Food Systems", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "AI & Scientific Technology", exact: true })).toBeVisible();
});

test("laboratory cards show one Uses chip per linked platform", async ({ page }) => {
  await page.goto("/research/laboratories");
  const lab = page.locator("article").filter({ hasText: "AI Laboratory" }).first();
  await expect(lab.getByRole("link", { name: "Uses ModelForge™" })).toHaveCount(1);
  await expect(lab.getByRole("link", { name: "Uses ModelGateway™" })).toHaveCount(1);
});

test("publication search filters by full text and exposes empty state", async ({ page }) => {
  await page.goto("/research/publications?q=generative");
  await expect(page.getByText("1 matching publications")).toBeVisible();
  await expect(page.getByText("Generative design of therapeutic candidates", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Predictive modelling of crop resilience", { exact: true })).toHaveCount(0);

  await page.goto("/research/publications?q=no-such-publication");
  await expect(page.getByText("0 matching publications")).toBeVisible();
  await expect(page.getByText("No publications match these filters", { exact: true })).toBeVisible();
});

test("publication filters work without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/research/publications?department=ai-powered-drug-discovery-precision-medicine&type=peer_reviewed");
  await expect(page.getByText("Generative design of therapeutic candidates", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Predictive modelling of crop resilience", { exact: true })).toHaveCount(0);
  await context.close();
});

test("project state filters and impact metrics render from the database", async ({ page }) => {
  await page.goto("/research/projects?state=active");
  await expect(page.getByText("Lead Optimization Project", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Crop Resilience Project", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Scientific Foundation Model Project", { exact: true })).toHaveCount(0);

  await page.goto("/research/impact");
  await expect(page.getByText("Research Projects", { exact: true })).toBeVisible();
  await expect(page.getByText("Patents", { exact: true })).toBeVisible();
});

test("impact config toggles metrics, shows configured zeros and reads live counts", async ({ page, request }) => {
  const supabase = serviceClient();
  const { data: original, error } = await supabase
    .from("research_hub_content")
    .select("impact_config")
    .eq("section_key", "impact")
    .single();
  if (error || !original) throw error ?? new Error("Impact section missing");

  const { data: live } = await supabase
    .from("mv_research_impact")
    .select("metric,value")
    .eq("metric", "research_projects")
    .single();
  const liveProjects = Number(live?.value ?? 0);

  try {
    const { error: updateError } = await supabase
      .from("research_hub_content")
      .update({
        impact_config: {
          metrics: [
            { key: "research_projects", label: "Research Projects", enabled: true },
            { key: "e2e_zero", label: "E2E Zero Metric", enabled: true },
          ],
          show_zero: true,
        },
      })
      .eq("section_key", "impact");
    if (updateError) throw updateError;
    await refresh(request);

    await page.goto("/research/impact");
    await expect(page.getByText("Research Projects", { exact: true }).locator("..").locator("dd")).toHaveText(
      new Intl.NumberFormat("en-GB").format(liveProjects),
    );
    await expect(page.getByText("E2E Zero Metric", { exact: true }).locator("..").locator("dd")).toHaveText("0");
    await expect(page.getByText("Patents", { exact: true })).toHaveCount(0);
  } finally {
    await supabase.from("research_hub_content").update({ impact_config: original.impact_config }).eq("section_key", "impact");
    await refresh(request);
  }
});

test("JSON-LD describes the institute and publication collection without ratings or offers", async ({ page }) => {
  await page.goto("/research");
  const raw = await page.locator('script[type="application/ld+json"]').first().textContent();
  const json = JSON.parse(raw ?? "{}");
  const organization = json["@graph"].find((item: { "@type": string }) => item["@type"] === "Organization");
  expect(organization.name).toContain("InnovaSci Institute of Research");
  expect(organization.department.length).toBe(3);
  expect(JSON.stringify(json)).not.toContain("aggregateRating");

  await page.goto("/research/publications");
  const publicationRaw = await page.locator('script[type="application/ld+json"]').first().textContent();
  const publicationJson = JSON.parse(publicationRaw ?? "{}");
  expect(JSON.stringify(publicationJson)).toContain("ScholarlyArticle");
  expect(JSON.stringify(publicationJson)).not.toContain("offers");
});

test("draft hub section is hidden and restoring publication reveals it", async ({ page, request }) => {
  const supabase = serviceClient();
  const { data: original, error } = await supabase
    .from("research_hub_content")
    .select("*")
    .eq("section_key", "hero")
    .single();
  if (error || !original) throw error ?? new Error("Hero section missing");

  try {
    const content = original.content && typeof original.content === "object" && !Array.isArray(original.content)
      ? (original.content as Record<string, unknown>)
      : {};
    const { error: updateError } = await supabase
      .from("research_hub_content")
      .update({ status: "draft", content: { ...content, headline: "DRAFT RESEARCH HEADLINE" } })
      .eq("id", original.id);
    if (updateError) throw updateError;
    await refresh(request);
    await page.goto("/research");
    await expect(page.getByRole("heading", { name: "DRAFT RESEARCH HEADLINE" })).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Research that moves");
  } finally {
    await supabase.from("research_hub_content").update({ status: original.status, content: original.content }).eq("id", original.id);
    await refresh(request);
  }
});

test("draft RMS publication is absent from the public list and sitemap", async ({ page, request }) => {
  const supabase = serviceClient();
  const suffix = uniqueSuffix();
  const slug = `e2e-draft-publication-${suffix}`;
  const title = `E2E Draft Publication ${suffix}`;
  const inserted = await supabase
    .from("publications")
    .insert({ slug, title, published_year: 2026, status: "draft" })
    .select("id")
    .single();
  if (inserted.error) throw inserted.error;

  try {
    await refresh(request);
    await page.goto("/research/publications?q=e2e-draft-publication");
    await expect(page.getByText(title, { exact: true })).toHaveCount(0);
    const sitemap = await request.get("/sitemap.xml");
    expect(await sitemap.text()).not.toContain(slug);
  } finally {
    await supabase.from("publications").delete().eq("id", inserted.data.id);
    await refresh(request);
  }
});

test("anonymous users read published rows but cannot read drafts or write RMS tables", async () => {
  const service = serviceClient();
  const anon = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) ?? "",
    { auth: { persistSession: false } },
  );
  const suffix = uniqueSuffix();
  const inserted = await service
    .from("departments")
    .insert({ slug: `e2e-draft-department-${suffix}`, name: `E2E Draft Department ${suffix}`, status: "draft" })
    .select("id")
    .single();
  if (inserted.error) throw inserted.error;

  try {
    const published = await anon.from("departments").select("id,name").limit(10);
    expect(published.error).toBeNull();
    expect((published.data ?? []).length).toBeGreaterThanOrEqual(3);
    const draft = await anon.from("departments").select("id").eq("id", inserted.data.id);
    expect(draft.error).toBeNull();
    expect(draft.data ?? []).toEqual([]);
    const write = await anon.from("departments").insert({ slug: `e2e-anon-${suffix}`, name: "Anon write" });
    expect(write.error).not.toBeNull();
    const view = await anon.from("v_research_departments").select("id,name").limit(10);
    expect(view.error).toBeNull();
    expect((view.data ?? []).length).toBeGreaterThanOrEqual(3);
  } finally {
    await service.from("departments").delete().eq("id", inserted.data.id);
  }
});

test("research pages have no serious or critical accessibility violations", async ({ page }) => {
  for (const path of ["/research", "/research/publications", "/research/laboratories"]) {
    await page.goto(path);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations.filter((violation) => ["serious", "critical"].includes(violation.impact ?? ""))).toEqual([]);
  }
});

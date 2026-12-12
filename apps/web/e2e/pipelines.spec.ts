import { test, expect } from "@playwright/test";
import {
  cleanupCategoryAndPlatform,
  createPublishedCategoryAndPlatform,
  revalidate,
  serviceClient,
  uniqueSuffix,
} from "./helpers";

test("pipelines landing renders both platform pipelines from the database", async ({ page }) => {
  await page.goto("/pipelines");

  await expect(page.getByRole("heading", { level: 1, name: "Pipelines" })).toBeVisible();
  const overview = page.locator('section[aria-labelledby="pipeline-overview-heading"]');
  await expect(overview.locator("li")).toHaveCount(5);
  await expect(overview).toContainText("LifeSynthara");
  await expect(overview).toContainText("AgriIntelliX");
  await expect(overview).toContainText("Biological Crop Protection");
});

test("landing renders the locked sections in order", async ({ page }) => {
  await page.goto("/pipelines");

  const headings = await page.locator("h2").allTextContents();
  expect(headings.slice(0, 8)).toEqual([
    "Pipeline overview",
    "LifeSynthara™ Pipeline",
    "AgriIntelliX™ Pipeline",
    "Active programs",
    "Development stages",
    "Featured programs",
    "Pipeline ecosystem",
    "Licensing and partnership opportunities",
  ]);
  await expect(page.getByRole("heading", { level: 2, name: /Partner with/ })).toBeVisible();
});

test("home teaser lists published platform pipelines", async ({ page }) => {
  await page.goto("/");

  const teaser = page.locator('section[aria-labelledby="home-pipelines-heading"]');
  await expect(teaser).toBeVisible();
  await expect(teaser).toContainText("LifeSynthara™ Pipeline");
  await expect(teaser).toContainText("AgriIntelliX™ Pipeline");
  await expect(teaser).toContainText("Seed Development");
});

test("pipelines mega menu is database driven", async ({ page }) => {
  await page.goto("/pipelines");
  const primary = page.locator('nav[aria-label="Primary"]');
  await primary.locator("summary").filter({ hasText: "PIPELINES" }).click();

  const openPanel = primary.locator("details[open]");
  await expect(openPanel).toBeVisible();
  await expect(openPanel.locator('ul a[href^="/pipelines/"]')).toHaveCount(5);
  await expect(openPanel.getByRole("link", { name: "VIEW ALL PIPELINES →" })).toBeVisible();
});

test("platform hub shows domain pipelines and their programs", async ({ page }) => {
  await page.goto("/pipelines/agriintellix");

  await expect(page.getByRole("heading", { level: 1 })).toContainText("AgriIntelliX™ Pipeline");
  const domains = page.locator('section[aria-labelledby="hub-domains-heading"]');
  await expect(domains.locator("li")).toHaveCount(4);
  await expect(page.getByText("Seed Development Program")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Development stages" })).toBeVisible();
});

test("domain page shows stage progress and its program card", async ({ page }) => {
  await page.goto("/pipelines/agriintellix/seed-development");

  await expect(page.getByRole("heading", { level: 1, name: "Seed Development" })).toBeVisible();
  await expect(page.getByRole("group", { name: /Stage not yet confirmed/ })).toBeVisible();
  await expect(page.getByText("Seed Development Program")).toBeVisible();

  const stages = page.locator('section[aria-labelledby="domain-stages-heading"]');
  await expect(stages).toContainText("Laboratory Validation");
  await expect(stages).not.toContainText("Phase");
});

test("LifeSynthara program uses only its own stage template", async ({ page }) => {
  await page.goto("/pipelines/lifesynthara/discovery-program");

  const stages = page.locator(
    'section[aria-labelledby="program-section-current_development_stage"]',
  );
  await expect(stages).toContainText("Lead Optimization");
  await expect(stages).not.toContainText(/Greenhouse|Field/);
});

test("program detail renders facts, stage progress and reviewed JSON-LD only", async ({ page }) => {
  await page.goto("/pipelines/agriintellix/seed-development/seed-development-program");

  await expect(page.getByRole("heading", { level: 1, name: "Seed Development Program" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Program facts" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Current development stage" })).toBeVisible();
  await expect(page.getByText("End product")).toBeVisible();

  const raw = await page.locator('script[type="application/ld+json"]').first().textContent();
  const json = JSON.parse(raw ?? "{}");
  const pageNode = json["@graph"].find((item: { "@type": string }) => item["@type"] === "WebPage");
  expect(pageNode.name).toBe("Seed Development Program");
  expect(json["@graph"].some((item: { "@type": string }) => item["@type"] === "ResearchProject")).toBe(false);
});

test("ResearchProject JSON-LD appears only after legal review", async ({ page, request }) => {
  const supabase = serviceClient();
  const { data: program, error } = await supabase
    .from("v_public_programs")
    .select("id")
    .eq("slug", "seed-development-program")
    .single();
  if (error) throw error;
  const url = "/pipelines/agriintellix/seed-development/seed-development-program";

  const { error: upsertError } = await supabase.from("seo_meta").upsert(
    {
      content_type: "programs",
      content_id: program.id,
      structured_data_reviewed: true,
    },
    { onConflict: "content_type,content_id" },
  );
  if (upsertError) throw upsertError;

  try {
    await revalidate(request, { tags: ["pipelines"], paths: [url] });
    await page.goto(url);
    const raw = await page.locator('script[type="application/ld+json"]').first().textContent();
    const json = JSON.parse(raw ?? "{}");
    const project = json["@graph"].find((item: { "@type": string }) => item["@type"] === "ResearchProject");
    expect(project.name).toBe("Seed Development Program");
    expect(project.funder.name).toContain("AgriIntelliX");
  } finally {
    await supabase.from("seo_meta").delete().eq("content_type", "programs").eq("content_id", program.id);
    await revalidate(request, { tags: ["pipelines"], paths: [url] });
  }
});

test("program search filters without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/pipelines?q=seed");

  await expect(page.getByRole("status")).toContainText("1 published program");
  await expect(page.getByText("Seed Development Program").first()).toBeVisible();
  await context.close();
});

test("published programs are exposed as an RSS feed", async ({ page, request }) => {
  await page.goto("/pipelines");
  await expect(page.locator('link[rel="alternate"][type="application/rss+xml"]')).toHaveAttribute(
    "href",
    /\/pipelines\/rss\.xml$/,
  );

  const response = await request.get("/pipelines/rss.xml");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("application/rss+xml");
  const body = await response.text();
  expect(body).toContain("<rss version=\"2.0\">");
  expect(body).toContain("Seed Development Program");
  expect(body).toContain("/pipelines/agriintellix/seed-development/seed-development-program");
});

test("unpublished pipeline routes return 404", async ({ page }) => {
  const hub = await page.goto("/pipelines/not-a-platform");
  expect(hub?.status()).toBe(404);
  const program = await page.goto("/pipelines/agriintellix/seed-development/not-a-program");
  expect(program?.status()).toBe(404);
});

test("a newly published platform pipeline appears in landing, nav and filters with no code change", async ({
  page,
  request,
}) => {
  const supabase = serviceClient();
  const suffix = uniqueSuffix();
  const created = await createPublishedCategoryAndPlatform(supabase, suffix);
  const pipelineSlug = `e2e-pipeline-${suffix}`;
  const programSlug = `e2e-program-${suffix}`;
  const programName = `E2E Program ${suffix}`;
  let templateId = "";
  let pipelineId = "";
  let programId = "";

  try {
    await supabase.from("platforms").update({ display_order: 99 }).eq("id", created.platformId);

    const template = await supabase
      .from("pipeline_stage_templates")
      .insert({
        name: `E2E Stage Template ${suffix}`,
        platform_id: created.platformId,
        status: "published",
      })
      .select("id")
      .single();
    if (template.error) throw template.error;
    templateId = template.data.id;

    const stages = await supabase.from("pipeline_stage_template_stages").insert([
      { template_id: templateId, position: 1, key: "research", label: "Research", filter_group: "Research" },
      { template_id: templateId, position: 2, key: "pilot", label: "Pilot", filter_group: "Pilot" },
    ]);
    if (stages.error) throw stages.error;

    const pipeline = await supabase
      .from("pipelines")
      .insert({
        platform_id: created.platformId,
        stage_template_id: templateId,
        name: `${created.platformName} Pipeline`,
        slug: pipelineSlug,
        pipeline_type: "materials",
        description: "Created by the end-to-end test",
        display_order: 1,
        status: "published",
      })
      .select("id")
      .single();
    if (pipeline.error) throw pipeline.error;
    pipelineId = pipeline.data.id;

    const program = await supabase
      .from("programs")
      .insert({
        pipeline_id: pipelineId,
        platform_id: created.platformId,
        name: programName,
        slug: programSlug,
        scientific_domain: ["Materials science"],
        description: "Created by the end-to-end test",
        current_stage_key: "research",
        status: "active",
        status_content: "published",
      })
      .select("id")
      .single();
    if (program.error) throw program.error;
    programId = program.data.id;

    await revalidate(request, {
      tags: ["pipelines", "nav", "platforms", "home"],
      paths: ["/pipelines", "/"],
    });

    await page.goto("/pipelines");
    await expect(
      page.getByRole("heading", { level: 2, name: `${created.platformName} Pipeline` }),
    ).toBeVisible();
    await expect(page.getByText(programName).first()).toBeVisible();

    await page.goto("/");
    const homeTeaser = page.locator('section[aria-labelledby="home-pipelines-heading"]');
    await expect(homeTeaser).toContainText(`${created.platformName} Pipeline`);

    await page.goto("/pipelines");
    await expect(
      page.locator('section[aria-labelledby="pipeline-ecosystem-heading"]'),
    ).toContainText(created.platformName.slice(0, 12));

    const primary = page.locator('nav[aria-label="Primary"]');
    await primary.locator("summary").filter({ hasText: "PIPELINES" }).click();
    const openPanel = primary.locator("details[open]");
    await expect(
      openPanel.getByRole("link", { name: new RegExp(created.platformName) }).first(),
    ).toBeVisible();
    await expect(page.locator('select[name="platform"] option').filter({ hasText: created.platformName })).toHaveCount(1);

    const hub = await page.goto(`/pipelines/${created.platformSlug}`);
    expect(hub?.status()).toBe(200);
    await expect(page.getByText(programName).first()).toBeVisible();
  } finally {
    if (programId) await supabase.from("programs").delete().eq("id", programId);
    if (pipelineId) await supabase.from("pipelines").delete().eq("id", pipelineId);
    if (templateId) await supabase.from("pipeline_stage_templates").delete().eq("id", templateId);
    await cleanupCategoryAndPlatform(supabase, created);
    await revalidate(request, {
      tags: ["pipelines", "nav", "platforms", "home"],
      paths: ["/pipelines", "/"],
    });
  }
});

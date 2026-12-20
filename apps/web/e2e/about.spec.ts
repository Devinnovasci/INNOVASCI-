import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { revalidate, serviceClient, uniqueSuffix } from "./helpers";

const LOCKED_ORDER = [
  "hero", "company_intro", "mission", "vision", "values_grid", "story_timeline",
  "what_we_build", "scientific_ecosystem", "organization_tree", "people_grid",
  "research_teaser", "technology_teaser", "global_presence", "partnerships_teaser",
  "impact_metrics", "milestones", "latest_news", "cta",
];

const ABOUT_PATHS = [
  "/about",
  "/about/mission",
  "/about/story",
  "/about/values",
  "/about/organization",
  "/about/leadership",
  "/about/team",
  "/about/science",
  "/about/presence",
  "/about/impact",
];

async function refresh(request: Parameters<typeof revalidate>[0]) {
  await revalidate(request, { tags: ["about", "nav"], paths: ABOUT_PATHS });
}

async function cleanup(suffix?: string) {
  const supabase = serviceClient();
  await supabase.from("about_sections").delete().like("title", "E2E %");
  await supabase.from("about_values").delete().like("title", "E2E %");
  await supabase.from("about_milestones").delete().like("title", "E2E %");
  await supabase.from("about_presence").delete().like("name", "E2E %");
  await supabase.from("about_impact_metrics").delete().like("label", "E2E %");
  if (suffix) {
    await supabase.from("about_people").delete().like("slug", `about-e2e-${suffix}%`);
  } else {
    await supabase.from("about_people").delete().like("slug", "about-e2e-%");
  }
}

test.beforeAll(async ({ request }) => {
  await cleanup();
  await refresh(request);
});

test.afterAll(async ({ request }) => {
  await cleanup();
  await refresh(request);
});

test("About landing renders the 18 locked sections in order with honest empty states", async ({ page, request }) => {
  await refresh(request);
  await page.goto("/about");
  const sections = page.locator("[data-about-section]");
  await expect(sections).toHaveCount(18);
  const order = await sections.evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-about-section")));
  expect(order).toEqual(LOCKED_ORDER);
  await expect(
    page.getByRole("heading", { level: 1, name: /Intelligence for Life|About INNOVASCI/ }),
  ).toBeVisible();
  await expect(page.getByText("The company introduction has not been published yet.")).toBeVisible();
  await expect(page.getByText("Values have not been published yet.")).toBeVisible();
  await expect(page.getByText("Story stages have not been published yet.")).toBeVisible();
  await expect(page.getByText("No location is shown until it is officially confirmed.").first()).toBeVisible();
  await expect(
    page.getByText("Impact metrics appear only when a figure has an as-of date and a source note."),
  ).toBeVisible();
  await expect(
    page.getByText("People profiles appear only after the person record and consent are published."),
  ).toBeVisible();
});

test("About mega-menu has four database groups and every link resolves", async ({ page, baseURL }) => {
  await page.goto("/about");
  const primary = page.getByRole("navigation", { name: "Primary" });
  await primary.locator("summary", { hasText: "ABOUT" }).click();
  const aboutMenu = page.locator("[data-about-menu]:visible");
  for (const group of ["COMPANY", "SCIENCE & INNOVATION", "PEOPLE & ORGANIZATION", "GLOBAL & IMPACT"]) {
    await expect(aboutMenu.getByText(group, { exact: true })).toBeVisible();
  }
  const hrefs = await aboutMenu.locator("a[href]").evaluateAll((nodes) =>
    nodes.map((node) => node.getAttribute("href")).filter((href): href is string => Boolean(href)),
  );
  expect(hrefs.length).toBeGreaterThanOrEqual(13);
  const base = baseURL ?? "http://localhost:3000";
  for (const href of new Set(hrefs)) {
    const url = new URL(href, base);
    const response = await page.request.get(url.pathname);
    expect(response.status(), `${href} should resolve`).toBeLessThan(400);
  }
});

test("Organization output equals published Branches rows", async ({ page }) => {
  const supabase = serviceClient();
  const { data, error } = await supabase.from("v_public_branches").select("name").order("name");
  if (error) throw error;
  await page.goto("/about");
  const org = page.locator('[data-about-section="organization_tree"]');
  for (const row of data ?? []) {
    await expect(org.getByText(String(row.name), { exact: true })).toBeVisible();
  }
});

test("About JSON-LD contains only confirmed organization fields", async ({ page }) => {
  await page.goto("/about");
  const raw = await page.locator('script[type="application/ld+json"]').first().textContent();
  expect(raw).toBeTruthy();
  const parsed = JSON.parse(raw ?? "{}");
  const organization = parsed["@graph"].find((node: { "@type": string }) => node["@type"] === "Organization");
  expect(organization).toBeTruthy();
  expect(organization).not.toHaveProperty("foundingDate");
  expect(organization).not.toHaveProperty("numberOfEmployees");
  expect(organization).not.toHaveProperty("award");
  expect(organization).not.toHaveProperty("address");
  expect(organization.legalName).toBe("INNOVASCI LIMITED");
  expect(organization.slogan).toBe("Intelligence for Life, Innovation for Tomorrow");
  expect(String(organization.logo)).toContain("/brand/innovasci-logo.svg");
});

test("Teasers link only to allowed authoritative areas", async ({ page, baseURL }) => {
  await page.goto("/about");
  const links = page.locator(
    '[data-about-section="research_teaser"] a[href], [data-about-section="technology_teaser"] a[href], [data-about-section="partnerships_teaser"] a[href], [data-about-section="latest_news"] a[href]',
  );
  const hrefs = await links.evaluateAll((nodes) =>
    nodes.map((node) => node.getAttribute("href")).filter((href): href is string => Boolean(href)),
  );
  expect(hrefs.length).toBeGreaterThan(0);
  const base = baseURL ?? "http://localhost:3000";
  for (const href of new Set(hrefs)) {
    expect(
      ["/platforms", "/research", "/collaborations", "/media-insights"].some(
        (prefix) => href === prefix || href.startsWith(`${prefix}/`) || href.startsWith(`${prefix}#`),
      ),
      `${href} must point to an authoritative area`,
    ).toBeTruthy();
    const response = await page.request.get(new URL(href, base).pathname);
    expect(response.status(), `${href} should resolve`).toBeLessThan(400);
  }
});

test("ModelForge and ModelGateway are standalone technology entries", async ({ page }) => {
  await page.goto("/about");
  const tech = page.locator('[data-about-section="technology_teaser"]');
  const life = tech.getByRole("link", { name: /LifeSynthara/ });
  const modelForge = tech.getByRole("link", { name: /ModelForge/ });
  const modelGateway = tech.getByRole("link", { name: /ModelGateway/ });
  await expect(life).toBeVisible();
  await expect(modelForge).toBeVisible();
  await expect(modelGateway).toBeVisible();
  const nested = await modelForge.evaluate((node) => {
    const card = node.closest("li");
    return Boolean(card?.querySelector('a[href*="lifesynthara"]'));
  });
  expect(nested).toBeFalsy();
});

test("Published About records render on landing and sub-pages", async ({ page, request }) => {
  const supabase = serviceClient();
  const suffix = uniqueSuffix();
  const pageRow = await supabase.from("pages").select("id").eq("slug", "about").single();
  if (pageRow.error) throw pageRow.error;

  const section = await supabase.from("about_sections").insert({
    page_id: pageRow.data.id,
    section_type: "rich_text",
    title: "E2E About section",
    content: { body: "E2E About body" },
    display_order: 200,
    status: "published",
    audience: "public",
    is_visible: true,
  }).select("id").single();
  if (section.error) throw section.error;

  const value = await supabase.from("about_values").insert({
    title: "E2E Value",
    description: "Published value",
    display_order: 200,
    status: "published",
  }).select("id").single();
  if (value.error) throw value.error;

  const milestone = await supabase.from("about_milestones").insert({
    kind: "milestone",
    event_date: "2024-01-01",
    date_precision: "day",
    title: "E2E Milestone",
    description: "Published milestone",
    display_order: 200,
    status: "published",
  }).select("id").single();
  if (milestone.error) throw milestone.error;

  const person = await supabase.from("about_people").insert({
    slug: `about-e2e-${suffix}`,
    full_name: "E2E Person",
    position_title: "E2E Role",
    short_bio: "Published person",
    expertise: ["E2E expertise"],
    links: [{ label: "Profile", url: "https://example.com/e2e" }],
    consent_confirmed: true,
    status: "published",
  }).select("id").single();
  if (person.error) throw person.error;

  const leadership = await supabase.from("about_leadership").insert({
    person_id: person.data.id,
    group_key: "leadership",
    display_order: 200,
  });
  if (leadership.error) throw leadership.error;

  const presence = await supabase.from("about_presence").insert({
    category: "headquarters",
    name: "E2E Location",
    city: "E2E City",
    country: "E2E Country",
    lat: 1.5,
    lng: 2.5,
    officially_confirmed: true,
    status: "published",
    display_order: 200,
  }).select("id").single();
  if (presence.error) throw presence.error;

  const metric = await supabase.from("about_impact_metrics").insert({
    category: "scientific",
    label: "E2E Metric",
    value_numeric: 42,
    unit: "units",
    as_of: "2024-01-01",
    source_note: "E2E approved source",
    status: "published",
    display_order: 200,
  }).select("id").single();
  if (metric.error) throw metric.error;

  await refresh(request);

  await page.goto("/about");
  await expect(page.getByText("E2E About body")).toBeVisible();
  await expect(page.getByText("E2E Value")).toBeVisible();
  await expect(page.getByText("E2E Milestone")).toBeVisible();
  await expect(page.getByText("E2E Person")).toBeVisible();
  await expect(
    page.locator('[data-about-section="global_presence"] p').filter({ hasText: "E2E Location" }),
  ).toBeVisible();
  await expect(page.getByText("E2E Metric")).toBeVisible();

  await page.goto("/about/values");
  await expect(page.getByText("E2E Value")).toBeVisible();
  await page.goto("/about/leadership");
  await expect(page.getByText("E2E Person")).toBeVisible();
  await page.goto("/about/presence");
  await expect(
    page.locator('[data-about-section="global_presence"] p').filter({ hasText: "E2E Location" }),
  ).toBeVisible();
  await page.goto("/about/impact");
  await expect(page.getByText("E2E Metric")).toBeVisible();
  await expect(page.getByText("E2E Milestone")).toBeVisible();

  await supabase.from("about_leadership").delete().eq("person_id", person.data.id);
  await supabase.from("about_people").delete().eq("id", person.data.id);
  await supabase.from("about_sections").delete().eq("id", section.data.id);
  await supabase.from("about_values").delete().eq("id", value.data.id);
  await supabase.from("about_milestones").delete().eq("id", milestone.data.id);
  await supabase.from("about_presence").delete().eq("id", presence.data.id);
  await supabase.from("about_impact_metrics").delete().eq("id", metric.data.id);
  await refresh(request);
});

test("About sub-pages render and the hidden awards route stays 404", async ({ page }) => {
  for (const [path, heading] of [
    ["/about/mission", "Mission & Vision"],
    ["/about/story", "Our Story"],
    ["/about/values", "Values"],
    ["/about/organization", "Organization"],
    ["/about/leadership", "Leadership"],
    ["/about/team", "Team"],
    ["/about/science", "Our Science"],
    ["/about/presence", "Global Presence"],
    ["/about/impact", "Impact"],
  ] as const) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
  }
  const awards = await page.goto("/about/awards");
  expect(awards?.status()).toBe(404);
});

test("About pages pass axe accessibility checks", async ({ page }) => {
  for (const path of ["/about", "/about/mission", "/about/leadership", "/about/science"]) {
    await page.goto(path);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    const serious = results.violations.filter(
      (violation) => violation.impact === "serious" || violation.impact === "critical",
    );
    expect(serious, `${path}: ${JSON.stringify(serious, null, 2)}`).toEqual([]);
  }
});

const MISSION_TEXT =
  "INNOVASCI LIMITED is a scientific and technological enterprise dedicated to the convergence of artificial intelligence and empirical research — translating computational insight into validated discovery across medicine, agriculture, and scientific technology, and forming the scholars who will extend that work beyond us.";
const VISION_TEXT =
  "A world in which the translation of knowledge into benefit — a molecule into a medicine, a model into a harvest, an idea into an instrument — is limited only by the ambition of the question, never by the pace of the method.";
const PRINCIPLE_TEXT =
  "People own responsibilities. Departments own functions. Laboratories execute scientific work. Platforms provide technology. Factories commercialize validated products. Corporate leadership governs the organization.";

test("Owner-approved Mission, Vision and Governing Principle render verbatim", async ({ page, request }) => {
  const supabase = serviceClient();
  const { data, error } = await supabase
    .from("about_sections")
    .select("id,section_type,status")
    .in("section_type", ["mission", "vision", "organization_tree"]);
  if (error) throw error;
  const ids = (data ?? []).map((row) => row.id);

  await supabase.from("about_sections").update({ status: "published" }).in("id", ids);
  await refresh(request);

  await page.goto("/about");
  await expect(page.locator('[data-about-section="mission"]').getByText(MISSION_TEXT)).toBeVisible();
  await expect(page.locator('[data-about-section="vision"]').getByText(VISION_TEXT)).toBeVisible();
  await expect(
    page.locator('[data-about-section="organization_tree"]').getByText(PRINCIPLE_TEXT),
  ).toBeVisible();

  await supabase.from("about_sections").update({ status: "draft" }).in("id", ids);
  await refresh(request);
});

test("Hero images and external calls to action render safely", async ({ page, request }) => {
  const supabase = serviceClient();
  const { data, error } = await supabase
    .from("about_sections")
    .select("id,content,status")
    .eq("section_type", "hero")
    .single();
  if (error) throw error;
  const original = data.content as Record<string, unknown>;

  const content = {
    ...original,
    images: [
      { src: "/brand/innovasci-logo-on-dark.svg", alt: "E2E hero image" },
      { src: "/brand/innovasci-icon-on-dark.svg", alt: "E2E second image" },
    ],
    primary_cta: { label: "External E2E", href: "https://example.com/e2e" },
  };

  await supabase.from("about_sections").update({ content, status: "published" }).eq("id", data.id);
  await refresh(request);

  await page.goto("/about");
  await expect(page.locator('[data-about-section="hero"] img[alt="E2E hero image"]')).toHaveCount(1);
  await expect(page.locator('[data-about-section="hero"] img[alt="E2E second image"]')).toHaveCount(1);
  const link = page.getByRole("link", { name: /External E2E/ });
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", "noopener noreferrer");

  await supabase.from("about_sections").update({ content: original, status: "draft" }).eq("id", data.id);
  await refresh(request);
});

test("image_text renders an image with alt text and a text column", async ({ page, request }) => {
  const supabase = serviceClient();
  const pageRow = await supabase.from("pages").select("id").eq("slug", "about").single();
  if (pageRow.error) throw pageRow.error;

  const inserted = await supabase
    .from("about_sections")
    .insert({
      page_id: pageRow.data.id,
      section_type: "image_text",
      title: "E2E image text",
      content: {
        body: "E2E image text body",
        layout: "left",
        image: { src: "/brand/innovasci-icon.svg", alt: "E2E inline image" },
      },
      display_order: 201,
      status: "published",
      audience: "public",
      is_visible: true,
    })
    .select("id")
    .single();
  if (inserted.error) throw inserted.error;

  await refresh(request);
  await page.goto("/about");
  await expect(page.locator('img[alt="E2E inline image"]')).toBeVisible();
  await expect(page.getByText("E2E image text body")).toBeVisible();

  await supabase.from("about_sections").delete().eq("id", inserted.data.id);
  await refresh(request);
});

test("About pages pass axe checks at 360, 768 and 1440 pixels", async ({ page }) => {
  for (const viewport of [
    { width: 360, height: 800 },
    { width: 768, height: 900 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/about");
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    const serious = results.violations.filter(
      (violation) => violation.impact === "serious" || violation.impact === "critical",
    );
    expect(serious, `${viewport.width}px: ${JSON.stringify(serious, null, 2)}`).toEqual([]);
  }
});

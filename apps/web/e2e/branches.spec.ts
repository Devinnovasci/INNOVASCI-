import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { revalidate, serviceClient, uniqueSuffix } from "./helpers";

const branchSections = 'section[aria-labelledby^="branch-category-"]';

async function refresh(request: Parameters<typeof revalidate>[0]) {
  await revalidate(request, { tags: ["branches", "nav"], paths: ["/branches"] });
}

test("branches hub renders the three categories and six entities from the database", async ({ page }) => {
  await page.goto("/branches");

  await expect(page.getByRole("heading", { level: 1, name: "Our Branches" })).toBeVisible();
  await expect(page.locator(branchSections)).toHaveCount(3);
  await expect(page.locator("main article")).toHaveCount(6);

  await expect(page.getByRole("heading", { level: 2, name: "EDUCATION" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "RESEARCH & DEVELOPMENT" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "TECHNOLOGY & COMMERCIALIZATION" })).toBeVisible();

  for (const name of [
    "InnovaSci Open University",
    "InnovaSci Open Academy",
    "InnovaSci Institute of Research & Development",
    "InnovaSci AI & Scientific Technologies",
    "InnovaSci Pharmaceuticals",
    "InnovaSci Smart Agriculture & Food Safety",
  ]) {
    await expect(page.locator("main").getByText(name, { exact: true }).first()).toBeVisible();
  }

  const main = page.locator("main");
  await expect(main.getByText("ISCF", { exact: true })).toHaveCount(0);
  await expect(main.getByText("LabSynape", { exact: true })).toHaveCount(0);
});

test("external and internal launches use stored destination data", async ({ page }) => {
  await page.goto("/branches");

  const external = page.locator("main article").filter({ hasText: "InnovaSci Open University" });
  const externalLink = external.getByRole("link", { name: /Visit InnovaSci Open University/i });
  await expect(externalLink).toHaveAttribute("href", "https://example.com/isou");
  await expect(externalLink).toHaveAttribute("target", "_blank");
  await expect(externalLink).toHaveAttribute("rel", /noopener noreferrer/);
  await expect(externalLink).toContainText("↗");
  await expect(externalLink).toContainText("opens in a new tab");

  const internal = page.locator("main article").filter({
    hasText: "InnovaSci Institute of Research & Development",
  });
  const internalLink = internal.getByRole("link", { name: /Explore IIR&D/i });
  await expect(internalLink).toHaveAttribute("href", "/research/iird");
  await expect(internalLink).not.toHaveAttribute("target", "_blank");
  await expect(internalLink).toContainText("→");
});

test("mega menu reads branch categories and entities dynamically", async ({ page }) => {
  await page.goto("/branches");
  const primary = page.locator('nav[aria-label="Primary"]');
  await primary.locator("summary").filter({ hasText: "BRANCHES" }).click();

  const openPanel = primary.locator("details[open]");
  await expect(openPanel).toBeVisible();
  await expect(openPanel.getByRole("link", { name: /InnovaSci Open University/i })).toHaveAttribute(
    "href",
    "https://example.com/isou",
  );
  await expect(openPanel.getByRole("link", { name: /InnovaSci Open University/i })).toHaveAttribute(
    "target",
    "_blank",
  );
  await expect(openPanel.getByRole("link", { name: /InnovaSci Institute of Research & Development/i })).toHaveAttribute(
    "href",
    "/research/iird",
  );
  await expect(openPanel.getByRole("link", { name: "VIEW ALL BRANCHES →" })).toBeVisible();
});

test("branches JSON-LD is a collection of published entities and excludes ISCF and LabSynape", async ({ page }) => {
  await page.goto("/branches");
  const raw = await page.locator('script[type="application/ld+json"]').first().textContent();
  expect(raw).toBeTruthy();
  const json = JSON.parse(raw ?? "{}");
  const graph = json["@graph"] as Array<Record<string, unknown>>;
  const types = graph.map((item) => item["@type"]);

  expect(types).toContain("CollectionPage");
  expect(types).toContain("ItemList");
  expect(types).toContain("BreadcrumbList");

  const list = graph.find((item) => item["@type"] === "ItemList");
  expect(list?.numberOfItems).toBe(6);
  const items = list?.itemListElement as Array<{ item: { name: string; url: string } }>;
  expect(items.map((entry) => entry.item.name)).toContain("InnovaSci Institute of Research & Development");
  expect(items.find((entry) => entry.item.name === "InnovaSci Institute of Research & Development")?.item.url).toContain(
    "/research/iird",
  );
  expect(raw).not.toContain("ISCF");
  expect(raw).not.toContain("LabSynape");
});

test("draft branch entities never become public", async ({ page, request }) => {
  const supabase = serviceClient();
  const suffix = uniqueSuffix();
  const slug = `e2e-branch-draft-${suffix}`;
  const name = `E2E Draft Branch ${suffix}`;
  const category = await supabase.from("branch_categories").select("id").eq("slug", "education").single();
  expect(category.error).toBeNull();

  const draft = await supabase
    .from("branches")
    .insert({
      slug,
      name,
      category_id: category.data?.id,
      entity_type: "BRANCH",
      destination_type: "EXTERNAL",
      external_url: "https://example.com/draft",
      launch_behavior: "new_tab",
      status: "draft",
    })
    .select("id")
    .single();
  if (draft.error) throw draft.error;

  try {
    await refresh(request);
    await page.goto("/branches");
    await expect(page.locator("main").getByText(name, { exact: true })).toHaveCount(0);
    await expect(page.locator("main article")).toHaveCount(6);
  } finally {
    await supabase.from("branches").delete().eq("id", draft.data.id);
    await refresh(request);
  }
});

test("a fourth category and seventh entity appear with no code change", async ({ page, request }) => {
  const supabase = serviceClient();
  const suffix = uniqueSuffix();
  const categorySlug = `e2e-branch-category-${suffix}`;
  const categoryName = `E2E BRANCH CATEGORY ${suffix}`;
  const branchSlug = `e2e-branch-${suffix}`;
  const branchName = `E2E Branch ${suffix}`;

  const category = await supabase
    .from("branch_categories")
    .insert({
      slug: categorySlug,
      name: categoryName,
      tagline: "Created by the end-to-end test",
      display_order: 90,
      status: "published",
    })
    .select("id")
    .single();
  if (category.error) throw category.error;

  const branch = await supabase
    .from("branches")
    .insert({
      slug: branchSlug,
      name: branchName,
      short_name: "E2E",
      category_id: category.data.id,
      entity_type: "BRANCH",
      destination_type: "EXTERNAL",
      external_url: "https://example.com/e2e-branch",
      launch_behavior: "new_tab",
      status: "published",
      display_order: 1,
    })
    .select("id")
    .single();
  if (branch.error) throw branch.error;

  try {
    await refresh(request);
    await page.goto("/branches");
    await expect(page.getByRole("heading", { level: 2, name: categoryName, exact: true })).toBeVisible();
    await expect(page.locator("main article")).toHaveCount(7);
    await expect(page.locator("main").getByText(branchName, { exact: true }).first()).toBeVisible();
  } finally {
    await supabase.from("branches").delete().eq("id", branch.data.id);
    await supabase.from("branch_categories").delete().eq("id", category.data.id);
    await refresh(request);
  }
});

test("branch click tracking is privacy-safe and aggregates by day", async ({ request }) => {
  const supabase = serviceClient();
  const branch = await supabase
    .from("branches")
    .select("id")
    .eq("slug", "innova-sci-institute-of-research-development")
    .single();
  expect(branch.error).toBeNull();
  const branchId = branch.data?.id as string;

  await supabase.from("branch_events").delete().eq("branch_id", branchId);

  const first = await request.post("/api/track-branch", { data: { branchId, event: "click" } });
  expect(first.status()).toBe(204);
  const second = await request.post("/api/track-branch", { data: { branchId, event: "click" } });
  expect(second.status()).toBe(204);

  const events = await supabase.from("branch_events").select("event,count").eq("branch_id", branchId);
  expect(events.error).toBeNull();
  expect(events.data).toEqual([{ event: "click", count: 2 }]);

  await supabase.from("branch_events").delete().eq("branch_id", branchId);
});


test("branch launches are keyboard operable and work without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/branches");

  const external = page.locator("main article").filter({ hasText: "InnovaSci Open University" });
  const externalLink = external.getByRole("link", { name: /Visit InnovaSci Open University/i });
  await expect(externalLink).toHaveAttribute("href", "https://example.com/isou");
  await expect(externalLink).toHaveAttribute("target", "_blank");
  await externalLink.focus();
  await expect(externalLink).toBeFocused();

  const internal = page.locator("main article").filter({
    hasText: "InnovaSci Institute of Research & Development",
  });
  const internalLink = internal.getByRole("link", { name: /Explore IIR&D/i });
  await internalLink.focus();
  await expect(internalLink).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/research\/iird$/);

  await context.close();
});

test("branches page has no serious or critical accessibility violations", async ({ page }) => {
  await page.goto("/branches");
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const serious = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  expect(serious, JSON.stringify(serious, null, 2)).toEqual([]);
});

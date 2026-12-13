import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { revalidate, serviceClient, uniqueSuffix } from "./helpers";

async function refresh(request: Parameters<typeof revalidate>[0]) {
  await revalidate(request, {
    tags: ["branches", "nav"],
    paths: [
      "/pharmaceuticals",
      "/technology/smart-agriculture-food-safety",
      "/technology/ai-scientific-technologies",
      "/research/iird",
    ],
  });
}

test("pharma branch renders from published CMS pages and structured records", async ({ page }) => {
  await page.goto("/pharmaceuticals");
  await expect(page.getByRole("heading", { level: 1, name: "Pharmaceuticals" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: /Pharmaceuticals sections/i })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Lifecycle" })).toBeVisible();
  await expect(page.getByRole("link", { name: /View pipeline/i })).toHaveAttribute("href", "/pharmaceuticals/pipeline");
});

test("pharma pipeline detail shows only confirmed fields", async ({ page }) => {
  await page.goto("/pharmaceuticals/pipeline/e2e-pharma-asset");
  await expect(page.getByRole("heading", { level: 1, name: "E2E Pharma Asset" })).toBeVisible();
  await expect(page.getByText("preclinical", { exact: true })).toBeVisible();
  await expect(page.getByText(/Regulatory milestones and approved claims appear only after/i)).toBeVisible();
});

test("SAFS portfolio category links to its products", async ({ page }) => {
  await page.goto("/technology/smart-agriculture-food-safety/portfolio/crop-varieties");
  await expect(page.getByRole("heading", { level: 1, name: "Crop Varieties" })).toBeVisible();
  await expect(page.getByRole("link", { name: "E2E SAFS Product" })).toHaveAttribute(
    "href",
    "/technology/smart-agriculture-food-safety/products/e2e-safs-product",
  );
});

test("IAIST product line and product detail render the handoff summary", async ({ page }) => {
  await page.goto("/technology/ai-scientific-technologies/products/solar-pv");
  await expect(page.getByRole("heading", { level: 1, name: "Solar PV" })).toBeVisible();
  await expect(page.getByText("Solar PV Materials")).toBeVisible();
  await expect(page.getByRole("link", { name: "E2E IAIST Product" })).toHaveAttribute(
    "href",
    "/technology/ai-scientific-technologies/products/solar-pv/e2e-iaist-product",
  );

  await page.goto("/technology/ai-scientific-technologies/products/solar-pv/e2e-iaist-product");
  await expect(page.getByRole("heading", { level: 1, name: "E2E IAIST Product" })).toBeVisible();
  await expect(page.getByText("E2E IAIST Handoff")).toBeVisible();
});

test("IIRD branch keeps its navigation and exposes empty states instead of placeholders", async ({ page }) => {
  await page.goto("/research/iird/departments");
  await expect(page.getByRole("heading", { level: 1, name: "Departments" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: /InnovaSci Institute of Research & Development sections/i })).toBeVisible();
  const emptyState = page.getByText("Departments will be published when confirmed");
  const departmentLink = page.getByRole("link", { name: /Department of/ });
  await expect(emptyState.or(departmentLink).first()).toBeVisible();

  await page.goto("/research/iird/teams");
  await expect(page.getByRole("heading", { level: 1, name: "Teams" })).toBeVisible();
  await expect(page.getByText("Content will be published when confirmed")).toBeVisible();
});

test("launching soon is a disabled CTA with no link and no fabricated URL", async ({ page, request }) => {
  const supabase = serviceClient();
  const suffix = uniqueSuffix();
  const slug = `e2e-launching-${suffix}`;
  const name = `E2E Launching Branch ${suffix}`;
  const category = await supabase.from("branch_categories").select("id").eq("slug", "education").single();
  expect(category.error).toBeNull();

  const created = await supabase
    .from("branches")
    .insert({
      slug,
      name,
      category_id: category.data?.id,
      entity_type: "BRANCH",
      destination_type: "EXTERNAL",
      launch_behavior: "new_tab",
      launch_status: "launching_soon",
      status: "published",
      is_visible: true,
      display_order: 99,
    })
    .select("id")
    .single();
  if (created.error) throw created.error;

  try {
    await refresh(request);
    await page.goto("/branches");
    const card = page.locator("main article").filter({ hasText: name });
    await expect(card.getByText("Launching soon", { exact: true }).first()).toBeVisible();
    await expect(card.getByRole("link", { name: new RegExp(name, "i") })).toHaveCount(0);
    await expect(card.locator("[aria-disabled='true']").first()).toBeVisible();
  } finally {
    await supabase.from("branches").delete().eq("id", created.data.id);
    await refresh(request);
  }
});

test("retired AI sub-sites are 404, not live pages", async ({ page }) => {
  const response = await page.goto("/technology/ai-scientific-technologies/api");
  expect(response?.status()).toBe(404);
  await expect(page.getByText(/404|not found/i).first()).toBeVisible();
});

test("pharma branch has no serious or critical accessibility violations", async ({ page }) => {
  await page.goto("/pharmaceuticals");
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(results.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
});

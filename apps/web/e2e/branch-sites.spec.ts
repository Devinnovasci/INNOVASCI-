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
      "/research/iird/teams",
      "/research/iird/news-events",
      "/research/iird/careers",
      "/research/iird/facilities",
      "/research/iird/lifecycle",
      "/research/iird/explore",
      "/research/iird/technology/transfer",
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
  await expect(page.getByRole("heading", { level: 2, name: "Regulatory milestones" })).toBeVisible();
  await expect(page.getByText("No published regulatory milestones yet.")).toBeVisible();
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
  await expect(page.getByText("Teams will be published when confirmed")).toBeVisible();
});


test("IIRD structured records render teams, posts, careers, facilities, lifecycle and transfer routes", async ({ page, request }) => {
  const supabase = serviceClient();
  const suffix = uniqueSuffix();
  const department = await supabase.from("departments").select("id").eq("slug", "ai-scientific-technology").single();
  if (department.error) throw department.error;

  const teamSlug = `e2e-team-${suffix}`;
  const postSlug = `e2e-post-${suffix}`;
  const positionSlug = `e2e-position-${suffix}`;
  const facilitySlug = `e2e-facility-${suffix}`;
  const team = await supabase.from("research_teams").insert({
    department_id: department.data.id,
    slug: teamSlug,
    name: `E2E Team ${suffix}`,
    description: "Published team description",
    focus: ["Applied science"],
    status: "published",
  }).select("id").single();
  if (team.error) throw team.error;
  const post = await supabase.from("iird_posts").insert({
    slug: postSlug,
    title: `E2E Post ${suffix}`,
    post_type: "news",
    summary: "Published research update",
    body: "Published post body",
    published_at: new Date().toISOString(),
    status: "published",
  }).select("id").single();
  if (post.error) throw post.error;
  const position = await supabase.from("iird_positions").insert({
    slug: positionSlug,
    title: `E2E Position ${suffix}`,
    position_type: "research_position",
    summary: "Published position",
    closes_at: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    status: "published",
  }).select("id").single();
  if (position.error) throw position.error;
  const facility = await supabase.from("shared_facilities").insert({
    slug: facilitySlug,
    name: `E2E Facility ${suffix}`,
    description: "Published facility description",
    status: "published",
  }).select("id").single();
  if (facility.error) throw facility.error;
  const nodes = await supabase.from("lifecycle_nodes").insert([
    { key: `e2e-start-${suffix}`, label: "E2E Start", position: 1, status: "published" },
    { key: `e2e-end-${suffix}`, label: "E2E End", position: 2, status: "published" },
  ]).select("id,key");
  if (nodes.error) throw nodes.error;
  const start = nodes.data?.find((row) => row.key === `e2e-start-${suffix}`);
  const end = nodes.data?.find((row) => row.key === `e2e-end-${suffix}`);
  const edge = await supabase.from("lifecycle_edges").insert({
    from_node_id: start?.id,
    to_node_id: end?.id,
    label: "E2E advance",
    status: "published",
  }).select("id").single();
  if (edge.error) throw edge.error;

  try {
    await refresh(request);

    await page.goto("/research/iird/teams");
    await expect(page.getByRole("link", { name: `E2E Team ${suffix}` })).toBeVisible();
    await page.goto(`/research/iird/teams/${teamSlug}`);
    await expect(page.getByRole("heading", { level: 1, name: `E2E Team ${suffix}` })).toBeVisible();
    await expect(page.getByText("Published team description")).toBeVisible();

    await page.goto("/research/iird/news-events");
    await expect(page.getByRole("link", { name: `E2E Post ${suffix}` })).toBeVisible();
    await page.goto(`/research/iird/news-events/${postSlug}`);
    await expect(page.getByText("Published post body")).toBeVisible();

    await page.goto("/research/iird/careers");
    await expect(page.getByText(`E2E Position ${suffix}`)).toBeVisible();

    await page.goto("/research/iird/facilities");
    await expect(page.getByText(`E2E Facility ${suffix}`)).toBeVisible();

    await page.goto("/research/iird/lifecycle");
    await expect(page.getByRole("heading", { level: 2, name: "Transitions" })).toBeVisible();
    await expect(page.getByText("E2E Start").first()).toBeVisible();
    await expect(page.getByText("E2E advance").first()).toBeVisible();

    await page.goto("/research/iird/technology/transfer");
    await expect(page.getByRole("heading", { level: 2, name: "Three transfer routes" })).toBeVisible();
    await expect(page.getByText("Institute-led translation")).toBeVisible();

    await page.goto(`/research/iird/explore?q=E2E+Team+${suffix}&type=Teams`);
    await expect(page.getByText("1 published record(s).")).toBeVisible();
    await expect(page.getByRole("link", { name: `E2E Team ${suffix}` })).toBeVisible();
  } finally {
    await supabase.from("lifecycle_edges").delete().eq("id", edge.data.id);
    await supabase.from("lifecycle_nodes").delete().in("id", [start?.id, end?.id].filter(Boolean));
    await supabase.from("shared_facilities").delete().eq("id", facility.data.id);
    await supabase.from("iird_positions").delete().eq("id", position.data.id);
    await supabase.from("iird_posts").delete().eq("id", post.data.id);
    await supabase.from("research_teams").delete().eq("id", team.data.id);
    await refresh(request);
  }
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

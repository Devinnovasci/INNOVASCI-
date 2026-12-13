import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const BENCHMARK_PATHS = [
  "/benchmarks",
  "/benchmarks/explorer",
  "/benchmarks/leaderboard",
  "/benchmarks/methodology",
  "/benchmarks/submit",
];

const COLLABORATION_PATHS = [
  "/collaborations",
  "/collaborations/partners",
  "/collaborations/areas",
  "/collaborations/projects",
  "/collaborations/case-studies",
  "/collaborations/partner-with-us",
];

const BENCHMARK_ORDER = [
  "hero", "categories", "featured", "explorer", "leaderboard", "comparison", "methodology", "submit", "cta",
];

const COLLABORATION_ORDER = [
  "collab_hero", "collab_why", "partners", "areas", "models", "projects", "stories", "ecosystem", "partner_with_us", "contact",
];

test("Benchmark pages resolve and expose every locked section in order", async ({ page }) => {
  for (const path of BENCHMARK_PATHS) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }

  await page.goto("/benchmarks");
  const sections = page.locator("[data-benchmark-section]");
  await expect(sections).toHaveCount(BENCHMARK_ORDER.length);
  expect(await sections.evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-benchmark-section")))).toEqual(BENCHMARK_ORDER);
});

test("Collaboration pages resolve and expose every locked section in order", async ({ page }) => {
  for (const path of COLLABORATION_PATHS) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }

  await page.goto("/collaborations");
  const sections = page.locator("[data-collaboration-section]");
  await expect(sections).toHaveCount(COLLABORATION_ORDER.length);
  expect(await sections.evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-collaboration-section")))).toEqual(COLLABORATION_ORDER);
});

test("Benchmark and collaboration pages have no serious or critical accessibility violations", async ({ page }) => {
  test.setTimeout(120_000);
  for (const path of [...BENCHMARK_PATHS, ...COLLABORATION_PATHS]) {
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

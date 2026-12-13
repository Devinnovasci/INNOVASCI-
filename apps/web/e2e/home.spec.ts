import { expect, test } from "@playwright/test";

const LOCKED_SECTIONS = [
  "hero",
  "about_teaser",
  "ecosystem",
  "platforms_teaser",
  "pipelines_teaser",
  "branches_teaser",
  "research_teaser",
  "benchmarks_teaser",
  "media_teaser",
  "collaborations_teaser",
  "investors_teaser",
  "careers_teaser",
  "contact_cta",
];

test("home renders the locked thirteen sections in order", async ({ page }) => {
  await page.goto("/");
  const sections = await page
    .locator("[data-home-section]")
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-home-section")));
  expect(sections).toEqual(LOCKED_SECTIONS);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("InnovaSci AI Labs");
});

test("navigation labels come from the locked database seed", async ({ page }) => {
  await page.goto("/");
  const primary = page.locator('nav[aria-label="Primary"]');
  const labels = await primary.locator(":scope > ul > li").evaluateAll((items) =>
    items.map((item) => {
      const target = item.querySelector(":scope > a, :scope > details > summary");
      return (target?.textContent ?? "").replace("▼", "").trim();
    }),
  );
  expect(labels).toEqual([
    "HOME",
    "ABOUT",
    "PLATFORMS",
    "PIPELINES",
    "BRANCHES",
    "RESEARCH",
    "MEDIA & INSIGHTS",
    "INVESTOR RELATIONS",
    "COLLABORATIONS & PARTNERSHIPS",
    "CAREERS",
    "BENCHMARKS",
    "CONTACT",
  ]);
});

test("mega menu is keyboard operable", async ({ page }) => {
  await page.goto("/");
  const primary = page.locator('nav[aria-label="Primary"]');
  const about = primary.locator("summary").filter({ hasText: "ABOUT" });
  await about.focus();
  await page.keyboard.press("ArrowDown");
  const open = primary.locator("details[open]");
  await expect(open).toBeVisible();
  await expect(open.getByRole("link", { name: "About InnovaSci", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(primary.locator("details[open]")).toHaveCount(0);
  await expect(about).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(primary.locator("summary").filter({ hasText: "PLATFORMS" })).toBeFocused();
});

test("home exposes Organization and WebSite structured data", async ({ page }) => {
  await page.goto("/");
  const raw = await page.locator('script[type="application/ld+json"]').first().textContent();
  const json = JSON.parse(raw ?? "{}");
  expect(json["@context"]).toBe("https://schema.org");
  const types = json["@graph"].map((node: { "@type": string }) => node["@type"]);
  expect(types).toContain("Organization");
  expect(types).toContain("WebSite");
});

test("home renders published data without fabricated fallbacks", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('[data-home-section="pipelines_teaser"]')).toContainText("LifeSynthara™ Pipeline");
  await expect(page.locator('[data-home-section="platforms_teaser"]')).toContainText("LifeSynthara™");
  await expect(page.locator('[data-home-section="media_teaser"]')).toContainText("InnovaSci publishes its Media & Insights framework");
});

import { test, expect } from "@playwright/test";

test("contact page renders database categories, forms and structured data", async ({ page }) => {
  await page.goto("/contact");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "CONTACT OPTIONS" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "GENERAL INQUIRY" })).toBeVisible();

  const raw = await page.locator('script[type="application/ld+json"]').first().textContent();
  expect(raw).toBeTruthy();
  const json = JSON.parse(raw ?? "{}");
  const types = (json["@graph"] as Array<Record<string, unknown>>).map((item) => item["@type"]);
  expect(types).toContain("ContactPage");
  expect(types).toContain("Organization");
  expect(types).toContain("FAQPage");
  expect(types).toContain("BreadcrumbList");
});

test("a category query shows only that category's configured fields", async ({ page }) => {
  await page.goto("/contact?category=pharmaceutical#form");
  await expect(page.locator('form[aria-label="Pharmaceutical form"]').getByRole("heading", { name: "Pharmaceutical", exact: true })).toBeVisible();
  await expect(page.locator('form[aria-label="Pharmaceutical form"]')).toBeVisible();
  await expect(page.locator('form[aria-label="Pharmaceutical form"] input[name="media_organization"]')).toHaveCount(0);
});

test("unknown form fields are rejected server-side", async ({ request }) => {
  const response = await request.post("/api/contact/submit", {
    multipart: { category_slug: "general", name: "Test", email: "test@example.test", message: "Hello", consent: "on", unexpected_field: "no" },
  });
  expect(response.status()).toBe(400);
  await expect(response.json()).resolves.toMatchObject({ error: expect.stringContaining("Unknown field") });
});

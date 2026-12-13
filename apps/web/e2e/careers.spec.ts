import { test, expect } from "@playwright/test";

test("careers landing and talent community render from the database with no public candidate data", async ({ page }) => {
  await page.goto("/careers");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText(/Talent Community/i).first()).toBeVisible();

  await page.goto("/careers/talent-community");
  await expect(page.getByRole("heading", { level: 1, name: /Join the Talent Community/i })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.getByText(/never public/i)).toBeVisible();
});

test("application endpoint rejects an incomplete submission", async ({ request }) => {
  const response = await request.post("/api/careers/apply", {
    multipart: { job_id: "00000000-0000-0000-0000-000000000000", full_name: "Test", email: "not-an-email" },
  });
  expect(response.status()).toBe(400);
  await expect(response.json()).resolves.toMatchObject({ error: expect.any(String) });
});

test("jobs index never exposes an application form for absent or expired jobs", async ({ page }) => {
  await page.goto("/careers/jobs");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("form[aria-label^='Apply for']")).toHaveCount(0);
});

import { test, expect } from "@playwright/test";

test("investor relations renders the locked public structure without gated sections", async ({ page }) => {
  await page.goto("/investors");
  await expect(page.getByRole("heading", { level: 1, name: /Investor Relations/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Investment Thesis/i }).first()).toBeVisible();
  await expect(page.getByText(/Analyst Coverage/i)).toHaveCount(0);
  await expect(page.getByText(/Listing Documents/i)).toHaveCount(0);
  await expect(page.getByText(/Stock Exchange Announcements/i)).toHaveCount(0);
});

test("data room is noindex and unauthenticated downloads are denied", async ({ page, request }) => {
  await page.goto("/investors/data-room");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.getByRole("heading", { level: 1, name: /Secure Investor Data Room/i })).toBeVisible();
  const response = await request.get("/api/investors/data-room/download/00000000-0000-0000-0000-000000000000");
  expect(response.status()).toBe(401);
});

test("draft investor sections are absent from the public view", async ({ page }) => {
  await page.goto("/investors");
  const raw = await page.locator("main").textContent();
  expect(raw).not.toContain("The Problem");
  expect(raw).not.toContain("Market Opportunity");
});

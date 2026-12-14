import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { expect, type APIRequestContext } from "@playwright/test";

export function serviceClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!url || !key) {
    throw new Error(
      "E2E needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY (or legacy SUPABASE_SERVICE_ROLE_KEY)",
    );
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function revalidate(
  request: APIRequestContext,
  body: { tags?: string[]; paths?: string[] } = { tags: ["platforms", "nav"] },
) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) throw new Error("E2E needs REVALIDATE_SECRET");
  const response = await request.post("/api/revalidate", {
    headers: { "x-revalidate-secret": secret },
    data: body,
  });
  expect(response.ok()).toBeTruthy();
}

export function uniqueSuffix(): string {
  return `${Date.now()}-${Math.floor(Math.random() * 10_000)}`;
}

export async function createPublishedCategoryAndPlatform(
  supabase: SupabaseClient,
  suffix: string,
) {
  const categorySlug = `e2e-category-${suffix}`;
  const platformSlug = `e2e-platform-${suffix}`;
  const displayOrder = 50 + Math.floor(Math.random() * 1000);

  const category = await supabase
    .from("platform_categories")
    .insert({
      slug: categorySlug,
      name: `E2E CATEGORY ${suffix}`,
      display_order: displayOrder,
      status: "published",
    })
    .select("id")
    .single();
  if (category.error) throw category.error;

  const platform = await supabase
    .from("platforms")
    .insert({
      slug: platformSlug,
      name: `E2E Platform ${suffix}`,
      tagline: "Created by the end-to-end test",
      category_id: category.data.id,
      platform_type: "other",
      status: "published",
      is_visible: true,
      display_order: 1,
    })
    .select("id")
    .single();
  if (platform.error) throw platform.error;

  return {
    categoryId: category.data.id as string,
    platformId: platform.data.id as string,
    categorySlug,
    platformSlug,
    categoryName: `E2E CATEGORY ${suffix}`,
    platformName: `E2E Platform ${suffix}`,
  };
}

export async function cleanupCategoryAndPlatform(
  supabase: SupabaseClient,
  ids: { platformId: string; categoryId: string },
) {
  await supabase.from("platforms").delete().eq("id", ids.platformId);
  await supabase.from("platform_categories").delete().eq("id", ids.categoryId);
}

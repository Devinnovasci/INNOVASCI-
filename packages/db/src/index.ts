import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

export type { Database };
export type PublicSchema = Database["public"];
export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"];
export type TableInsert<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Insert"];
export type TableUpdate<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Update"];
export type Enums<T extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][T];

export type Platform = Tables<"platforms">;
export type PlatformCategory = Tables<"platform_categories">;
export type PlatformCapability = Tables<"platform_capabilities">;
export type PlatformComponent = Tables<"platform_components">;
export type PlatformRelationship = Tables<"platform_relationships">;
export type PlatformTechnologyLink = Tables<"platform_technology_links">;
export type Branch = Tables<"branches">;
export type Pipeline = Tables<"pipelines">;
export type SeoMeta = Tables<"seo_meta">;
export type Page = Tables<"pages">;
export type PageSection = Tables<"page_sections">;
export type Profile = Tables<"profiles">;
export type PlatformView = Tables<"platform_views">;

export type PublicClient = SupabaseClient<Database>;

export function createPublicClient(): PublicClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  return createClient<Database>(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

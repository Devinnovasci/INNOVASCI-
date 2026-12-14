import { createBrowserClient } from "@supabase/ssr";
import type { PublicClient } from "@innovasci/db";

export function createBrowserSupabase() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)!,
  ) as unknown as PublicClient;
}

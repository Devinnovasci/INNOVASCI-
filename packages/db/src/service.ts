import "server-only";

import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import type { PublicClient } from "./index";

/**
 * Server-only privileged client. Never import this from a client component.
 * The secret key bypasses RLS, so every caller must be an audited route handler
 * or Edge Function.
 */
export function createServiceClient(): PublicClient {
  if (typeof window !== "undefined") {
    throw new Error("createServiceClient must never run in the browser");
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!url || !key) {
    throw new Error("Supabase secret key is not configured");
  }
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

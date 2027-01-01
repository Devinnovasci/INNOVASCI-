import { cache } from "react";
import { redirect } from "next/navigation";
import type { Profile } from "@innovasci/db";
import { createServerSupabase } from "./supabase/server";

export type AdminRole = "super_admin" | "system_admin" | "content_admin";

/** Route handlers do not add `basePath` to `redirect()`, so they pass it here. */
type RequireAdminOptions = { prefix?: string };

export function isAdminRole(role: string): role is AdminRole {
  return role === "super_admin" || role === "system_admin" || role === "content_admin";
}

/**
 * The dashboard layout and the page inside it both need the signed-in admin.
 * `cache()` keys on the prefix and keeps that to one session lookup and one
 * profile read per request instead of repeating both. Server actions keep their
 * own request scope and therefore their own fresh check.
 */
const resolveAdmin = cache(async (prefix: string) => {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`${prefix}/login`);

  const { data: profile } = await supabase
    .from("profiles")
    .select("id,role,full_name,mfa_enrolled,created_at,updated_at")
    .eq("id", user.id)
    .single();
  const role = profile?.role;
  if (!profile || !role || !isAdminRole(role)) redirect(`${prefix}/login?error=not_admin`);

  return { supabase, user, profile: { ...profile, role } as Profile & { role: AdminRole } };
});

export async function requireAdminBase(options: RequireAdminOptions = {}) {
  return resolveAdmin(options.prefix ?? "");
}

export async function requireAdmin(options: RequireAdminOptions = {}) {
  const context = await requireAdminBase(options);
  const { data: assurance } = await context.supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel !== "aal2") redirect(`${options.prefix ?? ""}/mfa`);
  return context;
}

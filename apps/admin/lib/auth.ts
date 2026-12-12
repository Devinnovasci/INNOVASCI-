import { redirect } from "next/navigation";
import type { Profile } from "@innovasci/db";
import { createServerSupabase } from "./supabase/server";

export type AdminRole = "super_admin" | "system_admin" | "content_admin";

export function isAdminRole(role: string): role is AdminRole {
  return role === "super_admin" || role === "system_admin" || role === "content_admin";
}

export async function requireAdminBase() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  const role = profile?.role;
  if (!profile || !role || !isAdminRole(role)) redirect("/login?error=not_admin");

  return { supabase, user, profile: { ...profile, role } as Profile & { role: AdminRole } };
}

export async function requireAdmin() {
  const context = await requireAdminBase();
  const { data: assurance } = await context.supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel !== "aal2") redirect("/mfa");
  return context;
}

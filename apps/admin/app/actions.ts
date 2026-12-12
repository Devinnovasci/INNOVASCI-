"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { TableInsert, TableUpdate } from "@innovasci/db";
import { requireAdmin, requireAdminBase } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function nullable(form: FormData, key: string): string | null {
  const value = text(form, key);
  return value === "" ? null : value;
}

function number(form: FormData, key: string, fallback = 0): number {
  const parsed = Number.parseInt(text(form, key), 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function checked(form: FormData, key: string): boolean {
  return form.get(key) === "on" || form.get(key) === "true";
}

function fail(path: string, message: string): never {
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

function done(path: string, message: string): never {
  redirect(`${path}?ok=${encodeURIComponent(message)}`);
}

function refresh() {
  revalidatePath("/");
  revalidatePath("/platforms");
  revalidatePath("/categories");
  revalidatePath("/media");
  revalidatePath("/relationships");
  revalidatePath("/approvals");
}

export async function signIn(form: FormData) {
  const email = text(form, "email");
  const password = text(form, "password");
  if (!email || !password) fail("/login", "Email and password are required");

  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) fail("/login", error.message);
  redirect("/");
}

export async function signOut() {
  const supabase = await createServerSupabase();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function createPlatform(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role === "system_admin") fail("/platforms", "System Admin cannot create platform content");

  const name = text(form, "name");
  const slug = text(form, "slug");
  if (!name || !slug) fail("/platforms", "Name and slug are required");

  const insert: TableInsert<"platforms"> = {
    name,
    slug,
    status: "draft",
    created_by: user.id,
    updated_by: user.id,
  };

  if (profile.role === "super_admin") {
    insert.category_id = nullable(form, "category_id");
    insert.platform_type = (text(form, "platform_type") || "other") as TableInsert<"platforms">["platform_type"];
    insert.destination_type = (text(form, "destination_type") || "internal_page") as TableInsert<"platforms">["destination_type"];
    insert.route = nullable(form, "route");
    insert.external_url = nullable(form, "external_url");
    insert.featured = checked(form, "featured");
    insert.display_order = number(form, "display_order");
    insert.is_visible = checked(form, "is_visible");
    insert.status = (text(form, "status") || "draft") as TableInsert<"platforms">["status"];
  }

  const { data, error } = await supabase.from("platforms").insert(insert).select("id").single();
  if (error) fail("/platforms", error.message);
  refresh();
  done(`/platforms/${data.id}`, "Platform created");
}

export async function updatePlatform(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role === "system_admin") fail("/platforms", "System Admin cannot edit platform content");

  const id = text(form, "id");
  const patch: TableUpdate<"platforms"> = {
    name: text(form, "name"),
    acronym: nullable(form, "acronym"),
    tagline: nullable(form, "tagline"),
    short_description: nullable(form, "short_description"),
    long_description: nullable(form, "long_description"),
    logo_id: nullable(form, "logo_id"),
    thumbnail_id: nullable(form, "thumbnail_id"),
    updated_by: user.id,
  };
  if (!patch.name) fail(`/platforms/${id}`, "Name is required");

  if (profile.role === "super_admin") {
    patch.category_id = nullable(form, "category_id");
    patch.platform_type = text(form, "platform_type") as TableUpdate<"platforms">["platform_type"];
    patch.destination_type = text(form, "destination_type") as TableUpdate<"platforms">["destination_type"];
    patch.route = nullable(form, "route");
    patch.external_url = nullable(form, "external_url");
    patch.featured = checked(form, "featured");
    patch.display_order = number(form, "display_order");
    patch.is_visible = checked(form, "is_visible");
    patch.status = text(form, "status") as TableUpdate<"platforms">["status"];
  } else {
    const requested = text(form, "status");
    if (requested === "draft" || requested === "in_review") {
      patch.status = requested;
    }
  }

  const { error } = await supabase.from("platforms").update(patch).eq("id", id);
  if (error) fail(`/platforms/${id}`, error.message);
  refresh();
  done(`/platforms/${id}`, "Platform saved");
}

export async function createCategory(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/categories", "Only a Super Admin may manage categories");

  const insert: TableInsert<"platform_categories"> = {
    slug: text(form, "slug"),
    name: text(form, "name"),
    description: nullable(form, "description"),
    display_order: number(form, "display_order"),
    is_visible: checked(form, "is_visible"),
    status: (text(form, "status") || "draft") as TableInsert<"platform_categories">["status"],
  };
  if (!insert.slug || !insert.name) fail("/categories", "Slug and name are required");

  const { error } = await supabase.from("platform_categories").insert(insert);
  if (error) fail("/categories", error.message);
  refresh();
  done("/categories", "Category created");
}

export async function updateCategory(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/categories", "Only a Super Admin may manage categories");

  const id = text(form, "id");
  const patch: TableUpdate<"platform_categories"> = {
    name: text(form, "name"),
    description: nullable(form, "description"),
    display_order: number(form, "display_order"),
    is_visible: checked(form, "is_visible"),
    status: text(form, "status") as TableUpdate<"platform_categories">["status"],
  };
  const { error } = await supabase.from("platform_categories").update(patch).eq("id", id);
  if (error) fail("/categories", error.message);
  refresh();
  done("/categories", "Category saved");
}

export async function createRelationship(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/relationships", "Only a Super Admin may manage relationships");

  const insert: TableInsert<"platform_relationships"> = {
    from_platform_id: text(form, "from_platform_id"),
    to_platform_id: text(form, "to_platform_id"),
    kind: text(form, "kind") as TableInsert<"platform_relationships">["kind"],
    label: nullable(form, "label"),
    display_order: number(form, "display_order"),
    status: (text(form, "status") || "draft") as TableInsert<"platform_relationships">["status"],
  };
  if (!insert.from_platform_id || !insert.to_platform_id) {
    fail("/relationships", "Both platforms are required");
  }

  const { error } = await supabase.from("platform_relationships").insert(insert);
  if (error) fail("/relationships", error.message);
  refresh();
  done("/relationships", "Relationship created");
}

export async function publishRelationship(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/relationships", "Only a Super Admin may publish relationships");

  const id = text(form, "id");
  const { error } = await supabase.from("platform_relationships").update({ status: "published" }).eq("id", id);
  if (error) fail("/relationships", error.message);
  refresh();
  done("/relationships", "Relationship published");
}

export async function requestSignoff(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/relationships", "Only a Super Admin may request sign-off");

  const contentId = text(form, "content_id");
  const { error } = await supabase.from("publish_approvals").upsert(
    {
      content_type: "platform_relationships",
      content_id: contentId,
      required_signoff_role: "system_admin",
      status: "pending",
      requested_by: user.id,
      approved_by: null,
      approved_at: null,
      notes: nullable(form, "notes"),
    },
    { onConflict: "content_type,content_id,required_signoff_role" },
  );
  if (error) fail("/relationships", error.message);
  refresh();
  done("/relationships", "Sign-off requested");
}

export async function decideApproval(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  const id = text(form, "id");
  const decision = text(form, "decision");
  const requiredRole = text(form, "required_role");

  if (decision === "approved" && profile.role !== requiredRole) {
    fail("/approvals", `This approval needs the ${requiredRole} role`);
  }
  if (decision !== "approved" && decision !== "rejected") fail("/approvals", "Unknown decision");

  const { error } = await supabase
    .from("publish_approvals")
    .update({
      status: decision,
      approved_by: decision === "approved" ? user.id : null,
      approved_at: decision === "approved" ? new Date().toISOString() : null,
      notes: nullable(form, "notes"),
    })
    .eq("id", id);
  if (error) fail("/approvals", error.message);
  refresh();
  done("/approvals", `Approval ${decision}`);
}

export async function addCapability(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role === "system_admin") fail("/platforms", "System Admin cannot edit platform content");

  const platformId = text(form, "platform_id");
  const { error } = await supabase.from("platform_capabilities").insert({
    platform_id: platformId,
    label: text(form, "label"),
    description: nullable(form, "description"),
    display_order: number(form, "display_order"),
    status: (profile.role === "super_admin" ? text(form, "status") : "draft") as TableInsert<"platform_capabilities">["status"],
  });
  if (error) fail(`/platforms/${platformId}`, error.message);
  refresh();
  done(`/platforms/${platformId}`, "Capability added");
}

export async function addComponent(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role === "system_admin") fail("/platforms", "System Admin cannot edit platform content");

  const platformId = text(form, "platform_id");
  const { error } = await supabase.from("platform_components").insert({
    parent_platform_id: platformId,
    name: text(form, "name"),
    description: nullable(form, "description"),
    display_order: number(form, "display_order"),
    status: (profile.role === "super_admin" ? text(form, "status") : "draft") as TableInsert<"platform_components">["status"],
  });
  if (error) fail(`/platforms/${platformId}`, error.message);
  refresh();
  done(`/platforms/${platformId}`, "Sub-component added");
}

export async function upsertSeo(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role === "system_admin") fail("/platforms", "System Admin cannot edit platform content");

  const platformId = text(form, "platform_id");
  const { error } = await supabase.from("seo_meta").upsert(
    {
      content_type: "platforms",
      content_id: platformId,
      title: nullable(form, "title"),
      description: nullable(form, "description"),
      canonical_path: nullable(form, "canonical_path"),
      noindex: checked(form, "noindex"),
      updated_by: user.id,
      created_by: user.id,
    },
    { onConflict: "content_type,content_id" },
  );
  if (error) fail(`/platforms/${platformId}`, error.message);
  refresh();
  done(`/platforms/${platformId}`, "SEO saved");
}

const MEDIA_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
  "image/avif",
]);

export async function uploadMedia(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role === "system_admin") fail("/media", "System Admin cannot upload media");

  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) fail("/media", "Choose a file");
  if (file.size > 10 * 1024 * 1024) fail("/media", "Files must be 10 MB or smaller");
  if (!MEDIA_TYPES.has(file.type)) fail("/media", "Use PNG, JPEG, WebP, AVIF or SVG");

  const extension = file.name.split(".").pop()?.toLowerCase() ?? "bin";
  const path = `${crypto.randomUUID()}.${extension}`;
  const upload = await supabase.storage.from("public-media").upload(path, file, {
    contentType: file.type,
    upsert: false,
  });
  if (upload.error) fail("/media", upload.error.message);

  const { error } = await supabase.from("media_assets").insert({
    bucket: "public-media",
    path,
    file_name: file.name,
    mime_type: file.type,
    size_bytes: file.size,
    alt_text: nullable(form, "alt_text"),
    is_public: true,
    status: profile.role === "super_admin" ? "published" : "draft",
    created_by: user.id,
    updated_by: user.id,
  });
  if (error) {
    await supabase.storage.from("public-media").remove([path]);
    fail("/media", error.message);
  }
  refresh();
  done("/media", "Media uploaded");
}

export type MfaEnrollmentState = {
  error?: string;
  factorId?: string;
  qr?: string;
  secret?: string;
};

export async function beginMfaEnrollment(
  _previous: MfaEnrollmentState,
  _form: FormData,
): Promise<MfaEnrollmentState> {
  void _previous;
  void _form;
  const { supabase } = await requireAdminBase();
  const { data: factors } = await supabase.auth.mfa.listFactors();
  for (const factor of factors?.all ?? []) {
    if (factor.status === "unverified") {
      await supabase.auth.mfa.unenroll({ factorId: factor.id });
    }
  }

  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: "InnovaSci CPMS",
  });
  if (error) return { error: error.message };

  return {
    factorId: data.id,
    qr: data.totp.qr_code,
    secret: data.totp.secret,
  };
}

export type MfaVerifyState = { error?: string };

export async function verifyMfa(_previous: MfaVerifyState, form: FormData): Promise<MfaVerifyState> {
  void _previous;
  const { supabase, user } = await requireAdminBase();
  const factorId = text(form, "factor_id");
  const code = text(form, "code");
  if (!factorId) return { error: "Start authenticator setup again." };
  if (!/^\d{6}$/.test(code)) return { error: "Enter the 6-digit code from your authenticator." };

  const challenge = await supabase.auth.mfa.challenge({ factorId });
  if (challenge.error) return { error: challenge.error.message };

  const verify = await supabase.auth.mfa.verify({
    factorId,
    challengeId: challenge.data.id,
    code,
  });
  if (verify.error) return { error: verify.error.message };

  await supabase.from("profiles").update({ mfa_enrolled: true }).eq("id", user.id);
  refresh();
  redirect("/");
}

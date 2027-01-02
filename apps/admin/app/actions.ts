"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { TableInsert, TableUpdate } from "@innovasci/db";
import { requireAdmin, requireAdminBase } from "@/lib/auth";
import { COMMON_DOMAIN_METADATA_FIELDS, DOMAIN_METADATA_FIELDS } from "@/lib/constants";
import { LOGIN_EMAIL_COOKIE, LOGIN_EMAIL_MAX_AGE } from "@/lib/login-cookie";
import { consumeMfaRateLimit, consumeSignInRateLimit } from "@/lib/rate-limit";
import { createServerSupabase } from "@/lib/supabase/server";
import { revalidateWebAfterResponse } from "@/lib/web-service";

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

async function rememberLoginEmail(email: string) {
  if (!email) return;
  const store = await cookies();
  store.set(LOGIN_EMAIL_COOKIE, email, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: LOGIN_EMAIL_MAX_AGE,
  });
}

async function failLogin(message: string, email: string): Promise<never> {
  await rememberLoginEmail(email);
  return fail("/login", message);
}

async function refresh(web = true) {
  revalidatePath("/");
  revalidatePath("/platforms");
  revalidatePath("/pipelines");
  revalidatePath("/categories");
  revalidatePath("/media");
  revalidatePath("/relationships");
  revalidatePath("/approvals");
  revalidatePath("/research");
  revalidatePath("/research/iird");
  revalidatePath("/research/iird/about");
  if (!web) return;
  revalidateWebAfterResponse(
    ["platforms", "nav", "pipelines", "research", "media", "home", "footer", "about", "branches", "benchmarks", "collaborations"],
    ["/", "/platforms", "/pipelines", "/research", "/media-insights", "/branches", "/benchmarks", "/collaborations", "/about"],
  );
}

export async function signIn(form: FormData) {
  const email = text(form, "email");
  const password = text(form, "password");
  if (!email || !password) await failLogin("Email and password are required", email);

  let allowed = false;
  try {
    allowed = await consumeSignInRateLimit(email);
  } catch {
    allowed = false;
  }
  if (!allowed) await failLogin("Too many sign-in attempts. Try again later.", email);

  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) await failLogin(error.message, email);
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
  await refresh();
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
  await refresh();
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
  await refresh();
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
  await refresh();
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
  await refresh();
  done("/relationships", "Relationship created");
}

export async function publishRelationship(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/relationships", "Only a Super Admin may publish relationships");

  const id = text(form, "id");
  const { error } = await supabase.from("platform_relationships").update({ status: "published" }).eq("id", id);
  if (error) fail("/relationships", error.message);
  await refresh();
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
  await refresh();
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
  await refresh();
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
  await refresh();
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
  await refresh();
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
  await refresh();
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
  await refresh();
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
  const { supabase, user, profile } = await requireAdminBase();
  const factorId = text(form, "factor_id");
  const code = text(form, "code");
  if (!factorId) return { error: "Start authenticator setup again." };
  if (!/^\d{6}$/.test(code)) return { error: "Enter the 6-digit code from your authenticator." };

  let allowed = false;
  try {
    allowed = await consumeMfaRateLimit(user.id);
  } catch {
    allowed = false;
  }
  if (!allowed) return { error: "Too many verification attempts. Try again later." };

  const challenge = await supabase.auth.mfa.challenge({ factorId });
  if (challenge.error) return { error: challenge.error.message };

  const verify = await supabase.auth.mfa.verify({
    factorId,
    challengeId: challenge.data.id,
    code,
  });
  if (verify.error) return { error: verify.error.message };

  // One less round trip on every sign-in: the flag only needs writing once.
  if (!profile.mfa_enrolled) {
    await supabase.from("profiles").update({ mfa_enrolled: true }).eq("id", user.id);
  }
  await refresh(false);
  redirect("/");
}

// ---------------------------------------------------------------------------
// Pipelines and programs (PAGE_04)
// ---------------------------------------------------------------------------

function list(form: FormData, key: string): string[] {
  return text(form, key)
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
}

export async function createPipeline(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/pipelines", "Only a Super Admin may create pipelines");

  const platformId = text(form, "platform_id");
  const name = text(form, "name");
  const slug = text(form, "slug");
  const domain = nullable(form, "domain");
  const domainSlug = nullable(form, "domain_slug");
  if (!platformId || !name || !slug) fail("/pipelines", "Platform, name and slug are required");
  if ((domain === null) !== (domainSlug === null)) {
    fail("/pipelines", "Domain label and domain slug must be set together");
  }

  const insert: TableInsert<"pipelines"> = {
    platform_id: platformId,
    stage_template_id: nullable(form, "stage_template_id"),
    name,
    slug,
    domain,
    domain_slug: domainSlug,
    pipeline_type: nullable(form, "pipeline_type"),
    end_product_type: nullable(form, "end_product_type"),
    description: nullable(form, "description"),
    featured: checked(form, "featured"),
    display_order: number(form, "display_order"),
    status: "draft",
    created_by: user.id,
    updated_by: user.id,
  };

  const { data, error } = await supabase.from("pipelines").insert(insert).select("id").single();
  if (error) fail("/pipelines", error.message);
  await refresh();
  done(`/pipelines/${data.id}`, "Pipeline created");
}

export async function updatePipeline(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/pipelines", "Only a Super Admin may edit pipelines");

  const id = text(form, "id");
  const domain = nullable(form, "domain");
  const domainSlug = nullable(form, "domain_slug");
  if ((domain === null) !== (domainSlug === null)) {
    fail(`/pipelines/${id}`, "Domain label and domain slug must be set together");
  }

  const patch: TableUpdate<"pipelines"> = {
    name: text(form, "name"),
    stage_template_id: nullable(form, "stage_template_id"),
    domain,
    domain_slug: domainSlug,
    pipeline_type: nullable(form, "pipeline_type"),
    end_product_type: nullable(form, "end_product_type"),
    description: nullable(form, "description"),
    hero_image_id: nullable(form, "hero_image_id"),
    featured: checked(form, "featured"),
    display_order: number(form, "display_order"),
    is_visible: checked(form, "is_visible"),
    status: (text(form, "status") || "draft") as TableUpdate<"pipelines">["status"],
    updated_by: user.id,
  };
  if (!patch.name) fail(`/pipelines/${id}`, "Name is required");

  const { error } = await supabase.from("pipelines").update(patch).eq("id", id);
  if (error) fail(`/pipelines/${id}`, error.message);
  await refresh();
  done(`/pipelines/${id}`, "Pipeline saved");
}

export async function createStageTemplate(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/pipelines", "Only a Super Admin may create stage templates");

  const insert: TableInsert<"pipeline_stage_templates"> = {
    name: text(form, "name"),
    platform_id: nullable(form, "platform_id"),
    status: "draft",
    created_by: user.id,
    updated_by: user.id,
  };
  if (!insert.name) fail("/pipelines", "Template name is required");

  const { data, error } = await supabase
    .from("pipeline_stage_templates")
    .insert(insert)
    .select("id")
    .single();
  if (error) fail("/pipelines", error.message);
  await refresh();
  done(`/pipelines/templates/${data.id}`, "Stage template created");
}

export async function updateStageTemplate(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/pipelines", "Only a Super Admin may edit stage templates");

  const id = text(form, "id");
  const { error } = await supabase
    .from("pipeline_stage_templates")
    .update({
      name: text(form, "name"),
      status: text(form, "status") as TableUpdate<"pipeline_stage_templates">["status"],
      updated_by: user.id,
    })
    .eq("id", id);
  if (error) fail(`/pipelines/templates/${id}`, error.message);
  await refresh();
  done(`/pipelines/templates/${id}`, "Stage template saved");
}

export async function addPipelineStage(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/pipelines", "Only a Super Admin may edit stages");

  const templateId = text(form, "template_id");
  const { error } = await supabase.from("pipeline_stage_template_stages").insert({
    template_id: templateId,
    position: number(form, "position"),
    key: text(form, "key"),
    label: text(form, "label"),
    filter_group: nullable(form, "filter_group"),
    is_advanced: checked(form, "is_advanced"),
  });
  if (error) fail(`/pipelines/templates/${templateId}`, error.message);
  await refresh();
  done(`/pipelines/templates/${templateId}`, "Stage added");
}

export async function updatePipelineStage(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/pipelines", "Only a Super Admin may edit stages");

  const id = text(form, "id");
  const templateId = text(form, "template_id");
  const { error } = await supabase
    .from("pipeline_stage_template_stages")
    .update({
      position: number(form, "position"),
      key: text(form, "key"),
      label: text(form, "label"),
      filter_group: nullable(form, "filter_group"),
      is_advanced: checked(form, "is_advanced"),
    })
    .eq("id", id);
  if (error) fail(`/pipelines/templates/${templateId}`, error.message);
  await refresh();
  done(`/pipelines/templates/${templateId}`, "Stage saved");
}

export async function movePipelineStage(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/pipelines", "Only a Super Admin may reorder stages");

  const id = text(form, "id");
  const templateId = text(form, "template_id");
  const direction = text(form, "direction");
  const { error } = await supabase.rpc("move_pipeline_stage", {
    p_stage_id: id,
    p_direction: direction,
  });
  if (error) fail(`/pipelines/templates/${templateId}`, error.message);
  await refresh();
  done(`/pipelines/templates/${templateId}`, "Stage order updated");
}

export async function reorderPipelineStages(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/pipelines", "Only a Super Admin may reorder stages");

  const templateId = text(form, "template_id");
  const stageIds = text(form, "stage_ids")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
  const { error } = await supabase.rpc("reorder_pipeline_stages", {
    p_template_id: templateId,
    p_stage_ids: stageIds,
  });
  if (error) fail(`/pipelines/templates/${templateId}`, error.message);
  await refresh();
  done(`/pipelines/templates/${templateId}`, "Stage order updated");
}

export async function deletePipelineStage(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/pipelines", "Only a Super Admin may edit stages");

  const id = text(form, "id");
  const templateId = text(form, "template_id");
  const { error } = await supabase.from("pipeline_stage_template_stages").delete().eq("id", id);
  if (error) fail(`/pipelines/templates/${templateId}`, error.message);
  await refresh();
  done(`/pipelines/templates/${templateId}`, "Stage removed");
}

export async function createProgram(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role === "system_admin") fail("/pipelines", "System Admin cannot create programs");

  const pipelineId = text(form, "pipeline_id");
  const name = text(form, "name");
  const slug = text(form, "slug");
  if (!pipelineId || !name || !slug) fail(`/pipelines/${pipelineId}`, "Name and slug are required");

  const { data: pipeline, error: pipelineError } = await supabase
    .from("pipelines")
    .select("platform_id")
    .eq("id", pipelineId)
    .maybeSingle();
  if (pipelineError || !pipeline) fail(`/pipelines/${pipelineId}`, "Pipeline not found");

  const insert: TableInsert<"programs"> = {
    pipeline_id: pipelineId,
    platform_id: pipeline.platform_id,
    name,
    slug,
    program_type: nullable(form, "program_type"),
    scientific_domain: list(form, "scientific_domain"),
    description: nullable(form, "description"),
    current_stage_key: nullable(form, "current_stage_key"),
    status: (text(form, "status") || "active") as TableInsert<"programs">["status"],
    priority: number(form, "priority"),
    product_type: nullable(form, "product_type"),
    status_content: "draft",
    created_by: user.id,
    updated_by: user.id,
  };
  if (profile.role === "super_admin") {
    insert.featured = checked(form, "featured");
    insert.is_visible = checked(form, "is_visible");
    insert.show_in_public_lists = checked(form, "show_in_public_lists");
  }

  const { data, error } = await supabase.from("programs").insert(insert).select("id").single();
  if (error) fail(`/pipelines/${pipelineId}`, error.message);
  await refresh();
  done(`/pipelines/programs/${data.id}`, "Program created as a draft");
}

export async function updateProgram(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role === "system_admin") fail("/pipelines", "System Admin cannot edit programs");

  const id = text(form, "id");
  const requestedContentStatus = text(form, "status_content") || "draft";
  if (profile.role === "content_admin" && !["draft", "in_review"].includes(requestedContentStatus)) {
    fail(`/pipelines/programs/${id}`, "Content Admin may only save drafts or submit for review");
  }

  const metadataRaw = nullable(form, "domain_metadata");
  let domainMetadata: Record<string, unknown> = {};
  if (metadataRaw) {
    try {
      const parsed = JSON.parse(metadataRaw) as unknown;
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        fail(`/pipelines/programs/${id}`, "Domain metadata must be a JSON object");
      }
      domainMetadata = parsed as Record<string, unknown>;
    } catch {
      fail(`/pipelines/programs/${id}`, "Domain metadata must be valid JSON");
    }
  }
  const typedMetadataKeys = new Set(
    [...COMMON_DOMAIN_METADATA_FIELDS, ...Object.values(DOMAIN_METADATA_FIELDS).flat()].map(([key]) => key),
  );
  for (const key of new Set(form.keys())) {
    if (!key.startsWith("meta_")) continue;
    const metadataKey = key.slice("meta_".length);
    if (!typedMetadataKeys.has(metadataKey)) continue;
    const value = text(form, key);
    if (value) domainMetadata[metadataKey] = value;
    else delete domainMetadata[metadataKey];
  }

  const sectionTypes = form
    .getAll("detail_sections")
    .filter((value): value is string => typeof value === "string" && value.length > 0);

  const patch: TableUpdate<"programs"> = {
    name: text(form, "name"),
    slug: text(form, "slug"),
    program_type: nullable(form, "program_type"),
    scientific_domain: list(form, "scientific_domain"),
    description: nullable(form, "description"),
    current_stage_key: nullable(form, "current_stage_key"),
    status: (text(form, "status") || "active") as TableUpdate<"programs">["status"],
    priority: number(form, "priority"),
    product_type: nullable(form, "product_type"),
    domain_metadata: domainMetadata as TableUpdate<"programs">["domain_metadata"],
    detail_sections: sectionTypes.map((type, index) => ({ type, enabled: true, position: index + 1 })),
    status_content: requestedContentStatus as TableUpdate<"programs">["status_content"],
    updated_by: user.id,
  };
  if (!patch.name || !patch.slug) fail(`/pipelines/programs/${id}`, "Name and slug are required");

  if (profile.role === "super_admin") {
    patch.featured = checked(form, "featured");
    patch.is_visible = checked(form, "is_visible");
    patch.show_in_public_lists = checked(form, "show_in_public_lists");
    patch.licensing_status = nullable(form, "licensing_status");
    patch.partnership_status = (nullable(form, "partnership_status") || null) as TableUpdate<"programs">["partnership_status"];
  }

  const { error } = await supabase.from("programs").update(patch).eq("id", id);
  if (error) fail(`/pipelines/programs/${id}`, error.message);
  await refresh();
  done(`/pipelines/programs/${id}`, "Program saved");
}

export async function requestProgramSignoff(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/pipelines", "Only a Super Admin may request program sign-off");

  const id = text(form, "id");
  const { error } = await supabase.from("publish_approvals").upsert(
    {
      content_type: "programs",
      content_id: id,
      required_signoff_role: "system_admin",
      status: "pending",
      requested_by: user.id,
      approved_by: null,
      approved_at: null,
      notes: nullable(form, "notes"),
    },
    { onConflict: "content_type,content_id,required_signoff_role" },
  );
  if (error) fail(`/pipelines/programs/${id}`, error.message);
  await refresh();
  done(`/pipelines/programs/${id}`, "Program sign-off requested");
}

export async function publishProgram(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/pipelines", "Only a Super Admin may publish programs");

  const id = text(form, "id");
  const { error } = await supabase
    .from("programs")
    .update({ status_content: "published" })
    .eq("id", id);
  if (error) fail(`/pipelines/programs/${id}`, error.message);
  await refresh();
  done(`/pipelines/programs/${id}`, "Program published");
}

export async function setPartnershipStatus(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/pipelines", "Only a Super Admin may set partnership status");

  const id = text(form, "id");
  if (form.get("confirm_partnership") !== "on") {
    fail(`/pipelines/programs/${id}`, "Confirm the partnership/licensing statement before saving");
  }
  const status = nullable(form, "partnership_status");
  const { error } = await supabase
    .from("programs")
    .update({
      partnership_status: status as TableUpdate<"programs">["partnership_status"],
      licensing_status: nullable(form, "licensing_status"),
      updated_by: user.id,
    })
    .eq("id", id);
  if (error) fail(`/pipelines/programs/${id}`, error.message);
  await refresh();
  done(`/pipelines/programs/${id}`, "Partnership status saved");
}

export async function addProgramMilestone(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/pipelines", "Only a Super Admin may manage milestones");

  const programId = text(form, "program_id");
  const { error } = await supabase.from("program_milestones").insert({
    program_id: programId,
    stage_key: text(form, "stage_key"),
    state: text(form, "state") as TableInsert<"program_milestones">["state"],
    event_date: nullable(form, "event_date"),
    title: nullable(form, "title"),
    description: nullable(form, "description"),
    status: (text(form, "status") || "draft") as TableInsert<"program_milestones">["status"],
    created_by: user.id,
    updated_by: user.id,
  });
  if (error) fail(`/pipelines/programs/${programId}`, error.message);
  await refresh();
  done(`/pipelines/programs/${programId}`, "Milestone added");
}

export async function addProgramLink(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/pipelines", "Only a Super Admin may manage program links");

  const programId = text(form, "program_id");
  const { error } = await supabase.from("program_links").insert({
    program_id: programId,
    link_type: text(form, "link_type") as TableInsert<"program_links">["link_type"],
    label: nullable(form, "label"),
    url: nullable(form, "url"),
    created_by: user.id,
    updated_by: user.id,
  });
  if (error) fail(`/pipelines/programs/${programId}`, error.message);
  await refresh();
  done(`/pipelines/programs/${programId}`, "Program link added");
}

export async function upsertProgramSeo(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role === "system_admin") fail("/pipelines", "System Admin cannot edit SEO");

  const programId = text(form, "program_id");
  const { error } = await supabase.from("seo_meta").upsert(
    {
      content_type: "programs",
      content_id: programId,
      title: nullable(form, "title"),
      description: nullable(form, "description"),
      canonical_path: nullable(form, "canonical_path"),
      noindex: checked(form, "noindex"),
      structured_data_reviewed: checked(form, "structured_data_reviewed"),
      created_by: user.id,
      updated_by: user.id,
    },
    { onConflict: "content_type,content_id" },
  );
  if (error) fail(`/pipelines/programs/${programId}`, error.message);
  await refresh();
  done(`/pipelines/programs/${programId}`, "Program SEO saved");
}

function jsonObject(form: FormData, key: string): Record<string, unknown> | null {
  const raw = text(form, key);
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function uuidList(form: FormData, key: string): string[] {
  return form
    .getAll(key)
    .filter((value): value is string => typeof value === "string" && value.length > 0);
}

export async function updateResearchHubSection(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role === "system_admin") fail("/research", "System Admin cannot edit research hub content");

  const id = text(form, "id");
  const content = jsonObject(form, "content");
  if (!id || content === null) fail("/research", "A valid JSON content object is required");

  const patch: TableUpdate<"research_hub_content"> = {
    content: content as TableUpdate<"research_hub_content">["content"],
    is_visible: checked(form, "is_visible"),
    display_order: number(form, "display_order"),
    updated_by: user.id,
  };

  const impactConfig = jsonObject(form, "impact_config");
  if (impactConfig === null) fail("/research", "Impact configuration must be a JSON object");
  if (text(form, "impact_config")) patch.impact_config = impactConfig as TableUpdate<"research_hub_content">["impact_config"];

  if (profile.role === "super_admin") {
    patch.status = (text(form, "status") || "draft") as TableUpdate<"research_hub_content">["status"];
    if (form.has("featured_institute_id")) {
      patch.featured_institute_id = nullable(form, "featured_institute_id");
    }
  } else {
    patch.status = text(form, "status") === "in_review" ? "in_review" : "draft";
  }

  const { error } = await supabase.from("research_hub_content").update(patch).eq("id", id);
  if (error) fail("/research", error.message);
  await refresh();
  done("/research", "Research hub section saved");
}

export async function updateResearchFeatured(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/research", "Only a Super Admin may change featured research");

  const id = text(form, "id");
  if (!id) fail("/research", "Featured content requires a hub section");
  const patch: TableUpdate<"research_hub_content"> = {
    featured_department_ids: uuidList(form, "featured_department_ids"),
    featured_laboratory_ids: uuidList(form, "featured_laboratory_ids"),
    featured_program_ids: uuidList(form, "featured_program_ids"),
    featured_project_ids: uuidList(form, "featured_project_ids"),
    featured_publication_ids: uuidList(form, "featured_publication_ids"),
    featured_researcher_ids: uuidList(form, "featured_researcher_ids"),
    updated_by: user.id,
  };
  const { error } = await supabase.from("research_hub_content").update(patch).eq("id", id);
  if (error) fail("/research", error.message);
  await refresh();
  done("/research", "Featured research saved");
}

export async function linkLaboratoryPlatform(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/research", "Only a Super Admin may link laboratories to platforms");

  const laboratoryId = text(form, "laboratory_id");
  const platformId = text(form, "platform_id");
  if (!laboratoryId || !platformId) fail("/research", "A laboratory and platform are required");

  const { error } = await supabase.from("laboratory_platforms").upsert(
    {
      laboratory_id: laboratoryId,
      platform_id: platformId,
      display_order: number(form, "display_order"),
      status: "published",
      created_by: user.id,
    },
    { onConflict: "laboratory_id,platform_id" },
  );
  if (error) fail("/research", error.message);

  await supabase
    .from("laboratories")
    .update({ platform_id: platformId, updated_by: user.id })
    .eq("id", laboratoryId)
    .is("platform_id", null);

  await refresh();
  done("/research", "Laboratory platform link saved");
}

export async function unlinkLaboratoryPlatform(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/research", "Only a Super Admin may unlink laboratories from platforms");

  const laboratoryId = text(form, "laboratory_id");
  const platformId = text(form, "platform_id");
  const { error } = await supabase
    .from("laboratory_platforms")
    .delete()
    .eq("laboratory_id", laboratoryId)
    .eq("platform_id", platformId);
  if (error) fail("/research", error.message);

  await supabase
    .from("laboratories")
    .update({ platform_id: null })
    .eq("id", laboratoryId)
    .eq("platform_id", platformId);

  await refresh();
  done("/research", "Laboratory platform link removed");
}

export async function refreshResearchImpact() {
  const { supabase, profile } = await requireAdmin();
  if (profile.role === "content_admin") fail("/research", "Only a Super Admin or System Admin may refresh research impact");
  const { error } = await supabase.rpc("refresh_research_impact");
  if (error) fail("/research", error.message);
  await refresh();
  done("/research", "Research impact refreshed");
}

export async function upsertResearchSeo(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role === "system_admin") fail("/research", "System Admin cannot edit SEO");

  const contentId = text(form, "content_id");
  const { error } = await supabase.from("seo_meta").upsert(
    {
      content_type: "research_hub",
      content_id: contentId,
      title: nullable(form, "title"),
      description: nullable(form, "description"),
      canonical_path: nullable(form, "canonical_path"),
      noindex: checked(form, "noindex"),
      created_by: user.id,
      updated_by: user.id,
    },
    { onConflict: "content_type,content_id" },
  );
  if (error) fail("/research", error.message);
  await refresh();
  done("/research", "Research hub SEO saved");
}

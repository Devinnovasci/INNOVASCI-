"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { TableInsert, TableUpdate } from "@innovasci/db";
import { requireAdmin } from "@/lib/auth";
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

function fail(message: string): never {
  redirect(`/media-insights?error=${encodeURIComponent(message)}`);
}

function done(message: string): never {
  redirect(`/media-insights?ok=${encodeURIComponent(message)}`);
}


async function missingContentApprovals(
  supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"],
  contentId: string,
  contentType: string,
): Promise<string | null> {
  const [{ data: matrix }, { data: approvals }] = await Promise.all([
    supabase.from("approval_matrix").select("required_scope").eq("content_type", contentType as never),
    supabase
      .from("publish_approvals")
      .select("required_scope,approved_by,status")
      .eq("content_type", "content_item")
      .eq("content_id", contentId)
      .eq("status", "approved"),
  ]);
  const required = matrix ?? [];
  if (required.length === 0) return "No approval matrix is configured for this content type";
  const approved = new Map(
    (approvals ?? [])
      .filter((row) => row.approved_by)
      .map((row) => [row.required_scope, row.approved_by as string]),
  );
  const missing = required.filter((row) => !approved.has(row.required_scope));
  if (missing.length > 0) {
    return `Publishing requires approved ${missing.map((row) => row.required_scope).join(", ")} sign-off`;
  }
  if (new Set(approved.values()).size < required.length) {
    return "Each approval scope needs a distinct approver";
  }
  return null;
}

async function refresh() {
  const paths = [
    "/",
    "/media-insights",
    "/media-insights/news",
    "/media-insights/insights",
    "/media-insights/blog",
    "/media-insights/publications",
    "/media-insights/coverage",
    "/media-insights/events",
    "/media-insights/press",
    "/media-insights/design-kit",
  ];
  for (const path of paths) revalidatePath(path);
  revalidateWebAfterResponse(["media", "nav", "research", "home", "platforms", "pipelines"], paths);
}

function jsonArray(form: FormData, key: string): unknown[] | null {
  const value = text(form, key);
  if (!value) return null;
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function tagList(form: FormData): string[] {
  return text(form, "tags")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 30);
}

export async function createMediaContent(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role === "system_admin") fail("System Admin cannot create content");

  const title = text(form, "title");
  const slug = text(form, "slug");
  const contentType = text(form, "content_type") as TableInsert<"content_items">["content_type"];
  if (!title || !slug || !contentType) fail("Title, slug and content type are required");

  const insert: TableInsert<"content_items"> = {
    content_type: contentType,
    title,
    slug,
    excerpt: nullable(form, "excerpt"),
    body: jsonArray(form, "body") as TableInsert<"content_items">["body"],
    category_id: nullable(form, "category_id"),
    tags: tagList(form),
    featured: checked(form, "featured"),
    seo_title: nullable(form, "seo_title"),
    seo_description: nullable(form, "seo_description"),
    status: "draft",
    created_by: user.id,
    updated_by: user.id,
  };
  if (profile.role === "super_admin") {
    const scheduled = nullable(form, "scheduled_for");
    insert.scheduled_for = scheduled ? new Date(scheduled).toISOString() : null;
  }

  const { error } = await supabase.from("content_items").insert(insert);
  if (error) fail(error.message);
  await refresh();
  done("Media content draft created");
}

export async function updateMediaContent(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role === "system_admin") fail("System Admin cannot edit content");

  const id = text(form, "id");
  const patch: TableUpdate<"content_items"> = {
    title: text(form, "title"),
    slug: text(form, "slug"),
    excerpt: nullable(form, "excerpt"),
    body: jsonArray(form, "body") as TableUpdate<"content_items">["body"],
    category_id: nullable(form, "category_id"),
    tags: tagList(form),
    featured: checked(form, "featured"),
    seo_title: nullable(form, "seo_title"),
    seo_description: nullable(form, "seo_description"),
    updated_by: user.id,
  };
  if (!patch.title || !patch.slug) fail("Title and slug are required");

  const requested = text(form, "status");
  if (profile.role === "super_admin") {
    if (requested === "published") fail("Request approvals, then use Publish");
    if (requested === "approved") {
      const contentType = text(form, "content_type");
      const missing = await missingContentApprovals(supabase, id, contentType);
      if (missing) fail(missing);
    }
    patch.status = requested as TableUpdate<"content_items">["status"];
    const scheduled = nullable(form, "scheduled_for");
    patch.scheduled_for = scheduled ? new Date(scheduled).toISOString() : null;
  } else if (requested === "draft" || requested === "in_review") {
    patch.status = requested;
  }

  const { error } = await supabase.from("content_items").update(patch).eq("id", id);
  if (error) fail(error.message);
  await refresh();
  done("Media content saved");
}

export async function requestMediaApprovals(form: FormData) {
  const { supabase, user } = await requireAdmin();
  const contentId = text(form, "content_id");
  const contentType = text(form, "content_type") as TableInsert<"approval_matrix">["content_type"];
  if (!contentId || !contentType) fail("Content item and content type are required");

  const { data: matrix, error: matrixError } = await supabase
    .from("approval_matrix")
    .select("required_scope")
    .eq("content_type", contentType);
  if (matrixError) fail(matrixError.message);
  if (!matrix || matrix.length === 0) fail("No approval matrix is configured for this type");

  await supabase
    .from("publish_approvals")
    .delete()
    .eq("content_type", "content_item")
    .eq("content_id", contentId)
    .eq("status", "pending");

  const { error } = await supabase.from("publish_approvals").insert(
    matrix.map((row) => ({
      content_type: "content_item",
      content_id: contentId,
      required_scope: row.required_scope,
      status: "pending" as const,
      requested_by: user.id,
    })),
  );
  if (error) fail(error.message);
  await refresh();
  done("Approvals requested");
}

export async function decideMediaApproval(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  const id = text(form, "id");
  const decision = text(form, "decision");
  const requiredScope = nullable(form, "required_scope");
  const requiredRole = nullable(form, "required_role");
  if (decision !== "approved" && decision !== "rejected") fail("Unknown decision");

  if (decision === "approved" && requiredScope) {
    const { data: scope } = await supabase
      .from("approval_scopes")
      .select("scope")
      .eq("user_id", user.id)
      .eq("scope", requiredScope)
      .maybeSingle();
    if (!scope) fail(`This approval needs the ${requiredScope} scope`);
  }
  if (decision === "approved" && !requiredScope && profile.role !== requiredRole) {
    fail(`This approval needs the ${requiredRole} role`);
  }

  const { error } = await supabase
    .from("publish_approvals")
    .update({
      status: decision,
      approved_by: decision === "approved" ? user.id : null,
      approved_at: decision === "approved" ? new Date().toISOString() : null,
      notes: nullable(form, "notes"),
    })
    .eq("id", id);
  if (error) fail(error.message);
  await refresh();
  done(`Approval ${decision}`);
}

export async function publishMediaContent(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin may publish");

  const id = text(form, "id");
  const contentType = text(form, "content_type");
  const missing = await missingContentApprovals(supabase, id, contentType);
  if (missing) fail(missing);
  const { error } = await supabase
    .from("content_items")
    .update({ status: "published", published_at: new Date().toISOString(), updated_by: user.id })
    .eq("id", id);
  if (error) fail(error.message);
  await refresh();
  done("Media content published");
}

export async function createMediaRelation(form: FormData) {
  const { supabase } = await requireAdmin();
  const contentItemId = text(form, "content_item_id");
  const targetType = text(form, "target_type") as TableInsert<"content_relations">["target_type"];
  const targetId = text(form, "target_id");
  if (!contentItemId || !targetType || !targetId) fail("Content item, target type and target are required");

  const { error } = await supabase.from("content_relations").insert({
    content_item_id: contentItemId,
    target_type: targetType,
    target_id: targetId,
  });
  if (error) fail(error.message);
  await refresh();
  done("Relationship added");
}

export async function deleteMediaRelation(form: FormData) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("content_relations").delete().eq("id", text(form, "id"));
  if (error) fail(error.message);
  await refresh();
  done("Relationship removed");
}

export async function upsertEventDetails(form: FormData) {
  const { supabase } = await requireAdmin();
  const contentItemId = text(form, "content_item_id");
  const startsAt = text(form, "starts_at");
  if (!contentItemId || !startsAt) fail("Content item and start date are required");

  const { error } = await supabase.from("event_items").upsert(
    {
      content_item_id: contentItemId,
      event_type: text(form, "event_type") || "conference",
      organizer: nullable(form, "organizer"),
      starts_at: new Date(startsAt).toISOString(),
      ends_at: nullable(form, "ends_at") ? new Date(text(form, "ends_at")).toISOString() : null,
      timezone: nullable(form, "timezone"),
      location: nullable(form, "location"),
      speakers: (jsonArray(form, "speakers") ?? []) as TableInsert<"event_items">["speakers"],
      registration_url: nullable(form, "registration_url"),
      recording_url: nullable(form, "recording_url"),
      slides_resources_url: nullable(form, "slides_resources_url"),
      event_status: (text(form, "event_status") || "upcoming") as TableInsert<"event_items">["event_status"],
    },
    { onConflict: "content_item_id" },
  );
  if (error) fail(error.message);
  await refresh();
  done("Event details saved");
}

export async function upsertCoverageDetails(form: FormData) {
  const { supabase } = await requireAdmin();
  const contentItemId = text(form, "content_item_id");
  const externalUrl = text(form, "external_url");
  if (!contentItemId || !externalUrl) fail("Content item and external URL are required");

  const { error } = await supabase.from("media_coverage_items").upsert(
    {
      content_item_id: contentItemId,
      source: text(form, "source"),
      publication_name: text(form, "publication_name"),
      coverage_type: (text(form, "coverage_type") || "news") as TableInsert<"media_coverage_items">["coverage_type"],
      external_url: externalUrl,
      related_topic: nullable(form, "related_topic"),
      summary: nullable(form, "summary"),
    },
    { onConflict: "content_item_id" },
  );
  if (error) fail(error.message);
  await refresh();
  done("Coverage details saved");
}

export async function createMediaAuthor(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role === "system_admin") fail("System Admin cannot create authors");
  const fullName = text(form, "full_name");
  if (!fullName) fail("Author name is required");

  const { error } = await supabase.from("authors").insert({
    full_name: fullName,
    role_title: nullable(form, "role_title"),
    bio: nullable(form, "bio"),
    researcher_id: nullable(form, "researcher_id"),
    status: profile.role === "super_admin" && text(form, "status") === "published" ? "published" : "draft",
    created_by: user.id,
    updated_by: user.id,
  });
  if (error) fail(error.message);
  await refresh();
  done("Author created");
}

export async function updateMediaAuthorStatus(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin may publish authors");
  const { error } = await supabase
    .from("authors")
    .update({ status: text(form, "status") as TableUpdate<"authors">["status"], updated_by: user.id })
    .eq("id", text(form, "id"));
  if (error) fail(error.message);
  await refresh();
  done("Author status saved");
}

export async function createMediaCategory(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin may manage categories");
  const slug = text(form, "slug");
  const name = text(form, "name");
  if (!slug || !name) fail("Category slug and name are required");

  const { error } = await supabase.from("content_categories").insert({
    slug,
    name,
    description: nullable(form, "description"),
    content_type: nullable(form, "content_type") as TableInsert<"content_categories">["content_type"],
    show_in_menu: checked(form, "show_in_menu"),
    display_order: number(form, "display_order"),
    status: (text(form, "status") || "draft") as TableInsert<"content_categories">["status"],
  });
  if (error) fail(error.message);
  await refresh();
  done("Media category created");
}

export async function updateMediaCategoryStatus(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin may manage categories");
  const { error } = await supabase
    .from("content_categories")
    .update({ status: text(form, "status") as TableUpdate<"content_categories">["status"] })
    .eq("id", text(form, "id"));
  if (error) fail(error.message);
  await refresh();
  done("Media category status saved");
}

export async function grantApprovalScope(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin may grant approval scopes");
  const userId = text(form, "user_id");
  const scope = text(form, "scope");
  if (!userId || !scope) fail("User and scope are required");

  const { error } = await supabase.from("approval_scopes").upsert(
    { user_id: userId, scope, granted_by: user.id, granted_at: new Date().toISOString() },
    { onConflict: "user_id,scope" },
  );
  if (error) fail(error.message);
  await refresh();
  done("Approval scope granted");
}

export async function savePublicationPresentation(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role === "system_admin") fail("System Admin cannot edit media presentations");
  const publicationId = text(form, "publication_id");
  if (!publicationId) fail("Publication is required");

  const { data: existing } = await supabase
    .from("publication_media_presentation")
    .select("id")
    .eq("publication_id", publicationId)
    .maybeSingle();

  const payload = {
    publication_id: publicationId,
    featured: checked(form, "featured"),
    media_facing_summary: nullable(form, "media_facing_summary"),
    status: (text(form, "status") === "in_review" ? "in_review" : "draft") as TableInsert<"publication_media_presentation">["status"],
    updated_by: user.id,
  };
  const { error } = existing
    ? await supabase.from("publication_media_presentation").update(payload).eq("id", existing.id)
    : await supabase.from("publication_media_presentation").insert({ ...payload, created_by: user.id });
  if (error) fail(error.message);
  await refresh();
  done("Publication media presentation saved");
}

export async function requestPublicationVerification(form: FormData) {
  const { supabase, user } = await requireAdmin();
  const presentationId = text(form, "presentation_id");
  if (!presentationId) fail("Presentation is required");
  await supabase
    .from("publish_approvals")
    .delete()
    .eq("content_type", "publication_media_presentation")
    .eq("content_id", presentationId)
    .eq("status", "pending");
  const { error } = await supabase.from("publish_approvals").insert({
    content_type: "publication_media_presentation",
    content_id: presentationId,
    required_scope: "metadata_verification",
    status: "pending",
    requested_by: user.id,
  });
  if (error) fail(error.message);
  await refresh();
  done("Metadata verification requested");
}

export async function publishPublicationPresentation(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin may publish");
  const id = text(form, "id");
  const { data: approval } = await supabase
    .from("publish_approvals")
    .select("id")
    .eq("content_type", "publication_media_presentation")
    .eq("content_id", id)
    .eq("required_scope", "metadata_verification")
    .eq("status", "approved")
    .maybeSingle();
  if (!approval) fail("Metadata verification approval is required before publishing");
  const { error } = await supabase
    .from("publication_media_presentation")
    .update({ status: "published", updated_by: user.id })
    .eq("id", id);
  if (error) fail(error.message);
  await refresh();
  done("Publication media presentation published");
}

export async function attachPressFile(form: FormData) {
  const { supabase } = await requireAdmin();
  const contentItemId = text(form, "content_item_id");
  const fileId = text(form, "file_id");
  if (!contentItemId || !fileId) fail("Content item and file are required");

  const { error } = await supabase.from("press_resource_files").upsert(
    {
      content_item_id: contentItemId,
      kit: text(form, "kit") || "press",
      file_id: fileId,
      group_label: nullable(form, "group_label"),
      display_order: number(form, "display_order"),
    },
    { onConflict: "content_item_id" },
  );
  if (error) fail(error.message);
  await refresh();
  done("Press or design file attached");
}

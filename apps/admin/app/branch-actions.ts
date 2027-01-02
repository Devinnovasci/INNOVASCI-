"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { TableInsert, TableUpdate } from "@innovasci/db";
import { requireAdmin } from "@/lib/auth";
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

function focusAreas(form: FormData): string[] {
  return text(form, "key_focus")
    .split(/[\n,]/)
    .map((value) => value.trim())
    .filter(Boolean)
    .slice(0, 20);
}

function fail(path: string, message: string): never {
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

function done(path: string, message: string): never {
  redirect(`${path}?ok=${encodeURIComponent(message)}`);
}

const BRANCH_PUBLIC_PATHS = [
  "/branches",
  "/research/iird",
  "/pharmaceuticals",
  "/technology/smart-agriculture-food-safety",
  "/technology/ai-scientific-technologies",
];

async function refresh() {
  revalidatePath("/branches");
  revalidateWebAfterResponse(["branches", "nav", "home", "platforms"], [...BRANCH_PUBLIC_PATHS, "/", "/platforms"]);
}

async function refreshBranchPages() {
  revalidatePath("/", "layout");
  revalidateWebAfterResponse(["branches", "nav", "home", "platforms"], [...BRANCH_PUBLIC_PATHS, "/", "/platforms"]);
}

export async function createBranchCategory(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/branches", "Only a Super Admin may manage branch categories");

  const slug = text(form, "slug");
  const name = text(form, "name");
  if (!slug || !name) fail("/branches", "Slug and name are required");

  const insert: TableInsert<"branch_categories"> = {
    slug,
    name,
    tagline: nullable(form, "tagline"),
    description: nullable(form, "description"),
    display_order: number(form, "display_order"),
    is_visible: checked(form, "is_visible"),
    status: (text(form, "status") || "draft") as TableInsert<"branch_categories">["status"],
  };
  const { error } = await supabase.from("branch_categories").insert(insert);
  if (error) fail("/branches", error.message);
  await refresh();
  done("/branches", "Branch category created");
}

export async function updateBranchCategory(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/branches", "Only a Super Admin may manage branch categories");

  const id = text(form, "id");
  const patch: TableUpdate<"branch_categories"> = {
    name: text(form, "name"),
    tagline: nullable(form, "tagline"),
    description: nullable(form, "description"),
    display_order: number(form, "display_order"),
    is_visible: checked(form, "is_visible"),
    status: text(form, "status") as TableUpdate<"branch_categories">["status"],
  };
  if (!patch.name) fail("/branches", "Category name is required");
  const { error } = await supabase.from("branch_categories").update(patch).eq("id", id);
  if (error) fail("/branches", error.message);
  await refresh();
  done("/branches", "Branch category saved");
}

export async function createBranch(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/branches", "Only a Super Admin may create branch entities");

  const name = text(form, "name");
  const slug = text(form, "slug");
  const categoryId = text(form, "category_id");
  const destination = text(form, "destination_type");
  const internalRoute = nullable(form, "internal_route");
  const externalUrl = nullable(form, "external_url");
  if (!name || !slug || !categoryId) fail("/branches", "Name, slug and category are required");
  const launchStatus = text(form, "launch_status") || "launching_soon";
  if (destination === "INTERNAL" && !internalRoute) fail("/branches", "Internal entities need a route");
  if (destination === "EXTERNAL" && launchStatus === "live" && (!externalUrl || !externalUrl.startsWith("https://"))) {
    fail("/branches", "A live external entity needs an HTTPS URL");
  }
  if (externalUrl && !externalUrl.startsWith("https://")) fail("/branches", "External URLs must use HTTPS");

  const insert: TableInsert<"branches"> = {
    name,
    slug,
    short_name: nullable(form, "short_name"),
    category_id: categoryId,
    entity_type: (text(form, "entity_type") || "BRANCH") as TableInsert<"branches">["entity_type"],
    destination_type: destination as TableInsert<"branches">["destination_type"],
    internal_route: destination === "INTERNAL" ? internalRoute : null,
    external_url: destination === "EXTERNAL" ? externalUrl : null,
    launch_behavior: (text(form, "launch_behavior") || "same_tab") as TableInsert<"branches">["launch_behavior"],
    launch_status: (destination === "EXTERNAL" ? launchStatus : "live") as TableInsert<"branches">["launch_status"],
    launch_date: destination === "EXTERNAL" ? nullable(form, "launch_date") : null,
    display_order: number(form, "display_order"),
    is_visible: checked(form, "is_visible"),
    featured: checked(form, "featured"),
    status: (text(form, "status") || "draft") as TableInsert<"branches">["status"],
    created_by: user.id,
    updated_by: user.id,
  };
  const { data, error } = await supabase.from("branches").insert(insert).select("id").single();
  if (error) fail("/branches", error.message);
  await refresh();
  done(`/branches/${data.id}`, "Branch created");
}

export async function updateBranch(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role === "system_admin") fail("/branches", "System Admin cannot edit branch content");

  const id = text(form, "id");
  const existing = await supabase.from("branches").select("external_url").eq("id", id).maybeSingle();
  const patch: TableUpdate<"branches"> = {
    name: text(form, "name"),
    short_name: nullable(form, "short_name"),
    tagline: nullable(form, "tagline"),
    short_description: nullable(form, "short_description"),
    long_description: nullable(form, "long_description"),
    key_focus: focusAreas(form),
    cta_label: nullable(form, "cta_label"),
    logo_id: nullable(form, "logo_id"),
    thumbnail_id: nullable(form, "thumbnail_id"),
    updated_by: user.id,
  };
  if (!patch.name) fail(`/branches/${id}`, "Name is required");

  if (profile.role === "super_admin") {
    const destination = text(form, "destination_type");
    const internalRoute = nullable(form, "internal_route");
    const externalUrl = nullable(form, "external_url");
    const launchStatus = text(form, "launch_status") || "launching_soon";
    if (destination === "INTERNAL" && !internalRoute) fail(`/branches/${id}`, "Internal entities need a route");
    if (destination === "EXTERNAL" && launchStatus === "live" && (!externalUrl || !externalUrl.startsWith("https://"))) {
      fail(`/branches/${id}`, "A live external entity needs an HTTPS URL");
    }
    if (externalUrl && !externalUrl.startsWith("https://")) fail(`/branches/${id}`, "External URLs must use HTTPS");
    patch.category_id = nullable(form, "category_id");
    patch.entity_type = text(form, "entity_type") as TableUpdate<"branches">["entity_type"];
    patch.destination_type = destination as TableUpdate<"branches">["destination_type"];
    patch.internal_route = destination === "INTERNAL" ? internalRoute : null;
    patch.external_url = destination === "EXTERNAL" ? externalUrl : null;
    patch.launch_behavior = text(form, "launch_behavior") as TableUpdate<"branches">["launch_behavior"];
    patch.launch_status = (destination === "EXTERNAL" ? launchStatus : "live") as TableUpdate<"branches">["launch_status"];
    patch.launch_date = destination === "EXTERNAL" ? nullable(form, "launch_date") : null;
    patch.featured = checked(form, "featured");
    patch.display_order = number(form, "display_order");
    patch.is_visible = checked(form, "is_visible");
    patch.status = text(form, "status") as TableUpdate<"branches">["status"];
    patch.route_override = checked(form, "route_override");
    patch.route_override_reason = nullable(form, "route_override_reason");
    patch.external_url_confirmed = checked(form, "external_url_confirmed");
    patch.external_url_confirmed_reason = nullable(form, "external_url_confirmed_reason");
    if (existing.data?.external_url !== externalUrl) {
      patch.external_url_ok = null;
      patch.external_url_checked_at = null;
    }
  } else {
    const requested = text(form, "status");
    if (requested === "draft" || requested === "in_review") patch.status = requested;
  }

  const { error } = await supabase.from("branches").update(patch).eq("id", id);
  if (error) fail(`/branches/${id}`, error.message);
  await refresh();
  done(`/branches/${id}`, "Branch saved");
}

export async function addBranchMedia(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role === "system_admin") fail("/branches", "System Admin cannot edit branch media");

  const branchId = text(form, "branch_id");
  const mediaId = text(form, "media_id");
  if (!branchId || !mediaId) fail(`/branches/${branchId}`, "Choose a media asset");

  const insert: TableInsert<"branch_media"> = {
    branch_id: branchId,
    media_id: mediaId,
    kind: (text(form, "kind") || "gallery") as TableInsert<"branch_media">["kind"],
    display_order: number(form, "display_order"),
    created_by: profile.id,
  };
  const { error } = await supabase.from("branch_media").insert(insert);
  if (error) fail(`/branches/${branchId}`, error.message);
  await refresh();
  done(`/branches/${branchId}`, "Branch media added");
}

export async function removeBranchMedia(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role === "system_admin") fail("/branches", "System Admin cannot edit branch media");

  const branchId = text(form, "branch_id");
  const mediaId = text(form, "id");
  const { error } = await supabase.from("branch_media").delete().eq("id", mediaId);
  if (error) fail(`/branches/${branchId}`, error.message);
  await refresh();
  done(`/branches/${branchId}`, "Branch media removed");
}

export async function upsertBranchSeo(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role === "system_admin") fail("/branches", "System Admin cannot edit branch SEO");

  const id = text(form, "branch_id");
  const { error } = await supabase.from("seo_meta").upsert(
    {
      content_type: "branches",
      content_id: id,
      title: nullable(form, "title"),
      description: nullable(form, "description"),
      canonical_path: nullable(form, "canonical_path"),
      noindex: checked(form, "noindex"),
      updated_by: user.id,
      created_by: user.id,
    },
    { onConflict: "content_type,content_id" },
  );
  if (error) fail(`/branches/${id}`, error.message);
  await refresh();
  done(`/branches/${id}`, "Branch SEO saved");
}

export async function validateBranchExternalUrl(form: FormData) {
  const { profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/branches", "Only a Super Admin may validate external URLs");

  const id = text(form, "id");
  const supabase = await createServerSupabase();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  if (!session || !url || !key) fail(`/branches/${id}`, "A signed-in session is required");

  try {
    const response = await fetch(`${url.replace(/\/$/, "")}/functions/v1/check-external-url`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${session.access_token}`,
        apikey: key,
        "content-type": "application/json",
      },
      body: JSON.stringify({ branchId: id }),
    });
    const result = (await response.json()) as { ok?: boolean; error?: string };
    if (!response.ok) fail(`/branches/${id}`, result.error ?? "URL validation failed");
    await refresh();
    done(`/branches/${id}`, result.ok ? "External URL is reachable" : "External URL is not reachable");
  } catch {
    fail(`/branches/${id}`, "External URL validation is unavailable");
  }
}

export async function createBranchPage(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role === "system_admin") fail("/branches", "System Admin cannot create branch pages");

  const branchId = text(form, "branch_id");
  const title = text(form, "title");
  const route = text(form, "route").replace(/\/+$/, "");
  if (!branchId || !title || !route) fail(`/branches/${branchId}/content`, "Title and route are required");

  const branch = await supabase.from("branches").select("internal_route").eq("id", branchId).maybeSingle();
  const base = branch.data?.internal_route;
  if (!base) fail(`/branches/${branchId}/content`, "This branch has no internal route");
  if (route !== base && !route.startsWith(`${base}/`)) {
    fail(`/branches/${branchId}/content`, "The route must live under this branch");
  }

  const slug = route.replace(/^\//, "").replace(/\//g, "-");
  const insert: TableInsert<"pages"> = {
    slug,
    route,
    title,
    status: "draft",
    is_visible: true,
    created_by: user.id,
  };
  const { error } = await supabase.from("pages").insert(insert);
  if (error) fail(`/branches/${branchId}/content`, error.message);
  await refreshBranchPages();
  done(`/branches/${branchId}/content`, "Branch page created as a draft");
}

export async function updateBranchPage(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role === "system_admin") fail("/branches", "System Admin cannot edit branch pages");

  const branchId = text(form, "branch_id");
  const id = text(form, "id");
  const requested = text(form, "status");
  const status =
    profile.role === "super_admin" ? requested : requested === "in_review" ? "in_review" : "draft";
  const patch: TableUpdate<"pages"> = {
    title: text(form, "title"),
    is_visible: checked(form, "is_visible"),
    status: status as TableUpdate<"pages">["status"],
    updated_by: user.id,
  };
  if (!patch.title) fail(`/branches/${branchId}/content`, "Page title is required");
  const { error } = await supabase.from("pages").update(patch).eq("id", id);
  if (error) fail(`/branches/${branchId}/content`, error.message);
  await refreshBranchPages();
  done(`/branches/${branchId}/content`, "Branch page saved");
}

export async function createBranchNavItem(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/branches", "Only a Super Admin may manage branch navigation");

  const branchId = text(form, "branch_id");
  const route = text(form, "route");
  const label = text(form, "label");
  if (!branchId || !route || !label) fail(`/branches/${branchId}/content`, "Route and label are required");

  const insert: TableInsert<"branch_nav_items"> = {
    branch_id: branchId,
    route,
    label,
    group_label: nullable(form, "group_label"),
    display_order: number(form, "display_order"),
    is_visible: checked(form, "is_visible"),
    status: "draft",
    created_by: user.id,
  };
  const { error } = await supabase.from("branch_nav_items").insert(insert);
  if (error) fail(`/branches/${branchId}/content`, error.message);
  await refreshBranchPages();
  done(`/branches/${branchId}/content`, "Navigation item created as a draft");
}

export async function updateBranchNavItem(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/branches", "Only a Super Admin may manage branch navigation");

  const branchId = text(form, "branch_id");
  const id = text(form, "id");
  const patch: TableUpdate<"branch_nav_items"> = {
    label: text(form, "label"),
    group_label: nullable(form, "group_label"),
    display_order: number(form, "display_order"),
    is_visible: checked(form, "is_visible"),
    status: text(form, "status") as TableUpdate<"branch_nav_items">["status"],
    updated_by: user.id,
  };
  if (!patch.label) fail(`/branches/${branchId}/content`, "Navigation label is required");
  const { error } = await supabase.from("branch_nav_items").update(patch).eq("id", id);
  if (error) fail(`/branches/${branchId}/content`, error.message);
  await refreshBranchPages();
  done(`/branches/${branchId}/content`, "Navigation item saved");
}

export async function deleteBranchNavItem(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/branches", "Only a Super Admin may manage branch navigation");
  const branchId = text(form, "branch_id");
  const id = text(form, "id");
  const { error } = await supabase.from("branch_nav_items").delete().eq("id", id);
  if (error) fail(`/branches/${branchId}/content`, error.message);
  await refreshBranchPages();
  done(`/branches/${branchId}/content`, "Navigation item removed");
}

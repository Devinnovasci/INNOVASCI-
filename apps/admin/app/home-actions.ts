"use server";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";

type LooseClient = { from: (table: string) => any };

const HOME_TABLES = new Set(["home_teasers", "footer_groups", "footer_links"]);
const FEATURED_TYPES = new Set([
  "research_project",
  "publication",
  "benchmark",
  "media_item",
  "collaboration",
  "program",
]);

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
  redirect(`/home?error=${encodeURIComponent(message)}`);
}

function done(message: string): never {
  redirect(`/home?ok=${encodeURIComponent(message)}`);
}

async function refresh() {
  revalidatePath("/");
  revalidatePath("/home");
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) return;
  try {
    await fetch(`${base}/api/revalidate`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-revalidate-secret": secret },
      body: JSON.stringify({ tags: ["home", "nav", "footer"], paths: ["/"] }),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    // Local revalidation already cleared the admin render cache.
  }
}

function contentStatus(form: FormData, role: string): string {
  const status = text(form, "status") || "draft";
  if (role !== "super_admin" && status !== "draft" && status !== "in_review") {
    fail("Content Admin may save drafts or submit for review only");
  }
  return status;
}

function jsonObject(raw: string, label: string): Record<string, unknown> {
  if (!raw) return {};
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) fail(`${label} must be a JSON object`);
    return value as Record<string, unknown>;
  } catch {
    fail(`${label} must be valid JSON`);
  }
}

export async function saveHomeSection(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role === "system_admin") fail("System Admin cannot edit Home copy");

  const id = text(form, "id");
  if (!id) fail("Home section is missing");
  const data = jsonObject(text(form, "data"), "Section data");
  const status = contentStatus(form, profile.role);
  const client = supabase as unknown as LooseClient;
  const { data: rows, error } = await client
    .from("page_sections")
    .update({ data, status, updated_by: profile.id })
    .eq("id", id)
    .select("id");
  if (error) fail(error.message);
  if (!rows?.length) fail("You do not have permission to change this section");
  await refresh();
  done("Home section saved");
}

export async function saveHomeTeaser(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role === "system_admin") fail("System Admin cannot edit Home copy");

  const id = text(form, "id");
  const sectionType = text(form, "section_type");
  if (!id || !sectionType) fail("Home teaser is missing");
  const payload: Record<string, unknown> = {
    headline: nullable(form, "headline"),
    subheadline: nullable(form, "subheadline"),
    cta_label: nullable(form, "cta_label"),
    cta_route: nullable(form, "cta_route"),
    item_limit: Math.min(6, Math.max(1, number(form, "item_limit", 3))),
    selection_mode: text(form, "selection_mode") || "latest",
    status: contentStatus(form, profile.role),
    updated_by: profile.id,
  };
  const client = supabase as unknown as LooseClient;
  const { data: rows, error } = await client
    .from("home_teasers")
    .update(payload)
    .eq("id", id)
    .select("id");
  if (error) fail(error.message);
  if (!rows?.length) fail("You do not have permission to change this teaser");
  await refresh();
  done("Home teaser saved");
}

export async function saveFooterGroup(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role === "system_admin") fail("System Admin cannot edit Home footer copy");

  const id = text(form, "id");
  const payload: Record<string, unknown> = {
    title: text(form, "title"),
    position: number(form, "position", 1),
    is_visible: checked(form, "is_visible"),
    status: contentStatus(form, profile.role),
    updated_by: profile.id,
  };
  if (!payload.title) fail("Footer group title is required");
  const client = supabase as unknown as LooseClient;
  const result = id
    ? await client.from("footer_groups").update(payload).eq("id", id).select("id")
    : await client.from("footer_groups").insert(payload).select("id").single();
  if (result.error) fail(result.error.message);
  await refresh();
  done(id ? "Footer group saved" : "Footer group created");
}

export async function deleteFooterGroup(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin may delete footer groups");
  const id = text(form, "id");
  if (!id) fail("Footer group is missing");
  const client = supabase as unknown as LooseClient;
  const { error } = await client.from("footer_groups").delete().eq("id", id);
  if (error) fail(error.message);
  await refresh();
  done("Footer group deleted");
}

export async function saveFooterLink(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role === "system_admin") fail("System Admin cannot edit Home footer links");

  const id = text(form, "id");
  const groupId = text(form, "group_id");
  const route = nullable(form, "route");
  const refTable = nullable(form, "ref_table");
  const refId = nullable(form, "ref_id");
  if (!groupId) fail("Footer group is missing");
  if (!route && !refId) fail("A footer link needs a route or a referenced record");
  const payload: Record<string, unknown> = {
    group_id: groupId,
    label: text(form, "label"),
    route,
    ref_table: refTable,
    ref_id: refId,
    position: number(form, "position", 1),
    is_visible: checked(form, "is_visible"),
  };
  if (!payload.label) fail("Footer link label is required");
  const client = supabase as unknown as LooseClient;
  const result = id
    ? await client.from("footer_links").update(payload).eq("id", id).select("id")
    : await client.from("footer_links").insert(payload).select("id").single();
  if (result.error) fail(result.error.message);
  await refresh();
  done(id ? "Footer link saved" : "Footer link created");
}

export async function deleteFooterLink(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin may delete footer links");
  const id = text(form, "id");
  if (!id) fail("Footer link is missing");
  const client = supabase as unknown as LooseClient;
  const { error } = await client.from("footer_links").delete().eq("id", id);
  if (error) fail(error.message);
  await refresh();
  done("Footer link deleted");
}

export async function saveFeaturedItem(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role === "system_admin") fail("System Admin cannot choose featured items");

  const teaserId = text(form, "teaser_id");
  const contentType = text(form, "content_type");
  const contentId = text(form, "content_id");
  if (!teaserId || !contentType || !contentId) fail("Teaser, content type and content id are required");
  if (!FEATURED_TYPES.has(contentType)) fail("Unknown featured content type");
  const client = supabase as unknown as LooseClient;
  const { error } = await client.from("home_featured_items").insert({
    teaser_id: teaserId,
    content_type: contentType,
    content_id: contentId,
    position: number(form, "position", 1),
  });
  if (error) fail(error.message);
  await refresh();
  done("Featured item added");
}

export async function deleteFeaturedItem(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role === "system_admin") fail("System Admin cannot change featured items");
  const id = text(form, "id");
  if (!id) fail("Featured item is missing");
  const client = supabase as unknown as LooseClient;
  const { error } = await client.from("home_featured_items").delete().eq("id", id);
  if (error) fail(error.message);
  await refresh();
  done("Featured item removed");
}

export async function saveNavVisibility(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin may hide navigation items");
  const id = text(form, "id");
  if (!id) fail("Navigation item is missing");
  const client = supabase as unknown as LooseClient;
  const { data: rows, error } = await client
    .from("nav_items")
    .update({ is_visible: checked(form, "is_visible"), updated_by: profile.id })
    .eq("id", id)
    .select("id");
  if (error) fail(error.message);
  if (!rows?.length) fail("Navigation item was not found");
  await refresh();
  done("Navigation visibility saved");
}

export async function saveMetricSource(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin may edit metric sources");
  const key = text(form, "key");
  if (!key) fail("Metric source key is required");
  const client = supabase as unknown as LooseClient;
  const { error } = await client
    .from("home_metric_sources")
    .upsert({ key, rpc_name: text(form, "rpc_name"), is_enabled: checked(form, "is_enabled") });
  if (error) fail(error.message);
  await refresh();
  done("Metric source saved");
}

export async function restoreHomeRevision(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin may restore Home revisions");
  const table = text(form, "table");
  const id = text(form, "id");
  const revisionId = text(form, "revision_id");
  if (!HOME_TABLES.has(table) || !id) fail("Unknown Home revision");
  const client = supabase as unknown as LooseClient;
  let query = client
    .from("content_revisions")
    .select("snapshot")
    .eq("content_type", table)
    .eq("content_id", id);
  query = revisionId
    ? query.eq("id", revisionId)
    : query.order("created_at", { ascending: false }).range(1, 1);
  const { data: revisionRows, error: readError } = await query;
  if (readError) fail(readError.message);
  const revision = revisionRows?.[0];
  if (!revision?.snapshot) fail("No previous revision snapshot found");
  const snapshot = revision.snapshot as Record<string, unknown>;
  const allowed = table === "footer_links"
    ? ["group_id", "label", "route", "ref_table", "ref_id", "position", "is_visible"]
    : table === "footer_groups"
      ? ["title", "position", "is_visible", "status"]
      : ["headline", "subheadline", "cta_label", "cta_route", "item_limit", "selection_mode", "status"];
  const payload = Object.fromEntries(allowed.filter((key) => key in snapshot).map((key) => [key, snapshot[key]]));
  const { error } = await client.from(table).update(payload).eq("id", id);
  if (error) fail(error.message);
  await refresh();
  done("Home revision restored");
}

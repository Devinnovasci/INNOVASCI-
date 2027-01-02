"use server";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { redirect } from "next/navigation";
import { validateAboutContent } from "@innovasci/db/about-content";
import { fromDateTimeLocalValue } from "@innovasci/db/datetime";
import { requireAdmin } from "@/lib/auth";
import { checkPubliclyVisible, type PublicVisibility } from "@/lib/public-visibility";
import { revalidateWeb, type RevalidationResult } from "@/lib/web-service";

type Row = Record<string, any>;
type LooseClient = { from: (table: string) => any };

const CONTENT_TABLES = new Set([
  "about_values",
  "about_milestones",
  "about_people",
  "about_presence",
  "about_impact_metrics",
  "about_leadership",
  "about_menu_items",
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

function timestamp(form: FormData, key: string): string | null {
  return fromDateTimeLocalValue(text(form, key));
}

function fail(path: string, message: string): never {
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

function done(path: string, message: string): never {
  redirect(`${path}?ok=${encodeURIComponent(message)}`);
}

function warn(path: string, message: string): never {
  redirect(`${path}?warn=${encodeURIComponent(message)}`);
}

/**
 * A write is only "done" once the public site can see it. Draft-only saves skip
 * the public round trip; anything that can change public output reports the
 * cache refresh and the anonymous read-back.
 */
type Delivery = { revalidation: RevalidationResult | null; visibility: PublicVisibility | null };

function finish(path: string, saved: string, delivery: Delivery): never {
  const problems: string[] = [];
  if (delivery.visibility && !delivery.visibility.visible) {
    problems.push(`not visible on the public site (${delivery.visibility.reason})`);
  }
  if (delivery.revalidation && !delivery.revalidation.ok) {
    problems.push(`public cache not refreshed: ${delivery.revalidation.detail}`);
  }
  if (problems.length > 0) warn(path, `${saved}, but ${problems.join(". ")}`);
  done(path, saved);
}

const ABOUT_PATHS = [
  "/about",
  "/about/mission",
  "/about/story",
  "/about/values",
  "/about/organization",
  "/about/leadership",
  "/about/team",
  "/about/science",
  "/about/presence",
  "/about/impact",
];

/**
 * The public pages are a separate deployment, so `revalidatePath` in this app
 * cannot reach them; `revalidateWeb` is the only path that clears their cache.
 * A draft-only save changes nothing public and skips the round trip.
 */
async function refresh(publiclyVisible: boolean): Promise<RevalidationResult | null> {
  if (!publiclyVisible) return null;
  return revalidateWeb(["about", "nav", "home"], [...ABOUT_PATHS, "/"]);
}

function mediaHost(): string | null {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!raw) return null;
  try {
    return new URL(raw).host;
  } catch {
    return null;
  }
}

function jsonValue(form: FormData, key: string, fallback: unknown): unknown {
  const raw = text(form, key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    fail("/about", `${key} must be valid JSON`);
  }
}

function fieldValue(form: FormData, name: string): unknown {
  const kind = text(form, `kind_${name}`) || "text";
  const raw = form.get(`f_${name}`);
  if (kind === "checkbox") return raw === "on" || raw === "true";
  const value = typeof raw === "string" ? raw.trim() : "";
  if (kind === "number") {
    if (value === "") return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  if (kind === "list") {
    return value === "" ? [] : value.split(/[\n,]/).map((item) => item.trim()).filter(Boolean);
  }
  if (kind === "json") {
    if (value === "") return [];
    try {
      return JSON.parse(value);
    } catch {
      fail("/about", `${name} must be valid JSON`);
    }
  }
  return value === "" ? null : value;
}

function payloadFrom(form: FormData): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  for (const key of form.keys()) {
    if (!key.startsWith("f_")) continue;
    const name = key.slice(2);
    if (!/^[a-z][a-z0-9_]*$/.test(name)) continue;
    payload[name] = fieldValue(form, name);
  }
  return payload;
}

export async function saveAboutSection(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role === "system_admin") fail("/about", "System Admin cannot edit About content");

  const id = text(form, "id");
  const pageId = text(form, "page_id");
  const status = text(form, "status") || "draft";
  const sectionType = text(form, "section_type");
  if (!pageId || !sectionType) fail("/about", "Page and section type are required");
  if (profile.role !== "super_admin" && status !== "draft" && status !== "in_review") {
    fail("/about", "Content Admin may save drafts or submit for review only");
  }
  if (profile.role !== "super_admin" && sectionType === "custom_embed") {
    fail("/about", "Custom HTML/Embed sections are Super Admin only");
  }

  const content = jsonValue(form, "content", {});
  if (!content || typeof content !== "object" || Array.isArray(content)) {
    fail("/about", "Section content must be a JSON object");
  }
  const validation = validateAboutContent(sectionType, content, { mediaHost: mediaHost() });
  if (!validation.ok) fail("/about", validation.errors.join("; "));

  const payload: Record<string, unknown> = {
    page_id: pageId,
    section_type: sectionType,
    title: nullable(form, "title"),
    subtitle: nullable(form, "subtitle"),
    content,
    display_order: number(form, "display_order"),
    is_visible: checked(form, "is_visible"),
    is_featured: checked(form, "is_featured"),
    audience: text(form, "audience") || "public",
    publish_at: timestamp(form, "publish_at"),
    unpublish_at: timestamp(form, "unpublish_at"),
    status,
    updated_by: user.id,
  };

  const client = supabase as unknown as LooseClient;
  const result = id
    ? await client.from("about_sections").update(payload).eq("id", id).select("id,status,updated_at")
    : await client
        .from("about_sections")
        .insert({ ...payload, created_by: user.id })
        .select("id,status,updated_at")
        .single();
  if (result.error) fail("/about", result.error.message);
  if (id && !result.data?.length) fail("/about", "You do not have permission to change this section");

  const written = (Array.isArray(result.data) ? result.data[0] : result.data) as Row | undefined;
  if (!written?.id) fail("/about", "The About section was not written back; nothing was saved");
  if (String(written.status) !== status) {
    fail("/about", `The About section is still "${String(written.status)}", not "${status}". Nothing was published.`);
  }

  const intendedPublic = status === "published" && payload.audience === "public";
  // Independent checks: the anon read-back and the cache refresh run together
  // so a publish does not wait for the two of them in sequence.
  const [visibility, revalidation] = await Promise.all([
    intendedPublic ? checkPubliclyVisible("about_sections", String(written.id), client) : Promise.resolve(null),
    refresh(intendedPublic),
  ]);
  finish("/about", id ? "About section saved" : "About section created", { visibility, revalidation });
}

export async function saveAboutRecord(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role === "system_admin") fail("/about", "System Admin cannot edit About content");

  const table = text(form, "table");
  const id = text(form, "id");
  if (!CONTENT_TABLES.has(table)) fail("/about", "Unknown About record table");
  if (table === "about_menu_items" && profile.role !== "super_admin") {
    fail("/about", "Only a Super Admin may edit About navigation");
  }

  const payload = payloadFrom(form);
  if (table !== "about_leadership" && table !== "about_menu_items") {
    const status = text(form, "status") || "draft";
    if (profile.role !== "super_admin" && status !== "draft" && status !== "in_review") {
      fail("/about", "Content Admin may save drafts or submit for review only");
    }
    payload.status = status;
  }
  const audited = new Set([
    "about_values",
    "about_milestones",
    "about_people",
    "about_presence",
    "about_impact_metrics",
  ]);
  if (audited.has(table)) payload.updated_by = user.id;

  const client = supabase as unknown as LooseClient;
  const result = id
    ? await client.from(table).update(payload).eq("id", id).select("id")
    : await client
        .from(table)
        .insert({ ...payload, ...(audited.has(table) ? { created_by: user.id } : {}) })
        .select("id")
        .single();
  if (result.error) fail("/about", result.error.message);
  if (id && !result.data?.length) fail("/about", "You do not have permission to change this record");

  const written = (Array.isArray(result.data) ? result.data[0] : result.data) as Row | undefined;
  if (!written?.id) fail("/about", "The About record was not written back; nothing was saved");

  const publishable = table !== "about_menu_items" && payload.status === "published";
  const [visibility, revalidation] = await Promise.all([
    publishable ? checkPubliclyVisible(table, String(written.id), client) : Promise.resolve(null),
    refresh(publishable),
  ]);
  finish("/about", id ? "About record saved" : "About record created", { visibility, revalidation });
}

export async function deleteAboutRecord(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/about", "Only a Super Admin may delete About records");
  const table = text(form, "table");
  const id = text(form, "id");
  if (!CONTENT_TABLES.has(table) || !id) fail("/about", "Unknown About record");
  const client = supabase as unknown as LooseClient;
  const { error } = await client.from(table).delete().eq("id", id);
  if (error) fail("/about", error.message);
  const revalidation = await refresh(true);
  finish("/about", "About record deleted", { visibility: null, revalidation });
}

export async function saveAboutSeo(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/about", "Only a Super Admin may edit About SEO");
  const pageId = text(form, "page_id");
  if (!pageId) fail("/about", "About page is missing");

  const payload: Record<string, unknown> = {
    content_type: "about",
    content_id: pageId,
    title: nullable(form, "title"),
    description: nullable(form, "description"),
    canonical_path: nullable(form, "canonical_path") || "/about",
    json_ld: jsonValue(form, "json_ld", null),
    noindex: checked(form, "noindex"),
    updated_by: user.id,
  };

  const client = supabase as unknown as LooseClient;
  const existing = await client.from("seo_meta").select("id").eq("content_type", "about").eq("content_id", pageId).limit(1);
  if (existing.error) fail("/about", existing.error.message);
  const result = existing.data?.[0]?.id
    ? await client.from("seo_meta").update(payload).eq("id", existing.data[0].id)
    : await client.from("seo_meta").insert({ ...payload, created_by: user.id }).select("id").single();
  if (result.error) fail("/about", result.error.message);
  const revalidation = await refresh(true);
  finish("/about", "About SEO saved", { visibility: null, revalidation });
}

export async function restoreAboutRevision(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/about", "Only a Super Admin may restore a revision");
  const revisionId = text(form, "revision_id");
  if (!revisionId) fail("/about", "Unknown revision");

  const client = supabase as unknown as LooseClient;
  const revision = await client
    .from("content_revisions")
    .select("snapshot")
    .eq("id", revisionId)
    .eq("content_type", "about_sections")
    .maybeSingle();
  if (revision.error) fail("/about", revision.error.message);
  const snapshot = revision.data?.snapshot;
  if (!snapshot || typeof snapshot !== "object") fail("/about", "Revision snapshot is missing");

  const row = snapshot as Record<string, unknown>;
  if (!row.id) fail("/about", "Revision is not an About section");
  const restored = await client.from("about_sections").update({
    title: row.title ?? null,
    subtitle: row.subtitle ?? null,
    content: row.content ?? {},
    status: "draft",
    updated_by: user.id,
  }).eq("id", row.id).select("id");
  if (restored.error) fail("/about", restored.error.message);
  if (!restored.data?.length) fail("/about", "The About section no longer exists");
  const revalidation = await refresh(true);
  finish("/about", "Revision restored as a new draft version", { visibility: null, revalidation });
}

export async function saveAboutSettings(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/about", "Only a Super Admin may edit About settings");
  const hosts = jsonValue(form, "embed_hosts", []);
  if (!Array.isArray(hosts) || hosts.some((host) => typeof host !== "string")) {
    fail("/about", "Embed hosts must be a JSON array of host names");
  }
  const client = supabase as unknown as LooseClient;
  const { error } = await client.from("about_settings").upsert(
    { key: "embed_hosts", value: hosts },
    { onConflict: "key" },
  );
  if (error) fail("/about", error.message);
  const revalidation = await refresh(true);
  finish("/about", "About settings saved", { visibility: null, revalidation });
}

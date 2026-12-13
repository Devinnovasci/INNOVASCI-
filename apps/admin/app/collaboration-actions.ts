"use server";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createServiceClient } from "@innovasci/db/service";
import { requireAdmin } from "@/lib/auth";

type LooseClient = { from: (table: string) => any; storage: any };

const PATH = "/collaborations";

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

function json(form: FormData, key: string, fallback: unknown): unknown {
  const raw = text(form, key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    fail(`${key} must be valid JSON`);
  }
}

function fail(message: string): never {
  redirect(`${PATH}?error=${encodeURIComponent(message)}`);
}

function done(message: string): never {
  redirect(`${PATH}?ok=${encodeURIComponent(message)}`);
}

async function refresh() {
  for (const path of ["/collaborations", "/collaborations/partners", "/collaborations/areas", "/collaborations/projects", "/collaborations/case-studies", "/collaborations/partner-with-us"]) revalidatePath(path);
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) return;
  try {
    await fetch(`${base}/api/revalidate`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-revalidate-secret": secret },
      body: JSON.stringify({ tags: ["collaborations", "nav"], paths: ["/collaborations", "/collaborations/partners", "/collaborations/areas", "/collaborations/projects", "/collaborations/case-studies"] }),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    // Local revalidation still clears the admin render cache.
  }
}

function contentRole(role: string) {
  if (role !== "super_admin" && role !== "content_admin") fail("This action needs a content role");
}

export async function savePartnerType(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can manage partner types");
  const id = text(form, "id");
  const payload = {
    name: text(form, "name"),
    slug: text(form, "slug"),
    description: nullable(form, "description"),
    display_order: number(form, "display_order"),
  };
  if (!payload.name || !payload.slug) fail("Name and slug are required");
  const client = supabase as unknown as LooseClient;
  const result = id ? await client.from("partner_types").update(payload).eq("id", id) : await client.from("partner_types").insert(payload);
  if (result.error) fail(result.error.message);
  await refresh();
  done(id ? "Partner type updated" : "Partner type created");
}

export async function saveCollaborationModel(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can manage collaboration models");
  const id = text(form, "id");
  const payload = {
    name: text(form, "name"),
    slug: text(form, "slug"),
    description: nullable(form, "description"),
    display_order: number(form, "display_order"),
  };
  if (!payload.name || !payload.slug) fail("Name and slug are required");
  const client = supabase as unknown as LooseClient;
  const result = id ? await client.from("collaboration_models").update(payload).eq("id", id) : await client.from("collaboration_models").insert(payload);
  if (result.error) fail(result.error.message);
  await refresh();
  done(id ? "Collaboration model updated" : "Collaboration model created");
}

export async function saveCollaborationArea(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can manage collaboration areas");
  const id = text(form, "id");
  const payload = {
    name: text(form, "name"),
    slug: text(form, "slug"),
    description: nullable(form, "description"),
    display_order: number(form, "display_order"),
  };
  if (!payload.name || !payload.slug) fail("Name and slug are required");
  const client = supabase as unknown as LooseClient;
  const result = id ? await client.from("collaboration_areas").update(payload).eq("id", id) : await client.from("collaboration_areas").insert(payload);
  if (result.error) fail(result.error.message);
  await refresh();
  done(id ? "Collaboration area updated" : "Collaboration area created");
}

export async function savePartner(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  contentRole(profile.role);
  const id = text(form, "id");
  const status = text(form, "status") || "draft";
  if (profile.role !== "super_admin" && !["draft", "in_review"].includes(status)) fail("Content Admin may save drafts or submit for review only");
  const payload = {
    name: text(form, "name"),
    slug: text(form, "slug"),
    acronym: nullable(form, "acronym"),
    partner_type_id: text(form, "partner_type_id"),
    short_description: nullable(form, "short_description"),
    long_description: json(form, "long_description", null),
    website: nullable(form, "website"),
    country: nullable(form, "country"),
    destination_type: text(form, "destination_type") || "internal",
    partner_status: text(form, "partner_status") || "prospect",
    visibility: text(form, "visibility") || "internal_only",
    relationship_verified: checked(form, "relationship_verified"),
    disclosure_approved: checked(form, "disclosure_approved"),
    description_accurate: checked(form, "description_accurate"),
    featured: checked(form, "featured"),
    display_order: number(form, "display_order"),
    status,
    seo_title: nullable(form, "seo_title"),
    seo_description: nullable(form, "seo_description"),
    updated_by: user.id,
  };
  if (!payload.name || !payload.slug || !payload.partner_type_id) fail("Name, slug and partner type are required");
  if (profile.role !== "super_admin") {
    payload.visibility = "internal_only";
    payload.partner_status = "prospect";
  }
  const client = supabase as unknown as LooseClient;
  const result = id
    ? await client.from("partners").update(payload).eq("id", id).select("id").single()
    : await client.from("partners").insert({ ...payload, created_by: user.id }).select("id").single();
  if (result.error) fail(result.error.message);
  await refresh();
  done(id ? "Partner saved" : "Partner created");
}

export async function saveCollaboration(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  contentRole(profile.role);
  const id = text(form, "id");
  const status = text(form, "status") || "draft";
  if (profile.role !== "super_admin" && !["draft", "in_review"].includes(status)) fail("Content Admin may save drafts or submit for review only");
  const payload = {
    title: text(form, "title"),
    slug: text(form, "slug"),
    partner_id: text(form, "partner_id"),
    collaboration_model_id: text(form, "collaboration_model_id"),
    collaboration_area_id: nullable(form, "collaboration_area_id"),
    description: nullable(form, "description"),
    objective: text(form, "objective"),
    related_research_id: nullable(form, "related_research_id"),
    related_pipeline_id: nullable(form, "related_pipeline_id"),
    collaboration_status: text(form, "collaboration_status") || "proposed",
    start_date: nullable(form, "start_date"),
    end_date: nullable(form, "end_date"),
    visibility: text(form, "visibility") || "internal_only",
    featured: checked(form, "featured"),
    status,
    updated_by: user.id,
  };
  if (!payload.title || !payload.slug || !payload.partner_id || !payload.collaboration_model_id || !payload.objective) fail("Title, slug, partner, model and objective are required");
  if (profile.role !== "super_admin") payload.visibility = "internal_only";
  const client = supabase as unknown as LooseClient;
  const result = id
    ? await client.from("collaborations").update(payload).eq("id", id).select("id").single()
    : await client.from("collaborations").insert({ ...payload, created_by: user.id }).select("id").single();
  if (result.error) fail(result.error.message);
  await refresh();
  done(id ? "Collaboration saved" : "Collaboration created");
}

export async function saveProject(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  contentRole(profile.role);
  const id = text(form, "id");
  const status = text(form, "status") || "draft";
  if (profile.role !== "super_admin" && !["draft", "in_review"].includes(status)) fail("Content Admin may save drafts or submit for review only");
  const payload = {
    collaboration_id: text(form, "collaboration_id"),
    title: text(form, "title"),
    slug: text(form, "slug"),
    objective: nullable(form, "objective"),
    scientific_domain_id: nullable(form, "scientific_domain_id"),
    collaboration_model_id: nullable(form, "collaboration_model_id"),
    related_branch_id: nullable(form, "related_branch_id"),
    related_platform_id: nullable(form, "related_platform_id"),
    start_date: nullable(form, "start_date"),
    project_status: text(form, "project_status") || "upcoming",
    outputs: json(form, "outputs", null),
    visibility: text(form, "visibility") || "internal_only",
    status,
    updated_by: user.id,
  };
  if (!payload.collaboration_id || !payload.title || !payload.slug) fail("Collaboration, title and slug are required");
  if (profile.role !== "super_admin") payload.visibility = "internal_only";
  const client = supabase as unknown as LooseClient;
  const result = id
    ? await client.from("collaboration_projects").update(payload).eq("id", id).select("id").single()
    : await client.from("collaboration_projects").insert({ ...payload, created_by: user.id }).select("id").single();
  if (result.error) fail(result.error.message);
  await refresh();
  done(id ? "Project saved" : "Project created");
}

export async function saveCaseStudy(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  contentRole(profile.role);
  const id = text(form, "id");
  const status = text(form, "status") || "draft";
  if (profile.role !== "super_admin" && !["draft", "in_review"].includes(status)) fail("Content Admin may save drafts or submit for review only");
  const payload = {
    title: text(form, "title"),
    slug: text(form, "slug"),
    partner_id: text(form, "partner_id"),
    collaboration_id: nullable(form, "collaboration_id"),
    challenge: json(form, "challenge", null),
    collaboration: json(form, "collaboration", null),
    approach: json(form, "approach", null),
    technology_science: json(form, "technology_science", null),
    outcome: json(form, "outcome", null),
    impact: json(form, "impact", null),
    confidentiality_reviewed_by: profile.role === "super_admin" ? user.id : null,
    visibility: text(form, "visibility") || "internal_only",
    status,
    seo_title: nullable(form, "seo_title"),
    seo_description: nullable(form, "seo_description"),
    updated_by: user.id,
  };
  if (!payload.title || !payload.slug || !payload.partner_id) fail("Title, slug and partner are required");
  if (profile.role !== "super_admin") payload.visibility = "internal_only";
  const client = supabase as unknown as LooseClient;
  const result = id
    ? await client.from("case_studies").update(payload).eq("id", id).select("id").single()
    : await client.from("case_studies").insert({ ...payload, created_by: user.id }).select("id").single();
  if (result.error) fail(result.error.message);
  await refresh();
  done(id ? "Case study saved" : "Case study created");
}

export async function saveTimelineEvent(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  contentRole(profile.role);
  const payload = {
    partner_id: text(form, "partner_id"),
    collaboration_id: nullable(form, "collaboration_id"),
    event_type: text(form, "event_type") || "initial_engagement",
    event_date: text(form, "event_date"),
    description: nullable(form, "description"),
    is_public: profile.role === "super_admin" && checked(form, "is_public"),
    updated_by: user.id,
  };
  if (!payload.partner_id || !payload.event_date) fail("Partner and event date are required");
  const client = supabase as unknown as LooseClient;
  const id = text(form, "id");
  const result = id ? await client.from("partnership_timeline_events").update(payload).eq("id", id) : await client.from("partnership_timeline_events").insert({ ...payload, created_by: user.id });
  if (result.error) fail(result.error.message);
  await refresh();
  done("Timeline event saved");
}

async function scanStoredDocument(path: string): Promise<string> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return "pending";
  try {
    const response = await fetch(`${url.replace(/\/$/, "")}/functions/v1/scan-upload`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      body: JSON.stringify({ path }),
      signal: AbortSignal.timeout(30000),
    });
    const body = (await response.json().catch(() => ({}))) as { clean?: boolean; reason?: string };
    if (response.ok && body.clean === true) return "clean";
    if (response.status === 422) return "infected";
    return "failed";
  } catch {
    return "failed";
  }
}

export async function uploadPartnerDocument(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can upload partnership documents");
  const fileValue = form.get("file");
  const file = fileValue && typeof fileValue === "object" && "arrayBuffer" in fileValue ? (fileValue as File) : null;
  if (!file) fail("A document file is required");
  if (file.size > 25 * 1024 * 1024 || !["application/pdf", "image/png", "image/jpeg", "image/webp"].includes(file.type)) fail("Unsupported document type or size");
  const partnerId = nullable(form, "partner_id");
  const collaborationId = nullable(form, "collaboration_id");
  if (!partnerId && !collaborationId) fail("A partner or collaboration is required");
  const path = `partnerships/${crypto.randomUUID()}/${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const storage = createServiceClient();
  const upload = await storage.storage.from("private-documents").upload(path, await file.arrayBuffer(), { contentType: file.type, upsert: false });
  if (upload.error) fail(upload.error.message);
  const client = supabase as unknown as LooseClient;
  const result = await client.from("partnership_documents").insert({
    partner_id: partnerId,
    collaboration_id: collaborationId,
    document_type: text(form, "document_type") || "project_document",
    title: text(form, "title") || file.name,
    storage_path: path,
    visibility: "internal_only",
    scan_status: "pending",
    uploaded_by: user.id,
  });
  if (result.error) fail(result.error.message);
  const scanStatus = await scanStoredDocument(path);
  if (scanStatus !== "pending") await client.from("partnership_documents").update({ scan_status: scanStatus }).eq("storage_path", path);
  done("Document uploaded and scanned");
}

export async function setDocumentScan(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can change scan status");
  const id = text(form, "id");
  const scan = text(form, "scan_status");
  if (!id || !["pending", "clean", "infected", "failed"].includes(scan)) fail("Document and scan status are required");
  const client = supabase as unknown as LooseClient;
  const result = await client.from("partnership_documents").update({ scan_status: scan }).eq("id", id);
  if (result.error) fail(result.error.message);
  done("Document scan status saved");
}

export async function setDocumentVisibility(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can change document visibility");
  const id = text(form, "id");
  const visibility = text(form, "visibility");
  if (!id || !["internal_only", "public", "unlisted"].includes(visibility)) fail("Document and visibility are required");
  const client = supabase as unknown as LooseClient;
  const result = await client.from("partnership_documents").update({ visibility, visibility_changed_by: user.id, visibility_changed_at: new Date().toISOString() }).eq("id", id);
  if (result.error) fail(result.error.message);
  done("Document visibility saved");
}

export async function triageApplication(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "content_admin" && profile.role !== "super_admin") fail("This action needs a triage role");
  const id = text(form, "id");
  const workflow = text(form, "workflow_status");
  if (!id || !["admin_review", "qualification"].includes(workflow)) fail("Content Admin can triage only to admin review or qualification");
  const client = supabase as unknown as LooseClient;
  const result = await client.from("partnership_applications").update({ workflow_status: workflow, internal_notes: nullable(form, "internal_notes"), assigned_to: user.id }).eq("id", id);
  if (result.error) fail(result.error.message);
  done("Application triaged");
}

export async function decideApplication(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can decide an application");
  const id = text(form, "id");
  const workflow = text(form, "workflow_status");
  if (!id || !["internal_routing", "team_review", "discussion", "approved", "declined", "on_hold"].includes(workflow)) fail("Invalid application decision");
  const client = supabase as unknown as LooseClient;
  const result = await client.from("partnership_applications").update({ workflow_status: workflow, resulting_partner_id: nullable(form, "resulting_partner_id"), internal_notes: nullable(form, "internal_notes") }).eq("id", id);
  if (result.error) fail(result.error.message);
  done("Application decision saved");
}

export async function approveForPublication(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can approve publication");
  const contentType = text(form, "content_type");
  const contentId = text(form, "content_id");
  if (!contentType || !contentId) fail("Content type and ID are required");
  const client = supabase as unknown as LooseClient;
  const result = await client.from("publish_approvals").upsert({
    content_type: contentType,
    content_id: contentId,
    required_signoff_role: "super_admin",
    status: "approved",
    requested_by: null,
    approved_by: user.id,
    approved_at: new Date().toISOString(),
    notes: text(form, "notes") || "Approved in CoMS",
  }, { onConflict: "content_type,content_id,required_signoff_role" });
  if (result.error) fail(result.error.message);
  await refresh();
  done("Publication approval recorded");
}

async function setPublishState(table: string, id: string, status: string, message: string) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can change publication state");
  const client = supabase as unknown as LooseClient;
  const payload: Record<string, unknown> = { status, updated_by: user.id };
  if (status === "published") payload.archived_at = null;
  if (status === "archived") payload.archived_at = new Date().toISOString();
  const result = await client.from(table).update(payload).eq("id", id);
  if (result.error) fail(result.error.message);
  await refresh();
  done(message);
}

export async function publishPartner(form: FormData) { await setPublishState("partners", text(form, "id"), "published", "Partner published"); }
export async function unpublishPartner(form: FormData) { await setPublishState("partners", text(form, "id"), "draft", "Partner unpublished"); }
export async function archivePartner(form: FormData) { await setPublishState("partners", text(form, "id"), "archived", "Partner archived"); }
export async function publishCollaboration(form: FormData) { await setPublishState("collaborations", text(form, "id"), "published", "Collaboration published"); }
export async function unpublishCollaboration(form: FormData) { await setPublishState("collaborations", text(form, "id"), "draft", "Collaboration unpublished"); }
export async function publishProject(form: FormData) { await setPublishState("collaboration_projects", text(form, "id"), "published", "Project published"); }
export async function unpublishProject(form: FormData) { await setPublishState("collaboration_projects", text(form, "id"), "draft", "Project unpublished"); }
export async function publishCaseStudy(form: FormData) { await setPublishState("case_studies", text(form, "id"), "published", "Case study published"); }
export async function unpublishCaseStudy(form: FormData) { await setPublishState("case_studies", text(form, "id"), "draft", "Case study unpublished"); }

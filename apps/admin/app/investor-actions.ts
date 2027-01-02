"use server";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { revalidateWebAfterResponse } from "@/lib/web-service";

type LooseClient = { from: (table: string) => any; storage: any };
const PATH = "/investors";

function text(form: FormData, key: string): string { const value = form.get(key); return typeof value === "string" ? value.trim() : ""; }
function nullable(form: FormData, key: string): string | null { const value = text(form, key); return value === "" ? null : value; }
function number(form: FormData, key: string, fallback = 0): number { const parsed = Number.parseInt(text(form, key), 10); return Number.isFinite(parsed) ? parsed : fallback; }
function checked(form: FormData, key: string): boolean { return form.get(key) === "on" || form.get(key) === "true"; }
function json(form: FormData, key: string): unknown { const raw = text(form, key); if (!raw) return null; try { return JSON.parse(raw); } catch { fail(`${key} must be valid JSON`); } }
function fail(message: string): never { redirect(`${PATH}?error=${encodeURIComponent(message)}`); }
function done(message: string): never { redirect(`${PATH}?ok=${encodeURIComponent(message)}`); }
async function refresh() {
  const paths = ["/investors", "/investors/announcements", "/investors/reports-presentations", "/investors/contact", "/investors/data-room"];
  for (const path of paths) revalidatePath(path);
  revalidateWebAfterResponse(["investors", "nav", "home"], [...paths, "/"]);
}

async function approval(client: LooseClient, contentType: string, contentId: string, userId: string) {
  const result = await client.from("publish_approvals").upsert({ content_type: contentType, content_id: contentId, required_signoff_role: "super_admin", status: "approved", approved_by: userId, approved_at: new Date().toISOString(), notes: "Approved in IRMS" }, { onConflict: "content_type,content_id,required_signoff_role" });
  if (result.error) fail(result.error.message);
}

export async function approveInvestorContent(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can approve publication");
  await approval(supabase as unknown as LooseClient, text(form, "content_type"), text(form, "content_id"), user.id);
  await refresh();
  done("Publication approval recorded");
}

export async function saveInvestorContent(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin" && profile.role !== "content_admin") fail("This action needs a content role");
  const id = text(form, "id");
  const payload = { group_key: text(form, "group_key"), section_key: text(form, "section_key"), title: text(form, "title"), body: json(form, "body"), display_order: number(form, "display_order"), status: text(form, "status") || "draft", seo_title: nullable(form, "seo_title"), seo_description: nullable(form, "seo_description") };
  if (!payload.group_key || !payload.section_key || !payload.title) fail("Group, section key and title are required");
  const client = supabase as unknown as LooseClient;
  const result = id ? await client.from("investor_content").update(payload).eq("id", id) : await client.from("investor_content").insert(payload);
  if (result.error) fail(result.error.message);
  await refresh();
  done(id ? "Investor content updated" : "Investor content created");
}

export async function setInvestorPublication(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can change publication state");
  const table = text(form, "table");
  const id = text(form, "id");
  const publish = text(form, "action") === "publish";
  if (!["investor_content", "announcements", "report_presentations", "corporate_documents", "funding_rounds"].includes(table)) fail("Unsupported content type");
  if (publish) await approval(supabase as unknown as LooseClient, table, id, user.id);
  const payload: Record<string, unknown> = table === "funding_rounds" ? { content_status: publish ? "published" : "draft", public_visibility: publish } : table === "report_presentations" || table === "corporate_documents" ? { status: publish ? "published" : "draft", document_status: publish ? "published" : "draft" } : { status: publish ? "published" : "draft" };
  const result = await (supabase as unknown as LooseClient).from(table).update(payload).eq("id", id);
  if (result.error) fail(result.error.message);
  await refresh();
  done(publish ? "Content published" : "Content unpublished");
}

export async function saveAnnouncement(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin" && profile.role !== "content_admin") fail("This action needs a content role");
  const id = text(form, "id");
  const payload = { slug: text(form, "slug"), title: text(form, "title"), category: text(form, "category"), summary: nullable(form, "summary"), full_content: json(form, "full_content"), publication_date: nullable(form, "publication_date"), scheduled_at: nullable(form, "scheduled_at"), featured: checked(form, "featured"), status: text(form, "status") || "draft", seo_title: nullable(form, "seo_title"), seo_description: nullable(form, "seo_description") };
  if (!payload.slug || !payload.title) fail("Slug and title are required");
  const result = id ? await (supabase as unknown as LooseClient).from("announcements").update(payload).eq("id", id) : await (supabase as unknown as LooseClient).from("announcements").insert(payload);
  if (result.error) fail(result.error.message);
  await refresh();
  done(id ? "Announcement updated" : "Announcement created");
}

export async function saveInvestorDocument(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin" && profile.role !== "content_admin") fail("This action needs a content role");
  const id = text(form, "id");
  const table = text(form, "table");
  if (!["report_presentations", "corporate_documents"].includes(table)) fail("Unsupported document type");
  const typeField = table === "report_presentations" ? "type" : "doc_type";
  const payload: Record<string, unknown> = { title: text(form, "title"), slug: text(form, "slug"), [typeField]: text(form, "document_type"), storage_path: nullable(form, "storage_path"), external_url: nullable(form, "external_url"), published_at: nullable(form, "published_at"), document_status: text(form, "document_status") || "draft", status: text(form, "status") || "draft", scan_status: text(form, "scan_status") || "pending" };
  if (!payload.title || !payload.slug) fail("Title and slug are required");
  const result = id ? await (supabase as unknown as LooseClient).from(table).update(payload).eq("id", id) : await (supabase as unknown as LooseClient).from(table).insert(payload);
  if (result.error) fail(result.error.message);
  await refresh();
  done(id ? "Document updated" : "Document created");
}

export async function saveFundingRound(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can manage funding rounds");
  const id = text(form, "id");
  const payload = { round_name: text(form, "round_name"), round_type: nullable(form, "round_type"), target_amount: text(form, "target_amount") ? Number(text(form, "target_amount")) : null, amount_raised: text(form, "amount_raised") ? Number(text(form, "amount_raised")) : null, currency: nullable(form, "currency"), round_date: nullable(form, "round_date"), lead_investor: nullable(form, "lead_investor"), participating_investors: text(form, "participating_investors").split(",").map((item) => item.trim()).filter(Boolean), status: text(form, "status") || "planned", use_of_funds: json(form, "use_of_funds"), public_visibility: checked(form, "public_visibility"), content_status: text(form, "content_status") || "draft" };
  if (!payload.round_name) fail("Round name is required");
  const result = id ? await (supabase as unknown as LooseClient).from("funding_rounds").update(payload).eq("id", id) : await (supabase as unknown as LooseClient).from("funding_rounds").insert(payload);
  if (result.error) fail(result.error.message);
  await refresh();
  done(id ? "Funding round updated" : "Funding round created");
}

export async function toggleInvestorGate(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can enable gated sections");
  const result = await (supabase as unknown as LooseClient).from("future_gated_sections").update({ enabled: checked(form, "enabled"), justification: nullable(form, "justification"), milestone_evidence: nullable(form, "milestone_evidence"), enabled_by: checked(form, "enabled") ? (await requireAdmin()).user.id : null, enabled_at: checked(form, "enabled") ? new Date().toISOString() : null }).eq("section_key", text(form, "section_key"));
  if (result.error) fail(result.error.message);
  await refresh();
  done("Gated section updated");
}

export async function decideDataRoomRequest(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can decide data-room access");
  const id = text(form, "id");
  const decision = text(form, "decision");
  if (!["approved", "denied", "revoked"].includes(decision)) fail("Unsupported decision");
  const payload: Record<string, unknown> = { status: decision, decision_note: nullable(form, "decision_note") };
  if (decision === "approved") Object.assign(payload, { approved_by: user.id, approved_at: new Date().toISOString(), approved_tier: number(form, "approved_tier", 1), expires_at: new Date(Date.now() + number(form, "days", 30) * 86400000).toISOString(), nda_required: checked(form, "nda_required"), nda_signed: checked(form, "nda_signed"), revoked_by: null, revoked_at: null });
  if (decision === "revoked") Object.assign(payload, { revoked_by: user.id, revoked_at: new Date().toISOString() });
  const result = await (supabase as unknown as LooseClient).from("data_room_access_requests").update(payload).eq("id", id);
  if (result.error) fail(result.error.message);
  await (supabase as unknown as LooseClient).from("data_room_access_log").insert({ request_id: id, actor_user_id: user.id, action: decision === "approved" ? "approve" : decision === "denied" ? "deny" : "revoke" });
  await refresh();
  done(`Data-room request ${decision}`);
}

export async function uploadDataRoomDocument(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can upload data-room documents");
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) fail("A file is required");
  const endpoint = process.env.SCAN_UPLOAD_URL;
  if (!endpoint) fail("File scanning is not configured; the file was not stored");
  const body = new FormData(); body.set("file", file);
  const scan = await fetch(endpoint, { method: "POST", headers: process.env.SCAN_UPLOAD_TOKEN ? { authorization: `Bearer ${process.env.SCAN_UPLOAD_TOKEN}` } : undefined, body, signal: AbortSignal.timeout(15000) });
  if (!scan.ok) fail("File scanning failed; the file was not stored");
  const scanResult = await scan.json() as { status?: string; clean?: boolean };
  if (scanResult.status !== "clean" && scanResult.clean !== true) fail("File did not pass scanning");
  const client = supabase as unknown as LooseClient;
  const path = `investor-data-room/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const upload = await client.storage.from("data-room").upload(path, await file.arrayBuffer(), { contentType: file.type, upsert: false });
  if (upload.error) fail(upload.error.message);
  const result = await client.from("data_room_documents").insert({ category: text(form, "category"), title: text(form, "title"), storage_path: path, confidentiality_tier: number(form, "confidentiality_tier", 1), document_status: text(form, "document_status") || "draft", scan_status: "clean", uploaded_by: user.id });
  if (result.error) fail(result.error.message);
  await refresh();
  done("Data-room document uploaded");
}

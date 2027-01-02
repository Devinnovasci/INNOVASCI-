"use server";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { revalidateWebAfterResponse } from "@/lib/web-service";

type LooseClient = { from: (table: string) => any; rpc: (name: string, args?: Record<string, unknown>) => any };
const PATH = "/contact";

function text(form: FormData, key: string): string { const value = form.get(key); return typeof value === "string" ? value.trim() : ""; }
function nullable(form: FormData, key: string): string | null { const value = text(form, key); return value === "" ? null : value; }
function number(form: FormData, key: string, fallback = 0): number { const parsed = Number.parseInt(text(form, key), 10); return Number.isFinite(parsed) ? parsed : fallback; }
function checked(form: FormData, key: string): boolean { return form.get(key) === "on" || form.get(key) === "true"; }
function fail(message: string): never { redirect(`${PATH}?error=${encodeURIComponent(message)}`); }
function done(message: string): never { redirect(`${PATH}?ok=${encodeURIComponent(message)}`); }
async function refresh() {
  const paths = ["/contact", "/contact?category=general"];
  for (const path of paths) revalidatePath(path);
  revalidateWebAfterResponse(["contact", "nav", "home"], ["/contact", "/"]);
}

export async function saveContactCategory(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can manage contact categories");
  const id = text(form, "id");
  const payload = { slug: text(form, "slug"), name: text(form, "name"), description: nullable(form, "description"), form_variant: text(form, "form_variant"), redirect_href: nullable(form, "redirect_href"), route_id: nullable(form, "route_id"), priority: text(form, "priority"), required_function_key: nullable(form, "required_function_key"), show_as_card: checked(form, "show_as_card"), active: checked(form, "active"), display_order: number(form, "display_order"), status: text(form, "status") || "draft" };
  if (!payload.slug || !payload.name) fail("Slug and name are required");
  if (payload.form_variant === "redirect" && !payload.redirect_href) fail("Redirect categories need an internal redirect path");
  const result = id ? await (supabase as unknown as LooseClient).from("contact_categories").update(payload).eq("id", id) : await (supabase as unknown as LooseClient).from("contact_categories").insert(payload);
  if (result.error) fail(result.error.message);
  await refresh();
  done(id ? "Category updated" : "Category created");
}

export async function saveContactRoute(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can manage routes");
  const id = text(form, "id");
  const payload = { route_key: text(form, "route_key"), label: text(form, "label"), label_public: checked(form, "label_public"), destination_email: nullable(form, "destination_email"), cc_emails: text(form, "cc_emails").split(",").map((item) => item.trim()).filter(Boolean), default_priority: text(form, "default_priority") || "normal", is_default: checked(form, "is_default"), is_active: checked(form, "is_active"), display_order: number(form, "display_order"), status: text(form, "status") || "draft", department_id: nullable(form, "department_id") };
  if (!payload.route_key || !payload.label) fail("Route key and label are required");
  if (id) {
    const existing = await (supabase as unknown as LooseClient).from("contact_routes").select("status,destination_email,cc_emails").eq("id", id).maybeSingle();
    if (existing.data?.status === "published" && (existing.data.destination_email !== payload.destination_email || JSON.stringify(existing.data.cc_emails ?? []) !== JSON.stringify(payload.cc_emails))) {
      const approval = await (supabase as unknown as LooseClient).from("publish_approvals").upsert({ content_type: "contact_route", content_id: id, required_signoff_role: "super_admin", status: "approved", approved_by: user.id, approved_at: new Date().toISOString(), notes: "Route change approved in ConMS" }, { onConflict: "content_type,content_id,required_signoff_role" });
      if (approval.error) fail(approval.error.message);
    }
  }
  const result = id ? await (supabase as unknown as LooseClient).from("contact_routes").update(payload).eq("id", id) : await (supabase as unknown as LooseClient).from("contact_routes").insert(payload);
  if (result.error) fail(result.error.message);
  await refresh();
  done(id ? "Route updated" : "Route created");
}

export async function saveContactField(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can manage fields");
  const id = text(form, "id");
  const payload = { category_id: text(form, "category_id"), field_key: text(form, "field_key"), label: text(form, "label"), required: checked(form, "required"), enabled: checked(form, "enabled"), position: number(form, "position") };
  if (!payload.category_id || !payload.field_key || !payload.label) fail("Category, field key and label are required");
  const result = id ? await (supabase as unknown as LooseClient).from("contact_form_fields").update(payload).eq("id", id) : await (supabase as unknown as LooseClient).from("contact_form_fields").insert(payload);
  if (result.error) fail(result.error.message);
  await refresh();
  done(id ? "Field updated" : "Field created");
}

export async function saveContactFaq(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin" && profile.role !== "content_admin") fail("This action needs a content role");
  const id = text(form, "id");
  const payload = { question: text(form, "question"), answer: text(form, "answer"), category_id: nullable(form, "category_id"), display_order: number(form, "display_order"), status: text(form, "status") || "draft" };
  if (!payload.question || !payload.answer) fail("Question and answer are required");
  const result = id ? await (supabase as unknown as LooseClient).from("contact_faqs").update(payload).eq("id", id) : await (supabase as unknown as LooseClient).from("contact_faqs").insert(payload);
  if (result.error) fail(result.error.message);
  await refresh();
  done(id ? "FAQ updated" : "FAQ created");
}

export async function saveOffice(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin" && profile.role !== "content_admin") fail("This action needs a content role");
  const id = text(form, "id");
  const payload = { name: text(form, "name"), address: nullable(form, "address"), email: nullable(form, "email"), phone: nullable(form, "phone"), business_hours: nullable(form, "business_hours"), map_url: nullable(form, "map_url"), display_order: number(form, "display_order"), status: text(form, "status") || "draft" };
  if (!payload.name) fail("Office name is required");
  const result = id ? await (supabase as unknown as LooseClient).from("office_locations").update(payload).eq("id", id) : await (supabase as unknown as LooseClient).from("office_locations").insert(payload);
  if (result.error) fail(result.error.message);
  await refresh();
  done(id ? "Office updated" : "Office created");
}

export async function setInquiryStatus(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (!["super_admin", "content_admin"].includes(profile.role)) fail("This action needs a contact role");
  const result = await (supabase as unknown as LooseClient).rpc("set_inquiry_status", { p_id: text(form, "id"), p_to: text(form, "status"), p_note: nullable(form, "note") });
  if (result.error) fail(result.error.message);
  await refresh();
  done("Inquiry status updated");
}

export async function assignInquiry(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (!["super_admin", "content_admin"].includes(profile.role)) fail("This action needs a contact role");
  const result = await (supabase as unknown as LooseClient).rpc("assign_inquiry", { p_id: text(form, "id"), p_to: text(form, "profile_id") });
  if (result.error) fail(result.error.message);
  await refresh();
  done("Inquiry assigned");
}

export async function grantFunction(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can grant function access");
  const result = await (supabase as unknown as LooseClient).from("function_grants").upsert({ profile_id: text(form, "profile_id"), function_key: text(form, "function_key"), granted_by: user.id }, { onConflict: "profile_id,function_key" });
  if (result.error) fail(result.error.message);
  await refresh();
  done("Function grant recorded");
}

export async function saveAutoResponse(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can manage auto-responses");
  const id = text(form, "id");
  const payload = { name: text(form, "name"), subject: text(form, "subject"), body: text(form, "body"), enabled: checked(form, "enabled"), status: text(form, "status") || "draft" };
  if (!payload.name || !payload.subject || !payload.body) fail("Name, subject and body are required");
  const result = id ? await (supabase as unknown as LooseClient).from("auto_response_templates").update(payload).eq("id", id) : await (supabase as unknown as LooseClient).from("auto_response_templates").insert(payload);
  if (result.error) fail(result.error.message);
  await refresh();
  done(id ? "Auto-response updated" : "Auto-response created");
}

export async function saveContactSection(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can manage contact page sections");
  const id = text(form, "id");
  if (!id) fail("A section is required");
  const client = supabase as unknown as LooseClient;
  const existing = await client.from("page_sections").select("data").eq("id", id).maybeSingle();
  if (existing.error) fail(existing.error.message);
  const data = { ...(existing.data?.data ?? {}) };
  const heading = text(form, "heading");
  const body = text(form, "body");
  if (heading) data.heading = heading;
  if (body) data.body = body;
  const result = await client.from("page_sections").update({ position: number(form, "position"), status: text(form, "status") || "published", data }).eq("id", id);
  if (result.error) fail(result.error.message);
  await refresh();
  done("Contact page section updated");
}

export async function replyToInquiry(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (!(profile.role === "super_admin" || profile.role === "content_admin")) fail("Only a Super Admin or Content Admin can reply");
  const id = text(form, "id");
  const body = text(form, "body");
  if (!id || !body) fail("A reply body is required");
  const client = supabase as unknown as LooseClient;
  const inquiry = await client.from("contact_inquiries").select("email,subject,reference").eq("id", id).maybeSingle();
  if (inquiry.error) fail(inquiry.error.message);
  if (!inquiry.data) fail("Inquiry not found or outside your function scope");
  const key = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM;
  if (!key || !from) fail("Email is not configured");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ from, to: inquiry.data.email, subject: `Re: ${inquiry.data.subject} (${inquiry.data.reference})`, text: body }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) fail("The reply could not be sent");
  await client.from("contact_inquiry_events").insert({ inquiry_id: id, kind: "response", body, actor: profile.id, internal: true });
  await client.from("contact_inquiries").update({ first_responded_at: new Date().toISOString() }).eq("id", id).is("first_responded_at", null);
  await refresh();
  done("Reply sent");
}

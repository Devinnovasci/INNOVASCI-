/* eslint-disable @typescript-eslint/no-explicit-any */
import { createHash, randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@innovasci/db/service";

export const runtime = "nodejs";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ALLOWED_MIME = new Set(["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "image/png", "image/jpeg"]);

function text(form: FormData, key: string): string { const value = form.get(key); return typeof value === "string" ? value.trim() : ""; }
function hash(value: string): string { return createHash("sha256").update(`${value}|${process.env.SUBMISSION_SALT ?? "innovasci-contact"}`).digest("hex"); }
function ipHash(request: NextRequest): string { return hash((request.headers.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || "unknown"); }

async function turnstileOk(request: NextRequest, token: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY ?? process.env.TURNSTILE_SECRET;
  if (!secret) return true;
  if (!token) return false;
  const body = new URLSearchParams({ secret, response: token });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (ip) body.set("remoteip", ip);
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body, signal: AbortSignal.timeout(8000) });
  return response.ok && ((await response.json()) as { success?: boolean }).success === true;
}

async function scanFile(file: File): Promise<boolean> {
  const endpoint = process.env.SCAN_UPLOAD_URL;
  if (!endpoint) return false;
  const body = new FormData(); body.set("file", file);
  const response = await fetch(endpoint, { method: "POST", headers: process.env.SCAN_UPLOAD_TOKEN ? { authorization: `Bearer ${process.env.SCAN_UPLOAD_TOKEN}` } : undefined, body, signal: AbortSignal.timeout(15000) });
  if (!response.ok) return false;
  const result = (await response.json()) as { status?: string; clean?: boolean };
  return result.status === "clean" || result.clean === true;
}

async function sendEmail(to: string, subject: string, body: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM;
  if (!key || !from) return false;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ from, to, subject, text: body }),
      signal: AbortSignal.timeout(10000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  let form: FormData;
  try { form = await request.formData(); } catch { return NextResponse.json({ error: "Invalid inquiry" }, { status: 400 }); }
  if (text(form, "website")) return NextResponse.json({ error: "Invalid inquiry" }, { status: 400 });
  if (text(form, "consent") !== "on" && text(form, "consent") !== "true") return NextResponse.json({ error: "Consent is required" }, { status: 400 });
  if (!(await turnstileOk(request, text(form, "cf-turnstile-response")))) return NextResponse.json({ error: "Verification failed" }, { status: 400 });
  const categorySlug = text(form, "category_slug");
  const message = text(form, "message").slice(0, 5000);
  const email = text(form, "email").toLowerCase().slice(0, 320);
  if (!categorySlug || !message || !EMAIL.test(email)) return NextResponse.json({ error: "Category, a valid email and message are required" }, { status: 400 });

  try {
    const supabase = createServiceClient() as any;
    const category = await supabase.from("contact_categories").select("id,slug,name,priority,form_variant,auto_response_template_id").eq("slug", categorySlug).eq("status", "published").eq("active", true).maybeSingle();
    if (!category.data || category.data.form_variant === "redirect") return NextResponse.json({ error: "This topic uses a dedicated destination" }, { status: 400 });
    const fields = await supabase.from("contact_form_fields").select("field_key,required,label").eq("category_id", category.data.id).eq("enabled", true);
    const fieldRows = fields.data ?? [];
    const required = new Set<string>(fieldRows.filter((field: any) => field.required).map((field: any) => String(field.field_key)));
    const allowed = new Set(["category_slug", "name", "organization", "email", "phone", "country", "subject", "message", "consent", "website", "cf-turnstile-response", "consent_notice_version", "related_platform_id", "related_branch_id", "attachment"]);
    for (const field of fieldRows) allowed.add(String(field.field_key));
    for (const key of form.keys()) if (!allowed.has(key)) return NextResponse.json({ error: `Unknown field: ${key}` }, { status: 400 });
    const values: Record<string, string> = {};
    for (const field of fieldRows) {
      const key = String(field.field_key);
      const raw = key === "attachment" ? "" : text(form, key === "full_name" ? "name" : key === "related_platform" ? "related_platform_id" : key === "related_branch" ? "related_branch_id" : key);
      if (raw) values[key] = raw.slice(0, 5000);
    }
    for (const key of required) {
      if (key === "attachment") continue;
      if (!values[key]) return NextResponse.json({ error: `${key.replaceAll("_", " ")} is required` }, { status: 400 });
    }
    const attachment = form.get("attachment");
    if (attachment instanceof File && attachment.size > 0) {
      if (attachment.size > 10 * 1024 * 1024 || !ALLOWED_MIME.has(attachment.type)) return NextResponse.json({ error: "Attachment must be PDF, Word, PNG or JPEG and no larger than 10 MB" }, { status: 400 });
      if (!(await scanFile(attachment))) return NextResponse.json({ error: "File scanning is unavailable or failed. The file was not stored." }, { status: 400 });
    }
    const ip = ipHash(request);
    const limits = [
      { p_bucket: `contact:hour:${ip}`, p_limit: 5, p_window_seconds: 3600 },
      { p_bucket: `contact:day:${ip}`, p_limit: 20, p_window_seconds: 86400 },
      { p_bucket: `contact:email:${hash(email)}`, p_limit: 5, p_window_seconds: 3600 },
    ];
    for (const limit of limits) {
      const limited = await supabase.rpc("consume_rate_limit", limit);
      if (limited.error || !limited.data) return NextResponse.json({ error: "Too many inquiries. Try again later." }, { status: 429 });
    }

    const platformId = text(form, "related_platform_id");
    const branchId = text(form, "related_branch_id");
    const route = await supabase.rpc("resolve_route", { p_category: category.data.id, p_platform: UUID.test(platformId) ? platformId : null, p_branch: UUID.test(branchId) ? branchId : null });
    const inquiry = await supabase.from("contact_inquiries").insert({
      category_id: category.data.id,
      route_id: route.data ?? null,
      name: text(form, "name").slice(0, 200),
      organization: (text(form, "organization") || text(form, "media_organization")).slice(0, 250) || null,
      email,
      phone: text(form, "phone").slice(0, 50) || null,
      country: text(form, "country").slice(0, 100) || null,
      subject: (text(form, "subject") || `${category.data.name} inquiry`).slice(0, 300),
      message,
      extra: values,
      related_platform_id: UUID.test(platformId) ? platformId : null,
      related_branch_id: UUID.test(branchId) ? branchId : null,
      priority: category.data.priority,
      ip_hash: ipHash(request),
      consent_notice_version: text(form, "consent_notice_version") || "contact-v1",
      retention_until: new Date(Date.now() + 730 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    }).select("id,reference").single();
    if (inquiry.error) return NextResponse.json({ error: "Inquiry could not be accepted" }, { status: 500 });
    await supabase.from("contact_inquiry_events").insert({ inquiry_id: inquiry.data.id, kind: "note", body: "Inquiry received through the public contact form.", internal: true });
    if (attachment instanceof File && attachment.size > 0) {
      const path = `contact/${inquiry.data.id}/${randomBytes(12).toString("hex")}/${attachment.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const upload = await supabase.storage.from("submissions").upload(path, await attachment.arrayBuffer(), { contentType: attachment.type, upsert: false });
      if (upload.error) return NextResponse.json({ error: "Attachment could not be stored" }, { status: 500 });
      await supabase.from("contact_attachments").insert({ inquiry_id: inquiry.data.id, storage_path: path, mime: attachment.type, size_bytes: attachment.size, scan_status: "clean" });
    }
    const routeRow = route.data ? await supabase.from("contact_routes").select("destination_email").eq("id", route.data).maybeSingle() : { data: null };
    const template = category.data.auto_response_template_id ? await supabase.from("auto_response_templates").select("subject,body").eq("id", category.data.auto_response_template_id).eq("enabled", true).eq("status", "published").maybeSingle() : { data: null };
    const templateSubject = String(template.data?.subject ?? "We received your inquiry ({{reference}})").replaceAll("{{reference}}", inquiry.data.reference);
    const templateBody = String(template.data?.body ?? "Thank you. Your inquiry reference is {{reference}}. The relevant InnovaSci team will review it.").replaceAll("{{reference}}", inquiry.data.reference);
    await sendEmail(email, templateSubject, templateBody.includes(inquiry.data.reference) ? templateBody : `${templateBody}\n\nReference: ${inquiry.data.reference}`);
    if (routeRow.data?.destination_email) await sendEmail(String(routeRow.data.destination_email), `New contact inquiry ${inquiry.data.reference}: ${category.data.name}`, `${text(form, "name")} sent a contact inquiry.`);
    await supabase.from("form_submissions").insert({ form_type: "contact", status: "routed", payload: { inquiry_id: inquiry.data.id, category: category.data.slug, route_id: route.data ?? null }, turnstile_ok: true, source_path: "/contact" });
    return NextResponse.json({ reference: inquiry.data.reference, status: "new" }, { status: 201, headers: { "cache-control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Inquiry could not be accepted" }, { status: 500 });
  }
}

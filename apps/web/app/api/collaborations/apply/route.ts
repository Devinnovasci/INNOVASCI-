/* eslint-disable @typescript-eslint/no-explicit-any */
import { createHash, randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@innovasci/db/service";

export const runtime = "nodejs";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type LooseClient = { from: (table: string) => any; rpc: (name: string, args?: Record<string, unknown>) => any; storage: any };

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function ipHash(request: NextRequest): string {
  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || "unknown";
  const salt = process.env.SUBMISSION_SALT ?? "innovasci-submission-bucket";
  return createHash("sha256").update(`${ip}|${salt}`).digest("hex");
}

async function turnstileOk(request: NextRequest, token: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY ?? process.env.TURNSTILE_SECRET;
  if (!secret) return true;
  if (!token) return false;
  const body = new URLSearchParams({ secret, response: token });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (ip) body.set("remoteip", ip);
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body, signal: AbortSignal.timeout(8000) });
  if (!response.ok) return false;
  return ((await response.json()) as { success?: boolean }).success === true;
}

async function sendEmail(to: string, subject: string, body: string): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return;
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        from: process.env.RESEND_FROM ?? "InnovaSci <noreply@innovasci.ai>",
        to,
        subject,
        text: body,
      }),
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    // The application is already stored; email delivery is best effort.
  }
}

async function scanFile(file: File): Promise<boolean> {
  const endpoint = process.env.SCAN_UPLOAD_URL;
  if (!endpoint) return false;
  const body = new FormData();
  body.set("file", file);
  const response = await fetch(endpoint, {
    method: "POST",
    headers: process.env.SCAN_UPLOAD_TOKEN ? { authorization: `Bearer ${process.env.SCAN_UPLOAD_TOKEN}` } : undefined,
    body,
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) return false;
  const result = (await response.json()) as { status?: string; clean?: boolean };
  return result.status === "clean" || result.clean === true;
}

export async function POST(request: NextRequest) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid application" }, { status: 400 });
  }

  if (text(form, "website_confirm") || text(form, "website_hp")) return NextResponse.json({ error: "Invalid application" }, { status: 400 });
  if (text(form, "consent") !== "true") return NextResponse.json({ error: "Consent is required" }, { status: 400 });
  if (!(await turnstileOk(request, text(form, "cf-turnstile-response")))) {
    return NextResponse.json({ error: "Verification failed" }, { status: 400 });
  }

  const organization = text(form, "organization").slice(0, 250);
  const contactName = text(form, "contact_name").slice(0, 200);
  const email = text(form, "email").toLowerCase().slice(0, 320);
  const proposed = text(form, "proposed_collaboration").slice(0, 8000);
  const website = text(form, "website");
  if (!organization || !contactName || !proposed) return NextResponse.json({ error: "Organization, contact name and proposed collaboration are required" }, { status: 400 });
  if (!EMAIL.test(email)) return NextResponse.json({ error: "A valid email is required" }, { status: 400 });
  if (website && !website.startsWith("https://")) return NextResponse.json({ error: "Website must use HTTPS" }, { status: 400 });

  const typeId = text(form, "organization_type_id");
  const modelId = text(form, "collaboration_model_id");
  if (!UUID.test(typeId) || !UUID.test(modelId)) return NextResponse.json({ error: "Organization type and collaboration model are required" }, { status: 400 });
  const platformId = text(form, "related_platform_id");
  const branchId = text(form, "related_branch_id");
  const allowed = new Set([
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ]);
  const files = form.getAll("files").filter((value): value is File => value instanceof File && value.size > 0);
  if (files.length > 3) return NextResponse.json({ error: "At most three supporting documents are allowed" }, { status: 400 });
  if (files.some((file) => file.size > 10 * 1024 * 1024 || !allowed.has(file.type))) {
    return NextResponse.json({ error: "Supporting documents must be PDF or Word and no larger than 10 MB" }, { status: 400 });
  }

  try {
    const supabase = createServiceClient() as unknown as LooseClient;
    const hash = ipHash(request);
    const limited = await supabase.rpc("consume_rate_limit", {
      p_bucket: `partner-application:${hash}`,
      p_limit: 5,
      p_window_seconds: 3600,
    });
    if (limited.error || !limited.data) return NextResponse.json({ error: "Too many applications. Try again later." }, { status: 429 });

    const stored: Array<{ path: string; file: File }> = [];
    for (const file of files) {
      if (!(await scanFile(file))) return NextResponse.json({ error: "File scanning is unavailable or failed. The file was not stored." }, { status: 400 });
      const filePath = `partnerships/${randomBytes(16).toString("hex")}/${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const upload = await supabase.storage.from("submissions").upload(filePath, await file.arrayBuffer(), { contentType: file.type, upsert: false });
      if (upload.error) return NextResponse.json({ error: "Supporting file could not be stored" }, { status: 500 });
      stored.push({ path: filePath, file });
    }

    const referenceResult = await supabase.rpc("next_partnership_application_reference");
    if (referenceResult.error || !referenceResult.data) return NextResponse.json({ error: "Application could not be accepted" }, { status: 500 });
    const reference = String(referenceResult.data);

    const application = await supabase.from("partnership_applications").insert({
      reference,
      organization,
      contact_name: contactName,
      role: text(form, "role").slice(0, 200) || null,
      email,
      organization_type_id: UUID.test(typeId) ? typeId : null,
      country_region: text(form, "country_region").slice(0, 200) || null,
      collaboration_model_id: UUID.test(modelId) ? modelId : null,
      scientific_technology_area: text(form, "scientific_technology_area").slice(0, 300) || null,
      proposed_collaboration: proposed,
      related_platform_id: UUID.test(platformId) ? platformId : null,
      related_branch_id: UUID.test(branchId) ? branchId : null,
      website: website || null,
      message: text(form, "message").slice(0, 4000) || null,
      source: "partner_with_us",
      workflow_status: "submission",
      consent_at: new Date().toISOString(),
      ip_hash: hash,
    }).select("id").single();
    if (application.error) return NextResponse.json({ error: "Application could not be accepted" }, { status: 500 });

    if (stored.length) {
      await supabase.from("partnership_application_files").insert(stored.map((item) => ({
        application_id: application.data.id,
        storage_path: item.path,
        filename: item.file.name,
        mime: item.file.type,
        size_bytes: item.file.size,
        scan_status: "clean",
      })));
    }

    const route = await supabase.from("contact_routes").select("destination_email").eq("route_key", "partnerships").eq("is_active", true).maybeSingle();
    await sendEmail(email, `We received your partnership application (${reference})`, `Thank you. Your reference is ${reference}. The partnerships team will review your application.`);
    if (route.data?.destination_email) {
      await sendEmail(String(route.data.destination_email), `New partnership application ${reference}`, `${organization} submitted a partnership application.`);
    }

    await supabase.from("form_submissions").insert({
      form_type: "partnership_application",
      status: "routed",
      payload: {
        reference,
        organization,
        organization_type_id: UUID.test(typeId) ? typeId : null,
        collaboration_model_id: UUID.test(modelId) ? modelId : null,
        related_platform_id: UUID.test(platformId) ? platformId : null,
        related_branch_id: UUID.test(branchId) ? branchId : null,
        has_file: stored.length > 0,
      },
      turnstile_ok: true,
      source_path: "/collaborations/partner-with-us",
    });

    return NextResponse.json({ reference, status: "submission" }, { status: 201, headers: { "cache-control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Application could not be accepted" }, { status: 500 });
  }
}

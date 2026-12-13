import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { clientIp, corsHeaders, json, methodNotAllowed, requiredEnv, sha256 } from "../_shared/http.ts";
import { scanArtifact } from "../_shared/security.ts";

const MAX_FILES = 3;
const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
}

async function turnstile(token: string, ip: string): Promise<boolean> {
  const secret = Deno.env.get("TURNSTILE_SECRET_KEY") ?? Deno.env.get("TURNSTILE_SECRET");
  if (!secret || !token) return false;
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ secret, response: token, remoteip: ip }),
  });
  const body = (await response.json().catch(() => ({}))) as { success?: unknown };
  return response.ok && body.success === true;
}

async function email(to: string, subject: string, body: string): Promise<void> {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) return;
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({ from: Deno.env.get("RESEND_FROM") ?? "InnovaSci <noreply@innovasci.ai>", to, subject, text: body }),
    signal: AbortSignal.timeout(10000),
  }).catch(() => undefined);
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return methodNotAllowed();

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json({ error: "A multipart form is required" }, 400);
  }
  if (text(form, "website_confirm")) return json({ error: "Submission rejected" }, 400);

  const ip = clientIp(request);
  const turnstileToken = text(form, "turnstile_token") || text(form, "cf-turnstile-response");
  if (!(await turnstile(turnstileToken, ip))) return json({ error: "Turnstile verification failed" }, 403);

  const organization = text(form, "organization");
  const contactName = text(form, "contact_name");
  const emailAddress = text(form, "email");
  const organizationType = text(form, "organization_type_id");
  const collaborationModel = text(form, "collaboration_model_id");
  const proposed = text(form, "proposed_collaboration");
  const consent = text(form, "consent") === "true";
  if (!organization || !contactName || !emailAddress || !organizationType || !collaborationModel || !proposed || !consent) {
    return json({ error: "Organization, name, email, organization type, collaboration type, proposal and consent are required" }, 400);
  }

  const url = requiredEnv("SUPABASE_URL");
  const service = createClient(url, requiredEnv("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
  const ipHash = await sha256(`${ip}:${Deno.env.get("RATE_LIMIT_SALT") ?? "partnership-application"}`);
  const { data: allowed, error: rateError } = await service.rpc("consume_rate_limit", {
    p_bucket: `partnership-application:${ipHash}`,
    p_limit: 5,
    p_window_seconds: 3600,
  });
  if (rateError || allowed !== true) return json({ error: "Too many applications; try again later" }, 429);

  const files = form.getAll("files").filter((value): value is File => value instanceof File && value.size > 0);
  if (files.length > MAX_FILES) return json({ error: "At most three supporting documents are allowed" }, 400);
  if (files.some((file) => file.size > MAX_BYTES || !ALLOWED.has(file.type))) return json({ error: "Unsupported supporting document" }, 400);

  const stored: Array<{ path: string; file: File }> = [];
  for (const file of files) {
    const path = `partnerships/applications/${crypto.randomUUID()}/${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const upload = await service.storage.from("submissions").upload(path, await file.arrayBuffer(), { contentType: file.type, upsert: false });
    if (upload.error) return json({ error: "A supporting document could not be stored" }, 503);
    const scan = await scanArtifact(path);
    if (!scan.clean) {
      await service.storage.from("submissions").remove([path]);
      return json({ error: scan.reason || "A supporting document did not pass scanning" }, 422);
    }
    stored.push({ path, file });
  }

  const { data: reference, error: referenceError } = await service.rpc("next_partnership_application_reference");
  if (referenceError || typeof reference !== "string") return json({ error: "A reference could not be generated" }, 500);

  const { data: application, error } = await service.from("partnership_applications").insert({
    reference,
    organization,
    contact_name: contactName,
    role: text(form, "role") || null,
    email: emailAddress,
    organization_type_id: organizationType,
    country_region: text(form, "country_region") || null,
    collaboration_model_id: collaborationModel,
    scientific_technology_area: text(form, "scientific_technology_area") || null,
    proposed_collaboration: proposed,
    related_platform_id: text(form, "related_platform_id") || null,
    related_branch_id: text(form, "related_branch_id") || null,
    website: text(form, "website") || null,
    message: text(form, "message") || null,
    source: "partner_with_us",
    workflow_status: "submission",
    consent_at: new Date().toISOString(),
    ip_hash: ipHash,
  }).select("id,reference").single();
  if (error || !application) return json({ error: "The application could not be stored" }, 500);

  if (stored.length) {
    await service.from("partnership_application_files").insert(stored.map((item) => ({
      application_id: application.id,
      storage_path: item.path,
      filename: item.file.name,
      mime: item.file.type,
      size_bytes: item.file.size,
      scan_status: "clean",
    })));
  }

  await service.from("form_submissions").insert({
    form_type: "partnership_application",
    payload: { reference, organization, application_id: application.id },
    status: "routed",
    turnstile_ok: true,
    source_path: "/collaborations/partner-with-us",
  });

  const { data: route } = await service.from("contact_routes").select("destination_email").eq("route_key", "partnerships").eq("is_active", true).maybeSingle();
  await email(emailAddress, `We received your partnership application (${reference})`, `Thank you. Your reference is ${reference}.`);
  if (route?.destination_email) await email(route.destination_email, `New partnership application ${reference}`, `${organization} submitted a partnership application.`);

  return json({ reference, id: application.id, received: true }, 201);
});

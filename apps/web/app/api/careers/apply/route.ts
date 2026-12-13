/* eslint-disable @typescript-eslint/no-explicit-any */
import { createHash, randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@innovasci/db/service";

export const runtime = "nodejs";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function text(form: FormData, key: string): string { const value = form.get(key); return typeof value === "string" ? value.trim() : ""; }
function hash(value: string): string { return createHash("sha256").update(`${value}|${process.env.SUBMISSION_SALT ?? "innovasci-careers"}`).digest("hex"); }
function ipHash(request: NextRequest): string { return hash((request.headers.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || "unknown"); }
function json(value: string): unknown { if (!value) return null; try { return JSON.parse(value); } catch { return value; } }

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
  const body = new FormData();
  body.set("file", file);
  const response = await fetch(endpoint, { method: "POST", headers: process.env.SCAN_UPLOAD_TOKEN ? { authorization: `Bearer ${process.env.SCAN_UPLOAD_TOKEN}` } : undefined, body, signal: AbortSignal.timeout(15000) });
  if (!response.ok) return false;
  const result = (await response.json()) as { status?: string; clean?: boolean };
  return result.status === "clean" || result.clean === true;
}

async function sendEmail(to: string, subject: string, body: string): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM;
  if (!key || !from) return;
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ from, to, subject, text: body }),
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    // The stored application remains available to authorized reviewers.
  }
}

export async function POST(request: NextRequest) {
  let form: FormData;
  try { form = await request.formData(); } catch { return NextResponse.json({ error: "Invalid application" }, { status: 400 }); }
  if (text(form, "website")) return NextResponse.json({ error: "Invalid application" }, { status: 400 });
  if (!(await turnstileOk(request, text(form, "cf-turnstile-response")))) return NextResponse.json({ error: "Verification failed" }, { status: 400 });
  const jobId = text(form, "job_id");
  if (!UUID.test(jobId)) return NextResponse.json({ error: "A valid open position is required" }, { status: 400 });
  const fullName = text(form, "full_name").slice(0, 200);
  const email = text(form, "email").toLowerCase().slice(0, 320);
  const coverLetter = text(form, "cover_letter").slice(0, 8000);
  if (!fullName || !EMAIL.test(email) || !coverLetter) return NextResponse.json({ error: "Name, a valid email and cover letter are required" }, { status: 400 });
  const cv = form.get("cv");
  if (!(cv instanceof File) || cv.size === 0) return NextResponse.json({ error: "A CV is required" }, { status: 400 });
  if (cv.size > 10 * 1024 * 1024 || !["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"].includes(cv.type)) return NextResponse.json({ error: "CV must be PDF or DOCX and no larger than 10 MB" }, { status: 400 });

  try {
    const supabase = createServiceClient() as any;
    const job = await supabase.from("v_public_jobs").select("id,title,is_open").eq("id", jobId).eq("is_open", true).maybeSingle();
    if (!job.data) return NextResponse.json({ error: "This position is not open" }, { status: 400 });
    const limited = await supabase.rpc("consume_rate_limit", { p_bucket: `job-apply:${ipHash(request)}`, p_limit: 5, p_window_seconds: 3600 });
    if (limited.error || !limited.data) return NextResponse.json({ error: "Too many applications. Try again later." }, { status: 429 });
    if (!(await scanFile(cv))) return NextResponse.json({ error: "File scanning is unavailable or failed. The CV was not stored." }, { status: 400 });

    const emailHash = hash(email);
    let candidate = await supabase.from("candidates").select("id").eq("email_hash", emailHash).maybeSingle();
    if (!candidate.data) {
      const inserted = await supabase.from("candidates").insert({
        full_name: fullName, email, email_hash: emailHash, phone: text(form, "phone").slice(0, 50) || null,
        country: text(form, "country").slice(0, 100) || null, skills: text(form, "skills").split(",").map((item) => item.trim()).filter(Boolean),
        portfolio_url: text(form, "portfolio_url") || null, github_url: text(form, "github_url") || null, linkedin_url: text(form, "linkedin_url") || null,
      }).select("id").single();
      if (inserted.error) return NextResponse.json({ error: "Candidate record could not be created" }, { status: 500 });
      candidate = inserted;
    }
    await supabase.from("candidate_consents").insert({ candidate_id: candidate.data.id, purpose: "application", notice_version: "careers-v1" });
    const answers: Record<string, string> = {};
    for (const [key, value] of form.entries()) if (key.startsWith("question_") && typeof value === "string") answers[key.slice(9)] = value.slice(0, 5000);
    const application = await supabase.from("applications").insert({
      candidate_id: candidate.data.id, job_id: jobId, education: json(text(form, "education")), experience: json(text(form, "experience")),
      publications: json(text(form, "publications")), research_projects: json(text(form, "research_projects")), cover_letter: coverLetter,
      references_info: json(text(form, "references_info")), answers,
    }).select("id,reference").single();
    if (application.error) {
      if (application.error.code === "23505") return NextResponse.json({ error: "You already applied to this position" }, { status: 409 });
      return NextResponse.json({ error: "Application could not be accepted" }, { status: 500 });
    }
    const path = `careers/${application.data.id}/${randomBytes(12).toString("hex")}/${cv.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const upload = await supabase.storage.from("cv-uploads").upload(path, await cv.arrayBuffer(), { contentType: cv.type, upsert: false });
    if (upload.error) return NextResponse.json({ error: "CV could not be stored" }, { status: 500 });
    await supabase.from("candidate_documents").insert({ candidate_id: candidate.data.id, application_id: application.data.id, kind: "cv", storage_path: path, mime: cv.type, size_bytes: cv.size, scan_status: "clean" });
    const route = await supabase.from("contact_routes").select("destination_email").eq("route_key", "recruitment").eq("is_active", true).maybeSingle();
    await sendEmail(email, `We received your application (${application.data.reference})`, `Thank you. Your application reference is ${application.data.reference}.`);
    if (route.data?.destination_email) await sendEmail(String(route.data.destination_email), `New application ${application.data.reference}: ${job.data.title}`, `${fullName} applied for ${job.data.title}.`);
    await supabase.from("form_submissions").insert({ form_type: "job_application", status: "routed", payload: { application_id: application.data.id, job_id: jobId }, turnstile_ok: true, source_path: "/careers/jobs" });
    return NextResponse.json({ reference: application.data.reference, status: "submitted" }, { status: 201, headers: { "cache-control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Application could not be accepted" }, { status: 500 });
  }
}

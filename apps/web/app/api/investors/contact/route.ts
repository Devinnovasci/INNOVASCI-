/* eslint-disable @typescript-eslint/no-explicit-any */
import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@innovasci/db/service";

export const runtime = "nodejs";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const TYPES = new Set(["investor_inquiry", "funding_inquiry", "strategic_investment", "partnership", "investor_events", "email_alerts"]);

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function ipHash(request: NextRequest): string {
  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || "unknown";
  return createHash("sha256").update(`${ip}|${process.env.SUBMISSION_SALT ?? "innovasci-investor"}`).digest("hex");
}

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
    // Stored inquiries remain available in IRMS if mail delivery is unavailable.
  }
}

export async function POST(request: NextRequest) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid inquiry" }, { status: 400 });
  }
  if (text(form, "website")) return NextResponse.json({ error: "Invalid inquiry" }, { status: 400 });
  if (text(form, "consent") !== "on" && text(form, "consent") !== "true") return NextResponse.json({ error: "Consent is required" }, { status: 400 });
  if (!(await turnstileOk(request, text(form, "cf-turnstile-response")))) return NextResponse.json({ error: "Verification failed" }, { status: 400 });

  const name = text(form, "name").slice(0, 200);
  const email = text(form, "email").toLowerCase().slice(0, 320);
  const organization = text(form, "organization").slice(0, 250);
  const inquiryType = text(form, "inquiry_type");
  const message = text(form, "message").slice(0, 5000);
  if (!name || !message || !EMAIL.test(email) || !TYPES.has(inquiryType)) return NextResponse.json({ error: "Name, a valid email, inquiry type and message are required" }, { status: 400 });

  try {
    const supabase = createServiceClient() as any;
    const hash = ipHash(request);
    const limited = await supabase.rpc("consume_rate_limit", { p_bucket: `ir-contact:${hash}`, p_limit: 5, p_window_seconds: 3600 });
    if (limited.error || !limited.data) return NextResponse.json({ error: "Too many inquiries. Try again later." }, { status: 429 });

    const inserted = await supabase.from("investor_contacts").insert({
      name,
      email,
      organization: organization || null,
      inquiry_type: inquiryType,
      message,
      consent_at: new Date().toISOString(),
    }).select("id").single();
    if (inserted.error) return NextResponse.json({ error: "Inquiry could not be accepted" }, { status: 500 });

    const route = await supabase.from("contact_routes").select("destination_email").eq("route_key", "investor_relations").eq("is_active", true).maybeSingle();
    await sendEmail(email, "We received your investor inquiry", "Thank you. The InnovaSci Investor Relations team will review your inquiry.");
    if (route.data?.destination_email) await sendEmail(String(route.data.destination_email), `New investor inquiry: ${inquiryType.replaceAll("_", " ")}`, `${name}${organization ? ` (${organization})` : ""} sent an investor inquiry.`);

    await supabase.from("form_submissions").insert({
      form_type: "investor_contact",
      status: "routed",
      payload: { inquiry_id: inserted.data.id, inquiry_type: inquiryType },
      turnstile_ok: true,
      source_path: "/investors/contact",
    });
    return NextResponse.json({ status: "received" }, { status: 201, headers: { "cache-control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Inquiry could not be accepted" }, { status: 500 });
  }
}

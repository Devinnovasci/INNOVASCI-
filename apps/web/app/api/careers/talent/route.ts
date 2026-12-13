/* eslint-disable @typescript-eslint/no-explicit-any */
import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@innovasci/db/service";

export const runtime = "nodejs";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function text(form: FormData, key: string): string { const value = form.get(key); return typeof value === "string" ? value.trim() : ""; }
function hash(value: string): string { return createHash("sha256").update(`${value}|${process.env.SUBMISSION_SALT ?? "innovasci-careers"}`).digest("hex"); }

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

export async function POST(request: NextRequest) {
  let form: FormData;
  try { form = await request.formData(); } catch { return NextResponse.json({ error: "Invalid profile" }, { status: 400 }); }
  if (text(form, "website")) return NextResponse.json({ error: "Invalid profile" }, { status: 400 });
  if (!(await turnstileOk(request, text(form, "cf-turnstile-response")))) return NextResponse.json({ error: "Verification failed" }, { status: 400 });
  const fullName = text(form, "full_name").slice(0, 200);
  const email = text(form, "email").toLowerCase().slice(0, 320);
  if (!fullName || !EMAIL.test(email)) return NextResponse.json({ error: "Name and a valid email are required" }, { status: 400 });
  const areas = form.getAll("areas").map(String).filter((value) => UUID.test(value));
  try {
    const supabase = createServiceClient() as any;
    const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || "unknown";
    const limited = await supabase.rpc("consume_rate_limit", { p_bucket: `talent:${hash(ip)}`, p_limit: 5, p_window_seconds: 3600 });
    if (limited.error || !limited.data) return NextResponse.json({ error: "Too many requests. Try again later." }, { status: 429 });
    const emailHash = hash(email);
    let candidate = await supabase.from("candidates").select("id").eq("email_hash", emailHash).maybeSingle();
    if (!candidate.data) {
      const inserted = await supabase.from("candidates").insert({
        full_name: fullName, email, email_hash: emailHash, country: text(form, "country").slice(0, 100) || null,
        skills: text(form, "skills").split(",").map((item) => item.trim()).filter(Boolean), areas_of_interest: areas,
        research_interests: text(form, "research_interests").slice(0, 5000) || null, preferred_location: text(form, "preferred_location").slice(0, 200) || null,
        portfolio_url: text(form, "portfolio_url") || null, linkedin_url: text(form, "linkedin_url") || null, in_talent_pool: true, comms_opt_in: true,
        retention_until: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      }).select("id").single();
      if (inserted.error) return NextResponse.json({ error: "Profile could not be created" }, { status: 500 });
      candidate = inserted;
    } else {
      await supabase.from("candidates").update({
        in_talent_pool: true, areas_of_interest: areas, research_interests: text(form, "research_interests").slice(0, 5000) || null,
        preferred_location: text(form, "preferred_location").slice(0, 200) || null,
      }).eq("id", candidate.data.id);
    }
    await supabase.from("candidate_consents").insert({ candidate_id: candidate.data.id, purpose: "talent_community", notice_version: "careers-v1" });
    await supabase.from("form_submissions").insert({ form_type: "talent_community", status: "routed", payload: { candidate_id: candidate.data.id }, turnstile_ok: true, source_path: "/careers/talent-community" });
    return NextResponse.json({ status: "received" }, { status: 201, headers: { "cache-control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Profile could not be accepted" }, { status: 500 });
  }
}

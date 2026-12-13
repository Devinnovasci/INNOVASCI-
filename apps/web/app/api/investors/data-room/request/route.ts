/* eslint-disable @typescript-eslint/no-explicit-any */
import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@innovasci/db/service";

export const runtime = "nodejs";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function ipHash(request: NextRequest): string {
  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || "unknown";
  return createHash("sha256").update(`${ip}|${process.env.SUBMISSION_SALT ?? "innovasci-data-room"}`).digest("hex");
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
    // The request is stored for manual follow-up.
  }
}

async function findUser(supabase: any, email: string): Promise<any | null> {
  for (let page = 1; page <= 5; page += 1) {
    const result = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
    if (result.error) return null;
    const found = result.data.users.find((user: any) => String(user.email).toLowerCase() === email);
    if (found) return found;
    if (result.data.users.length < 1000) break;
  }
  return null;
}

export async function POST(request: NextRequest) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  if (text(form, "website")) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  if (!(await turnstileOk(request, text(form, "cf-turnstile-response")))) return NextResponse.json({ error: "Verification failed" }, { status: 400 });
  const name = text(form, "name").slice(0, 200);
  const organization = text(form, "organization").slice(0, 250);
  const email = text(form, "email").toLowerCase().slice(0, 320);
  const purpose = text(form, "purpose").slice(0, 3000);
  if (!name || !organization || !EMAIL.test(email)) return NextResponse.json({ error: "Name, organization and a valid email are required" }, { status: 400 });

  try {
    const supabase = createServiceClient() as any;
    const hash = ipHash(request);
    const limited = await supabase.rpc("consume_rate_limit", { p_bucket: `data-room-request:${hash}`, p_limit: 5, p_window_seconds: 3600 });
    if (limited.error || !limited.data) return NextResponse.json({ error: "Too many requests. Try again later." }, { status: 429 });

    let user = await findUser(supabase, email);
    if (!user) {
      const created = await supabase.auth.admin.createUser({ email, email_confirm: true, app_metadata: { account_type: "investor" } });
      if (created.error) return NextResponse.json({ error: "Account could not be created" }, { status: 500 });
      user = created.data.user;
    } else if (user.app_metadata?.app_role) {
      return NextResponse.json({ error: "This email is not eligible for investor access" }, { status: 400 });
    }

    const existing = await supabase.from("data_room_access_requests").select("id,status").eq("auth_user_id", user.id).in("status", ["requested", "authenticated", "approved"]).maybeSingle();
    let requestId = existing.data?.id;
    if (!requestId) {
      const inserted = await supabase.from("data_room_access_requests").insert({
        requester_name: name,
        requester_organization: organization,
        requester_email: email,
        purpose: purpose || null,
        auth_user_id: user.id,
        status: "requested",
      }).select("id").single();
      if (inserted.error) return NextResponse.json({ error: "Request could not be accepted" }, { status: 500 });
      requestId = inserted.data.id;
    }
    await supabase.from("data_room_access_log").insert({ request_id: requestId, actor_user_id: user.id, action: "request", ip_hash: hash });

    const redirectTo = `${(process.env.NEXT_PUBLIC_SITE_URL ?? request.nextUrl.origin).replace(/\/$/, "")}/investors/data-room/callback`;
    const link = await supabase.auth.admin.generateLink({ type: "magiclink", email, options: { redirectTo } });
    const actionLink = link.data?.properties?.action_link;
    await sendEmail(email, "Authenticate your InnovaSci data-room request", `Use this secure link to authenticate: ${actionLink ?? redirectTo}\n\nYour request is still subject to Investor Relations approval.`);
    await supabase.from("form_submissions").insert({
      form_type: "investor_data_room_request",
      status: "routed",
      payload: { request_id: requestId },
      turnstile_ok: true,
      source_path: "/investors/data-room",
    });
    return NextResponse.json({ status: "requested" }, { status: 201, headers: { "cache-control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Request could not be accepted" }, { status: 500 });
  }
}

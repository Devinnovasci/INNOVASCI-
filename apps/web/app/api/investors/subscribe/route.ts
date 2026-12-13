/* eslint-disable @typescript-eslint/no-explicit-any */
import { createHash, randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@innovasci/db/service";

export const runtime = "nodejs";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const CATEGORIES = new Set(["funding", "investment", "partnerships", "strategic_transactions", "technology_milestone", "scientific_milestone", "corporate_update", "investor_notice"]);

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function hash(value: string): string {
  return createHash("sha256").update(`${value}|${process.env.SUBMISSION_SALT ?? "innovasci-alerts"}`).digest("hex");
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
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid subscription" }, { status: 400 });
  }
  if (text(form, "website")) return NextResponse.json({ error: "Invalid subscription" }, { status: 400 });
  if (!(await turnstileOk(request, text(form, "cf-turnstile-response")))) return NextResponse.json({ error: "Verification failed" }, { status: 400 });
  const email = text(form, "email").toLowerCase().slice(0, 320);
  if (!EMAIL.test(email)) return NextResponse.json({ error: "A valid email is required" }, { status: 400 });
  const categories = form.getAll("categories").map(String).filter((value) => CATEGORIES.has(value));
  const token = randomBytes(32).toString("hex");
  const tokenHash = hash(token);
  try {
    const supabase = createServiceClient() as any;
    const limited = await supabase.rpc("consume_rate_limit", { p_bucket: `ir-subscribe:${hash(email)}`, p_limit: 5, p_window_seconds: 3600 });
    if (limited.error || !limited.data) return NextResponse.json({ error: "Too many requests. Try again later." }, { status: 429 });
    const existing = await supabase.from("email_alert_subscriptions").select("id,confirmed_at").eq("email", email).maybeSingle();
    if (existing.data?.confirmed_at) {
      await supabase.from("email_alert_subscriptions").update({ categories, unsubscribed_at: null }).eq("id", existing.data.id);
    } else {
      const upsert = await supabase.from("email_alert_subscriptions").upsert({ email, categories, token_hash: tokenHash, unsubscribed_at: null }, { onConflict: "email" });
      if (upsert.error) return NextResponse.json({ error: "Subscription could not be accepted" }, { status: 500 });
    }
    const origin = (process.env.NEXT_PUBLIC_SITE_URL ?? request.nextUrl.origin).replace(/\/$/, "");
    const link = `${origin}/api/investors/subscribe/confirm?token=${token}`;
    await sendEmail(email, "Confirm your InnovaSci investor alerts", `Confirm your subscription: ${link}\n\nIf you did not request this, ignore this message.`);
    return NextResponse.json({ status: "confirmation_sent" }, { status: 201, headers: { "cache-control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Subscription could not be accepted" }, { status: 500 });
  }
}

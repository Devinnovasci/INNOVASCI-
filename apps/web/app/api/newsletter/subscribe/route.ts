import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@innovasci/db/service";
import { SITE_URL } from "@/lib/site";

export const runtime = "nodejs";

const CONSENT_TEXT_VERSION = "media-insights-newsletter-v1";
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function bucket(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || "unknown";
  const salt = process.env.TRACK_VIEW_SALT ?? "innovasci-newsletter-bucket";
  return createHash("sha256").update(`${ip}|${salt}`).digest("hex");
}

async function turnstileOk(token: string, request: NextRequest): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY ?? process.env.TURNSTILE_SECRET;
  if (!secret) return true;
  if (!token) return false;
  const form = new FormData();
  form.set("secret", secret);
  form.set("response", token);
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (ip) form.set("remoteip", ip);
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: form,
  });
  if (!response.ok) return false;
  const result = (await response.json()) as { success?: boolean };
  return result.success === true;
}

async function sendConfirmation(email: string, id: string): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.NEWSLETTER_FROM;
  if (!apiKey || !from) return;
  const confirmUrl = `${SITE_URL}/api/newsletter/confirm?token=${id}`;
  const unsubscribeUrl = `${SITE_URL}/api/newsletter/unsubscribe?token=${id}`;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
    body: JSON.stringify({
      from,
      to: email,
      subject: "Confirm your InnovaSci Media & Insights subscription",
      html: `<p>Confirm your subscription to InnovaSci Media &amp; Insights.</p><p><a href="${confirmUrl}">Confirm subscription</a></p><p><a href="${unsubscribeUrl}">Unsubscribe</a></p>`,
    }),
  });
  if (!response.ok) {
    throw new Error("Newsletter delivery failed");
  }
}

export async function POST(request: NextRequest) {
  let payload: { email?: unknown; consent?: unknown; turnstileToken?: unknown };
  try {
    payload = (await request.json()) as typeof payload;
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  if (!EMAIL.test(email) || email.length > 254 || payload.consent !== true) {
    return NextResponse.json({ error: "A valid email and consent are required" }, { status: 400 });
  }

  try {
    const supabase = createServiceClient();
    const { data: allowed, error: limitError } = await supabase.rpc("consume_rate_limit", {
      p_bucket: `newsletter:${bucket(request)}`,
      p_limit: 5,
      p_window_seconds: 3600,
    });
    if (limitError || !allowed) {
      return NextResponse.json({ error: "Too many requests. Try again later." }, { status: 429 });
    }

    const turnstileToken = typeof payload.turnstileToken === "string" ? payload.turnstileToken : "";
    if (!(await turnstileOk(turnstileToken, request))) {
      return NextResponse.json({ error: "Verification failed" }, { status: 400 });
    }

    const { data: existing } = await supabase
      .from("newsletter_subscribers")
      .select("id,confirmed_at,unsubscribed_at")
      .eq("email", email)
      .maybeSingle();

    if (existing?.confirmed_at && !existing.unsubscribed_at) {
      return NextResponse.json({ message: "Check your inbox to confirm your subscription." });
    }

    let id = existing?.id;
    if (existing) {
      const { error } = await supabase
        .from("newsletter_subscribers")
        .update({ unsubscribed_at: null, confirmed_at: null, consent_text_version: CONSENT_TEXT_VERSION })
        .eq("id", existing.id);
      if (error) throw error;
    } else {
      const { data, error } = await supabase
        .from("newsletter_subscribers")
        .insert({ email, consent_text_version: CONSENT_TEXT_VERSION })
        .select("id")
        .single();
      if (error) throw error;
      id = data.id;
    }

    if (id) {
      try {
        await sendConfirmation(email, id);
      } catch {
        // The subscriber is stored as pending; a delivery retry can resend the confirmation.
      }
    }
    return NextResponse.json({ message: "Check your inbox to confirm your subscription." });
  } catch {
    return NextResponse.json({ error: "Subscription is temporarily unavailable" }, { status: 503 });
  }
}

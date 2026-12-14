import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { secretKey } from "../_shared/http.ts";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const CONSENT_TEXT_VERSION = "media-insights-newsletter-v1";

async function sha256(value: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function turnstile(token: string, ip: string | null): Promise<boolean> {
  const secret = Deno.env.get("TURNSTILE_SECRET_KEY") ?? Deno.env.get("TURNSTILE_SECRET");
  if (!secret) return true;
  if (!token) return false;
  const form = new FormData();
  form.set("secret", secret);
  form.set("response", token);
  if (ip) form.set("remoteip", ip);
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: form,
  });
  const result = await response.json() as { success?: boolean };
  return result.success === true;
}

async function sendConfirmation(email: string, id: string): Promise<void> {
  const apiKey = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("NEWSLETTER_FROM");
  const site = Deno.env.get("SITE_URL");
  if (!apiKey || !from || !site) return;
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
    body: JSON.stringify({
      from,
      to: email,
      subject: "Confirm your InnovaSci Media & Insights subscription",
      html: `<p>Confirm your subscription to InnovaSci Media &amp; Insights.</p><p><a href="${site}/api/newsletter/confirm?token=${id}">Confirm subscription</a></p>`,
    }),
  });
}

Deno.serve(async (request) => {
  if (request.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
  let payload: { email?: unknown; consent?: unknown; turnstileToken?: unknown };
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  if (!EMAIL.test(email) || email.length > 254 || payload.consent !== true) {
    return Response.json({ error: "A valid email and consent are required" }, { status: 400 });
  }
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  if (!(await turnstile(typeof payload.turnstileToken === "string" ? payload.turnstileToken : "", ip))) {
    return Response.json({ error: "Verification failed" }, { status: 400 });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    secretKey() ?? "",
    { auth: { persistSession: false } },
  );
  const bucket = await sha256(`${ip ?? "unknown"}|${Deno.env.get("TRACK_VIEW_SALT") ?? "newsletter"}`);
  const { data: allowed } = await supabase.rpc("consume_rate_limit", {
    p_bucket: `newsletter:${bucket}`,
    p_limit: 5,
    p_window_seconds: 3600,
  });
  if (!allowed) return Response.json({ error: "Too many requests. Try again later." }, { status: 429 });

  const { data: existing } = await supabase
    .from("newsletter_subscribers")
    .select("id,confirmed_at,unsubscribed_at")
    .eq("email", email)
    .maybeSingle();

  if (existing?.confirmed_at && !existing.unsubscribed_at) {
    return Response.json({ message: "Check your inbox to confirm your subscription." });
  }

  let id = existing?.id;
  if (existing) {
    await supabase.from("newsletter_subscribers").update({
      confirmed_at: null,
      unsubscribed_at: null,
      consent_text_version: CONSENT_TEXT_VERSION,
    }).eq("id", existing.id);
  } else {
    const { data, error } = await supabase.from("newsletter_subscribers").insert({
      email,
      consent_text_version: CONSENT_TEXT_VERSION,
    }).select("id").single();
    if (error) return Response.json({ error: "Subscription is temporarily unavailable" }, { status: 503 });
    id = data.id;
  }
  if (id) await sendConfirmation(email, id);
  return Response.json({ message: "Check your inbox to confirm your subscription." });
});

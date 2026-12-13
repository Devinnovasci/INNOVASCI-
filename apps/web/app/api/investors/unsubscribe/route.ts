/* eslint-disable @typescript-eslint/no-explicit-any */
import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@innovasci/db/service";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") ?? "";
  if (!token) return NextResponse.json({ error: "Missing token" }, { status: 400 });
  const hash = createHash("sha256").update(`${token}|${process.env.SUBMISSION_SALT ?? "innovasci-alerts"}`).digest("hex");
  try {
    const supabase = createServiceClient() as any;
    const result = await supabase.from("email_alert_subscriptions").update({ unsubscribed_at: new Date().toISOString() }).eq("token_hash", hash).select("id").maybeSingle();
    if (result.error || !result.data) return NextResponse.json({ error: "Invalid unsubscribe link" }, { status: 400 });
    return NextResponse.json({ status: "unsubscribed" }, { headers: { "cache-control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unsubscribe failed" }, { status: 500 });
  }
}

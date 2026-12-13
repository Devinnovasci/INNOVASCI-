/* eslint-disable @typescript-eslint/no-explicit-any */
import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@innovasci/db/service";

export const runtime = "nodejs";

function ipHash(request: NextRequest): string {
  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || "unknown";
  return createHash("sha256").update(`${ip}|${process.env.SUBMISSION_SALT ?? "innovasci-data-room"}`).digest("hex");
}

export async function POST(request: NextRequest) {
  const token = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  try {
    const supabase = createServiceClient() as any;
    const { data: userResult, error: userError } = await supabase.auth.getUser(token);
    const user = userResult?.user;
    if (userError || !user?.email) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    const email = String(user.email).toLowerCase();
    const existing = await supabase.from("data_room_access_requests").select("id,status,auth_user_id").eq("requester_email", email).order("requested_at", { ascending: false }).limit(1).maybeSingle();
    if (!existing.data) return NextResponse.json({ error: "No data-room request found" }, { status: 404 });
    const update: Record<string, unknown> = { auth_user_id: user.id };
    if (existing.data.status === "requested") Object.assign(update, { status: "authenticated", authenticated_at: new Date().toISOString() });
    if (!existing.data.auth_user_id || existing.data.status === "requested") {
      const result = await supabase.from("data_room_access_requests").update(update).eq("id", existing.data.id);
      if (result.error) return NextResponse.json({ error: "Data-room request could not be linked" }, { status: 500 });
      await supabase.from("data_room_access_log").insert({ request_id: existing.data.id, actor_user_id: user.id, action: "authenticate", ip_hash: ipHash(request) });
    }
    return NextResponse.json({ status: existing.data.status === "requested" ? "authenticated" : existing.data.status }, { headers: { "cache-control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
}

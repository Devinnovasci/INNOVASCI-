/* eslint-disable @typescript-eslint/no-explicit-any */
import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@innovasci/db/service";

export const runtime = "nodejs";

function ipHash(request: NextRequest): string {
  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || "unknown";
  return createHash("sha256").update(`${ip}|${process.env.SUBMISSION_SALT ?? "innovasci-data-room"}`).digest("hex");
}

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const token = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  try {
    const supabase = createServiceClient() as any;
    const userResult = await supabase.auth.getUser(token);
    const user = userResult.data?.user;
    if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    const hash = ipHash(request);
    const requestRow = await supabase.from("data_room_access_requests")
      .select("id,status,approved_tier,expires_at,nda_required,nda_signed,revoked_at")
      .eq("auth_user_id", user.id).eq("status", "approved").is("revoked_at", null)
      .order("approved_at", { ascending: false }).limit(1).maybeSingle();
    const grant = requestRow.data;
    const allowed = Boolean(grant && grant.expires_at && new Date(grant.expires_at) > new Date() && (!grant.nda_required || grant.nda_signed));
    const document = await supabase.from("data_room_documents").select("id,title,storage_path,confidentiality_tier,document_status,scan_status").eq("id", id).maybeSingle();
    const doc = document.data;
    if (!doc || doc.document_status !== "published" || doc.scan_status !== "clean") {
      await supabase.from("data_room_access_log").insert({ request_id: grant?.id ?? null, actor_user_id: user.id, document_id: doc?.id ?? null, action: "denied", ip_hash: hash, reason: "document_not_published_or_unscanned" });
      return NextResponse.json({ error: "Not found" }, { status: 404, headers: { "cache-control": "no-store" } });
    }
    if (!allowed || doc.confidentiality_tier > (grant?.approved_tier ?? 0)) {
      await supabase.from("data_room_access_log").insert({ request_id: grant?.id ?? null, actor_user_id: user.id, document_id: doc.id, action: "denied", ip_hash: hash, reason: "grant_or_tier_check_failed" });
      return NextResponse.json({ error: "Access denied" }, { status: 403, headers: { "cache-control": "no-store" } });
    }
    const signed = await supabase.storage.from("data-room").createSignedUrl(doc.storage_path, 60);
    if (signed.error || !signed.data?.signedUrl) {
      await supabase.from("data_room_access_log").insert({ request_id: grant.id, actor_user_id: user.id, document_id: doc.id, action: "denied", ip_hash: hash, reason: "storage_unavailable" });
      return NextResponse.json({ error: "Document unavailable" }, { status: 404, headers: { "cache-control": "no-store" } });
    }
    await supabase.from("data_room_access_log").insert({ request_id: grant.id, actor_user_id: user.id, document_id: doc.id, action: "download", ip_hash: hash });
    return NextResponse.json({ url: signed.data.signedUrl }, { headers: { "cache-control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Download denied" }, { status: 403, headers: { "cache-control": "no-store" } });
  }
}

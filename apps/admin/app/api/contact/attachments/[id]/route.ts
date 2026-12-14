/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { createServiceClient } from "@innovasci/db/service";
import { requireAdmin } from "@/lib/auth";
import { ADMIN_BASE_PATH } from "@/lib/base-path";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const { supabase, profile } = await requireAdmin({ prefix: ADMIN_BASE_PATH });
  const client = supabase as any;
  const attachment = await client.from("contact_attachments").select("id,inquiry_id,storage_path,scan_status").eq("id", id).maybeSingle();
  if (!attachment.data || attachment.data.scan_status !== "clean") return NextResponse.json({ error: "Not found" }, { status: 404 });
  const service = createServiceClient() as any;
  const signed = await service.storage.from("submissions").createSignedUrl(attachment.data.storage_path, 60);
  if (signed.error || !signed.data?.signedUrl) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await client.from("contact_inquiry_events").insert({ inquiry_id: attachment.data.inquiry_id, kind: "attachment_access", body: "Attachment accessed", actor: profile.id, internal: true });
  return NextResponse.redirect(signed.data.signedUrl, { status: 302, headers: { "cache-control": "no-store" } });
}

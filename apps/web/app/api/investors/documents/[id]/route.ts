/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { createServiceClient } from "@innovasci/db/service";
import { getPublicDocument } from "@/lib/investors";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const document = await getPublicDocument(id);
  if (!document) return NextResponse.json({ error: "Not found" }, { status: 404, headers: { "cache-control": "no-store" } });
  if (document.externalUrl) return NextResponse.redirect(document.externalUrl, { status: 302, headers: { "cache-control": "no-store" } });
  if (!document.storagePath) return NextResponse.json({ error: "Not found" }, { status: 404, headers: { "cache-control": "no-store" } });
  try {
    const supabase = createServiceClient() as any;
    const signed = await supabase.storage.from("private-documents").createSignedUrl(document.storagePath, 300);
    if (signed.error || !signed.data?.signedUrl) return NextResponse.json({ error: "Not found" }, { status: 404, headers: { "cache-control": "no-store" } });
    return NextResponse.redirect(signed.data.signedUrl, { status: 302, headers: { "cache-control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404, headers: { "cache-control": "no-store" } });
  }
}

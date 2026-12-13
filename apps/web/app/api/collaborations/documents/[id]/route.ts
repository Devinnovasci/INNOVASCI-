import { NextResponse } from "next/server";
import { createServiceClient } from "@innovasci/db/service";
import { getPublicDocument } from "@/lib/collaborations";

export const runtime = "nodejs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!UUID.test(id)) return NextResponse.json({ error: "Document not found" }, { status: 404 });
  const document = await getPublicDocument(id);
  if (!document) return NextResponse.json({ error: "Document not found" }, { status: 404 });
  try {
    const supabase = createServiceClient();
    const { data, error } = await supabase.storage.from("private-documents").createSignedUrl(document.storagePath, 300);
    if (error || !data?.signedUrl) return NextResponse.json({ error: "Document is unavailable" }, { status: 503 });
    await supabase.from("audit_log").insert({
      actor: null,
      actor_role: "public",
      action: "document_access",
      table_name: "partnership_documents",
      row_id: id,
      diff: { title: document.title },
    });
    return NextResponse.redirect(data.signedUrl, { status: 302, headers: { "cache-control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Document is unavailable" }, { status: 503 });
  }
}

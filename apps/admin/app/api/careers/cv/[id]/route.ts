/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { createServiceClient } from "@innovasci/db/service";
import { requireAdmin } from "@/lib/auth";
import { ADMIN_BASE_PATH } from "@/lib/base-path";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const { profile } = await requireAdmin({ prefix: ADMIN_BASE_PATH });
  const supabase = createServiceClient() as any;
  const document = await supabase.from("candidate_documents").select("id,candidate_id,application_id,storage_path,scan_status").eq("id", id).maybeSingle();
  if (!document.data || document.data.scan_status !== "clean") return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (profile.role !== "super_admin") {
    const application = document.data.application_id ? await supabase.from("applications").select("job_id").eq("id", document.data.application_id).maybeSingle() : { data: null };
    const reviewer = application.data?.job_id ? await supabase.from("job_reviewers").select("job_id").eq("job_id", application.data.job_id).eq("profile_id", profile.id).maybeSingle() : { data: null };
    if (!reviewer.data) return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const signed = await supabase.storage.from("cv-uploads").createSignedUrl(document.data.storage_path, 60);
  if (signed.error || !signed.data?.signedUrl) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await supabase.from("candidate_access_log").insert({ candidate_id: document.data.candidate_id, application_id: document.data.application_id, document_id: document.data.id, actor: profile.id, action: "cv_download" });
  return NextResponse.redirect(signed.data.signedUrl, { status: 302, headers: { "cache-control": "no-store" } });
}

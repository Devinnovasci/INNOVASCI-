import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders, json, methodNotAllowed, requiredEnv } from "../_shared/http.ts";
import { safeHttpsUrl, scanArtifact } from "../_shared/security.ts";

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return methodNotAllowed();
  const serviceKey = requiredEnv("SUPABASE_SERVICE_ROLE_KEY");
  const legacyKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const provided = request.headers.get("apikey") ?? request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!provided || (provided !== serviceKey && provided !== legacyKey)) {
    return json({ error: "Worker authentication is required" }, 401);
  }

  const body = (await request.json().catch(() => ({}))) as { submissionId?: unknown };
  const submissionId = typeof body.submissionId === "string" ? body.submissionId : "";
  if (!submissionId) return json({ error: "submissionId is required" }, 400);

  const service = createClient(requiredEnv("SUPABASE_URL"), serviceKey, { auth: { persistSession: false } });
  const { data: submission, error } = await service
    .from("model_submissions")
    .select("id,api_endpoint,artifact_path")
    .eq("id", submissionId)
    .maybeSingle();
  if (error || !submission) return json({ error: "Submission not found" }, 404);

  let failure = "";
  if (submission.api_endpoint && !safeHttpsUrl(submission.api_endpoint)) failure = "The endpoint is not a public HTTPS URL";
  if (!failure && submission.artifact_path) {
    const scan = await scanArtifact(submission.artifact_path);
    if (!scan.clean) failure = scan.reason || "The artifact did not pass malware scanning";
  }

  const now = new Date().toISOString();
  if (failure) {
    await service.from("model_submissions").update({ status: "security_failed", security_notes: failure }).eq("id", submission.id);
    await service.from("evaluation_jobs").update({
      state: "rejected",
      stage: "security_validation",
      finished_at: now,
      stage_log: [{ stage: "security_validation", state: "rejected", reason: failure, at: now }],
    }).eq("submission_id", submission.id);
    return json({ accepted: false, reason: failure }, 422);
  }

  await service.from("model_submissions").update({ status: "accepted", security_notes: null }).eq("id", submission.id);
  await service.from("evaluation_jobs").update({
    state: "queued",
    stage: "interface_validation",
    stage_log: [{ stage: "security_validation", state: "succeeded", at: now }, { stage: "interface_validation", state: "queued", at: now }],
  }).eq("submission_id", submission.id);
  return json({ accepted: true });
});

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { clientIp, corsHeaders, json, methodNotAllowed, requiredEnv, sha256 } from "../_shared/http.ts";
import { safeHttpsUrl, scanArtifact } from "../_shared/security.ts";

const MAX_BYTES = 25 * 1024 * 1024;
const ALLOWED = new Set(["application/pdf", "image/png", "image/jpeg", "image/webp"]);

async function turnstile(token: string, ip: string): Promise<boolean> {
  const secret = Deno.env.get("TURNSTILE_SECRET_KEY") ?? Deno.env.get("TURNSTILE_SECRET");
  if (!secret || !token) return false;
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ secret, response: token, remoteip: ip }),
  });
  if (!response.ok) return false;
  const body = (await response.json()) as { success?: unknown };
  return body.success === true;
}

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return methodNotAllowed();

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json({ error: "A multipart form is required" }, 400);
  }

  const turnstileToken = text(form, "turnstile_token") || text(form, "cf-turnstile-response");
  if (!(await turnstile(turnstileToken, clientIp(request)))) return json({ error: "Turnstile verification failed" }, 403);

  const modelName = text(form, "model_name");
  const modelVersion = text(form, "model_version");
  const developer = text(form, "developer");
  const modelType = text(form, "model_type");
  const contactEmail = text(form, "contact_email");
  const apiEndpoint = text(form, "api_endpoint");
  const license = text(form, "license");
  const capabilities = text(form, "capabilities");
  const benchmarkIds = text(form, "benchmark_ids").split(",").map((id) => id.trim()).filter(Boolean);
  const consent = text(form, "consent") === "true";
  if (!modelName || !modelVersion || !developer || !modelType || !contactEmail || !benchmarkIds.length || !consent) {
    return json({ error: "Model, version, developer, type, contact, benchmarks and consent are required" }, 400);
  }
  if (apiEndpoint && !safeHttpsUrl(apiEndpoint)) return json({ error: "The API endpoint must be a public HTTPS URL" }, 400);

  const artifact = form.get("artifact");
  const file = artifact && typeof artifact === "object" && "arrayBuffer" in artifact ? (artifact as File) : null;
  if (!apiEndpoint && !file) return json({ error: "An HTTPS endpoint or artifact is required" }, 400);
  if (file && (file.size > MAX_BYTES || !ALLOWED.has(file.type))) return json({ error: "Unsupported artifact type or size" }, 400);

  const url = requiredEnv("SUPABASE_URL");
  const service = createClient(url, requiredEnv("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
  const statusToken = crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", "");
  const statusTokenHash = await sha256(statusToken);

  let artifactPath: string | null = null;
  if (file) {
    artifactPath = `models/${crypto.randomUUID()}/${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const upload = await service.storage.from("submissions").upload(artifactPath, await file.arrayBuffer(), { contentType: file.type, upsert: false });
    if (upload.error) return json({ error: "The artifact could not be stored" }, 503);
    const scan = await scanArtifact(artifactPath);
    if (!scan.clean) {
      await service.storage.from("submissions").remove([artifactPath]);
      return json({ error: scan.reason || "The artifact did not pass scanning" }, 422);
    }
  }

  const { data: submission, error } = await service
    .from("model_submissions")
    .insert({
      model_name: modelName,
      model_version: modelVersion,
      developer,
      model_type: modelType,
      api_endpoint: apiEndpoint || null,
      artifact_path: artifactPath,
      license: license || null,
      capabilities: capabilities || null,
      contact_email: contactEmail,
      consent_given: true,
      status: "received",
      status_token_hash: statusTokenHash,
    })
    .select("id")
    .single();
  if (error || !submission) return json({ error: "The submission could not be created" }, 500);

  const { data: benchmarks, error: benchmarkError } = await service
    .from("benchmarks")
    .select("id")
    .in("id", benchmarkIds)
    .eq("status", "published")
    .eq("content_status", "published")
    .eq("benchmark_type", "public");
  if (benchmarkError || !benchmarks || benchmarks.length !== benchmarkIds.length) {
    await service.from("model_submissions").delete().eq("id", submission.id);
    return json({ error: "Every selected benchmark must be published and public" }, 400);
  }

  await service.from("submission_benchmarks").insert(benchmarks.map((benchmark) => ({ submission_id: submission.id, benchmark_id: benchmark.id })));
  await service.from("evaluation_jobs").insert(benchmarks.map((benchmark) => ({
    submission_id: submission.id,
    benchmark_id: benchmark.id,
    stage: "security_validation",
    state: "queued",
    stage_log: [{ stage: "security_validation", state: "queued", at: new Date().toISOString() }],
  })));

  return json({ submissionId: submission.id, statusToken, status: "received" }, 201);
});

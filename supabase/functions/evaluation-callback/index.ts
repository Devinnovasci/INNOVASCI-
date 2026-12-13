import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { constantTimeEqual, corsHeaders, hmacSha256, json, methodNotAllowed, requiredEnv } from "../_shared/http.ts";

type CallbackResult = {
  metric_id?: unknown;
  score?: unknown;
  confidence_interval?: unknown;
  benchmark_version?: unknown;
  dataset_version?: unknown;
  evaluation_code_version?: unknown;
  model_version?: unknown;
  metric_version?: unknown;
  evaluation_environment?: unknown;
  evaluated_on?: unknown;
  model_leakage_check?: unknown;
  experimental_validation_ref?: unknown;
};

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return methodNotAllowed();

  const secret = requiredEnv("ISCF_CALLBACK_SECRET");
  const raw = await request.text();
  const signature = request.headers.get("x-iscf-signature") ?? "";
  if (!constantTimeEqual(await hmacSha256(secret, raw), signature)) return json({ error: "Invalid signature" }, 401);

  let body: { job_id?: unknown; results?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }
  const jobId = typeof body.job_id === "string" ? body.job_id : "";
  const results = Array.isArray(body.results) ? (body.results as CallbackResult[]) : [];
  if (!jobId || results.length === 0) return json({ error: "job_id and results are required" }, 400);

  const service = createClient(requiredEnv("SUPABASE_URL"), requiredEnv("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
  const { data: job, error } = await service
    .from("evaluation_jobs")
    .select("id,submission_id,benchmark_id,stage,state")
    .eq("id", jobId)
    .maybeSingle();
  if (error || !job) return json({ error: "Evaluation job not found" }, 404);
  if (!["running", "queued"].includes(job.state)) return json({ error: "Evaluation job is not running" }, 409);

  const { data: benchmark } = await service
    .from("benchmarks")
    .select("id,version,dataset_id,benchmark_metrics(metric_id)")
    .eq("id", job.benchmark_id)
    .maybeSingle();
  const { data: submission } = await service
    .from("model_submissions")
    .select("id,model_name,model_version,developer,model_type")
    .eq("id", job.submission_id)
    .maybeSingle();
  const { data: dataset } = benchmark?.dataset_id
    ? await service.from("datasets").select("version").eq("id", benchmark.dataset_id).maybeSingle()
    : { data: null };
  if (!benchmark || !submission || !dataset) return json({ error: "Evaluation context is incomplete" }, 409);

  const registered = new Set((benchmark.benchmark_metrics ?? []).map((row: { metric_id: string }) => row.metric_id));
  const rows = results.filter((result) => typeof result.metric_id === "string" && registered.has(result.metric_id) && Number.isFinite(Number(result.score)));
  if (rows.length === 0) return json({ error: "No registered metric result was supplied" }, 422);

  const now = new Date().toISOString();
  const payload = rows.map((result) => ({
    benchmark_id: benchmark.id,
    submission_id: submission.id,
    evaluation_job_id: job.id,
    metric_id: String(result.metric_id),
    score: Number(result.score),
    confidence_interval: result.confidence_interval ?? null,
    benchmark_version: String(result.benchmark_version ?? benchmark.version),
    dataset_version: String(result.dataset_version ?? dataset.version),
    evaluation_code_version: String(result.evaluation_code_version ?? ""),
    model_version: String(result.model_version ?? submission.model_version),
    metric_version: String(result.metric_version ?? "1"),
    evaluation_environment: String(result.evaluation_environment ?? "ISCF"),
    evaluated_on: String(result.evaluated_on ?? now.slice(0, 10)),
    model_leakage_check: String(result.model_leakage_check ?? "not_run"),
    experimental_validation_ref: typeof result.experimental_validation_ref === "string" ? result.experimental_validation_ref : null,
    result_visibility: "internal",
    status: "draft",
    model_name: submission.model_name,
    developer: submission.developer,
    model_type: submission.model_type,
  }));
  const { error: writeError } = await service.from("benchmark_results").upsert(payload, {
    onConflict: "benchmark_id,submission_id,metric_id,benchmark_version",
    ignoreDuplicates: false,
  });
  if (writeError) return json({ error: "Results could not be recorded" }, 500);

  await service.from("evaluation_jobs").update({
    state: "succeeded",
    stage: "results",
    finished_at: now,
    stage_log: [
      { stage: "benchmark_runner", state: "succeeded", at: now },
      { stage: "metrics_engine", state: "succeeded", at: now },
      { stage: "quality_checks", state: "succeeded", at: now },
      { stage: "human_review", state: "queued", at: now },
      { stage: "results", state: "succeeded", at: now },
    ],
  }).eq("id", job.id);

  return json({ recorded: payload.length });
});

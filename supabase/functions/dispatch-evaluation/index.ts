import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders, json, methodNotAllowed, requiredEnv } from "../_shared/http.ts";
import { iscfAdapter } from "../_shared/iscf.ts";

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return methodNotAllowed();
  const serviceKey = requiredEnv("SUPABASE_SERVICE_ROLE_KEY");
  const legacyKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const provided = request.headers.get("apikey") ?? request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!provided || (provided !== serviceKey && provided !== legacyKey)) {
    return json({ error: "Worker authentication is required" }, 401);
  }

  const adapter = iscfAdapter();
  if (!adapter.enabled) return json({ error: "ISCF is not configured; evaluation never runs on Supabase or Vercel" }, 503);

  const service = createClient(requiredEnv("SUPABASE_URL"), serviceKey, { auth: { persistSession: false } });
  const { data: jobs, error } = await service
    .from("evaluation_jobs")
    .select("id,submission_id,benchmark_id,stage,state,stage_log")
    .eq("state", "queued")
    .in("stage", ["interface_validation", "benchmark_selection", "iscf_job"])
    .limit(25);
  if (error) return json({ error: "Evaluation queue could not be read" }, 500);

  const results: Array<{ jobId: string; accepted: boolean; reason?: string }> = [];
  for (const job of jobs ?? []) {
    const now = new Date().toISOString();
    const { data: benchmark } = await service
      .from("benchmarks")
      .select("id,version,dataset_id,benchmark_metrics(metric_id,is_primary)")
      .eq("id", job.benchmark_id)
      .maybeSingle();
    const { data: dataset } = benchmark?.dataset_id
      ? await service.from("datasets").select("version").eq("id", benchmark.dataset_id).maybeSingle()
      : { data: null };
    const metricIds = (benchmark?.benchmark_metrics ?? []).map((row: { metric_id: string }) => row.metric_id);
    if (!benchmark || !dataset || metricIds.length === 0) {
      await service.from("evaluation_jobs").update({
        state: "rejected",
        stage: "benchmark_selection",
        finished_at: now,
        stage_log: [...(job.stage_log ?? []), { stage: "benchmark_selection", state: "rejected", reason: "Benchmark configuration is incomplete", at: now }],
      }).eq("id", job.id);
      results.push({ jobId: job.id, accepted: false, reason: "Benchmark configuration is incomplete" });
      continue;
    }

    try {
      const receipt = await adapter.dispatch({
        jobId: job.id,
        submissionId: job.submission_id,
        benchmarkId: job.benchmark_id,
        benchmarkVersion: String(benchmark.version),
        datasetVersion: String(dataset.version),
        metricIds,
      });
      await service.from("evaluation_jobs").update({
        iscf_job_reference: receipt.iscfJobReference,
        stage: "benchmark_runner",
        state: "running",
        started_at: now,
        stage_log: [
          ...(job.stage_log ?? []),
          { stage: "interface_validation", state: "succeeded", at: now },
          { stage: "benchmark_selection", state: "succeeded", at: now },
          { stage: "iscf_job", state: "succeeded", reference: receipt.iscfJobReference, at: receipt.acceptedAt },
          { stage: "benchmark_runner", state: "running", at: now },
        ],
      }).eq("id", job.id);
      results.push({ jobId: job.id, accepted: true });
    } catch (cause) {
      const reason = cause instanceof Error ? cause.message : "ISCF dispatch failed";
      await service.from("evaluation_jobs").update({
        state: "failed",
        stage: "iscf_job",
        finished_at: now,
        stage_log: [...(job.stage_log ?? []), { stage: "iscf_job", state: "failed", reason, at: now }],
      }).eq("id", job.id);
      results.push({ jobId: job.id, accepted: false, reason });
    }
  }

  return json({ dispatched: results.filter((item) => item.accepted).length, results });
});

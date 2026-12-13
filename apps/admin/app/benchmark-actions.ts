"use server";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";

type LooseClient = { from: (table: string) => any };

const PATH = "/benchmarks";

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function nullable(form: FormData, key: string): string | null {
  const value = text(form, key);
  return value === "" ? null : value;
}

function number(form: FormData, key: string, fallback = 0): number {
  const parsed = Number.parseInt(text(form, key), 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function checked(form: FormData, key: string): boolean {
  return form.get(key) === "on" || form.get(key) === "true";
}

function json(form: FormData, key: string, fallback: unknown): unknown {
  const raw = text(form, key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    fail(`${key} must be valid JSON`);
  }
}

function fail(message: string): never {
  redirect(`${PATH}?error=${encodeURIComponent(message)}`);
}

function done(message: string): never {
  redirect(`${PATH}?ok=${encodeURIComponent(message)}`);
}

async function refresh() {
  revalidatePath("/benchmarks");
  revalidatePath("/benchmarks/explorer");
  revalidatePath("/benchmarks/leaderboard");
  revalidatePath("/benchmarks/methodology");
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) return;
  try {
    await fetch(`${base}/api/revalidate`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-revalidate-secret": secret },
      body: JSON.stringify({ tags: ["benchmarks", "nav"], paths: ["/benchmarks", "/benchmarks/explorer", "/benchmarks/leaderboard", "/benchmarks/methodology"] }),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    // Local revalidation still clears the admin render cache.
  }
}

function ensureContentRole(role: string) {
  if (role !== "super_admin" && role !== "content_admin") fail("This action needs a content role");
}

export async function saveBenchmarkDomain(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can manage benchmark domains");
  const id = text(form, "id");
  const payload = {
    slug: text(form, "slug"),
    name: text(form, "name"),
    description: nullable(form, "description"),
    display_order: number(form, "display_order"),
    is_visible: checked(form, "is_visible"),
    status: text(form, "status") || "draft",
    updated_by: user.id,
  };
  if (!payload.slug || !payload.name) fail("Domain slug and name are required");
  const client = supabase as unknown as LooseClient;
  const result = id ? await client.from("benchmark_domains").update(payload).eq("id", id) : await client.from("benchmark_domains").insert({ ...payload, created_by: user.id });
  if (result.error) fail(result.error.message);
  await refresh();
  done(id ? "Benchmark domain updated" : "Benchmark domain created");
}

export async function saveBenchmarkCategory(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can manage benchmark categories");
  const id = text(form, "id");
  const domainId = text(form, "domain_id");
  if (!domainId || !text(form, "slug") || !text(form, "name")) fail("Domain, slug and name are required");
  const payload = {
    domain_id: domainId,
    slug: text(form, "slug"),
    name: text(form, "name"),
    description: nullable(form, "description"),
    related_engine_id: nullable(form, "related_engine_id"),
    display_order: number(form, "display_order"),
    status: text(form, "status") || "draft",
    updated_by: user.id,
  };
  const client = supabase as unknown as LooseClient;
  const result = id ? await client.from("benchmark_categories").update(payload).eq("id", id) : await client.from("benchmark_categories").insert({ ...payload, created_by: user.id });
  if (result.error) fail(result.error.message);
  await refresh();
  done(id ? "Benchmark category updated" : "Benchmark category created");
}

export async function saveDataset(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin" && profile.role !== "system_admin") fail("Only Super Admin or System Admin can manage datasets");
  const id = text(form, "id");
  const payload = {
    name: text(form, "name"),
    kind: text(form, "kind"),
    version: text(form, "version"),
    provenance: text(form, "provenance"),
    licensing: text(form, "licensing"),
    access_level: text(form, "access_level"),
    privacy_notes: nullable(form, "privacy_notes"),
    security_notes: nullable(form, "security_notes"),
    usage_restrictions: nullable(form, "usage_restrictions"),
    quality_notes: nullable(form, "quality_notes"),
    leakage_check_status: text(form, "leakage_check_status") || "not_run",
    decontamination_status: text(form, "decontamination_status") || "not_run",
    data_fabric_platform_ref: nullable(form, "data_fabric_platform_ref"),
    status: text(form, "status") || "draft",
    updated_by: user.id,
  };
  if (!payload.name || !payload.kind || !payload.version || !payload.provenance || !payload.licensing || !payload.access_level) fail("Dataset name, kind, version, provenance, licensing and access level are required");
  const client = supabase as unknown as LooseClient;
  const result = id ? await client.from("datasets").update(payload).eq("id", id) : await client.from("datasets").insert({ ...payload, created_by: user.id });
  if (result.error) fail(result.error.message);
  await refresh();
  done(id ? "Dataset updated" : "Dataset created");
}

export async function saveDatasetKind(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can manage dataset kinds");
  const slug = text(form, "slug").toLowerCase();
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) fail("Slug must be lowercase words separated by hyphens");
  const payload = {
    name: text(form, "name"),
    display_order: Number(text(form, "display_order") || 0),
    status: text(form, "status") || "published",
  };
  if (!payload.name) fail("Dataset kind name is required");
  const client = supabase as unknown as LooseClient;
  const result = await client.from("dataset_kinds").upsert({ slug, ...payload });
  if (result.error) fail(result.error.message);
  await refresh();
  done("Dataset kind saved");
}

export async function saveMetric(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can manage metrics");
  const id = text(form, "id");
  const payload = {
    name: text(form, "name"),
    metric_type: text(form, "metric_type"),
    version: text(form, "version") || "1",
    description: nullable(form, "description"),
    higher_is_better: checked(form, "higher_is_better"),
    status: text(form, "status") || "draft",
    updated_by: user.id,
  };
  if (!payload.name || !payload.metric_type) fail("Metric name and type are required");
  const client = supabase as unknown as LooseClient;
  const result = id ? await client.from("metrics").update(payload).eq("id", id) : await client.from("metrics").insert({ ...payload, created_by: user.id });
  if (result.error) fail(result.error.message);
  await refresh();
  done(id ? "Metric updated" : "Metric created");
}

export async function saveProtocol(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin" && profile.role !== "system_admin") fail("Only Super Admin or System Admin can manage protocols");
  const id = text(form, "id");
  const payload = {
    name: text(form, "name"),
    description: nullable(form, "description"),
    steps: json(form, "steps", []),
    statistical_testing_method: nullable(form, "statistical_testing_method"),
    status: text(form, "status") || "draft",
    updated_by: user.id,
  };
  if (!payload.name) fail("Protocol name is required");
  const client = supabase as unknown as LooseClient;
  const result = id ? await client.from("evaluation_protocols").update(payload).eq("id", id) : await client.from("evaluation_protocols").insert({ ...payload, created_by: user.id });
  if (result.error) fail(result.error.message);
  await refresh();
  done(id ? "Protocol updated" : "Protocol created");
}

export async function saveMethodology(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can publish methodology");
  const id = text(form, "id");
  const payload = {
    slug: text(form, "slug"),
    title: text(form, "title"),
    body: json(form, "body", {}),
    display_order: number(form, "display_order"),
    status: text(form, "status") || "draft",
    updated_by: user.id,
  };
  if (!payload.slug || !payload.title) fail("Methodology slug and title are required");
  const client = supabase as unknown as LooseClient;
  const result = id ? await client.from("methodology_sections").update(payload).eq("id", id) : await client.from("methodology_sections").insert({ ...payload, created_by: user.id });
  if (result.error) fail(result.error.message);
  await refresh();
  done(id ? "Methodology section updated" : "Methodology section created");
}

export async function saveBenchmark(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  ensureContentRole(profile.role);
  const id = text(form, "id");
  const status = text(form, "content_status") || "draft";
  if (profile.role !== "super_admin" && !["draft", "in_review"].includes(status)) fail("Content Admin may save drafts or submit for review only");
  const payload = {
    domain_id: text(form, "domain_id"),
    category_id: text(form, "category_id"),
    slug: text(form, "slug"),
    name: text(form, "name"),
    acronym: nullable(form, "acronym"),
    benchmark_type: text(form, "benchmark_type") || "public",
    evaluation_kind: text(form, "evaluation_kind") || "offline",
    modality: nullable(form, "modality"),
    task: nullable(form, "task"),
    description: nullable(form, "description"),
    scientific_problem: nullable(form, "scientific_problem"),
    task_definition: nullable(form, "task_definition"),
    methodology: nullable(form, "methodology"),
    limitations: nullable(form, "limitations"),
    citation: nullable(form, "citation"),
    dataset_id: nullable(form, "dataset_id"),
    protocol_id: nullable(form, "protocol_id"),
    version: text(form, "version") || "1.0",
    requires_experimental_validation: checked(form, "requires_experimental_validation"),
    related_platform_id: nullable(form, "related_platform_id"),
    featured: checked(form, "featured"),
    display_order: number(form, "display_order"),
    status: text(form, "benchmark_status") || "draft",
    content_status: status,
    seo_title: nullable(form, "seo_title"),
    seo_description: nullable(form, "seo_description"),
    canonical_path: nullable(form, "canonical_path"),
    updated_by: user.id,
  };
  if (!payload.domain_id || !payload.category_id || !payload.slug || !payload.name) fail("Domain, category, slug and name are required");
  const client = supabase as unknown as LooseClient;
  const result = id
    ? await client.from("benchmarks").update(payload).eq("id", id).select("id").single()
    : await client.from("benchmarks").insert({ ...payload, created_by: user.id }).select("id").single();
  if (result.error) fail(result.error.message);

  const benchmarkId = id || result.data.id;
  const primaryMetricId = nullable(form, "primary_metric_id");
  const metricIds = form.getAll("metric_ids").filter((value): value is string => typeof value === "string" && value.length > 0);
  const dimensionIds = form.getAll("dimension_ids").filter((value): value is string => typeof value === "string" && value.length > 0);
  if (metricIds.length > 0) {
    await client.from("benchmark_metrics").delete().eq("benchmark_id", benchmarkId);
    await client.from("benchmark_metrics").insert(metricIds.map((metricId) => ({ benchmark_id: benchmarkId, metric_id: metricId, is_primary: metricId === primaryMetricId })));
  }
  if (dimensionIds.length > 0) {
    await client.from("benchmark_dimensions").delete().eq("benchmark_id", benchmarkId);
    await client.from("benchmark_dimensions").insert(dimensionIds.map((dimensionId) => ({ benchmark_id: benchmarkId, dimension_id: dimensionId })));
  }
  await refresh();
  done(id ? "Benchmark saved" : "Benchmark created");
}

async function setBenchmarkStatus(id: string, status: string, contentStatus: string, message: string) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can change publication state");
  const payload: Record<string, unknown> = { status, content_status: contentStatus, updated_by: user.id };
  if (status === "published") payload.published_at = new Date().toISOString();
  if (status === "archived") payload.archived_at = new Date().toISOString();
  const client = supabase as unknown as LooseClient;
  const result = await client.from("benchmarks").update(payload).eq("id", id);
  if (result.error) fail(result.error.message);
  await refresh();
  done(message);
}

export async function publishBenchmark(form: FormData) {
  const id = text(form, "id");
  if (!id) fail("Benchmark is required");
  await setBenchmarkStatus(id, "published", "published", "Benchmark published");
}

export async function unpublishBenchmark(form: FormData) {
  const id = text(form, "id");
  if (!id) fail("Benchmark is required");
  await setBenchmarkStatus(id, "draft", "draft", "Benchmark unpublished");
}

export async function archiveBenchmark(form: FormData) {
  const id = text(form, "id");
  if (!id) fail("Benchmark is required");
  await setBenchmarkStatus(id, "archived", "archived", "Benchmark archived");
}

export async function duplicateBenchmark(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  ensureContentRole(profile.role);
  const id = text(form, "id");
  if (!id) fail("Benchmark is required");
  const client = supabase as unknown as LooseClient;
  const source = await client.from("benchmarks").select("*").eq("id", id).single();
  if (source.error || !source.data) fail("Benchmark not found");
  const copy = { ...source.data } as Record<string, unknown>;
  for (const key of ["id", "created_at", "updated_at", "published_at", "archived_at"]) delete copy[key];
  copy.slug = `${String(source.data.slug)}-copy-${Date.now().toString(36)}`;
  copy.name = `${String(source.data.name)} (copy)`;
  copy.status = "draft";
  copy.content_status = "draft";
  copy.featured = false;
  copy.created_by = user.id;
  copy.updated_by = user.id;
  const inserted = await client.from("benchmarks").insert(copy).select("id").single();
  if (inserted.error) fail(inserted.error.message);
  const [metrics, dimensions] = await Promise.all([
    client.from("benchmark_metrics").select("metric_id, is_primary").eq("benchmark_id", id),
    client.from("benchmark_dimensions").select("dimension_id").eq("benchmark_id", id),
  ]);
  if (metrics.data?.length) await client.from("benchmark_metrics").insert(metrics.data.map((row: any) => ({ benchmark_id: inserted.data.id, metric_id: row.metric_id, is_primary: row.is_primary })));
  if (dimensions.data?.length) await client.from("benchmark_dimensions").insert(dimensions.data.map((row: any) => ({ benchmark_id: inserted.data.id, dimension_id: row.dimension_id })));
  await refresh();
  done("Benchmark duplicated as a draft");
}

export async function saveBenchmarkApproval(form: FormData) {
  const { supabase, user } = await requireAdmin();
  const contentType = text(form, "content_type");
  const contentId = text(form, "content_id");
  const stage = text(form, "stage");
  const comments = text(form, "comments");
  if (!contentType || !contentId || !stage || !comments) fail("Approval content, stage and comments are required");
  const client = supabase as unknown as LooseClient;
  const result = await client.from("benchmark_approvals").insert({ content_type: contentType, content_id: contentId, stage, reviewer_id: user.id, comments });
  if (result.error) fail(result.error.message);
  await refresh();
  done("Approval signed");
}

export async function grantReviewerScope(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can grant reviewer scopes");
  const userId = text(form, "user_id");
  const scope = text(form, "scope");
  if (!userId || !scope) fail("User and scope are required");
  const client = supabase as unknown as LooseClient;
  const result = await client.from("benchmark_reviewer_scopes").upsert({ user_id: userId, scope, granted_by: user.id });
  if (result.error) fail(result.error.message);
  done("Reviewer scope granted");
}

export async function saveBenchmarkResult(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  ensureContentRole(profile.role);
  const benchmarkId = text(form, "benchmark_id");
  const submissionId = text(form, "submission_id");
  const metricId = text(form, "metric_id");
  if (!benchmarkId || !submissionId || !metricId) fail("Benchmark, submission and metric are required");
  const client = supabase as unknown as LooseClient;
  const [benchmark, submission] = await Promise.all([
    client.from("benchmarks").select("version, dataset_id").eq("id", benchmarkId).single(),
    client.from("model_submissions").select("model_name, model_version, developer, model_type").eq("id", submissionId).single(),
  ]);
  if (benchmark.error || !benchmark.data || submission.error || !submission.data) fail("Benchmark or submission not found");
  const dataset = benchmark.data.dataset_id ? await client.from("datasets").select("version").eq("id", benchmark.data.dataset_id).single() : null;
  const result = await client.from("benchmark_results").insert({
    benchmark_id: benchmarkId,
    submission_id: submissionId,
    metric_id: metricId,
    score: Number(text(form, "score")),
    benchmark_version: String(benchmark.data.version),
    dataset_version: String(dataset?.data?.version ?? "unknown"),
    evaluation_code_version: text(form, "evaluation_code_version") || "unknown",
    model_version: String(submission.data.model_version),
    metric_version: text(form, "metric_version") || "1",
    evaluation_environment: text(form, "evaluation_environment") || "ISCF",
    evaluated_on: text(form, "evaluated_on") || new Date().toISOString().slice(0, 10),
    model_leakage_check: text(form, "model_leakage_check") || "not_run",
    experimental_validation_ref: nullable(form, "experimental_validation_ref"),
    result_visibility: text(form, "result_visibility") || "internal",
    corrects_result_id: nullable(form, "corrects_result_id"),
    correction_note: nullable(form, "correction_note"),
    status: "draft",
    model_name: String(submission.data.model_name),
    developer: String(submission.data.developer),
    model_type: String(submission.data.model_type),
    created_by: user.id,
    updated_by: user.id,
  });
  if (result.error) fail(result.error.message);
  await refresh();
  done("Result saved as draft");
}

export async function publishBenchmarkResult(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can publish results");
  const id = text(form, "id");
  if (!id) fail("Result is required");
  const client = supabase as unknown as LooseClient;
  const result = await client.from("benchmark_results").update({ status: "published", published_at: new Date().toISOString(), updated_by: user.id }).eq("id", id);
  if (result.error) fail(result.error.message);
  await refresh();
  done("Result published");
}

export async function queueEvaluationJob(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin" && profile.role !== "system_admin") fail("Only Super Admin or System Admin can dispatch jobs");
  const submissionId = text(form, "submission_id");
  const benchmarkId = text(form, "benchmark_id");
  if (!submissionId || !benchmarkId) fail("Submission and benchmark are required");
  const client = supabase as unknown as LooseClient;
  const result = await client.from("evaluation_jobs").insert({ submission_id: submissionId, benchmark_id: benchmarkId, stage: "security_validation", state: "queued" });
  if (result.error) fail(result.error.message);
  done("Evaluation job queued");
}

export async function approveModelSubmission(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can approve a model submission");
  const id = text(form, "id");
  if (!id) fail("Submission is required");
  const client = supabase as unknown as LooseClient;
  const result = await client.from("model_submissions").update({ status: "accepted" }).eq("id", id);
  if (result.error) fail(result.error.message);
  done("Model submission accepted");
}

export async function saveBenchmarkSection(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can change benchmark page composition");
  const id = text(form, "id");
  if (!id) fail("Section is required");
  const status = text(form, "status") || "draft";
  const data = json(form, "data", {});
  const client = supabase as unknown as LooseClient;
  const result = await client.from("page_sections").update({ data, status, updated_by: user.id }).eq("id", id);
  if (result.error) fail(result.error.message);
  await refresh();
  done("Benchmark section saved in its locked position");
}

export async function saveBenchmarkSeo(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can change benchmark SEO and visibility");
  const id = text(form, "id");
  if (!id) fail("Benchmark is required");
  const client = supabase as unknown as LooseClient;
  const result = await client.from("benchmarks").update({
    seo_title: nullable(form, "seo_title"),
    seo_description: nullable(form, "seo_description"),
    canonical_path: nullable(form, "canonical_path"),
    featured: checked(form, "featured"),
    display_order: number(form, "display_order"),
    updated_by: user.id,
  }).eq("id", id);
  if (result.error) fail(result.error.message);
  await refresh();
  done("Benchmark SEO and ordering saved");
}

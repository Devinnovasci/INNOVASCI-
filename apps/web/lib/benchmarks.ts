/* eslint-disable @typescript-eslint/no-explicit-any */
import "server-only";

import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";

type Row = Record<string, any>;
type LooseClient = { from: (table: string) => any; rpc: (name: string, args?: Record<string, unknown>) => any };

export const BENCHMARK_CACHE_SECONDS = 300;

export const BENCHMARK_STATIC_PATHS = [
  "/benchmarks",
  "/benchmarks/explorer",
  "/benchmarks/leaderboard",
  "/benchmarks/methodology",
  "/benchmarks/submit",
] as const;

export const BENCHMARK_SECTION_ORDER = [
  "hero",
  "categories",
  "featured",
  "explorer",
  "leaderboard",
  "comparison",
  "methodology",
  "submit",
  "cta",
] as const;

export type BenchmarkSection = {
  id: string;
  type: string;
  position: number;
  data: Record<string, unknown>;
  status: string;
};

export type BenchmarkSummary = {
  id: string;
  slug: string;
  name: string;
  acronym: string | null;
  domainId: string;
  domainSlug: string;
  domainName: string;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  benchmarkType: string;
  evaluationKind: string;
  modality: string | null;
  task: string | null;
  description: string | null;
  scientificProblem: string | null;
  taskDefinition: string | null;
  methodology: string | null;
  limitations: string | null;
  citation: string | null;
  version: string;
  featured: boolean;
  displayOrder: number;
  publishedAt: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  canonicalPath: string | null;
  requiresExperimentalValidation: boolean;
  datasetId: string | null;
  datasetName: string | null;
  datasetVersion: string | null;
  datasetLicense: string | null;
  datasetKind: string | null;
  datasetProvenance: string | null;
  datasetAccessLevel: string | null;
  datasetPrivacyNotes: string | null;
  datasetSecurityNotes: string | null;
  datasetUsageRestrictions: string | null;
  datasetQualityNotes: string | null;
  datasetLeakageCheckStatus: string | null;
  datasetDecontaminationStatus: string | null;
  metricId: string | null;
  metricName: string | null;
  metricVersion: string | null;
  metricHigherIsBetter: boolean;
  protocolId: string | null;
  protocolName: string | null;
  protocolDescription: string | null;
  protocolSteps: unknown;
  protocolStatisticalTesting: string | null;
  platformId: string | null;
  platformSlug: string | null;
  platformName: string | null;
  engineId: string | null;
  engineName: string | null;
  enginePlatformSlug: string | null;
};

export type BenchmarkDomain = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  platformId: string | null;
  platformSlug: string | null;
  platformName: string | null;
  displayOrder: number;
  categories: Array<{ id: string; slug: string; name: string; description: string | null; relatedEngineId: string | null; engineName: string | null; enginePlatformSlug: string | null; displayOrder: number }>;
};

export type BenchmarkResultRow = {
  id: string;
  submissionId: string;
  benchmarkId: string;
  benchmarkSlug: string;
  benchmarkName: string;
  benchmarkVersion: string;
  domainId: string;
  domainSlug: string;
  domainName: string;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  datasetName: string;
  datasetVersion: string;
  metricId: string;
  metricName: string;
  metricVersion: string;
  higherIsBetter: boolean;
  score: number;
  confidenceInterval: unknown;
  evaluationCodeVersion: string;
  modelName: string;
  modelVersion: string;
  developer: string;
  modelType: string;
  evaluationEnvironment: string;
  evaluatedOn: string;
  publishedAt: string | null;
  resultVisibility: string;
  correctsResultId: string | null;
  correctionNote: string | null;
};

export type LeaderboardRow = BenchmarkResultRow & {
  dimensionId: string;
  dimensionSlug: string;
  dimensionName: string;
  isOverall: boolean;
  dimensionOrder: number;
  rank: number;
};

export type BenchmarkLanding = {
  page: Row | null;
  seo: Row | null;
  sections: BenchmarkSection[];
  domains: BenchmarkDomain[];
  benchmarks: BenchmarkSummary[];
  featured: BenchmarkSummary[];
  leaderboard: LeaderboardRow[];
  dimensions: Row[];
  methodology: Row[];
};

export type BenchmarkDetail = {
  benchmark: BenchmarkSummary;
  metrics: Row[];
  dimensions: Row[];
  baselines: Row[];
  versions: Row[];
  related: BenchmarkSummary[];
  results: BenchmarkResultRow[];
  leaderboard: LeaderboardRow[];
};

function client(): LooseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  }) as unknown as LooseClient;
}

async function rows(supabase: LooseClient, table: string, configure?: (query: any) => any): Promise<Row[]> {
  let query = supabase.from(table).select("*");
  if (configure) query = configure(query);
  const { data, error } = await query;
  if (error) {
    console.error(`${table} read failed`, error.message);
    return [];
  }
  return (data ?? []) as Row[];
}

function section(row: Row): BenchmarkSection {
  return {
    id: String(row.id),
    type: String(row.type),
    position: Number(row.position ?? 0),
    data: row.data && typeof row.data === "object" && !Array.isArray(row.data) ? (row.data as Record<string, unknown>) : {},
    status: String(row.status ?? "draft"),
  };
}

function number(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

export function benchmarkSummary(row: Row): BenchmarkSummary {
  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    acronym: text(row.acronym),
    domainId: String(row.domain_id),
    domainSlug: String(row.domain_slug),
    domainName: String(row.domain_name),
    categoryId: String(row.category_id),
    categorySlug: String(row.category_slug),
    categoryName: String(row.category_name),
    benchmarkType: String(row.benchmark_type),
    evaluationKind: String(row.evaluation_kind),
    modality: text(row.modality),
    task: text(row.task),
    description: text(row.description),
    scientificProblem: text(row.scientific_problem),
    taskDefinition: text(row.task_definition),
    methodology: text(row.methodology),
    limitations: text(row.limitations),
    citation: text(row.citation),
    version: String(row.version ?? "1.0"),
    featured: Boolean(row.featured),
    displayOrder: number(row.display_order),
    publishedAt: text(row.published_at),
    seoTitle: text(row.seo_title),
    seoDescription: text(row.seo_description),
    canonicalPath: text(row.canonical_path),
    requiresExperimentalValidation: Boolean(row.requires_experimental_validation),
    datasetId: text(row.dataset_id),
    datasetName: text(row.dataset_name),
    datasetVersion: text(row.dataset_version),
    datasetLicense: text(row.dataset_license),
    datasetKind: text(row.dataset_kind),
    datasetProvenance: text(row.dataset_provenance),
    datasetAccessLevel: text(row.dataset_access_level),
    datasetPrivacyNotes: text(row.dataset_privacy_notes),
    datasetSecurityNotes: text(row.dataset_security_notes),
    datasetUsageRestrictions: text(row.dataset_usage_restrictions),
    datasetQualityNotes: text(row.dataset_quality_notes),
    datasetLeakageCheckStatus: text(row.dataset_leakage_check_status),
    datasetDecontaminationStatus: text(row.dataset_decontamination_status),
    metricId: text(row.metric_id),
    metricName: text(row.metric_name),
    metricVersion: text(row.metric_version),
    metricHigherIsBetter: row.metric_higher_is_better !== false,
    protocolId: text(row.protocol_id),
    protocolName: text(row.protocol_name),
    protocolDescription: text(row.protocol_description),
    protocolSteps: row.protocol_steps ?? null,
    protocolStatisticalTesting: text(row.protocol_statistical_testing),
    platformId: text(row.platform_id),
    platformSlug: text(row.platform_slug),
    platformName: text(row.platform_name),
    engineId: text(row.engine_id),
    engineName: text(row.engine_name),
    enginePlatformSlug: text(row.engine_platform_slug),
  };
}

export function benchmarkResult(row: Row): BenchmarkResultRow {
  return {
    id: String(row.id),
    submissionId: String(row.submission_id),
    benchmarkId: String(row.benchmark_id),
    benchmarkSlug: String(row.benchmark_slug),
    benchmarkName: String(row.benchmark_name),
    benchmarkVersion: String(row.benchmark_version),
    domainId: String(row.domain_id),
    domainSlug: String(row.domain_slug),
    domainName: String(row.domain_name),
    categoryId: String(row.category_id),
    categorySlug: String(row.category_slug),
    categoryName: String(row.category_name),
    datasetName: String(row.dataset_name),
    datasetVersion: String(row.dataset_version),
    metricId: String(row.metric_id),
    metricName: String(row.metric_name),
    metricVersion: String(row.metric_version),
    higherIsBetter: row.higher_is_better !== false,
    score: Number(row.score),
    confidenceInterval: row.confidence_interval,
    evaluationCodeVersion: String(row.evaluation_code_version),
    modelName: String(row.model_name),
    modelVersion: String(row.model_version),
    developer: String(row.developer),
    modelType: String(row.model_type),
    evaluationEnvironment: String(row.evaluation_environment),
    evaluatedOn: String(row.evaluated_on),
    publishedAt: text(row.published_at),
    resultVisibility: String(row.result_visibility),
    correctsResultId: text(row.corrects_result_id),
    correctionNote: text(row.correction_note),
  };
}

export function leaderboardRow(row: Row): LeaderboardRow {
  return {
    ...benchmarkResult(row),
    dimensionId: String(row.dimension_id),
    dimensionSlug: String(row.dimension_slug),
    dimensionName: String(row.dimension_name),
    isOverall: Boolean(row.is_overall),
    dimensionOrder: number(row.dimension_order),
    rank: number(row.rank),
  };
}

async function fetchLanding(): Promise<BenchmarkLanding> {
  const supabase = client();
  if (!supabase) return { page: null, seo: null, sections: [], domains: [], benchmarks: [], featured: [], leaderboard: [], dimensions: [], methodology: [] };

  const [pageRows, sectionRows, domainRows, categoryRows, benchmarkRows, featuredRows, leaderboardRows, methodologyRows, platformRows, componentRows, dimensionRows] = await Promise.all([
    rows(supabase, "pages", (q) => q.eq("slug", "benchmarks").eq("status", "published").eq("is_visible", true).is("archived_at", null).limit(1)),
    rows(supabase, "page_sections", (q) => q.order("position", { ascending: true })),
    rows(supabase, "benchmark_domains", (q) => q.order("display_order", { ascending: true })),
    rows(supabase, "benchmark_categories", (q) => q.order("display_order", { ascending: true })),
    rows(supabase, "v_public_benchmarks", (q) => q.order("domain_name").order("category_name").order("display_order")),
    rows(supabase, "v_public_benchmarks", (q) => q.eq("featured", true).order("display_order").limit(3)),
    rows(supabase, "v_public_leaderboard", (q) => q.order("dimension_order").order("rank").limit(120)),
    rows(supabase, "methodology_sections", (q) => q.order("display_order")),
    rows(supabase, "platforms", (q) => q.select("id, slug, name")),
    rows(supabase, "platform_components", (q) => q.select("id, parent_platform_id, name")),
    rows(supabase, "leaderboard_dimensions", (q) => q.order("display_order")),
  ]);

  const page = pageRows[0] ?? null;
  const seo = page ? (await rows(supabase, "seo_meta", (q) => q.eq("content_type", "benchmarks").eq("content_id", page.id).limit(1)))[0] ?? null : null;
  const sections = page
    ? sectionRows.filter((row) => row.page_id === page.id && row.status === "published" && !row.archived_at).map(section)
    : [];
  const categoriesByDomain = new Map<string, BenchmarkDomain["categories"]>();
  for (const row of categoryRows) {
    const list = categoriesByDomain.get(String(row.domain_id)) ?? [];
    list.push({
      id: String(row.id),
      slug: String(row.slug),
      name: String(row.name),
      description: text(row.description),
      relatedEngineId: text(row.related_engine_id),
      engineName: componentRows.find((component) => component.id === row.related_engine_id)?.name ?? null,
      enginePlatformSlug: platformRows.find((platform) => platform.id === componentRows.find((component) => component.id === row.related_engine_id)?.parent_platform_id)?.slug ?? null,
      displayOrder: number(row.display_order),
    });
    categoriesByDomain.set(String(row.domain_id), list);
  }

  return {
    page,
    seo,
    sections,
    domains: domainRows.map((row) => ({
      id: String(row.id),
      slug: String(row.slug),
      name: String(row.name),
      description: text(row.description),
      platformId: text(row.platform_id),
      platformSlug: platformRows.find((platform) => platform.id === row.platform_id)?.slug ?? null,
      platformName: platformRows.find((platform) => platform.id === row.platform_id)?.name ?? null,
      displayOrder: number(row.display_order),
      categories: categoriesByDomain.get(String(row.id)) ?? [],
    })),
    benchmarks: benchmarkRows.map(benchmarkSummary),
    featured: featuredRows.map(benchmarkSummary),
    leaderboard: leaderboardRows.map(leaderboardRow),
    dimensions: dimensionRows,
    methodology: methodologyRows,
  };
}

export const getBenchmarkLanding = unstable_cache(fetchLanding, ["benchmark-landing"], {
  revalidate: BENCHMARK_CACHE_SECONDS,
  tags: ["benchmarks", "nav"],
});

export async function searchBenchmarks(filters: {
  q?: string;
  domain?: string;
  category?: string;
  modality?: string;
  evaluation?: string;
}): Promise<BenchmarkSummary[]> {
  const supabase = client();
  if (!supabase) return [];
  const { data, error } = await supabase.rpc("search_benchmarks", {
    p_query: filters.q ?? null,
    p_domain: filters.domain ?? null,
    p_category: filters.category ?? null,
    p_modality: filters.modality ?? null,
    p_evaluation_kind: filters.evaluation ?? null,
  });
  if (error) {
    console.error("search_benchmarks failed", error.message);
    return [];
  }
  return ((data ?? []) as Row[]).map(benchmarkSummary);
}

export async function getBenchmarkLeaderboard(): Promise<{ dimensions: Row[]; rows: LeaderboardRow[] }> {
  const supabase = client();
  if (!supabase) return { dimensions: [], rows: [] };
  const [dimensions, data] = await Promise.all([
    rows(supabase, "leaderboard_dimensions", (q) => q.order("display_order")),
    rows(supabase, "v_public_leaderboard", (q) => q.order("dimension_order").order("benchmark_name").order("rank")),
  ]);
  return { dimensions, rows: data.map(leaderboardRow) };
}

export async function getBenchmarkComparison(): Promise<{ models: Array<{ submissionId: string; label: string; developer: string; modelType: string }>; results: BenchmarkResultRow[] }> {
  const supabase = client();
  if (!supabase) return { models: [], results: [] };
  const data = await rows(supabase, "v_public_results", (q) => q.order("model_name").order("model_version"));
  const models = new Map<string, { submissionId: string; label: string; developer: string; modelType: string }>();
  for (const row of data) {
    const result = benchmarkResult(row);
    if (!models.has(result.submissionId)) {
      models.set(result.submissionId, {
        submissionId: result.submissionId,
        label: `${result.modelName} ${result.modelVersion}`,
        developer: result.developer,
        modelType: result.modelType,
      });
    }
  }
  return { models: [...models.values()], results: data.map(benchmarkResult) };
}

export async function getBenchmarkDetail(domain: string, slug: string): Promise<BenchmarkDetail | null> {
  const supabase = client();
  if (!supabase) return null;
  const rowsData = await rows(supabase, "v_public_benchmarks", (q) => q.eq("domain_slug", domain).eq("slug", slug).limit(1));
  const benchmark = rowsData[0] ? benchmarkSummary(rowsData[0]) : null;
  if (!benchmark) return null;

  const [metrics, dimensions, baselines, versions, relatedRows, resultRows, leaderboardRows] = await Promise.all([
    rows(supabase, "benchmark_metrics", (q) => q.eq("benchmark_id", benchmark.id)),
    rows(supabase, "benchmark_dimensions", (q) => q.eq("benchmark_id", benchmark.id)),
    rows(supabase, "benchmark_baselines", (q) => q.eq("benchmark_id", benchmark.id).order("label")),
    rows(supabase, "benchmark_versions", (q) => q.eq("benchmark_id", benchmark.id).order("released_at", { ascending: false })),
    rows(supabase, "benchmark_related", (q) => q.eq("benchmark_id", benchmark.id)),
    rows(supabase, "v_public_results", (q) => q.eq("benchmark_id", benchmark.id).order("score", { ascending: false })),
    rows(supabase, "v_public_leaderboard", (q) => q.eq("benchmark_id", benchmark.id).order("dimension_order").order("rank")),
  ]);

  const metricIds = metrics.map((row) => row.metric_id);
  const dimensionIds = dimensions.map((row) => row.dimension_id);
  const relatedIds = relatedRows.map((row) => row.related_id);
  const [metricRows, dimensionRows, relatedBenchmarks] = await Promise.all([
    metricIds.length ? rows(supabase, "metrics", (q) => q.in("id", metricIds)) : Promise.resolve([]),
    dimensionIds.length ? rows(supabase, "leaderboard_dimensions", (q) => q.in("id", dimensionIds)) : Promise.resolve([]),
    relatedIds.length ? rows(supabase, "v_public_benchmarks", (q) => q.in("id", relatedIds)) : Promise.resolve([]),
  ]);

  return {
    benchmark,
    metrics: metrics.map((row) => ({ ...row, metric: metricRows.find((metric) => metric.id === row.metric_id) ?? null })),
    dimensions: dimensionRows,
    baselines,
    versions,
    related: relatedBenchmarks.map(benchmarkSummary),
    results: resultRows.map(benchmarkResult),
    leaderboard: leaderboardRows.map(leaderboardRow),
  };
}

export async function getBenchmarkMethodology(): Promise<Row[]> {
  const supabase = client();
  if (!supabase) return [];
  return rows(supabase, "methodology_sections", (q) => q.order("display_order"));
}

export async function getBenchmarkMenu(): Promise<BenchmarkDomain[]> {
  const supabase = client();
  if (!supabase) return [];
  const [domainRows, categoryRows, platformRows, componentRows] = await Promise.all([
    rows(supabase, "benchmark_domains", (q) => q.order("display_order")),
    rows(supabase, "benchmark_categories", (q) => q.order("display_order")),
    rows(supabase, "platforms", (q) => q.select("id, slug, name")),
    rows(supabase, "platform_components", (q) => q.select("id, parent_platform_id, name")),
    rows(supabase, "leaderboard_dimensions", (q) => q.order("display_order")),
  ]);
  return domainRows.map((row) => ({
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    description: text(row.description),
    platformId: text(row.platform_id),
    platformSlug: platformRows.find((platform) => platform.id === row.platform_id)?.slug ?? null,
    platformName: platformRows.find((platform) => platform.id === row.platform_id)?.name ?? null,
    displayOrder: number(row.display_order),
    categories: categoryRows.filter((category) => category.domain_id === row.id).map((category) => ({
      id: String(category.id),
      slug: String(category.slug),
      name: String(category.name),
      description: text(category.description),
      relatedEngineId: text(category.related_engine_id),
      engineName: componentRows.find((component) => component.id === category.related_engine_id)?.name ?? null,
      enginePlatformSlug: platformRows.find((platform) => platform.id === componentRows.find((component) => component.id === category.related_engine_id)?.parent_platform_id)?.slug ?? null,
      displayOrder: number(category.display_order),
    })),
  }));
}

export async function getBenchmarkSitemapRows(): Promise<Array<{ url: string; lastModified: string; changeFrequency: "weekly" | "monthly"; priority: number }>> {
  const supabase = client();
  if (!supabase) return [];
  const data = await rows(supabase, "v_public_benchmarks", (q) => q.order("domain_name").order("name"));
  const now = new Date().toISOString();
  return [
    ...BENCHMARK_STATIC_PATHS.map((url) => ({ url, lastModified: now, changeFrequency: "monthly" as const, priority: url === "/benchmarks" ? 0.8 : 0.6 })),
    ...data.map((row) => ({
      url: `/benchmarks/${row.domain_slug}/${row.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.5,
    })),
  ];
}

export function sectionData(section: BenchmarkSection | undefined): Record<string, unknown> {
  return section?.data ?? {};
}

export function textField(data: Record<string, unknown>, key: string): string {
  const value = data[key];
  return typeof value === "string" ? value : "";
}

export function ctaLinks(data: Record<string, unknown>): Array<{ label: string; href: string }> {
  const links: Array<{ label: string; href: string }> = [];
  const primaryLabel = textField(data, "primary_cta_label");
  const primaryHref = textField(data, "primary_cta_href");
  const secondaryLabel = textField(data, "secondary_cta_label");
  const secondaryHref = textField(data, "secondary_cta_href");
  if (primaryLabel && primaryHref) links.push({ label: primaryLabel, href: primaryHref });
  if (secondaryLabel && secondaryHref) links.push({ label: secondaryLabel, href: secondaryHref });
  return links;
}

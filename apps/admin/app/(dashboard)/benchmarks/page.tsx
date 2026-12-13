/* eslint-disable @typescript-eslint/no-explicit-any */
import { requireAdmin } from "@/lib/auth";
import { buttonClass, Field, inputClass, Notice, secondaryButtonClass, StatusBadge } from "../../ui";
import {
  approveModelSubmission,
  archiveBenchmark,
  duplicateBenchmark,
  grantReviewerScope,
  publishBenchmark,
  publishBenchmarkResult,
  queueEvaluationJob,
  saveBenchmark,
  saveBenchmarkApproval,
  saveBenchmarkCategory,
  saveBenchmarkDomain,
  saveBenchmarkResult,
  saveBenchmarkSeo,
  saveBenchmarkSection,
  saveDataset,
  saveDatasetKind,
  saveMethodology,
  saveMetric,
  saveProtocol,
  unpublishBenchmark,
} from "../../benchmark-actions";

type LooseClient = { from: (table: string) => any };

export default async function AdminBenchmarksPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const { supabase } = await requireAdmin();
  const client = supabase as unknown as LooseClient;
  const [pages, pageSections, domains, categories, datasets, kinds, metrics, protocols, dimensions, benchmarks, approvals, scopes, submissions, jobs, results, profiles, components, platforms] = await Promise.all([
    client.from("pages").select("id, slug, title, status").eq("slug", "benchmarks"),
    client.from("page_sections").select("*").order("position"),
    client.from("benchmark_domains").select("*").order("display_order"),
    client.from("benchmark_categories").select("*").order("display_order"),
    client.from("datasets").select("*").order("name"),
    client.from("dataset_kinds").select("*").order("display_order"),
    client.from("metrics").select("*").order("name"),
    client.from("evaluation_protocols").select("*").order("name"),
    client.from("leaderboard_dimensions").select("*").order("display_order"),
    client.from("benchmarks").select("*").order("name"),
    client.from("benchmark_approvals").select("*").order("approved_at", { ascending: false }),
    client.from("benchmark_reviewer_scopes").select("*"),
    client.from("model_submissions").select("id, model_name, model_version, developer, status").order("submitted_at", { ascending: false }),
    client.from("evaluation_jobs").select("*").order("created_at", { ascending: false }),
    client.from("benchmark_results").select("*").order("created_at", { ascending: false }),
    client.from("profiles").select("id, full_name, role").order("full_name"),
    client.from("platform_components").select("id, name, parent_platform_id").order("name"),
    client.from("platforms").select("id, name").order("name"),
  ]);
  const error = typeof params.error === "string" ? params.error : undefined;
  const ok = typeof params.ok === "string" ? params.ok : undefined;
  const data = (result: { data?: any[] }) => result.data ?? [];
  const benchmarkPage = data(pages).find((row) => row.slug === "benchmarks");
  const benchmarkSections = benchmarkPage ? data(pageSections).filter((row) => row.page_id === benchmarkPage.id && !row.archived_at) : [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold">Benchmark Management System</h1>
        <p className="mt-2 max-w-measure text-sm text-ink-muted">Scientific taxonomy, datasets, approvals, submissions, evaluation jobs and published results. Publishing is gated by the full review chain.</p>
      </div>
      <Notice error={error} ok={ok} />
      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {[
          ["Domains", data(domains).length],
          ["Benchmarks", data(benchmarks).length],
          ["Datasets", data(datasets).length],
          ["Submissions", data(submissions).length],
          ["Published results", data(results).filter((row) => row.status === "published").length],
        ].map(([label, value]) => <div key={String(label)} className="rounded-lg border border-line bg-white p-4"><dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{label}</dt><dd className="mt-1 text-2xl font-semibold">{value}</dd></div>)}
      </dl>

      <details className="rounded-lg border border-line bg-white p-5" open>
        <summary className="cursor-pointer text-lg font-semibold">Page composition — nine locked sections</summary>
        <p className="mt-2 text-sm text-ink-muted">Hero, categories, featured, explorer, leaderboard, comparison, methodology, submit and CTA. Order is fixed; publish each section only after its content is approved.</p>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-muted text-xs uppercase tracking-wide text-ink-muted"><tr><th className="px-3 py-2">Position</th><th className="px-3 py-2">Section</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Content</th></tr></thead>
            <tbody className="divide-y divide-line">
              {benchmarkSections.map((section) => (
                <tr key={section.id}>
                  <td className="px-3 py-2">{section.position}</td>
                  <td className="px-3 py-2 font-semibold">{section.type}</td>
                  <td className="px-3 py-2"><StatusBadge status={section.status} /></td>
                  <td className="px-3 py-2">
                    <form action={saveBenchmarkSection} className="grid gap-2">
                      <input type="hidden" name="id" value={section.id} />
                      <textarea name="data" rows={3} defaultValue={JSON.stringify(section.data ?? {}, null, 2)} className={inputClass} aria-label={`${section.type} content JSON`} />
                      <select name="status" defaultValue={section.status} className={inputClass} aria-label={`${section.type} status`}>{["draft", "in_review", "approved", "published", "archived"].map((item) => <option key={item}>{item}</option>)}</select>
                      <button className={secondaryButtonClass} type="submit">Save section</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      <details className="rounded-lg border border-line bg-white p-5" open>
        <summary className="cursor-pointer text-lg font-semibold">Benchmarks</summary>
        <form action={saveBenchmark} className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Field label="Record ID (blank = create)"><input name="id" className={inputClass} /></Field>
          <Field label="Domain"><select name="domain_id" className={inputClass} required>{data(domains).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></Field>
          <Field label="Category"><select name="category_id" className={inputClass} required>{data(categories).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></Field>
          <Field label="Slug"><input name="slug" className={inputClass} required /></Field>
          <Field label="Name"><input name="name" className={inputClass} required /></Field>
          <Field label="Acronym"><input name="acronym" className={inputClass} /></Field>
          <Field label="Type"><select name="benchmark_type" className={inputClass}>{["public", "internal", "private", "research", "production", "challenge", "experimental"].map((item) => <option key={item}>{item}</option>)}</select></Field>
          <Field label="Evaluation kind"><select name="evaluation_kind" className={inputClass}>{["offline", "online", "agentic", "end_to_end"].map((item) => <option key={item}>{item}</option>)}</select></Field>
          <Field label="Modality"><select name="modality" className={inputClass}><option value="">Not specified</option>{["text", "sequence", "structure", "image", "tabular", "multimodal"].map((item) => <option key={item}>{item}</option>)}</select></Field>
          <Field label="Task"><input name="task" className={inputClass} /></Field>
          <Field label="Dataset"><select name="dataset_id" className={inputClass}><option value="">None</option>{data(datasets).map((row) => <option key={row.id} value={row.id}>{row.name} v{row.version}</option>)}</select></Field>
          <Field label="Protocol"><select name="protocol_id" className={inputClass}><option value="">None</option>{data(protocols).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></Field>
          <Field label="Version"><input name="version" className={inputClass} defaultValue="1.0" /></Field>
          <Field label="Related platform"><select name="related_platform_id" className={inputClass}><option value="">None</option>{data(platforms).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></Field>
          <Field label="Display order"><input name="display_order" type="number" className={inputClass} defaultValue={0} /></Field>
          <Field label="Benchmark status"><select name="benchmark_status" className={inputClass}>{["draft", "internal_testing", "validated", "published", "deprecated", "archived"].map((item) => <option key={item}>{item}</option>)}</select></Field>
          <Field label="Content status"><select name="content_status" className={inputClass}>{["draft", "in_review", "approved", "published", "archived"].map((item) => <option key={item}>{item}</option>)}</select></Field>
          <Field label="Primary metric"><select name="primary_metric_id" className={inputClass}><option value="">None</option>{data(metrics).map((row) => <option key={row.id} value={row.id}>{row.name} v{row.version}</option>)}</select></Field>
          <Field label="Metric IDs (multi-select)"><select name="metric_ids" multiple className={`${inputClass} h-28`}>{data(metrics).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></Field>
          <Field label="Dimension IDs (multi-select)"><select name="dimension_ids" multiple className={`${inputClass} h-28`}>{data(dimensions).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></Field>
          <Field label="Description"><textarea name="description" rows={3} className={inputClass} /></Field>
          <Field label="Scientific problem"><textarea name="scientific_problem" rows={3} className={inputClass} /></Field>
          <Field label="Task definition"><textarea name="task_definition" rows={3} className={inputClass} /></Field>
          <Field label="Methodology"><textarea name="methodology" rows={3} className={inputClass} /></Field>
          <Field label="Limitations"><textarea name="limitations" rows={3} className={inputClass} /></Field>
          <Field label="Citation"><textarea name="citation" rows={3} className={inputClass} /></Field>
          <Field label="SEO title"><input name="seo_title" className={inputClass} /></Field>
          <Field label="SEO description"><textarea name="seo_description" rows={2} className={inputClass} /></Field>
          <Field label="Canonical path"><input name="canonical_path" className={inputClass} /></Field>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="featured" /> Featured</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="requires_experimental_validation" /> Requires experimental validation</label>
          <div className="md:col-span-2 xl:col-span-3"><button className={buttonClass} type="submit">Save benchmark</button></div>
        </form>
        <div className="mt-6 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-muted text-xs uppercase tracking-wide text-ink-muted"><tr><th className="px-3 py-2">Name</th><th className="px-3 py-2">Type</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Actions</th></tr></thead>
            <tbody className="divide-y divide-line">
              {data(benchmarks).map((benchmark) => (
                <tr key={benchmark.id}>
                  <td className="px-3 py-2"><strong>{benchmark.name}</strong><span className="block text-xs text-ink-muted">{benchmark.slug}</span></td>
                  <td className="px-3 py-2">{benchmark.benchmark_type}</td>
                  <td className="px-3 py-2"><StatusBadge status={benchmark.status} /></td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap gap-2">
                      {benchmark.status !== "published" ? <form action={publishBenchmark}><input type="hidden" name="id" value={benchmark.id} /><button className={secondaryButtonClass} type="submit">Publish</button></form> : <form action={unpublishBenchmark}><input type="hidden" name="id" value={benchmark.id} /><button className={secondaryButtonClass} type="submit">Unpublish</button></form>}
                      <form action={duplicateBenchmark}><input type="hidden" name="id" value={benchmark.id} /><button className={secondaryButtonClass} type="submit">Duplicate</button></form>
                      <form action={archiveBenchmark}><input type="hidden" name="id" value={benchmark.id} /><button className={secondaryButtonClass} type="submit">Archive</button></form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <form action={saveBenchmarkSeo} className="mt-5 grid gap-3 rounded-md border border-line p-4 md:grid-cols-2 xl:grid-cols-5">
          <Field label="Benchmark"><select name="id" className={inputClass} required>{data(benchmarks).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></Field>
          <Field label="SEO title"><input name="seo_title" className={inputClass} /></Field>
          <Field label="SEO description"><input name="seo_description" className={inputClass} /></Field>
          <Field label="Canonical"><input name="canonical_path" className={inputClass} /></Field>
          <Field label="Display order"><input name="display_order" type="number" className={inputClass} defaultValue={0} /></Field>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="featured" /> Featured</label>
          <div className="md:col-span-2 xl:col-span-5"><button className={buttonClass} type="submit">Save SEO / ordering</button></div>
        </form>
      </details>

      <details className="rounded-lg border border-line bg-white p-5">
        <summary className="cursor-pointer text-lg font-semibold">Domains and categories</summary>
        <div className="mt-5 grid gap-6 xl:grid-cols-2">
          <form action={saveBenchmarkDomain} className="grid gap-3 rounded-md border border-line p-4">
            <h3 className="font-semibold">Save domain</h3>
            <Field label="Record ID (blank = create)"><input name="id" className={inputClass} /></Field>
            <Field label="Slug"><input name="slug" className={inputClass} required /></Field>
            <Field label="Name"><input name="name" className={inputClass} required /></Field>
            <Field label="Description"><textarea name="description" className={inputClass} rows={2} /></Field>
            <Field label="Display order"><input name="display_order" type="number" className={inputClass} defaultValue={0} /></Field>
            <Field label="Status"><select name="status" className={inputClass}>{["draft", "in_review", "approved", "published", "archived"].map((item) => <option key={item}>{item}</option>)}</select></Field>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_visible" defaultChecked /> Visible</label>
            <button className={buttonClass} type="submit">Save domain</button>
          </form>
          <form action={saveBenchmarkCategory} className="grid gap-3 rounded-md border border-line p-4">
            <h3 className="font-semibold">Save category</h3>
            <Field label="Record ID (blank = create)"><input name="id" className={inputClass} /></Field>
            <Field label="Domain"><select name="domain_id" className={inputClass} required>{data(domains).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></Field>
            <Field label="Slug"><input name="slug" className={inputClass} required /></Field>
            <Field label="Name"><input name="name" className={inputClass} required /></Field>
            <Field label="Description"><textarea name="description" className={inputClass} rows={2} /></Field>
            <Field label="Related engine"><select name="related_engine_id" className={inputClass}><option value="">None</option>{data(components).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></Field>
            <Field label="Display order"><input name="display_order" type="number" className={inputClass} defaultValue={0} /></Field>
            <Field label="Status"><select name="status" className={inputClass}>{["draft", "in_review", "approved", "published", "archived"].map((item) => <option key={item}>{item}</option>)}</select></Field>
            <button className={buttonClass} type="submit">Save category</button>
          </form>
        </div>
      </details>

      <details className="rounded-lg border border-line bg-white p-5">
        <summary className="cursor-pointer text-lg font-semibold">Datasets, metrics, protocols and methodology</summary>
        <div className="mt-5 grid gap-6 xl:grid-cols-2">
          <form action={saveDataset} className="grid gap-3 rounded-md border border-line p-4">
            <h3 className="font-semibold">Save dataset</h3>
            <Field label="Record ID (blank = create)"><input name="id" className={inputClass} /></Field>
            <Field label="Name"><input name="name" className={inputClass} required /></Field>
            <Field label="Kind"><select name="kind" className={inputClass}>{data(kinds).map((row) => <option key={row.slug} value={row.slug}>{row.name}</option>)}</select></Field>
            <Field label="Version"><input name="version" className={inputClass} required /></Field>
            <Field label="Provenance"><textarea name="provenance" className={inputClass} required /></Field>
            <Field label="Licensing"><input name="licensing" className={inputClass} required /></Field>
            <Field label="Access level"><input name="access_level" className={inputClass} required /></Field>
            <Field label="Leakage check"><select name="leakage_check_status" className={inputClass}>{["not_run", "in_progress", "passed", "failed"].map((item) => <option key={item}>{item}</option>)}</select></Field>
            <Field label="Decontamination"><select name="decontamination_status" className={inputClass}>{["not_run", "in_progress", "passed", "failed"].map((item) => <option key={item}>{item}</option>)}</select></Field>
            <Field label="Privacy notes"><textarea name="privacy_notes" className={inputClass} /></Field>
            <Field label="Security notes"><textarea name="security_notes" className={inputClass} /></Field>
            <Field label="Usage restrictions"><textarea name="usage_restrictions" className={inputClass} /></Field>
            <Field label="Quality notes"><textarea name="quality_notes" className={inputClass} /></Field>
            <Field label="Status"><select name="status" className={inputClass}>{["draft", "in_review", "approved", "published", "archived"].map((item) => <option key={item}>{item}</option>)}</select></Field>
            <button className={buttonClass} type="submit">Save dataset</button>
          </form>
          <div className="space-y-6">
            <form action={saveDatasetKind} className="grid gap-3 rounded-md border border-line p-4">
              <h3 className="font-semibold">Save dataset kind</h3>
              <Field label="Slug"><input name="slug" className={inputClass} required placeholder="new-kind" /></Field>
              <Field label="Name"><input name="name" className={inputClass} required /></Field>
              <Field label="Display order"><input name="display_order" type="number" className={inputClass} defaultValue={0} /></Field>
              <Field label="Status"><select name="status" className={inputClass}>{["draft", "published", "archived"].map((item) => <option key={item}>{item}</option>)}</select></Field>
              <button className={buttonClass} type="submit">Save dataset kind</button>
            </form>
            <form action={saveMetric} className="grid gap-3 rounded-md border border-line p-4">
              <h3 className="font-semibold">Save metric</h3>
              <Field label="Record ID (blank = create)"><input name="id" className={inputClass} /></Field>
              <Field label="Name"><input name="name" className={inputClass} required /></Field>
              <Field label="Type"><input name="metric_type" className={inputClass} required /></Field>
              <Field label="Version"><input name="version" className={inputClass} defaultValue="1" /></Field>
              <Field label="Description"><textarea name="description" className={inputClass} /></Field>
              <Field label="Status"><select name="status" className={inputClass}>{["draft", "in_review", "approved", "published", "archived"].map((item) => <option key={item}>{item}</option>)}</select></Field>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="higher_is_better" defaultChecked /> Higher is better</label>
              <button className={buttonClass} type="submit">Save metric</button>
            </form>
            <form action={saveProtocol} className="grid gap-3 rounded-md border border-line p-4">
              <h3 className="font-semibold">Save protocol</h3>
              <Field label="Record ID (blank = create)"><input name="id" className={inputClass} /></Field>
              <Field label="Name"><input name="name" className={inputClass} required /></Field>
              <Field label="Description"><textarea name="description" className={inputClass} /></Field>
              <Field label="Steps JSON"><textarea name="steps" className={inputClass} defaultValue="[]" /></Field>
              <Field label="Statistical testing"><input name="statistical_testing_method" className={inputClass} /></Field>
              <Field label="Status"><select name="status" className={inputClass}>{["draft", "in_review", "approved", "published", "archived"].map((item) => <option key={item}>{item}</option>)}</select></Field>
              <button className={buttonClass} type="submit">Save protocol</button>
            </form>
            <form action={saveMethodology} className="grid gap-3 rounded-md border border-line p-4">
              <h3 className="font-semibold">Save methodology section</h3>
              <Field label="Record ID (blank = create)"><input name="id" className={inputClass} /></Field>
              <Field label="Slug"><input name="slug" className={inputClass} required /></Field>
              <Field label="Title"><input name="title" className={inputClass} required /></Field>
              <Field label="Body JSON"><textarea name="body" className={inputClass} defaultValue="{}" /></Field>
              <Field label="Display order"><input name="display_order" type="number" className={inputClass} defaultValue={0} /></Field>
              <Field label="Status"><select name="status" className={inputClass}>{["draft", "in_review", "approved", "published", "archived"].map((item) => <option key={item}>{item}</option>)}</select></Field>
              <button className={buttonClass} type="submit">Save methodology</button>
            </form>
          </div>
        </div>
      </details>

      <details className="rounded-lg border border-line bg-white p-5">
        <summary className="cursor-pointer text-lg font-semibold">Approvals, submissions, jobs and results</summary>
        <div className="mt-5 grid gap-6 xl:grid-cols-2">
          <form action={saveBenchmarkApproval} className="grid gap-3 rounded-md border border-line p-4">
            <h3 className="font-semibold">Sign an approval stage</h3>
            <Field label="Content type"><select name="content_type" className={inputClass}><option>benchmark</option><option>benchmark_result</option></select></Field>
            <Field label="Content ID"><input name="content_id" className={inputClass} required /></Field>
            <Field label="Stage"><select name="stage" className={inputClass}><option>scientific_reviewer</option><option>technical_reviewer</option><option>super_admin</option></select></Field>
            <Field label="Comments"><textarea name="comments" className={inputClass} required /></Field>
            <button className={buttonClass} type="submit">Sign approval</button>
          </form>
          <form action={grantReviewerScope} className="grid gap-3 rounded-md border border-line p-4">
            <h3 className="font-semibold">Grant reviewer scope</h3>
            <Field label="User"><select name="user_id" className={inputClass} required>{data(profiles).map((row) => <option key={row.id} value={row.id}>{row.full_name ?? row.id} ({row.role})</option>)}</select></Field>
            <Field label="Scope"><select name="scope" className={inputClass}>{["researcher", "scientific_reviewer", "technical_reviewer", "confidential_access"].map((item) => <option key={item}>{item}</option>)}</select></Field>
            <button className={buttonClass} type="submit">Grant scope</button>
          </form>
          <form action={saveBenchmarkResult} className="grid gap-3 rounded-md border border-line p-4">
            <h3 className="font-semibold">Save result draft</h3>
            <Field label="Benchmark"><select name="benchmark_id" className={inputClass} required>{data(benchmarks).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></Field>
            <Field label="Submission"><select name="submission_id" className={inputClass} required>{data(submissions).map((row) => <option key={row.id} value={row.id}>{row.model_name} {row.model_version}</option>)}</select></Field>
            <Field label="Metric"><select name="metric_id" className={inputClass} required>{data(metrics).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></Field>
            <Field label="Score"><input name="score" type="number" step="any" className={inputClass} required /></Field>
            <Field label="Evaluation code version"><input name="evaluation_code_version" className={inputClass} /></Field>
            <Field label="Metric version"><input name="metric_version" className={inputClass} defaultValue="1" /></Field>
            <Field label="Environment"><input name="evaluation_environment" className={inputClass} defaultValue="ISCF" /></Field>
            <Field label="Evaluated on"><input name="evaluated_on" type="date" className={inputClass} /></Field>
            <Field label="Model leakage check"><select name="model_leakage_check" className={inputClass}>{["not_run", "in_progress", "passed", "failed"].map((item) => <option key={item}>{item}</option>)}</select></Field>
            <Field label="Experimental validation ref"><input name="experimental_validation_ref" className={inputClass} /></Field>
            <Field label="Visibility"><select name="result_visibility" className={inputClass}>{["public", "partner", "research", "internal", "confidential"].map((item) => <option key={item}>{item}</option>)}</select></Field>
            <Field label="Corrects result ID (correction only)"><input name="corrects_result_id" className={inputClass} /></Field>
            <Field label="Correction note"><textarea name="correction_note" className={inputClass} /></Field>
            <button className={buttonClass} type="submit">Save result draft</button>
          </form>
          <div className="space-y-6">
            <form action={queueEvaluationJob} className="grid gap-3 rounded-md border border-line p-4">
              <h3 className="font-semibold">Queue evaluation job</h3>
              <Field label="Submission"><select name="submission_id" className={inputClass} required>{data(submissions).map((row) => <option key={row.id} value={row.id}>{row.model_name} {row.model_version}</option>)}</select></Field>
              <Field label="Benchmark"><select name="benchmark_id" className={inputClass} required>{data(benchmarks).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></Field>
              <button className={buttonClass} type="submit">Queue job</button>
            </form>
            <form action={approveModelSubmission} className="grid gap-3 rounded-md border border-line p-4">
              <h3 className="font-semibold">Approve a model submission</h3>
              <Field label="Submission"><select name="id" className={inputClass} required>{data(submissions).map((row) => <option key={row.id} value={row.id}>{row.model_name} {row.model_version} ({row.status})</option>)}</select></Field>
              <button className={buttonClass} type="submit">Accept submission</button>
            </form>
          </div>
        </div>
        <div className="mt-6 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-muted text-xs uppercase tracking-wide text-ink-muted"><tr><th className="px-3 py-2">Result</th><th className="px-3 py-2">Score</th><th className="px-3 py-2">Visibility</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Action</th></tr></thead>
            <tbody className="divide-y divide-line">
              {data(results).map((result) => <tr key={result.id}><td className="px-3 py-2">{result.model_name} · {result.benchmark_version}</td><td className="px-3 py-2">{String(result.score)}</td><td className="px-3 py-2">{result.result_visibility}</td><td className="px-3 py-2"><StatusBadge status={result.status} /></td><td className="px-3 py-2">{result.status !== "published" ? <form action={publishBenchmarkResult}><input type="hidden" name="id" value={result.id} /><button className={secondaryButtonClass} type="submit">Publish result</button></form> : null}</td></tr>)}
            </tbody>
          </table>
        </div>
        <div className="mt-6 grid gap-4 xl:grid-cols-2">
          <div><h3 className="font-semibold">Approvals</h3><ul className="mt-2 space-y-2 text-sm">{data(approvals).map((row) => <li key={row.id} className="rounded-md border border-line p-2">{row.content_type} · {row.stage} · {String(row.approved_at).slice(0, 10)}</li>)}</ul></div>
          <div><h3 className="font-semibold">Evaluation jobs</h3><ul className="mt-2 space-y-2 text-sm">{data(jobs).map((row) => <li key={row.id} className="rounded-md border border-line p-2">{row.stage} · {row.state}</li>)}</ul></div>
        </div>
        <div className="mt-4"><h3 className="font-semibold">Reviewer scopes</h3><ul className="mt-2 space-y-2 text-sm">{data(scopes).map((row) => <li key={`${row.user_id}-${row.scope}`} className="rounded-md border border-line p-2">{row.user_id} · {row.scope}</li>)}</ul></div>
      </details>
    </div>
  );
}

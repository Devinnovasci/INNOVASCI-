import Link from "next/link";
import type { PipelineStage, ProgramSearchResult, PublicPipeline } from "@innovasci/db";

export type PipelineFilterValues = {
  platform: string;
  domain: string;
  stage: string;
  status: string;
  q: string;
};

export function PipelineFilters({
  pipelines,
  programs,
  stages,
  values,
}: {
  pipelines: PublicPipeline[];
  programs: ProgramSearchResult[];
  stages: PipelineStage[];
  values: PipelineFilterValues;
}) {
  const platforms = [...new Map(
    pipelines
      .filter((pipeline) => pipeline.platform_slug && pipeline.platform_name)
      .map((pipeline) => [
        pipeline.platform_slug as string,
        { slug: pipeline.platform_slug as string, name: pipeline.platform_name as string },
      ]),
  ).values()];
  const domains = [...new Map(
    pipelines
      .filter((pipeline) => pipeline.domain_slug && pipeline.domain)
      .map((pipeline) => [
        pipeline.domain_slug as string,
        { slug: pipeline.domain_slug as string, name: pipeline.domain as string },
      ]),
  ).values()];
  const stageGroups = [...new Set(stages.map((stage) => stage.filter_group).filter(Boolean))] as string[];
  const statuses = [...new Set(programs.map((program) => program.status))];

  return (
    <form
      method="get"
      action="/pipelines"
      className="grid gap-4 rounded-lg border border-line bg-white p-5 md:grid-cols-2 xl:grid-cols-6"
      aria-label="Filter pipelines and programs"
    >
      <label className="block xl:col-span-2">
        <span className="block text-xs font-semibold uppercase tracking-wide text-ink-muted">Search</span>
        <input
          name="q"
          defaultValue={values.q}
          placeholder="Program name, description or scientific area"
          className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink"
        />
      </label>
      <label className="block">
        <span className="block text-xs font-semibold uppercase tracking-wide text-ink-muted">Platform</span>
        <select name="platform" defaultValue={values.platform} className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink">
          <option value="">All platforms</option>
          {platforms.map((platform) => (
            <option key={platform.slug} value={platform.slug}>{platform.name}</option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="block text-xs font-semibold uppercase tracking-wide text-ink-muted">Domain</span>
        <select name="domain" defaultValue={values.domain} className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink">
          <option value="">All domains</option>
          {domains.map((domain) => (
            <option key={domain.slug} value={domain.slug}>{domain.name}</option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="block text-xs font-semibold uppercase tracking-wide text-ink-muted">Stage</span>
        <select name="stage" defaultValue={values.stage} className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink">
          <option value="">All stages</option>
          {stageGroups.map((stage) => (
            <option key={stage} value={stage}>{stage}</option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="block text-xs font-semibold uppercase tracking-wide text-ink-muted">Status</span>
        <select name="status" defaultValue={values.status} className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink">
          <option value="">All statuses</option>
          {statuses.map((status) => (
            <option key={status} value={status}>{status.replaceAll("_", " ")}</option>
          ))}
        </select>
      </label>
      <div className="flex items-end gap-3 xl:col-span-6">
        <button
          type="submit"
          className="rounded-md bg-brand-deep px-4 py-2 text-sm font-semibold text-white hover:bg-brand-electric focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric focus-visible:ring-offset-2"
        >
          Apply filters
        </button>
        <Link
          href="/pipelines"
          className="rounded-md border border-line bg-white px-4 py-2 text-sm font-semibold text-ink hover:border-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
        >
          Reset
        </Link>
      </div>
    </form>
  );
}

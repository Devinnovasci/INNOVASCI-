import type { Metadata } from "next";
import Link from "next/link";
import type { PipelineStage, PipelineSummary, ProgramSearchResult } from "@innovasci/db";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { JsonLd } from "@/components/json-ld";
import { PipelineFilters, type PipelineFilterValues } from "@/components/pipeline-filters";
import { ProgramCard, ProgramTable } from "@/components/program-card";
import { RelationshipGraph } from "@/components/relationship-graph";
import { StageProgress } from "@/components/stage-progress";
import {
  getPipelineLanding,
  getPlatformMenu,
  getProgramSearch,
  getRelationshipEdges,
} from "@/lib/data";
import { buildPipelinesCollectionJsonLd } from "@/lib/seo";

export const revalidate = 300;

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

function sectionData(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function textField(data: Record<string, unknown>, key: string): string {
  const value = data[key];
  return typeof value === "string" ? value : "";
}

function hrefFor(program: ProgramSearchResult): string {
  return program.domain_slug
    ? `/pipelines/${program.platform_slug}/${program.domain_slug}/${program.slug}`
    : `/pipelines/${program.platform_slug}/${program.slug}`;
}

function pipelineHref(summary: PipelineSummary): string {
  return summary.domain_slug
    ? `/pipelines/${summary.platform_slug}/${summary.domain_slug}`
    : `/pipelines/${summary.platform_slug}`;
}

function stagesFor(stagesByTemplate: Record<string, PipelineStage[]>, templateId: string | null): PipelineStage[] {
  return templateId ? stagesByTemplate[templateId] ?? [] : [];
}

export async function generateMetadata(): Promise<Metadata> {
  const { page, seo } = await getPipelineLanding();
  const title = seo?.title?.trim() || page?.title || "Pipelines";
  const description = seo?.description?.trim() || undefined;

  return {
    title,
    description,
    alternates: {
      canonical: seo?.canonical_path || "/pipelines",
      types: { "application/rss+xml": "/pipelines/rss.xml" },
    },
    openGraph: { title, description, url: "/pipelines", type: "website" },
    robots: seo?.noindex ? { index: false, follow: false } : undefined,
  };
}

export default async function PipelinesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const filters: PipelineFilterValues = {
    q: first(params.q),
    platform: first(params.platform),
    domain: first(params.domain),
    stage: first(params.stage),
    status: first(params.status),
  };
  const activeFilters = Object.values(filters).some(Boolean);

  const [landing, platformMenu, edges, filteredPrograms] = await Promise.all([
    getPipelineLanding(),
    getPlatformMenu(),
    getRelationshipEdges(),
    activeFilters ? getProgramSearch(filters) : Promise.resolve(null),
  ]);

  const { page, sections, summaries, pipelines, programs, stagesByTemplate } = landing;
  const visiblePrograms = filteredPrograms ?? programs;
  const heroSection = sections.find((section) => section.type === "hero" && section.status === "published");
  const heroData = sectionData(heroSection?.data);
  const heroHeading = textField(heroData, "heading") || page?.title || "Pipelines";
  const heroBody =
    textField(heroData, "body") ||
    "Scientific programs advancing from computational discovery to real-world validation and translation.";
  const ctaSection = sections.find((section) => section.type === "cta" && section.status === "published");
  const ctaData = sectionData(ctaSection?.data);

  const platformGroups = [...new Map(
    summaries
      .filter((summary) => summary.platform_slug && summary.platform_name)
      .map((summary) => [
        summary.platform_slug,
        {
          slug: summary.platform_slug,
          name: summary.platform_name,
          displayOrder: summary.platform_display_order ?? 0,
        },
      ]),
  ).values()].sort(
    (left, right) =>
      left.displayOrder - right.displayOrder || left.name.localeCompare(right.name),
  );
  const heroCtas = platformGroups.slice(0, 2).map((platform) => ({
    label: `Explore ${platform.name} Pipeline`,
    href: `/pipelines/${platform.slug}`,
  }));

  const summariesByPlatform = new Map<string, PipelineSummary[]>();
  for (const summary of summaries) {
    const list = summariesByPlatform.get(summary.platform_slug) ?? [];
    list.push(summary);
    summariesByPlatform.set(summary.platform_slug, list);
  }

  const activePrograms = visiblePrograms.filter((program) => program.status === "active");
  const featuredPrograms = programs.filter((program) => program.featured);
  const licensingPrograms = programs.filter((program) => program.partnership_status);
  const allStages = Object.values(stagesByTemplate).flat();

  return (
    <>
      <JsonLd data={buildPipelinesCollectionJsonLd(summaries)} />

      <section className="bg-brand-navy text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <Breadcrumbs tone="dark" items={[{ label: "Home", href: "/" }, { label: "Pipelines" }]} />
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.25em] text-brand-cyan">PIPELINES</p>
          <h1 className="mt-3 max-w-4xl text-balance text-4xl font-semibold leading-tight sm:text-5xl">
            {heroHeading}
          </h1>
          <p className="mt-5 max-w-measure text-base leading-relaxed text-white/80">{heroBody}</p>
          {heroCtas.length > 0 ? (
            <div className="mt-7 flex flex-wrap gap-3">
              {heroCtas.map((cta) => (
                <Link
                  key={cta.href}
                  href={cta.href}
                  className="rounded-md bg-white px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-brand-cyan focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-navy"
                >
                  {cta.label}
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-16 px-4 py-12 sm:px-6 lg:px-8">
        <section aria-labelledby="pipeline-overview-heading" className="space-y-5">
          <div>
            <h2 id="pipeline-overview-heading" className="text-xl font-semibold text-ink">
              Pipeline overview
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              Each pipeline is a governed progression model. Counts are derived from published program records.
            </p>
          </div>
          {summaries.length === 0 ? (
            <EmptyState
              title="Pipelines will be published here once confirmed"
              message="Pipelines appear only after their platform and stage template are published in the Pipeline Management System."
            />
          ) : (
            <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {summaries.map((summary) => (
                <li key={summary.pipeline_id} className="rounded-lg border border-line bg-white p-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-brand-deep">
                    {summary.platform_name}
                  </p>
                  <h3 className="mt-1 text-lg font-semibold text-ink">
                    <Link href={pipelineHref(summary)} className="rounded-sm hover:text-brand-deep">
                      {summary.domain ?? summary.pipeline_name}
                    </Link>
                  </h3>
                  {summary.end_product_type ? (
                    <p className="mt-1 text-sm text-ink-muted">End product: {summary.end_product_type}</p>
                  ) : null}
                  <dl className="mt-4 grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <dt className="text-ink-muted">Programs</dt>
                      <dd className="mt-1 text-base font-semibold text-ink">{summary.program_count}</dd>
                    </div>
                    <div>
                      <dt className="text-ink-muted">Active</dt>
                      <dd className="mt-1 text-base font-semibold text-ink">{summary.active_count}</dd>
                    </div>
                    <div>
                      <dt className="text-ink-muted">Advanced</dt>
                      <dd className="mt-1 text-base font-semibold text-ink">{summary.advanced_count}</dd>
                    </div>
                  </dl>
                  <Link
                    href={pipelineHref(summary)}
                    className="mt-4 inline-flex rounded-sm text-xs font-semibold uppercase tracking-wide text-brand-deep hover:text-brand-electric"
                  >
                    View pipeline →
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="space-y-4 border-t border-line pt-5">
            <h3 id="pipeline-filters-heading" className="text-lg font-semibold text-ink">
              Search and filter
            </h3>
            <PipelineFilters pipelines={pipelines} programs={programs} stages={allStages} values={filters} />
            {activeFilters ? (
              <p role="status" className="text-sm text-ink-muted">
                {visiblePrograms.length} published {visiblePrograms.length === 1 ? "program" : "programs"} match
                your filters.{" "}
                <Link href="/pipelines" className="font-semibold text-brand-deep underline-offset-4 hover:underline">
                  Clear filters
                </Link>
              </p>
            ) : null}
          </div>
        </section>

        {platformGroups.map((platform) => {
          const group = summariesByPlatform.get(platform.slug) ?? [];
          const domains = group.filter((summary) => summary.domain_slug);
          const domainless = group.filter((summary) => !summary.domain_slug);
          const headingId = `platform-${platform.slug}-heading`;

          return (
            <section key={platform.slug} aria-labelledby={headingId} className="space-y-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-deep">
                  Scientific platform
                </p>
                <h2 id={headingId} className="mt-1 text-2xl font-semibold text-ink">
                  {platform.name} Pipeline
                </h2>
              </div>
              {group.length === 0 ? (
                <EmptyState
                  title="No published programs yet for this pipeline"
                  message={`${platform.name} programs will appear here once they are published in PMS.`}
                />
              ) : (
                <>
                  {domains.length > 0 ? (
                    <ul className="grid gap-4 md:grid-cols-2">
                      {domains.map((summary) => (
                        <li key={summary.pipeline_id} className="rounded-lg border border-line bg-white p-5">
                          <h3 className="text-lg font-semibold text-ink">
                            <Link href={pipelineHref(summary)} className="rounded-sm hover:text-brand-deep">
                              {summary.domain}
                            </Link>
                          </h3>
                          <p className="mt-1 text-sm text-ink-muted">
                            End product: {summary.end_product_type ?? "Not specified"}
                          </p>
                          <p className="mt-3 text-xs font-medium text-ink">
                            {summary.program_count} published{" "}
                            {summary.program_count === 1 ? "program" : "programs"}
                          </p>
                          <Link
                            href={pipelineHref(summary)}
                            className="mt-4 inline-flex rounded-sm text-xs font-semibold uppercase tracking-wide text-brand-deep hover:text-brand-electric"
                          >
                            Explore domain →
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {domainless.map((summary) => {
                    const pipeline = pipelines.find((row) => row.id === summary.pipeline_id);
                    const stages = stagesFor(stagesByTemplate, pipeline?.stage_template_id ?? null);
                    const list = programs.filter((program) => program.pipeline_id === summary.pipeline_id);
                    return (
                      <div key={summary.pipeline_id} className="space-y-4">
                        <StageProgress
                          stages={stages}
                          currentStageKey={null}
                          label={summary.pipeline_name}
                        />
                        {list.length === 0 ? (
                          <EmptyState
                            title="No published programs yet for this pipeline"
                            message="Program records will appear here only after they are approved and published."
                          />
                        ) : (
                          <ProgramTable programs={list} hrefFor={hrefFor} />
                        )}
                      </div>
                    );
                  })}
                </>
              )}
            </section>
          );
        })}

        <section aria-labelledby="active-programs-heading" className="space-y-5">
          <h2 id="active-programs-heading" className="text-xl font-semibold text-ink">
            Active programs
          </h2>
          {activePrograms.length === 0 ? (
            <EmptyState
              title="No active programs match your filters"
              message="Active programs appear here only when a published PMS record has the Active status."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {activePrograms.map((program) => (
                <ProgramCard
                  key={program.id}
                  program={program}
                  stages={stagesFor(
                    stagesByTemplate,
                    pipelines.find((pipeline) => pipeline.id === program.pipeline_id)?.stage_template_id ?? null,
                  )}
                  href={hrefFor(program)}
                />
              ))}
            </div>
          )}
        </section>

        <section aria-labelledby="development-stages-heading" className="space-y-5">
          <h2 id="development-stages-heading" className="text-xl font-semibold text-ink">
            Development stages
          </h2>
          <p className="text-sm text-ink-muted">
            Stage sequences come from each pipeline&apos;s own template. They are not shared across domains.
          </p>
          {pipelines.length === 0 ? (
            <EmptyState title="Stage templates will be published soon" message="No pipeline stage template is public yet." />
          ) : (
            <div className="space-y-5">
              {pipelines.map((pipeline) => (
                <div key={pipeline.id} className="rounded-lg border border-line bg-white p-5">
                  <h3 className="font-semibold text-ink">
                    {pipeline.platform_name} · {pipeline.domain ?? pipeline.name}
                  </h3>
                  <div className="mt-3">
                    <StageProgress
                      stages={stagesFor(stagesByTemplate, pipeline.stage_template_id)}
                      currentStageKey={null}
                      label={pipeline.name ?? "Pipeline"}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section aria-labelledby="featured-programs-heading" className="space-y-5">
          <h2 id="featured-programs-heading" className="text-xl font-semibold text-ink">
            Featured programs
          </h2>
          {featuredPrograms.length === 0 ? (
            <EmptyState
              title="No featured programs yet"
              message="A Super Admin can feature a confirmed program in PMS."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {featuredPrograms.map((program) => (
                <ProgramCard
                  key={program.id}
                  program={program}
                  stages={stagesFor(
                    stagesByTemplate,
                    pipelines.find((pipeline) => pipeline.id === program.pipeline_id)?.stage_template_id ?? null,
                  )}
                  href={hrefFor(program)}
                />
              ))}
            </div>
          )}
        </section>

        <section aria-labelledby="pipeline-ecosystem-heading" className="space-y-5">
          <h2 id="pipeline-ecosystem-heading" className="text-xl font-semibold text-ink">
            Pipeline ecosystem
          </h2>
          <p className="text-sm text-ink-muted">
            Read-only from published platform relationships. No pipeline record creates or edits a platform.
          </p>
          <RelationshipGraph
            nodes={platformMenu.flatMap((category) =>
              category.platforms.map((platform) => ({
                id: platform.id,
                slug: platform.slug,
                name: platform.name,
                acronym: platform.acronym,
                categorySlug: category.slug,
                order: platform.displayOrder,
              })),
            )}
            edges={edges.map((edge) => ({
              id: edge.id,
              from: edge.from,
              to: edge.to,
              kind: edge.kind,
              label: edge.label,
            }))}
            categories={platformMenu.map((category) => ({
              slug: category.slug,
              name: category.name,
              order: category.display_order,
            }))}
          />
        </section>

        <section aria-labelledby="licensing-heading" className="space-y-5">
          <h2 id="licensing-heading" className="text-xl font-semibold text-ink">
            Licensing and partnership opportunities
          </h2>
          {licensingPrograms.length === 0 ? (
            <EmptyState
              title="No confirmed licensing or partnership opportunities"
              message="Opportunities appear only when an authorized Super Admin explicitly confirms a status on a program."
            />
          ) : (
            <ul className="grid gap-4 md:grid-cols-2">
              {licensingPrograms.map((program) => (
                <li key={program.id} className="rounded-lg border border-line bg-white p-5">
                  <h3 className="font-semibold text-ink">
                    <Link href={hrefFor(program)} className="rounded-sm hover:text-brand-deep">
                      {program.name}
                    </Link>
                  </h3>
                  <p className="mt-1 text-sm capitalize text-ink-muted">
                    {program.partnership_status?.replaceAll("_", " ")}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="contact-heading" className="rounded-lg bg-gradient-to-br from-brand-deep via-brand-electric to-brand-purple px-6 py-12 text-white sm:px-10">
          <h2 id="contact-heading" className="text-2xl font-semibold">
            {textField(ctaData, "heading") || "Partner with InnovaSci"}
          </h2>
          {textField(ctaData, "body") ? (
            <p className="mt-3 max-w-measure text-sm leading-relaxed text-white/85">{textField(ctaData, "body")}</p>
          ) : null}
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/contact"
              className="rounded-md bg-white px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-brand-cyan focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-deep"
            >
              {textField(ctaData, "primary_label") || "Contact"}
            </Link>
            <Link
              href="/collaborations/partner-with-us"
              className="rounded-md border border-white/60 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-deep"
            >
              {textField(ctaData, "secondary_label") || "Partner with us"}
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}

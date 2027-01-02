import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { JsonLd } from "@/components/json-ld";
import { ProgramCard } from "@/components/program-card";
import { ProgramDetailView } from "@/components/program-detail";
import { StageProgress } from "@/components/stage-progress";
import { getPipelineHub, getProgramDetail } from "@/lib/data";
import { buildPipelineHubJsonLd, buildProgramJsonLd } from "@/lib/seo";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ platform: string; domain: string }>;
}): Promise<Metadata> {
  const { platform, domain } = await params;
  const hub = await getPipelineHub(platform);
  if (!hub) return { title: "Pipeline not found" };
  const pipeline = hub.pipelines.find((row) => row.domain_slug === domain);
  if (!pipeline) {
    const detail = await getProgramDetail(platform, null, domain);
    if (!detail) return { title: "Pipeline not found" };
    const title = detail.seo?.title?.trim() || detail.program.name || "Program";
    const description =
      detail.seo?.description?.trim() || detail.program.description?.trim() || undefined;
    return {
      title,
      description,
      alternates: { canonical: detail.seo?.canonical_path || `/pipelines/${platform}/${domain}` },
      openGraph: { title, description, url: `/pipelines/${platform}/${domain}`, type: "article" },
      robots: detail.seo?.noindex ? { index: false, follow: false } : undefined,
    };
  }
  const title = `${pipeline.domain ?? pipeline.name} — ${hub.platform.name} Pipeline`;
  return {
    title,
    description: pipeline.description?.trim() || hub.platform.short_description?.trim() || undefined,
    alternates: { canonical: `/pipelines/${platform}/${domain}` },
    openGraph: { title, url: `/pipelines/${platform}/${domain}`, type: "website" },
  };
}

export default async function PipelineDomainPage({
  params,
}: {
  params: Promise<{ platform: string; domain: string }>;
}) {
  const { platform: platformSlug, domain } = await params;
  const hub = await getPipelineHub(platformSlug);
  if (!hub) notFound();

  const pipeline = hub.pipelines.find((row) => row.domain_slug === domain);
  if (!pipeline) {
    // LifeSynthara programs live at /pipelines/{platform}/{program}; this
    // route also serves those program URLs because there is no domain segment.
    const detail = await getProgramDetail(platformSlug, null, domain);
    if (!detail) notFound();
    return (
      <>
        <JsonLd
          data={buildProgramJsonLd(
            detail.program,
            detail.platform,
            detail.pipeline,
            detail.seo?.structured_data_reviewed ?? false,
          )}
        />
        <ProgramDetailView detail={detail} />
      </>
    );
  }

  const programs = hub.programs.filter((program) => program.pipeline_id === pipeline.id);
  const stages = pipeline.stage_template_id
    ? hub.stagesByTemplate[pipeline.stage_template_id] ?? []
    : [];

  return (
    <>
      <JsonLd data={buildPipelineHubJsonLd(hub.platform, [pipeline])} />
      <section className="bg-brand-navy text-white">
        <div className="mx-auto max-w-layout px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <Breadcrumbs
            tone="dark"
            items={[
              { label: "Home", href: "/" },
              { label: "Pipelines", href: "/pipelines" },
              { label: hub.platform.name, href: `/pipelines/${hub.platform.slug}` },
              { label: pipeline.domain ?? pipeline.name ?? "Domain" },
            ]}
          />
          <p className="mt-6 text-xs font-semibold uppercase tracking-widest text-brand-cyan">
            {hub.platform.name} PIPELINE
          </p>
          <h1 className="mt-3 max-w-4xl text-balance text-4xl font-semibold leading-tight sm:text-5xl">
            {pipeline.domain ?? pipeline.name}
          </h1>
          {pipeline.end_product_type ? (
            <p className="mt-4 text-sm font-medium text-white/80">End product: {pipeline.end_product_type}</p>
          ) : null}
          {pipeline.description ? (
            <p className="mt-4 max-w-measure text-base leading-relaxed text-white/80">{pipeline.description}</p>
          ) : null}
        </div>
      </section>

      <div className="mx-auto max-w-layout space-y-10 px-4 py-12 sm:px-6 lg:px-8">
        <section aria-labelledby="domain-stages-heading" className="space-y-4">
          <h2 id="domain-stages-heading" className="text-xl font-semibold text-ink">
            Development stages
          </h2>
          <StageProgress stages={stages} currentStageKey={null} label={pipeline.name ?? "Pipeline"} />
        </section>

        <section aria-labelledby="domain-programs-heading" className="space-y-5">
          <h2 id="domain-programs-heading" className="text-xl font-semibold text-ink">
            Published programs
          </h2>
          {programs.length === 0 ? (
            <EmptyState
              title="No published programs yet"
              message="Program records appear here only after they are approved and published."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {programs.map((program) => (
                <ProgramCard
                  key={program.id}
                  program={program}
                  stages={stages}
                  href={`/pipelines/${hub.platform.slug}/${pipeline.domain_slug}/${program.slug}`}
                />
              ))}
            </div>
          )}
        </section>

        <p>
          <Link
            href={`/pipelines/${hub.platform.slug}`}
            className="text-sm font-semibold text-brand-deep underline-offset-4 hover:underline"
          >
            ← Back to {hub.platform.name} pipeline
          </Link>
        </p>
      </div>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { JsonLd } from "@/components/json-ld";
import { ProgramCard, ProgramTable } from "@/components/program-card";
import { StageProgress } from "@/components/stage-progress";
import { getPipelineHub } from "@/lib/data";
import { buildPipelineHubJsonLd } from "@/lib/seo";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ platform: string }>;
}): Promise<Metadata> {
  const { platform } = await params;
  const hub = await getPipelineHub(platform);
  if (!hub) return { title: "Pipeline not found" };
  const title = `${hub.platform.name} Pipeline`;
  const description =
    hub.seo?.description?.trim() ||
    hub.platform.short_description?.trim() ||
    hub.platform.tagline?.trim() ||
    undefined;
  return {
    title,
    description,
    alternates: { canonical: hub.seo?.canonical_path || `/pipelines/${platform}` },
    openGraph: { title, description, url: `/pipelines/${platform}`, type: "website" },
    robots: hub.seo?.noindex ? { index: false, follow: false } : undefined,
  };
}

export default async function PipelineHubPage({
  params,
}: {
  params: Promise<{ platform: string }>;
}) {
  const { platform: platformSlug } = await params;
  const hub = await getPipelineHub(platformSlug);
  if (!hub) notFound();

  const { platform, pipelines, programs, stagesByTemplate } = hub;
  const domainPipelines = pipelines.filter((pipeline) => pipeline.domain_slug);
  const programsByPipeline = new Map<string, typeof programs>();
  for (const program of programs) {
    if (!program.pipeline_id) continue;
    const list = programsByPipeline.get(program.pipeline_id) ?? [];
    list.push(program);
    programsByPipeline.set(program.pipeline_id, list);
  }

  const hrefFor = (program: (typeof programs)[number]) =>
    program.domain_slug
      ? `/pipelines/${platform.slug}/${program.domain_slug}/${program.slug}`
      : `/pipelines/${platform.slug}/${program.slug}`;

  return (
    <>
      <JsonLd data={buildPipelineHubJsonLd(platform, pipelines)} />
      <section className="bg-brand-navy text-white">
        <div className="mx-auto max-w-layout px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <Breadcrumbs
            tone="dark"
            items={[
              { label: "Home", href: "/" },
              { label: "Pipelines", href: "/pipelines" },
              { label: platform.name },
            ]}
          />
          <p className="mt-6 text-xs font-semibold uppercase tracking-widest text-brand-cyan">PIPELINE</p>
          <h1 className="mt-3 max-w-4xl text-balance text-4xl font-semibold leading-tight sm:text-5xl">
            {platform.name} Pipeline
          </h1>
          {platform.short_description || platform.tagline ? (
            <p className="mt-5 max-w-measure text-base leading-relaxed text-white/80">
              {platform.short_description || platform.tagline}
            </p>
          ) : null}
          <p className="mt-6">
            <Link
              href={`/platforms/${platform.slug}`}
              className="text-sm font-semibold text-brand-cyan underline-offset-4 hover:underline"
            >
              View {platform.name} platform →
            </Link>
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-layout space-y-12 px-4 py-12 sm:px-6 lg:px-8">
        {pipelines.length === 0 ? (
          <EmptyState
            title="Pipeline not published yet"
            message="This pipeline will appear after its platform and stage template are published in PMS."
            action={{ label: "View all pipelines", href: "/pipelines" }}
          />
        ) : (
          <>
            {domainPipelines.length > 0 ? (
              <section aria-labelledby="hub-domains-heading" className="space-y-5">
                <h2 id="hub-domains-heading" className="text-xl font-semibold text-ink">
                  Domains
                </h2>
                <ul className="grid gap-4 md:grid-cols-2">
                  {domainPipelines.map((pipeline) => (
                    <li key={pipeline.id} className="rounded-lg border border-line bg-white p-5">
                      <h3 className="text-lg font-semibold text-ink">
                        <Link
                          href={`/pipelines/${platform.slug}/${pipeline.domain_slug ?? ""}`}
                          className="rounded-sm hover:text-brand-deep"
                        >
                          {pipeline.domain ?? pipeline.name}
                        </Link>
                      </h3>
                      {pipeline.end_product_type ? (
                        <p className="mt-1 text-sm text-ink-muted">End product: {pipeline.end_product_type}</p>
                      ) : null}
                      <p className="mt-3 text-xs font-medium text-ink">
                        {programsByPipeline.get(pipeline.id ?? "")?.length ?? 0} published{" "}
                        {(programsByPipeline.get(pipeline.id ?? "")?.length ?? 0) === 1 ? "program" : "programs"}
                      </p>
                      <Link
                        href={`/pipelines/${platform.slug}/${pipeline.domain_slug ?? ""}`}
                        className="mt-4 inline-flex rounded-sm text-xs font-semibold uppercase tracking-wide text-brand-deep hover:text-brand-electric"
                      >
                        Explore domain →
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <section aria-labelledby="hub-stages-heading" className="space-y-5">
              <h2 id="hub-stages-heading" className="text-xl font-semibold text-ink">
                Development stages
              </h2>
              {pipelines.map((pipeline) => (
                <div key={pipeline.id} className="rounded-lg border border-line bg-white p-5">
                  <h3 className="font-semibold text-ink">{pipeline.domain ?? pipeline.name}</h3>
                  <div className="mt-3">
                    <StageProgress
                      stages={
                        pipeline.stage_template_id
                          ? stagesByTemplate[pipeline.stage_template_id] ?? []
                          : []
                      }
                      currentStageKey={null}
                      label={pipeline.name ?? "Pipeline"}
                    />
                  </div>
                </div>
              ))}
            </section>

            <section aria-labelledby="hub-programs-heading" className="space-y-5">
              <h2 id="hub-programs-heading" className="text-xl font-semibold text-ink">
                Published programs
              </h2>
              {programs.length === 0 ? (
                <EmptyState
                  title="No published programs yet"
                  message="Program records appear here only after they are approved and published."
                />
              ) : domainPipelines.length > 0 ? (
                <div className="space-y-8">
                  {domainPipelines.map((pipeline) => {
                    const list = programsByPipeline.get(pipeline.id ?? "") ?? [];
                    return (
                      <div key={pipeline.id} className="space-y-3">
                        <h3 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">
                          {pipeline.domain ?? pipeline.name}
                        </h3>
                        {list.length === 0 ? (
                          <p className="text-sm text-ink-muted">No published programs in this domain yet.</p>
                        ) : (
                          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                            {list.map((program) => (
                              <ProgramCard
                                key={program.id}
                                program={program}
                                stages={
                                  pipeline.stage_template_id
                                    ? stagesByTemplate[pipeline.stage_template_id] ?? []
                                    : []
                                }
                                href={hrefFor(program)}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <ProgramTable programs={programs} hrefFor={hrefFor} />
              )}
            </section>
          </>
        )}
      </div>
    </>
  );
}

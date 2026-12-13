import Link from "next/link";
import type { Metadata } from "next";
import { getPipelineLanding } from "@/lib/data";
import { getCareerCounts } from "@/lib/careers";
import { SITE_NAME } from "@/lib/site";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Home",
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const [{ summaries }, careerCounts] = await Promise.all([getPipelineLanding(), getCareerCounts()]);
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

  return (
    <>
      <section className="bg-brand-navy text-white">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-brand-cyan">
            {SITE_NAME}
          </p>
          <h1 className="mt-4 max-w-4xl text-balance text-4xl font-semibold leading-tight sm:text-5xl">
            Scientific platforms, published as they are approved.
          </h1>
          <p className="mt-5 max-w-measure text-base leading-relaxed text-white/80">
            The site is being published section by section. The Platforms catalogue is the
            first section available.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/platforms"
              className="inline-flex rounded-md bg-brand-cyan px-5 py-3 text-sm font-semibold text-brand-navy hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-navy"
            >
              Explore Platforms
            </Link>
            <Link
              href="/pipelines"
              className="inline-flex rounded-md border border-white/40 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-navy"
            >
              Explore Pipelines
            </Link>
          </div>
        </div>
      </section>

      {platformGroups.length > 0 ? (
        <section aria-labelledby="home-pipelines-heading" className="bg-surface">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-deep">
                  Pipelines
                </p>
                <h2 id="home-pipelines-heading" className="mt-2 text-2xl font-semibold text-ink">
                  Pipelines in development
                </h2>
                <p className="mt-2 max-w-measure text-sm text-ink-muted">
                  Published programs advancing from discovery to translation.
                </p>
              </div>
              <Link
                href="/pipelines"
                className="rounded-sm text-xs font-semibold uppercase tracking-wide text-brand-deep hover:text-brand-electric"
              >
                View all pipelines →
              </Link>
            </div>

            <ul className="mt-8 grid gap-5 md:grid-cols-2">
              {platformGroups.map((platform) => {
                const group = summaries.filter((summary) => summary.platform_slug === platform.slug);
                const programCount = group.reduce((total, summary) => total + summary.program_count, 0);
                return (
                  <li key={platform.slug} className="rounded-lg border border-line bg-white p-5">
                    <h3 className="text-lg font-semibold text-ink">
                      <Link href={`/pipelines/${platform.slug}`} className="rounded-sm hover:text-brand-deep">
                        {platform.name} Pipeline
                      </Link>
                    </h3>
                    <p className="mt-1 text-sm text-ink-muted">
                      {group.length} {group.length === 1 ? "pipeline" : "pipelines"} ·{" "}
                      {programCount} published {programCount === 1 ? "program" : "programs"}
                    </p>
                    <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
                      {group.map((summary) => (
                        <li key={summary.pipeline_id}>
                          <Link
                            href={
                              summary.domain_slug
                                ? `/pipelines/${summary.platform_slug}/${summary.domain_slug}`
                                : `/pipelines/${summary.platform_slug}`
                            }
                            className="text-sm font-medium text-brand-deep hover:text-brand-electric"
                          >
                            {summary.domain ?? summary.pipeline_name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      ) : null}

      {careerCounts.open_positions + careerCounts.research_opportunities + careerCounts.internship_programs > 0 ? (
        <section aria-labelledby="home-careers-heading" className="bg-white">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-deep">CAREERS</p>
                <h2 id="home-careers-heading" className="mt-2 text-2xl font-semibold text-ink">Build the future of science with us</h2>
                <p className="mt-2 max-w-measure text-sm text-ink-muted">
                  {careerCounts.open_positions} open {careerCounts.open_positions === 1 ? "position" : "positions"} ·{" "}
                  {careerCounts.research_opportunities} research {careerCounts.research_opportunities === 1 ? "opportunity" : "opportunities"} ·{" "}
                  {careerCounts.internship_programs} early-career {careerCounts.internship_programs === 1 ? "program" : "programs"}.
                </p>
              </div>
              <Link href="/careers" className="rounded-sm text-xs font-semibold uppercase tracking-wide text-brand-deep hover:text-brand-electric">Explore careers →</Link>
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
